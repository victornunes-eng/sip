import { auth } from "@/lib/auth";
import { NextResponse } from "next/server";
import type { Role } from "@prisma/client";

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

export function handleServiceError(err: unknown): NextResponse {
  if (
    err instanceof Error &&
    "code" in err &&
    "status" in err &&
    typeof (err as { status: unknown }).status === "number"
  ) {
    const { message, status } = err as { message: string; status: number; code: string };
    const code = (err as { code: string }).code;
    return NextResponse.json({ error: message, code }, { status });
  }
  console.error(err);
  return NextResponse.json(
    { error: "Erro interno do servidor", code: "INTERNAL_ERROR" },
    { status: 500 },
  );
}
