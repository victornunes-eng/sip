import { prisma } from "@/lib/prisma";
import type { Subject, Status, Module } from "@prisma/client";

export type SubjectWithModules = Subject & { modules: Module[] };

export type CreateSubjectData = {
  name: string;
  description?: string;
  authorId: string;
};

export type UpdateSubjectData = {
  name?: string;
  description?: string;
  status?: Status;
};

export async function createSubject(data: CreateSubjectData): Promise<Subject> {
  return prisma.subject.create({ data });
}

export async function findSubjectById(id: string): Promise<Subject | null> {
  return prisma.subject.findUnique({ where: { id } });
}

export async function listSubjects(
  filter?: { status?: Status; authorId?: string; OR?: Array<{ authorId?: string; status?: Status }> },
  take?: number,
): Promise<Subject[]> {
  return prisma.subject.findMany({
    where: filter,
    orderBy: { createdAt: "asc" },
    ...(take !== undefined ? { take } : {}),
  });
}

export async function findSubjectWithModulesById(id: string): Promise<SubjectWithModules | null> {
  return prisma.subject.findUnique({
    where: { id },
    include: { modules: { orderBy: { position: "asc" } } },
  });
}

export async function updateSubject(id: string, data: UpdateSubjectData): Promise<Subject> {
  return prisma.subject.update({ where: { id }, data });
}

export async function deleteSubject(id: string): Promise<Subject> {
  return prisma.subject.delete({ where: { id } });
}
