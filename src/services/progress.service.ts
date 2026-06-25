import { z } from "zod";
import * as progressRepo from "@/repository/progress.repository";
import * as lessonRepo from "@/repository/lesson.repository";
import * as stepRepo from "@/repository/step.repository";
import { AppError } from "@/lib/errors";
import { XP_FIRST_ATTEMPT, XP_RETRY_ATTEMPT } from "@/lib/constants";
import type { LessonProgress } from "@prisma/client";

export const answerStepSchema = z.object({
  givenAnswer: z.string().min(1, "Answer is required"),
});

export type AnswerStepInput = z.infer<typeof answerStepSchema>;

export async function startLesson(
  userId: string,
  lessonId: string,
): Promise<LessonProgress> {
  const lesson = await lessonRepo.findLessonById(lessonId);
  if (!lesson) throw new AppError("Lição não encontrada", "NOT_FOUND", 404);
  if (lesson.status !== "PUBLISHED") {
    throw new AppError("Lição não encontrada", "NOT_FOUND", 404);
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
  const { stepWithLesson, lessonId } = await validateStepAndProgress(userId, stepId);

  const isCorrect = evaluateAnswer(stepWithLesson.correctAnswer, givenAnswer);
  const wasAlreadyCorrect = await progressRepo.hasCorrectAttempt(userId, stepId);

  await progressRepo.createStepAttempt({ userId, stepId, isCorrect, givenAnswer });

  const isFirstCorrect = isCorrect && !wasAlreadyCorrect;

  let lessonCompleted = false;
  let xpEarned = 0;

  if (isCorrect) {
    const allSteps = await stepRepo.listStepsByLesson(lessonId);
    const correctCount = await progressRepo.countCorrectSteps(userId, lessonId);
    const allCorrect = correctCount === allSteps.length;

    if (allCorrect) {
      if (isFirstCorrect) {
        xpEarned = await calculateXp(userId, allSteps.map((s) => s.id));
        const newStreak = await calculateStreak(userId);
        await progressRepo.completeLesson({
          userId,
          lessonId,
          xpEarned,
          newStreak,
          correctCount: allSteps.length,
          now: new Date(),
        });
      } else {
        await progressRepo.markLessonCompletedRedo(userId, lessonId);
      }
      lessonCompleted = true;
    }
  }

  return {
    isCorrect,
    correctAnswer: stepWithLesson.correctAnswer,
    lessonCompleted,
    xpEarned,
  };
}

async function validateStepAndProgress(userId: string, stepId: string) {
  const stepWithLesson = await stepRepo.findStepWithLesson(stepId);
  if (!stepWithLesson) {
    throw new AppError("Etapa não encontrada", "NOT_FOUND", 404);
  }
  const lessonId = stepWithLesson.lessonId;
  const progress = await progressRepo.findLessonProgress(userId, lessonId);
  if (!progress || progress.status !== "IN_PROGRESS") {
    throw new AppError(
      "Lição não iniciada. Chame POST /api/lessons/:id/start primeiro.",
      "LESSON_NOT_STARTED",
      409,
    );
  }
  return { stepWithLesson, lessonId };
}

function evaluateAnswer(correctAnswer: string, givenAnswer: string): boolean {
  return correctAnswer === givenAnswer;
}

async function calculateXp(userId: string, stepIds: string[]): Promise<number> {
  const stats = await progressRepo.getXpStatsForLesson(userId, stepIds);
  return stats.reduce((total, s) => {
    return total + (s.totalAttempts === 1 && s.hasFirstCorrect ? XP_FIRST_ATTEMPT : XP_RETRY_ATTEMPT);
  }, 0);
}

async function calculateStreak(userId: string): Promise<number> {
  const user = await progressRepo.findUserForStreak(userId);
  const now = new Date();

  if (!user.lastCompletedAt) return 1;

  const lastDay = new Date(user.lastCompletedAt);
  lastDay.setHours(0, 0, 0, 0);
  const today = new Date(now);
  today.setHours(0, 0, 0, 0);
  const diffDays = Math.round((today.getTime() - lastDay.getTime()) / (1000 * 60 * 60 * 24));

  if (diffDays === 1) return user.streak + 1;
  if (diffDays === 0) return user.streak;
  return 1;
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
  if (!lesson) throw new AppError("Lição não encontrada", "NOT_FOUND", 404);

  if (role !== "ADMIN" && role !== "TEACHER") {
    throw new AppError("Sem permissão", "FORBIDDEN", 403);
  }

  return progressRepo.getLessonAnalyticsData(lessonId);
}
