import { z } from "zod";
import * as moduleRepo from "@/repository/module.repository";
import * as subjectRepo from "@/repository/subject.repository";
import { AppError } from "@/lib/errors";
import type { Role, Module } from "@prisma/client";
import type { ModuleWithLessonsAndSubject } from "@/repository/module.repository";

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
  if (role === "STUDENT") throw new AppError("Sem permissão", "FORBIDDEN", 403);
  const subject = await getSubjectOrThrow(subjectId);
  if (role !== "ADMIN" && subject.authorId !== userId) {
    throw new AppError("Sem permissão", "FORBIDDEN", 403);
  }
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
  if (role !== "ADMIN" && subject?.authorId !== userId) {
    throw new AppError("Sem permissão", "FORBIDDEN", 403);
  }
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
  if (role !== "ADMIN" && subject?.authorId !== userId) {
    throw new AppError("Sem permissão", "FORBIDDEN", 403);
  }
  const deleted = await moduleRepo.deleteModule(id);
  await moduleRepo.reindexModulesAfterDelete(mod.subjectId, mod.position);
  return deleted;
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
