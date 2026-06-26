import { prisma } from "@/lib/prisma";
import { getNextPosition, reindexAfterDelete } from "@/lib/repository-helpers";
import type { Lesson, Status, Step } from "@prisma/client";

export type CreateLessonData = {
  title: string;
  position: number;
  moduleId: string;
};

export type UpdateLessonData = {
  title?: string;
  status?: Status;
};

export type LessonWithSteps = Lesson & { steps: Step[] };

export type LessonWithStepsAndModule = Lesson & {
  steps: Step[];
  module: {
    id: string;
    title: string;
    subject: { id: string; name: string; authorId: string };
  };
};

export async function createLesson(data: CreateLessonData): Promise<Lesson> {
  return prisma.lesson.create({ data });
}

export async function findLessonById(id: string): Promise<Lesson | null> {
  return prisma.lesson.findUnique({ where: { id } });
}

export async function findLessonWithSteps(id: string): Promise<LessonWithSteps | null> {
  return prisma.lesson.findUnique({
    where: { id },
    include: { steps: { orderBy: { position: "asc" } } },
  });
}

export async function findLessonWithStepsAndModule(
  id: string,
): Promise<LessonWithStepsAndModule | null> {
  return prisma.lesson.findUnique({
    where: { id },
    include: {
      steps: { orderBy: { position: "asc" } },
      module: {
        include: { subject: { select: { id: true, name: true, authorId: true } } },
      },
    },
  });
}

export async function listLessonsByModule(
  moduleId: string,
  filter?: { status?: Status },
): Promise<Lesson[]> {
  return prisma.lesson.findMany({
    where: { moduleId, ...filter },
    orderBy: { position: "asc" },
  });
}

export async function getNextLessonPosition(moduleId: string): Promise<number> {
  return getNextPosition("lesson", "moduleId", moduleId);
}

export async function updateLesson(id: string, data: UpdateLessonData): Promise<Lesson> {
  return prisma.lesson.update({ where: { id }, data });
}

export async function deleteLesson(id: string): Promise<Lesson> {
  return prisma.lesson.delete({ where: { id } });
}

export async function reindexLessonsAfterDelete(
  moduleId: string,
  deletedPosition: number,
): Promise<void> {
  return reindexAfterDelete("lesson", "moduleId", moduleId, deletedPosition);
}

export async function countLessonSteps(lessonId: string): Promise<number> {
  return prisma.step.count({ where: { lessonId } });
}
