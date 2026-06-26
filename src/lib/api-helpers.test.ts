import { NextResponse } from "next/server";
import { z } from "zod";

jest.mock("@/lib/auth", () => ({ auth: jest.fn() }));

import { parseBody, validationErrorResponse, handleServiceError } from "@/lib/api-helpers";
import { AppError } from "@/lib/errors";

describe("validationErrorResponse", () => {
  it("should return 400 with VALIDATION_ERROR code", async () => {
    const res = validationErrorResponse();
    expect(res.status).toBe(400);
    const body = (await res.json()) as { error: string; code: string };
    expect(body.code).toBe("VALIDATION_ERROR");
    expect(body.error).toBe("Dados inválidos");
  });
});

describe("parseBody", () => {
  const schema = z.object({ name: z.string().min(1) });

  it("should return data when body is valid", () => {
    const result = parseBody(schema, { name: "Matéria" });
    expect(result.error).toBeUndefined();
    expect(result.data).toEqual({ name: "Matéria" });
  });

  it("should return error response when body is invalid", () => {
    const result = parseBody(schema, { name: "" });
    expect(result.data).toBeUndefined();
    expect(result.error).toBeInstanceOf(NextResponse);
    expect(result.error?.status).toBe(400);
  });

  it("should return error response when body is missing required field", () => {
    const result = parseBody(schema, {});
    expect(result.data).toBeUndefined();
    expect(result.error).toBeInstanceOf(NextResponse);
  });
});

describe("handleServiceError", () => {
  it("should return AppError status and code when err is AppError", async () => {
    const err = new AppError("Não encontrado", "NOT_FOUND", 404);
    const res = handleServiceError(err);
    expect(res.status).toBe(404);
    const body = (await res.json()) as { error: string; code: string };
    expect(body.code).toBe("NOT_FOUND");
    expect(body.error).toBe("Não encontrado");
  });

  it("should return 500 INTERNAL_ERROR for generic errors", async () => {
    const err = new Error("Something went wrong");
    const res = handleServiceError(err);
    expect(res.status).toBe(500);
    const body = (await res.json()) as { code: string };
    expect(body.code).toBe("INTERNAL_ERROR");
  });

  it("should return 500 for non-Error unknowns", async () => {
    const res = handleServiceError("not an error");
    expect(res.status).toBe(500);
  });
});
