import { prisma } from "@/lib/prisma";
import type { LessonProgress, StepAttempt, ProgressStatus } from "@prisma/client";

export async function upsertLessonProgress(
  userId: string,
  lessonId: string,
): Promise<LessonProgress> {
  return prisma.lessonProgress.upsert({
    where: { userId_lessonId: { userId, lessonId } },
    create: { userId, lessonId, status: "IN_PROGRESS" },
    // If the lesson was already COMPLETED, reset so the student can redo it.
    update: { status: "IN_PROGRESS", completedAt: null },
  });
}

export async function findLessonProgress(
  userId: string,
  lessonId: string,
): Promise<LessonProgress | null> {
  return prisma.lessonProgress.findUnique({
    where: { userId_lessonId: { userId, lessonId } },
  });
}

export async function updateLessonProgressStatus(
  userId: string,
  lessonId: string,
  status: ProgressStatus,
  completedAt?: Date,
): Promise<LessonProgress> {
  return prisma.lessonProgress.update({
    where: { userId_lessonId: { userId, lessonId } },
    data: { status, completedAt },
  });
}

export async function createStepAttempt(data: {
  userId: string;
  stepId: string;
  isCorrect: boolean;
  givenAnswer: string;
}): Promise<StepAttempt> {
  return prisma.stepAttempt.create({ data });
}

export async function hasCorrectAttempt(
  userId: string,
  stepId: string,
): Promise<boolean> {
  const attempt = await prisma.stepAttempt.findFirst({
    where: { userId, stepId, isCorrect: true },
    select: { id: true },
  });
  return attempt !== null;
}

export async function getCorrectStepIds(
  userId: string,
  lessonId: string,
): Promise<Set<string>> {
  const attempts = await prisma.stepAttempt.findMany({
    where: {
      userId,
      isCorrect: true,
      step: { lessonId },
    },
    select: { stepId: true },
  });
  return new Set(attempts.map((a) => a.stepId));
}

export async function getStudentProgress(userId: string): Promise<LessonProgress[]> {
  return prisma.lessonProgress.findMany({
    where: { userId },
    include: { lesson: { select: { title: true, moduleId: true } } },
    orderBy: { completedAt: "desc" },
  });
}
