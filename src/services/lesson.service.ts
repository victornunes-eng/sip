import { z } from "zod";
import * as lessonRepo from "@/repository/lesson.repository";
import * as moduleRepo from "@/repository/module.repository";
import * as subjectRepo from "@/repository/subject.repository";
import { AppError } from "@/lib/errors";
import type { Role, Lesson } from "@prisma/client";
import type { LessonWithSteps, LessonWithStepsAndModule } from "@/repository/lesson.repository";

export const createLessonSchema = z.object({
  title: z.string().min(1, "Título obrigatório"),
});

export const updateLessonSchema = z.object({
  title: z.string().min(1).optional(),
});

export type CreateLessonInput = z.infer<typeof createLessonSchema>;
export type UpdateLessonInput = z.infer<typeof updateLessonSchema>;

async function getLessonAuthorId(lesson: Lesson): Promise<string | undefined> {
  const mod = await moduleRepo.findModuleById(lesson.moduleId);
  if (!mod) return undefined;
  const subject = await subjectRepo.findSubjectById(mod.subjectId);
  return subject?.authorId;
}

export async function listLessons(
  userId: string,
  role: Role,
  moduleId: string,
): Promise<Lesson[]> {
  const mod = await moduleRepo.findModuleById(moduleId);
  if (!mod) throw new AppError("Módulo não encontrado", "NOT_FOUND", 404);
  if (role === "STUDENT") return lessonRepo.listLessonsByModule(moduleId, { status: "PUBLISHED" });
  return lessonRepo.listLessonsByModule(moduleId);
}

export async function createLesson(
  userId: string,
  role: Role,
  moduleId: string,
  data: CreateLessonInput,
): Promise<Lesson> {
  if (role === "STUDENT") throw new AppError("Sem permissão", "FORBIDDEN", 403);
  const mod = await moduleRepo.findModuleById(moduleId);
  if (!mod) throw new AppError("Módulo não encontrado", "NOT_FOUND", 404);
  const subject = await subjectRepo.findSubjectById(mod.subjectId);
  if (role !== "ADMIN" && subject?.authorId !== userId) {
    throw new AppError("Sem permissão", "FORBIDDEN", 403);
  }
  const position = await lessonRepo.getNextLessonPosition(moduleId);
  return lessonRepo.createLesson({ ...data, moduleId, position });
}

export async function getLesson(
  userId: string,
  role: Role,
  id: string,
): Promise<LessonWithSteps> {
  const lesson = await lessonRepo.findLessonWithSteps(id);
  if (!lesson) throw new AppError("Lição não encontrada", "NOT_FOUND", 404);
  if (lesson.status === "DRAFT" && role === "STUDENT") {
    throw new AppError("Lição não encontrada", "NOT_FOUND", 404);
  }
  if (lesson.status === "DRAFT" && role === "TEACHER") {
    const authorId = await getLessonAuthorId(lesson);
    if (authorId !== userId) throw new AppError("Lição não encontrada", "NOT_FOUND", 404);
  }
  return lesson;
}

export async function updateLesson(
  userId: string,
  role: Role,
  id: string,
  data: UpdateLessonInput,
): Promise<Lesson> {
  const lesson = await lessonRepo.findLessonById(id);
  if (!lesson) throw new AppError("Lição não encontrada", "NOT_FOUND", 404);
  const authorId = await getLessonAuthorId(lesson);
  if (role !== "ADMIN" && authorId !== userId) {
    throw new AppError("Sem permissão", "FORBIDDEN", 403);
  }
  return lessonRepo.updateLesson(id, data);
}

export async function publishLesson(
  userId: string,
  role: Role,
  id: string,
): Promise<Lesson> {
  const lesson = await lessonRepo.findLessonById(id);
  if (!lesson) throw new AppError("Lição não encontrada", "NOT_FOUND", 404);
  const authorId = await getLessonAuthorId(lesson);
  if (role !== "ADMIN" && authorId !== userId) {
    throw new AppError("Sem permissão", "FORBIDDEN", 403);
  }

  if (lesson.status === "DRAFT") {
    const stepCount = await lessonRepo.countLessonSteps(id);
    if (stepCount === 0) {
      throw new AppError(
        "A lição precisa ter ao menos 1 etapa para ser publicada",
        "NO_STEPS",
        422,
      );
    }
    return lessonRepo.updateLesson(id, { status: "PUBLISHED" });
  }

  return lessonRepo.updateLesson(id, { status: "DRAFT" });
}

export async function deleteLesson(
  userId: string,
  role: Role,
  id: string,
): Promise<Lesson> {
  const lesson = await lessonRepo.findLessonById(id);
  if (!lesson) throw new AppError("Lição não encontrada", "NOT_FOUND", 404);
  const authorId = await getLessonAuthorId(lesson);
  if (role !== "ADMIN" && authorId !== userId) {
    throw new AppError("Sem permissão", "FORBIDDEN", 403);
  }
  const deleted = await lessonRepo.deleteLesson(id);
  await lessonRepo.reindexLessonsAfterDelete(lesson.moduleId, lesson.position);
  return deleted;
}

export async function getLessonWithStepsAndModuleForManage(
  userId: string,
  role: Role,
  id: string,
): Promise<LessonWithStepsAndModule> {
  const lesson = await lessonRepo.findLessonWithStepsAndModule(id);
  if (!lesson) throw new AppError("Lição não encontrada", "NOT_FOUND", 404);
  if (role === "TEACHER" && lesson.module.subject.authorId !== userId) {
    throw new AppError("Sem permissão", "FORBIDDEN", 403);
  }
  return lesson;
}
