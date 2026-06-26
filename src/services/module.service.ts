import { z } from "zod";
import * as moduleRepo from "@/repository/module.repository";
import * as subjectRepo from "@/repository/subject.repository";
import * as progressRepo from "@/repository/progress.repository";
import { AppError } from "@/lib/errors";
import { assertCanEditContent } from "@/lib/content-auth";
import type { Role, Module, Subject } from "@prisma/client";
import type { ModuleWithLessons, ModuleWithLessonsAndSubject } from "@/repository/module.repository";

export const createModuleSchema = z.object({
  title: z.string().min(1, "Título obrigatório"),
});

export const updateModuleSchema = z.object({
  title: z.string().min(1).optional(),
});

export type CreateModuleInput = z.infer<typeof createModuleSchema>;
export type UpdateModuleInput = z.infer<typeof updateModuleSchema>;

async function getSubjectOrThrow(subjectId: string) {
  const subject = await subjectRepo.findSubjectById(subjectId);
  if (!subject) throw new AppError("Matéria não encontrada", "NOT_FOUND", 404);
  return subject;
}

export async function listModules(
  userId: string,
  role: Role,
  subjectId: string,
): Promise<Module[]> {
  await getSubjectOrThrow(subjectId);
  if (role === "STUDENT") return moduleRepo.listModulesBySubject(subjectId, { status: "PUBLISHED" });
  return moduleRepo.listModulesBySubject(subjectId);
}

export async function createModule(
  userId: string,
  role: Role,
  subjectId: string,
  data: CreateModuleInput,
): Promise<Module> {
  const subject = await getSubjectOrThrow(subjectId);
  assertCanEditContent(role, userId, subject.authorId);
  const position = await moduleRepo.getNextModulePosition(subjectId);
  return moduleRepo.createModule({ ...data, subjectId, position });
}

export async function getModule(
  userId: string,
  role: Role,
  id: string,
): Promise<Module> {
  const mod = await moduleRepo.findModuleById(id);
  if (!mod) throw new AppError("Módulo não encontrado", "NOT_FOUND", 404);
  if (mod.status === "DRAFT" && role === "STUDENT") {
    throw new AppError("Módulo não encontrado", "NOT_FOUND", 404);
  }
  if (mod.status === "DRAFT" && role === "TEACHER") {
    const subject = await subjectRepo.findSubjectById(mod.subjectId);
    if (subject?.authorId !== userId) throw new AppError("Módulo não encontrado", "NOT_FOUND", 404);
  }
  return mod;
}

export async function updateModule(
  userId: string,
  role: Role,
  id: string,
  data: UpdateModuleInput,
): Promise<Module> {
  const mod = await moduleRepo.findModuleById(id);
  if (!mod) throw new AppError("Módulo não encontrado", "NOT_FOUND", 404);
  const subject = await subjectRepo.findSubjectById(mod.subjectId);
  assertCanEditContent(role, userId, subject?.authorId);
  return moduleRepo.updateModule(id, data);
}

export async function deleteModule(
  userId: string,
  role: Role,
  id: string,
): Promise<Module> {
  const mod = await moduleRepo.findModuleById(id);
  if (!mod) throw new AppError("Módulo não encontrado", "NOT_FOUND", 404);
  const subject = await subjectRepo.findSubjectById(mod.subjectId);
  assertCanEditContent(role, userId, subject?.authorId);
  const deleted = await moduleRepo.deleteModule(id);
  await moduleRepo.reindexModulesAfterDelete(mod.subjectId, mod.position);
  return deleted;
}

export type SubjectModulesPageData = {
  subject: Subject;
  modules: ModuleWithLessons[];
  completedLessonIds: Set<string>;
};

export async function getSubjectModulesPageData(
  userId: string,
  role: Role,
  subjectId: string,
): Promise<SubjectModulesPageData> {
  const subject = await subjectRepo.findSubjectById(subjectId);
  if (!subject) throw new AppError("Matéria não encontrada", "NOT_FOUND", 404);

  const filter = role === "STUDENT" ? { status: "PUBLISHED" as const } : undefined;
  const modules = await moduleRepo.findModulesWithLessonsBySubject(subjectId, filter);

  const allLessonIds = modules.flatMap((m) => m.lessons.map((l) => l.id));
  const completedLessonIds =
    role === "STUDENT"
      ? await progressRepo.getCompletedLessonIds(userId, allLessonIds)
      : new Set<string>();

  return { subject, modules, completedLessonIds };
}

export async function getModuleWithLessonsForManage(
  userId: string,
  role: Role,
  id: string,
): Promise<ModuleWithLessonsAndSubject> {
  const mod = await moduleRepo.findModuleWithLessonsAndSubject(id);
  if (!mod) throw new AppError("Módulo não encontrado", "NOT_FOUND", 404);
  if (role === "TEACHER" && mod.subject.authorId !== userId) {
    throw new AppError("Sem permissão", "FORBIDDEN", 403);
  }
  return mod;
}
