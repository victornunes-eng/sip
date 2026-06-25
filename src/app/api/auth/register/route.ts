import { NextResponse } from "next/server";
import { registerSchema } from "@/services/auth.service";
import * as authService from "@/services/auth.service";
import { handleServiceError, parseBody } from "@/lib/api-helpers";

export async function POST(request: Request): Promise<NextResponse> {
  try {
    const body: unknown = await request.json();
    const parsed = parseBody(registerSchema, body);
    if (parsed.error) return parsed.error;

    const user = await authService.register(parsed.data);
    return NextResponse.json(user, { status: 201 });
  } catch (err) {
    return handleServiceError(err);
  }
}
