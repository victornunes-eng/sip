import { prisma } from "@/lib/prisma";
import type { Module, Status } from "@prisma/client";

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
  const last = await prisma.module.findFirst({
    where: { subjectId },
    orderBy: { position: "desc" },
    select: { position: true },
  });
  return (last?.position ?? 0) + 1;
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
  await prisma.module.updateMany({
    where: { subjectId, position: { gt: deletedPosition } },
    data: { position: { decrement: 1 } },
  });
}
