import { z } from "zod";
import * as subjectRepo from "@/repository/subject.repository";
import * as progressRepo from "@/repository/progress.repository";
import { AppError } from "@/lib/errors";
import { assertCanEditContent } from "@/lib/content-auth";
import type { Role, Subject } from "@prisma/client";
import type { SubjectWithModules } from "@/repository/subject.repository";
import type { SubjectProgress } from "@/repository/progress.repository";

export type { SubjectProgress };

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
  assertCanEditContent(role, userId, userId);
  return subjectRepo.createSubject({ ...data, authorId: userId });
}

export async function listSubjects(userId: string, role: Role): Promise<Subject[]> {
  if (role === "ADMIN") return subjectRepo.listSubjects();
  if (role === "TEACHER") {
    return subjectRepo.listSubjects({ OR: [{ authorId: userId }, { status: "PUBLISHED" }] });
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
  assertCanEditContent(role, userId, subject.authorId);
  return subjectRepo.updateSubject(id, data);
}

export async function deleteSubject(
  userId: string,
  role: Role,
  id: string,
): Promise<Subject> {
  const subject = await subjectRepo.findSubjectById(id);
  if (!subject) throw new AppError("Matéria não encontrada", "NOT_FOUND", 404);
  assertCanEditContent(role, userId, subject.authorId);
  return subjectRepo.deleteSubject(id);
}

export type SubjectsWithProgress = {
  subjects: Subject[];
  progressBySubject: Record<string, SubjectProgress>;
};

export async function getSubjectsWithProgress(
  userId: string,
  role: Role,
): Promise<SubjectsWithProgress> {
  const subjects = await listSubjects(userId, role);
  if (role !== "STUDENT" || subjects.length === 0) {
    return { subjects, progressBySubject: {} };
  }
  const progressBySubject = await progressRepo.getStudentProgressBySubjects(
    userId,
    subjects.map((s) => s.id),
  );
  return { subjects, progressBySubject };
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
