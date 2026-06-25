import { auth } from "@/lib/auth";
import { NextResponse } from "next/server";
import type { Role } from "@prisma/client";
import type { ZodSchema } from "zod";
import { AppError } from "@/lib/errors";

export type SessionUser = { id: string; role: Role };

export async function requireAuth(): Promise<
  { user: SessionUser; error?: never } | { user?: never; error: NextResponse }
> {
  const session = await auth();
  if (!session?.user) {
    return {
      error: NextResponse.json(
        { error: "Não autenticado", code: "UNAUTHORIZED" },
        { status: 401 },
      ),
    };
  }
  return { user: { id: session.user.id, role: session.user.role } };
}

export function validationErrorResponse(): NextResponse {
  return NextResponse.json(
    { error: "Dados inválidos", code: "VALIDATION_ERROR" },
    { status: 400 },
  );
}

export function parseBody<T>(
  schema: ZodSchema<T>,
  body: unknown,
): { data: T; error?: never } | { data?: never; error: NextResponse } {
  const result = schema.safeParse(body);
  if (!result.success) return { error: validationErrorResponse() };
  return { data: result.data };
}

export function handleServiceError(err: unknown): NextResponse {
  if (err instanceof AppError) {
    return NextResponse.json({ error: err.message, code: err.code }, { status: err.status });
  }
  console.error(err);
  return NextResponse.json(
    { error: "Erro interno do servidor", code: "INTERNAL_ERROR" },
    { status: 500 },
  );
}
