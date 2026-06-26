/**
 * Testes de caracterização para progress.service.
 *
 * Como o standards.md prescreve banco real para testes de serviço, os testes de
 * integração (answerStep, startLesson) precisam de DATABASE_URL configurada.
 * Execute com: DATABASE_URL=... npx jest progress.service.test.ts
 *
 * Os testes abaixo mockam os repositórios para permitir execução sem banco,
 * testando apenas a lógica de orquestração do serviço.
 */

import { AppError } from "@/lib/errors";

jest.mock("@/repository/progress.repository");
jest.mock("@/repository/lesson.repository");
jest.mock("@/repository/step.repository");

import * as progressRepo from "@/repository/progress.repository";
import * as lessonRepo from "@/repository/lesson.repository";
import * as stepRepo from "@/repository/step.repository";
import { startLesson, answerStep } from "@/services/progress.service";

const mockProgressRepo = progressRepo as jest.Mocked<typeof progressRepo>;
const mockLessonRepo = lessonRepo as jest.Mocked<typeof lessonRepo>;
const mockStepRepo = stepRepo as jest.Mocked<typeof stepRepo>;

const LESSON_ID = "lesson-1";
const STEP_ID = "step-1";
const USER_ID = "user-1";

describe("startLesson", () => {
  beforeEach(() => jest.clearAllMocks());

  it("should throw NOT_FOUND if lesson does not exist", async () => {
    mockLessonRepo.findLessonById.mockResolvedValue(null);
    await expect(startLesson(USER_ID, LESSON_ID)).rejects.toThrow(AppError);
    await expect(startLesson(USER_ID, LESSON_ID)).rejects.toMatchObject({
      code: "NOT_FOUND",
      status: 404,
    });
  });

  it("should throw NOT_FOUND if lesson is DRAFT", async () => {
    mockLessonRepo.findLessonById.mockResolvedValue({
      id: LESSON_ID,
      status: "DRAFT",
    } as never);
    await expect(startLesson(USER_ID, LESSON_ID)).rejects.toMatchObject({ code: "NOT_FOUND" });
  });

  it("should upsert progress when lesson is PUBLISHED", async () => {
    mockLessonRepo.findLessonById.mockResolvedValue({
      id: LESSON_ID,
      status: "PUBLISHED",
    } as never);
    mockProgressRepo.upsertLessonProgress.mockResolvedValue({
      userId: USER_ID,
      lessonId: LESSON_ID,
      status: "IN_PROGRESS",
    } as never);
    const result = await startLesson(USER_ID, LESSON_ID);
    expect(mockProgressRepo.upsertLessonProgress).toHaveBeenCalledWith(USER_ID, LESSON_ID);
    expect(result.status).toBe("IN_PROGRESS");
  });
});

describe("answerStep", () => {
  beforeEach(() => jest.clearAllMocks());

  it("should throw NOT_FOUND if step does not exist", async () => {
    mockStepRepo.findStepWithLesson.mockResolvedValue(null);
    await expect(answerStep(USER_ID, STEP_ID, "ans")).rejects.toMatchObject({
      code: "NOT_FOUND",
      status: 404,
    });
  });

  it("should throw LESSON_NOT_STARTED if progress is missing", async () => {
    mockStepRepo.findStepWithLesson.mockResolvedValue({
      id: STEP_ID,
      lessonId: LESSON_ID,
      correctAnswer: "correct",
    } as never);
    mockProgressRepo.findLessonProgress.mockResolvedValue(null);
    await expect(answerStep(USER_ID, STEP_ID, "ans")).rejects.toMatchObject({
      code: "LESSON_NOT_STARTED",
      status: 409,
    });
  });

  it("should throw LESSON_NOT_STARTED if progress status is COMPLETED", async () => {
    mockStepRepo.findStepWithLesson.mockResolvedValue({
      id: STEP_ID,
      lessonId: LESSON_ID,
      correctAnswer: "correct",
    } as never);
    mockProgressRepo.findLessonProgress.mockResolvedValue({
      status: "COMPLETED",
    } as never);
    await expect(answerStep(USER_ID, STEP_ID, "ans")).rejects.toMatchObject({
      code: "LESSON_NOT_STARTED",
    });
  });

  it("should return isCorrect=false for wrong answer", async () => {
    mockStepRepo.findStepWithLesson.mockResolvedValue({
      id: STEP_ID,
      lessonId: LESSON_ID,
      correctAnswer: "correct",
    } as never);
    mockProgressRepo.findLessonProgress.mockResolvedValue({ status: "IN_PROGRESS" } as never);
    mockProgressRepo.hasCorrectAttempt.mockResolvedValue(false);
    mockProgressRepo.createStepAttempt.mockResolvedValue({} as never);
    mockStepRepo.listStepsByLesson.mockResolvedValue([{ id: STEP_ID }] as never);
    mockProgressRepo.countCorrectSteps.mockResolvedValue(0);

    const result = await answerStep(USER_ID, STEP_ID, "wrong");
    expect(result.isCorrect).toBe(false);
    expect(result.lessonCompleted).toBe(false);
    expect(result.xpEarned).toBe(0);
    expect(result.correctAnswer).toBe("correct");
  });

  it("should return isCorrect=true and lessonCompleted=false when not all steps correct", async () => {
    mockStepRepo.findStepWithLesson.mockResolvedValue({
      id: STEP_ID,
      lessonId: LESSON_ID,
      correctAnswer: "correct",
    } as never);
    mockProgressRepo.findLessonProgress.mockResolvedValue({ status: "IN_PROGRESS" } as never);
    mockProgressRepo.hasCorrectAttempt.mockResolvedValue(false);
    mockProgressRepo.createStepAttempt.mockResolvedValue({} as never);
    mockStepRepo.listStepsByLesson.mockResolvedValue([
      { id: STEP_ID },
      { id: "step-2" },
    ] as never);
    mockProgressRepo.countCorrectSteps.mockResolvedValue(1);

    const result = await answerStep(USER_ID, STEP_ID, "correct");
    expect(result.isCorrect).toBe(true);
    expect(result.lessonCompleted).toBe(false);
  });
});
