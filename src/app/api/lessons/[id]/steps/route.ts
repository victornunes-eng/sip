import { NextResponse } from "next/server";
import { requireAuth, handleServiceError } from "@/lib/api-helpers";
import { createStepSchema } from "@/services/step.service";
import * as stepService from "@/services/step.service";

type Params = { params: Promise<{ id: string }> };

export async function POST(request: Request, { params }: Params): Promise<NextResponse> {
  const auth = await requireAuth();
  if (auth.error) return auth.error;

  try {
    const { id } = await params;
    const body: unknown = await request.json();
    const parsed = createStepSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Dados inválidos", code: "VALIDATION_ERROR" },
        { status: 400 },
      );
    }
    const step = await stepService.createStep(auth.user.id, auth.user.role, id, parsed.data);
    return NextResponse.json(step, { status: 201 });
  } catch (err) {
    return handleServiceError(err);
  }
}
