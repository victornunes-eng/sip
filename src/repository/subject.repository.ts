import { prisma } from "@/lib/prisma";
import type { Subject, Status } from "@prisma/client";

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

export async function listSubjects(filter?: { status?: Status; authorId?: string }): Promise<Subject[]> {
  return prisma.subject.findMany({
    where: filter,
    orderBy: { createdAt: "asc" },
  });
}

export async function updateSubject(id: string, data: UpdateSubjectData): Promise<Subject> {
  return prisma.subject.update({ where: { id }, data });
}

export async function deleteSubject(id: string): Promise<Subject> {
  return prisma.subject.delete({ where: { id } });
}
