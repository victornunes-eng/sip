import { NextResponse } from "next/server";
import { requireAuth, handleServiceError } from "@/lib/api-helpers";
import { updateStepSchema } from "@/services/step.service";
import * as stepService from "@/services/step.service";

type Params = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, { params }: Params): Promise<NextResponse> {
  const auth = await requireAuth();
  if (auth.error) return auth.error;

  try {
    const { id } = await params;
    const body: unknown = await request.json();
    const parsed = updateStepSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Dados inválidos", code: "VALIDATION_ERROR" },
        { status: 400 },
      );
    }
    const step = await stepService.updateStep(auth.user.id, auth.user.role, id, parsed.data);
    return NextResponse.json(step);
  } catch (err) {
    return handleServiceError(err);
  }
}

export async function DELETE(_req: Request, { params }: Params): Promise<NextResponse> {
  const auth = await requireAuth();
  if (auth.error) return auth.error;

  try {
    const { id } = await params;
    await stepService.deleteStep(auth.user.id, auth.user.role, id);
    return new NextResponse(null, { status: 204 });
  } catch (err) {
    return handleServiceError(err);
  }
}
