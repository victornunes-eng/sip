import { prisma } from "@/lib/prisma";
import * as progressRepo from "@/repository/progress.repository";
import * as lessonRepo from "@/repository/lesson.repository";
import * as stepRepo from "@/repository/step.repository";
import { ContentServiceError } from "@/services/subject.service";
import type { LessonProgress } from "@prisma/client";

export async function startLesson(
  userId: string,
  lessonId: string,
): Promise<LessonProgress> {
  const lesson = await lessonRepo.findLessonById(lessonId);
  if (!lesson) throw new ContentServiceError("Lição não encontrada", "NOT_FOUND", 404);
  if (lesson.status !== "PUBLISHED") {
    throw new ContentServiceError("Lição não encontrada", "NOT_FOUND", 404);
  }
  return progressRepo.upsertLessonProgress(userId, lessonId);
}

export type AnswerStepResult = {
  isCorrect: boolean;
  correctAnswer: string;
  lessonCompleted: boolean;
  xpEarned: number;
};

export async function answerStep(
  userId: string,
  stepId: string,
  givenAnswer: string,
): Promise<AnswerStepResult> {
  const stepWithLesson = await stepRepo.findStepWithLesson(stepId);
  if (!stepWithLesson) {
    throw new ContentServiceError("Etapa não encontrada", "NOT_FOUND", 404);
  }

  const lessonId = stepWithLesson.lessonId;

  const progress = await progressRepo.findLessonProgress(userId, lessonId);
  if (!progress || progress.status !== "IN_PROGRESS") {
    throw new ContentServiceError(
      "Lição não iniciada. Chame POST /api/lessons/:id/start primeiro.",
      "LESSON_NOT_STARTED",
      409,
    );
  }

  const isCorrect = stepWithLesson.correctAnswer === givenAnswer;

  const wasAlreadyCorrect = await progressRepo.hasCorrectAttempt(userId, stepId);

  await progressRepo.createStepAttempt({
    userId,
    stepId,
    isCorrect,
    givenAnswer,
  });

  const isFirstCorrect = isCorrect && !wasAlreadyCorrect;

  let lessonCompleted = false;
  let xpEarned = 0;

  if (isCorrect) {
    const allSteps = await stepRepo.listStepsByLesson(lessonId);

    // Count distinct steps that have at least one correct attempt (including the one just created).
    const stepsWithCorrectAttempt = await prisma.step.count({
      where: {
        lessonId,
        stepAttempts: { some: { userId, isCorrect: true } },
      },
    });

    const allCorrect = stepsWithCorrectAttempt === allSteps.length;

    if (allCorrect) {
      // Only award XP and record COMPLETED if this was the first completion
      // (i.e., at least one step was answered correctly for the first time).
      if (isFirstCorrect) {
        xpEarned = await prisma.$transaction(async (tx) => {
        let totalXp = 0;

        for (const step of allSteps) {
          const isFirst = await tx.stepAttempt.findFirst({
            where: { userId, stepId: step.id, isCorrect: true },
            orderBy: { createdAt: "asc" },
            select: { id: true, createdAt: true },
          });
          const totalAttemptsForStep = await tx.stepAttempt.count({
            where: { userId, stepId: step.id },
          });
          totalXp += totalAttemptsForStep === 1 && isFirst ? 10 : 5;
        }

        const now = new Date();
        const user = await tx.user.findUniqueOrThrow({ where: { id: userId } });

        let newStreak = user.streak;
        const last = user.lastCompletedAt;

        if (last) {
          const lastDay = new Date(last);
          lastDay.setHours(0, 0, 0, 0);
          const today = new Date(now);
          today.setHours(0, 0, 0, 0);
          const diffDays = Math.round(
            (today.getTime() - lastDay.getTime()) / (1000 * 60 * 60 * 24),
          );
          if (diffDays === 1) {
            newStreak = user.streak + 1;
          } else if (diffDays === 0) {
            newStreak = user.streak;
          } else {
            newStreak = 1;
          }
        } else {
          newStreak = 1;
        }

        await tx.user.update({
          where: { id: userId },
          data: { xp: { increment: totalXp }, streak: newStreak, lastCompletedAt: now },
        });

        await tx.lessonProgress.update({
          where: { userId_lessonId: { userId, lessonId } },
          data: { status: "COMPLETED", completedAt: now, correctCount: allSteps.length },
        });

        return totalXp;
        });

        lessonCompleted = true;
      } else {
        // Redo: all steps already correct, just mark COMPLETED again (no XP).
        await prisma.lessonProgress.update({
          where: { userId_lessonId: { userId, lessonId } },
          data: { status: "COMPLETED", completedAt: new Date() },
        });
        lessonCompleted = true;
      }
    }
  }

  return {
    isCorrect,
    correctAnswer: stepWithLesson.correctAnswer,
    lessonCompleted,
    xpEarned,
  };
}

export async function getStudentProgress(userId: string): Promise<LessonProgress[]> {
  return progressRepo.getStudentProgress(userId);
}

export type LessonAnalytics = {
  totalStarted: number;
  totalCompleted: number;
  avgCorrectCount: number;
};

export async function getLessonAnalytics(
  userId: string,
  role: string,
  lessonId: string,
): Promise<LessonAnalytics> {
  const lesson = await lessonRepo.findLessonById(lessonId);
  if (!lesson) throw new ContentServiceError("Lição não encontrada", "NOT_FOUND", 404);

  if (role !== "ADMIN" && role !== "TEACHER") {
    throw new ContentServiceError("Sem permissão", "FORBIDDEN", 403);
  }

  const [totalStarted, totalCompleted, avgResult] = await Promise.all([
    prisma.lessonProgress.count({ where: { lessonId } }),
    prisma.lessonProgress.count({ where: { lessonId, status: "COMPLETED" } }),
    prisma.lessonProgress.aggregate({
      where: { lessonId },
      _avg: { correctCount: true },
    }),
  ]);

  return {
    totalStarted,
    totalCompleted,
    avgCorrectCount: avgResult._avg.correctCount ?? 0,
  };
}
