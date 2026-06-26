import { AppError } from "@/lib/errors";

describe("AppError", () => {
  it("should set message, code and status", () => {
    const err = new AppError("Sem permissão", "FORBIDDEN", 403);
    expect(err.message).toBe("Sem permissão");
    expect(err.code).toBe("FORBIDDEN");
    expect(err.status).toBe(403);
  });

  it("should be an instance of Error", () => {
    const err = new AppError("Not found", "NOT_FOUND", 404);
    expect(err).toBeInstanceOf(Error);
    expect(err).toBeInstanceOf(AppError);
  });

  it("should have name AppError", () => {
    const err = new AppError("Internal", "INTERNAL_ERROR", 500);
    expect(err.name).toBe("AppError");
  });
});
