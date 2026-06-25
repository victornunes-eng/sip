import { z } from "zod";
import * as subjectRepo from "@/repository/subject.repository";
import { AppError } from "@/lib/errors";
import type { Role, Subject } from "@prisma/client";
import type { SubjectWithModules } from "@/repository/subject.repository";

export const createSubjectSchema = z.object({
  name: z.string().min(1, "Nome obrigatório"),
  description: z.string().optional(),
});

export const updateSubjectSchema = z.object({
  name: z.string().min(1).optional(),
  description: z.string().optional(),
});

export type CreateSubjectInput = z.infer<typeof createSubjectSchema>;
export type UpdateSubjectInput = z.infer<typeof updateSubjectSchema>;

export async function createSubject(
  userId: string,
  role: Role,
  data: CreateSubjectInput,
): Promise<Subject> {
  if (role === "STUDENT") {
    throw new AppError("Sem permissão", "FORBIDDEN", 403);
  }
  return subjectRepo.createSubject({ ...data, authorId: userId });
}

export async function listSubjects(userId: string, role: Role): Promise<Subject[]> {
  if (role === "ADMIN") return subjectRepo.listSubjects();
  if (role === "TEACHER") {
    const [own, published] = await Promise.all([
      subjectRepo.listSubjects({ authorId: userId }),
      subjectRepo.listSubjects({ status: "PUBLISHED" }),
    ]);
    const seen = new Set<string>();
    return [...own, ...published].filter((s) => {
      if (seen.has(s.id)) return false;
      seen.add(s.id);
      return true;
    });
  }
  return subjectRepo.listSubjects({ status: "PUBLISHED" });
}

export async function getSubject(
  userId: string,
  role: Role,
  id: string,
): Promise<Subject> {
  const subject = await subjectRepo.findSubjectById(id);
  if (!subject) throw new AppError("Matéria não encontrada", "NOT_FOUND", 404);
  if (subject.status === "DRAFT" && role === "STUDENT") {
    throw new AppError("Matéria não encontrada", "NOT_FOUND", 404);
  }
  if (subject.status === "DRAFT" && role === "TEACHER" && subject.authorId !== userId) {
    throw new AppError("Matéria não encontrada", "NOT_FOUND", 404);
  }
  return subject;
}

export async function updateSubject(
  userId: string,
  role: Role,
  id: string,
  data: UpdateSubjectInput,
): Promise<Subject> {
  const subject = await subjectRepo.findSubjectById(id);
  if (!subject) throw new AppError("Matéria não encontrada", "NOT_FOUND", 404);
  if (role !== "ADMIN" && subject.authorId !== userId) {
    throw new AppError("Sem permissão", "FORBIDDEN", 403);
  }
  return subjectRepo.updateSubject(id, data);
}

export async function deleteSubject(
  userId: string,
  role: Role,
  id: string,
): Promise<Subject> {
  const subject = await subjectRepo.findSubjectById(id);
  if (!subject) throw new AppError("Matéria não encontrada", "NOT_FOUND", 404);
  if (role !== "ADMIN" && subject.authorId !== userId) {
    throw new AppError("Sem permissão", "FORBIDDEN", 403);
  }
  return subjectRepo.deleteSubject(id);
}

export async function listManageableSubjects(userId: string, role: Role): Promise<Subject[]> {
  if (role === "ADMIN") return subjectRepo.listSubjects();
  return subjectRepo.listSubjects({ authorId: userId });
}

export async function getSubjectWithModulesForManage(
  userId: string,
  role: Role,
  id: string,
): Promise<SubjectWithModules> {
  const subject = await subjectRepo.findSubjectWithModulesById(id);
  if (!subject) throw new AppError("Matéria não encontrada", "NOT_FOUND", 404);
  if (role === "TEACHER" && subject.authorId !== userId) {
    throw new AppError("Sem permissão", "FORBIDDEN", 403);
  }
  return subject;
}
