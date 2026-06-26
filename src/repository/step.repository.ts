import { prisma } from "@/lib/prisma";
import { getNextPosition, reindexAfterDelete } from "@/lib/repository-helpers";
import type { Prisma } from "@prisma/client";
import type { Step, StepType } from "@prisma/client";

export type CreateStepData = {
  position: number;
  type: StepType;
  prompt: string;
  options?: Prisma.InputJsonValue;
  correctAnswer: string;
  lessonId: string;
};

export type UpdateStepData = {
  prompt?: string;
  options?: Prisma.InputJsonValue;
  correctAnswer?: string;
};

export async function createStep(data: CreateStepData): Promise<Step> {
  return prisma.step.create({
    data: {
      position: data.position,
      type: data.type,
      prompt: data.prompt,
      options: data.options,
      correctAnswer: data.correctAnswer,
      lessonId: data.lessonId,
    },
  });
}

export async function findStepById(id: string): Promise<Step | null> {
  return prisma.step.findUnique({ where: { id } });
}

export async function findStepWithLesson(id: string) {
  return prisma.step.findUnique({
    where: { id },
    include: { lesson: true },
  });
}

export async function listStepsByLesson(lessonId: string): Promise<Step[]> {
  return prisma.step.findMany({
    where: { lessonId },
    orderBy: { position: "asc" },
  });
}

export async function getNextStepPosition(lessonId: string): Promise<number> {
  return getNextPosition("step", "lessonId", lessonId);
}

export async function updateStep(id: string, data: UpdateStepData): Promise<Step> {
  return prisma.step.update({
    where: { id },
    data: {
      prompt: data.prompt,
      options: data.options,
      correctAnswer: data.correctAnswer,
    },
  });
}

export async function deleteStep(id: string): Promise<Step> {
  return prisma.step.delete({ where: { id } });
}

export async function reindexStepsAfterDelete(
  lessonId: string,
  deletedPosition: number,
): Promise<void> {
  return reindexAfterDelete("step", "lessonId", lessonId, deletedPosition);
}

export async function countStepAttempts(stepId: string): Promise<number> {
  return prisma.stepAttempt.count({ where: { stepId } });
}
