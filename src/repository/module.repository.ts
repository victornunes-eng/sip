import { prisma } from "@/lib/prisma";
import { getNextPosition, reindexAfterDelete } from "@/lib/repository-helpers";
import type { Module, Status, Lesson } from "@prisma/client";

export type ModuleWithLessons = Module & { lessons: Lesson[] };

export type ModuleWithLessonsAndSubject = Module & {
  lessons: Lesson[];
  subject: { id: string; name: string; authorId: string };
};

export type CreateModuleData = {
  title: string;
  position: number;
  subjectId: string;
};

export type UpdateModuleData = {
  title?: string;
  status?: Status;
};

export async function createModule(data: CreateModuleData): Promise<Module> {
  return prisma.module.create({ data });
}

export async function findModuleById(id: string): Promise<Module | null> {
  return prisma.module.findUnique({ where: { id } });
}

export async function findModulesWithLessonsBySubject(
  subjectId: string,
  filter?: { status?: Status },
): Promise<ModuleWithLessons[]> {
  return prisma.module.findMany({
    where: { subjectId, ...filter },
    orderBy: { position: "asc" },
    include: {
      lessons: {
        where: filter ?? {},
        orderBy: { position: "asc" },
      },
    },
  });
}

export async function findModuleWithLessonsAndSubject(
  id: string,
): Promise<ModuleWithLessonsAndSubject | null> {
  return prisma.module.findUnique({
    where: { id },
    include: {
      lessons: { orderBy: { position: "asc" } },
      subject: { select: { id: true, name: true, authorId: true } },
    },
  });
}

export async function listModulesBySubject(
  subjectId: string,
  filter?: { status?: Status },
): Promise<Module[]> {
  return prisma.module.findMany({
    where: { subjectId, ...filter },
    orderBy: { position: "asc" },
  });
}

export async function getNextModulePosition(subjectId: string): Promise<number> {
  return getNextPosition("module", "subjectId", subjectId);
}

export async function updateModule(id: string, data: UpdateModuleData): Promise<Module> {
  return prisma.module.update({ where: { id }, data });
}

export async function deleteModule(id: string): Promise<Module> {
  return prisma.module.delete({ where: { id } });
}

export async function reindexModulesAfterDelete(
  subjectId: string,
  deletedPosition: number,
): Promise<void> {
  return reindexAfterDelete("module", "subjectId", subjectId, deletedPosition);
}
