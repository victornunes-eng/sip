import { AppError } from "@/lib/errors";

jest.mock("@/repository/lesson.repository");
jest.mock("@/repository/module.repository");
jest.mock("@/repository/subject.repository");
jest.mock("@/lib/content-auth");

import * as lessonRepo from "@/repository/lesson.repository";
import { publishLesson, deleteLesson } from "@/services/lesson.service";
import { assertCanEditContent, resolveContentAuthorId } from "@/lib/content-auth";

const mockLessonRepo = lessonRepo as jest.Mocked<typeof lessonRepo>;
const mockAssertCanEditContent = assertCanEditContent as jest.MockedFunction<typeof assertCanEditContent>;
const mockResolveAuthorId = resolveContentAuthorId as jest.MockedFunction<typeof resolveContentAuthorId>;

const LESSON_ID = "lesson-1";
const USER_ID = "user-1";

describe("publishLesson", () => {
  beforeEach(() => jest.clearAllMocks());

  it("should throw NOT_FOUND if lesson does not exist", async () => {
    mockLessonRepo.findLessonById.mockResolvedValue(null);
    await expect(publishLesson(USER_ID, "TEACHER", LESSON_ID)).rejects.toMatchObject({
      code: "NOT_FOUND",
      status: 404,
    });
  });

  it("should throw NO_STEPS if DRAFT lesson has no steps", async () => {
    mockLessonRepo.findLessonById.mockResolvedValue({ id: LESSON_ID, status: "DRAFT" } as never);
    mockResolveAuthorId.mockResolvedValue(USER_ID);
    mockAssertCanEditContent.mockReturnValue(undefined);
    mockLessonRepo.countLessonSteps.mockResolvedValue(0);

    await expect(publishLesson(USER_ID, "TEACHER", LESSON_ID)).rejects.toMatchObject({
      code: "NO_STEPS",
      status: 422,
    });
  });

  it("should publish DRAFT lesson when it has steps", async () => {
    mockLessonRepo.findLessonById.mockResolvedValue({ id: LESSON_ID, status: "DRAFT" } as never);
    mockResolveAuthorId.mockResolvedValue(USER_ID);
    mockAssertCanEditContent.mockReturnValue(undefined);
    mockLessonRepo.countLessonSteps.mockResolvedValue(3);
    mockLessonRepo.updateLesson.mockResolvedValue({ id: LESSON_ID, status: "PUBLISHED" } as never);

    const result = await publishLesson(USER_ID, "TEACHER", LESSON_ID);
    expect(mockLessonRepo.updateLesson).toHaveBeenCalledWith(LESSON_ID, { status: "PUBLISHED" });
    expect(result.status).toBe("PUBLISHED");
  });

  it("should unpublish PUBLISHED lesson", async () => {
    mockLessonRepo.findLessonById.mockResolvedValue({ id: LESSON_ID, status: "PUBLISHED" } as never);
    mockResolveAuthorId.mockResolvedValue(USER_ID);
    mockAssertCanEditContent.mockReturnValue(undefined);
    mockLessonRepo.updateLesson.mockResolvedValue({ id: LESSON_ID, status: "DRAFT" } as never);

    const result = await publishLesson(USER_ID, "TEACHER", LESSON_ID);
    expect(mockLessonRepo.updateLesson).toHaveBeenCalledWith(LESSON_ID, { status: "DRAFT" });
    expect(result.status).toBe("DRAFT");
  });
});

describe("deleteLesson", () => {
  beforeEach(() => jest.clearAllMocks());

  it("should throw NOT_FOUND if lesson does not exist", async () => {
    mockLessonRepo.findLessonById.mockResolvedValue(null);
    await expect(deleteLesson(USER_ID, "TEACHER", LESSON_ID)).rejects.toMatchObject({
      code: "NOT_FOUND",
    });
  });

  it("should delete lesson and reindex when authorized", async () => {
    const lesson = { id: LESSON_ID, moduleId: "mod-1", position: 2, status: "DRAFT" };
    mockLessonRepo.findLessonById.mockResolvedValue(lesson as never);
    mockResolveAuthorId.mockResolvedValue(USER_ID);
    mockAssertCanEditContent.mockReturnValue(undefined);
    mockLessonRepo.deleteLesson.mockResolvedValue(lesson as never);
    mockLessonRepo.reindexLessonsAfterDelete.mockResolvedValue(undefined);

    await deleteLesson(USER_ID, "TEACHER", LESSON_ID);
    expect(mockLessonRepo.deleteLesson).toHaveBeenCalledWith(LESSON_ID);
    expect(mockLessonRepo.reindexLessonsAfterDelete).toHaveBeenCalledWith("mod-1", 2);
  });

  it("should propagate FORBIDDEN from assertCanEditContent", async () => {
    const lesson = { id: LESSON_ID, moduleId: "mod-1", position: 1, status: "DRAFT" };
    mockLessonRepo.findLessonById.mockResolvedValue(lesson as never);
    mockResolveAuthorId.mockResolvedValue("other-user");
    mockAssertCanEditContent.mockImplementation(() => {
      throw new AppError("Sem permissão", "FORBIDDEN", 403);
    });

    await expect(deleteLesson(USER_ID, "TEACHER", LESSON_ID)).rejects.toMatchObject({
      code: "FORBIDDEN",
      status: 403,
    });
    expect(mockLessonRepo.deleteLesson).not.toHaveBeenCalled();
  });
});
