import { assertCanEditContent } from "@/lib/content-auth";
import { AppError } from "@/lib/errors";

describe("assertCanEditContent", () => {
  const teacherId = "teacher-1";
  const otherId = "other-teacher";
  const authorId = teacherId;

  it("should not throw when ADMIN edits any content", () => {
    expect(() => assertCanEditContent("ADMIN", "any-id", authorId)).not.toThrow();
    expect(() => assertCanEditContent("ADMIN", "any-id", otherId)).not.toThrow();
    expect(() => assertCanEditContent("ADMIN", "any-id", undefined)).not.toThrow();
  });

  it("should not throw when TEACHER edits own content", () => {
    expect(() => assertCanEditContent("TEACHER", teacherId, authorId)).not.toThrow();
  });

  it("should throw FORBIDDEN when STUDENT tries to edit", () => {
    expect(() => assertCanEditContent("STUDENT", teacherId, authorId)).toThrow(AppError);
    try {
      assertCanEditContent("STUDENT", teacherId, authorId);
    } catch (err) {
      expect(err).toBeInstanceOf(AppError);
      expect((err as AppError).code).toBe("FORBIDDEN");
      expect((err as AppError).status).toBe(403);
    }
  });

  it("should throw FORBIDDEN when TEACHER edits content from another author", () => {
    expect(() => assertCanEditContent("TEACHER", otherId, authorId)).toThrow(AppError);
    try {
      assertCanEditContent("TEACHER", otherId, authorId);
    } catch (err) {
      expect((err as AppError).code).toBe("FORBIDDEN");
      expect((err as AppError).status).toBe(403);
    }
  });

  it("should throw FORBIDDEN when TEACHER and authorId is undefined", () => {
    expect(() => assertCanEditContent("TEACHER", teacherId, undefined)).toThrow(AppError);
  });
});
