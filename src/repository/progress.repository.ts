import { prisma } from "@/lib/prisma";
import type { LessonProgress, StepAttempt, ProgressStatus } from "@prisma/client";

export type XpStepStats = {
  stepId: string;
  totalAttempts: number;
  hasFirstCorrect: boolean;
};

export type CompleteLessonData = {
  userId: string;
  lessonId: string;
  xpEarned: number;
  newStreak: number;
  correctCount: number;
  now: Date;
};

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

export async function countCorrectSteps(userId: string, lessonId: string): Promise<number> {
  return prisma.step.count({
    where: {
      lessonId,
      stepAttempts: { some: { userId, isCorrect: true } },
    },
  });
}

export async function getXpStatsForLesson(
  userId: string,
  stepIds: string[],
): Promise<XpStepStats[]> {
  const rows = await prisma.stepAttempt.groupBy({
    by: ["stepId"],
    where: { userId, stepId: { in: stepIds } },
    _count: { id: true },
    _min: { isCorrect: true },
  });

  const firstCorrects = await prisma.stepAttempt.findMany({
    where: { userId, stepId: { in: stepIds }, isCorrect: true },
    orderBy: { createdAt: "asc" },
    select: { stepId: true, createdAt: true },
    distinct: ["stepId"],
  });
  const firstCorrectIds = new Set(firstCorrects.map((a) => a.stepId));

  return stepIds.map((id) => {
    const row = rows.find((r) => r.stepId === id);
    return {
      stepId: id,
      totalAttempts: row?._count.id ?? 0,
      hasFirstCorrect: firstCorrectIds.has(id),
    };
  });
}

export async function completeLesson(data: CompleteLessonData): Promise<void> {
  const { userId, lessonId, xpEarned, newStreak, correctCount, now } = data;
  await prisma.$transaction([
    prisma.user.update({
      where: { id: userId },
      data: { xp: { increment: xpEarned }, streak: newStreak, lastCompletedAt: now },
    }),
    prisma.lessonProgress.update({
      where: { userId_lessonId: { userId, lessonId } },
      data: { status: "COMPLETED", completedAt: now, correctCount },
    }),
  ]);
}

export async function markLessonCompletedRedo(userId: string, lessonId: string): Promise<void> {
  await prisma.lessonProgress.update({
    where: { userId_lessonId: { userId, lessonId } },
    data: { status: "COMPLETED", completedAt: new Date() },
  });
}

export async function findUserForStreak(userId: string) {
  return prisma.user.findUniqueOrThrow({
    where: { id: userId },
    select: { streak: true, lastCompletedAt: true },
  });
}

export async function getLessonAnalyticsData(lessonId: string) {
  const [totalStarted, totalCompleted, avgResult] = await Promise.all([
    prisma.lessonProgress.count({ where: { lessonId } }),
    prisma.lessonProgress.count({ where: { lessonId, status: "COMPLETED" } }),
    prisma.lessonProgress.aggregate({
      where: { lessonId },
      _avg: { correctCount: true },
    }),
  ]);
  return { totalStarted, totalCompleted, avgCorrectCount: avgResult._avg.correctCount ?? 0 };
}

export async function countCompletedLessons(userId: string): Promise<number> {
  return prisma.lessonProgress.count({ where: { userId, status: "COMPLETED" } });
}

export async function getStudentProgress(userId: string): Promise<LessonProgress[]> {
  return prisma.lessonProgress.findMany({
    where: { userId },
    include: { lesson: { select: { title: true, moduleId: true } } },
    orderBy: { completedAt: "desc" },
  });
}
