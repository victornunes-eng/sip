import { NextResponse } from "next/server";
import { registerSchema } from "@/services/auth.service";
import * as authService from "@/services/auth.service";

export async function POST(request: Request): Promise<NextResponse> {
  try {
    const body: unknown = await request.json();
    const parsed = registerSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Dados inválidos", code: "VALIDATION_ERROR" },
        { status: 400 },
      );
    }

    const user = await authService.register(parsed.data);
    return NextResponse.json(user, { status: 201 });
  } catch (err) {
    if (err instanceof authService.AuthServiceError) {
      return NextResponse.json(
        { error: err.message, code: err.code },
        { status: err.status },
      );
    }
    console.error(err);
    return NextResponse.json(
      { error: "Erro interno do servidor", code: "INTERNAL_ERROR" },
      { status: 500 },
    );
  }
}
