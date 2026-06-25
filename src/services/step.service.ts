import { z } from "zod";
import * as stepRepo from "@/repository/step.repository";
import * as lessonRepo from "@/repository/lesson.repository";
import * as moduleRepo from "@/repository/module.repository";
import * as subjectRepo from "@/repository/subject.repository";
import { ContentServiceError } from "@/services/subject.service";
import type { Role, Step, StepType } from "@prisma/client";

const stepTypeEnum = z.enum(["MULTIPLE_CHOICE", "TRUE_FALSE", "FILL_BLANK"]);

export const createStepSchema = z.object({
  type: stepTypeEnum,
  prompt: z.string().min(1, "Enunciado obrigatório"),
  options: z.array(z.string()).optional(),
  correctAnswer: z.string().min(1, "Resposta correta obrigatória"),
});

export const updateStepSchema = z.object({
  prompt: z.string().min(1).optional(),
  options: z.array(z.string()).optional(),
  correctAnswer: z.string().min(1).optional(),
});

export type CreateStepInput = z.infer<typeof createStepSchema>;
export type UpdateStepInput = z.infer<typeof updateStepSchema>;

async function getLessonAuthorId(lessonId: string): Promise<string | undefined> {
  const lesson = await lessonRepo.findLessonById(lessonId);
  if (!lesson) return undefined;
  const mod = await moduleRepo.findModuleById(lesson.moduleId);
  if (!mod) return undefined;
  const subject = await subjectRepo.findSubjectById(mod.subjectId);
  return subject?.authorId;
}

export async function createStep(
  userId: string,
  role: Role,
  lessonId: string,
  data: CreateStepInput,
): Promise<Step> {
  if (role === "STUDENT") throw new ContentServiceError("Sem permissão", "FORBIDDEN", 403);
  const lesson = await lessonRepo.findLessonById(lessonId);
  if (!lesson) throw new ContentServiceError("Lição não encontrada", "NOT_FOUND", 404);
  const authorId = await getLessonAuthorId(lessonId);
  if (role !== "ADMIN" && authorId !== userId) {
    throw new ContentServiceError("Sem permissão", "FORBIDDEN", 403);
  }
  const position = await stepRepo.getNextStepPosition(lessonId);
  return stepRepo.createStep({
    type: data.type as StepType,
    prompt: data.prompt,
    options: data.options,
    correctAnswer: data.correctAnswer,
    lessonId,
    position,
  });
}

export async function updateStep(
  userId: string,
  role: Role,
  id: string,
  data: UpdateStepInput,
): Promise<Step> {
  const step = await stepRepo.findStepById(id);
  if (!step) throw new ContentServiceError("Etapa não encontrada", "NOT_FOUND", 404);
  const authorId = await getLessonAuthorId(step.lessonId);
  if (role !== "ADMIN" && authorId !== userId) {
    throw new ContentServiceError("Sem permissão", "FORBIDDEN", 403);
  }
  return stepRepo.updateStep(id, data);
}

export async function deleteStep(
  userId: string,
  role: Role,
  id: string,
): Promise<Step> {
  const step = await stepRepo.findStepById(id);
  if (!step) throw new ContentServiceError("Etapa não encontrada", "NOT_FOUND", 404);
  const authorId = await getLessonAuthorId(step.lessonId);
  if (role !== "ADMIN" && authorId !== userId) {
    throw new ContentServiceError("Sem permissão", "FORBIDDEN", 403);
  }
  const attemptCount = await stepRepo.countStepAttempts(id);
  if (attemptCount > 0) {
    throw new ContentServiceError(
      "Não é possível excluir uma etapa com tentativas de alunos",
      "HAS_ATTEMPTS",
      409,
    );
  }
  const deleted = await stepRepo.deleteStep(id);
  await stepRepo.reindexStepsAfterDelete(step.lessonId, step.position);
  return deleted;
}
