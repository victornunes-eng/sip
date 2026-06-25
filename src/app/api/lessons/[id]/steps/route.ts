import { NextResponse } from "next/server";
import { requireAuth, handleServiceError, parseBody } from "@/lib/api-helpers";
import { createStepSchema } from "@/services/step.service";
import * as stepService from "@/services/step.service";

type Params = { params: Promise<{ id: string }> };

export async function POST(request: Request, { params }: Params): Promise<NextResponse> {
  const auth = await requireAuth();
  if (auth.error) return auth.error;

  try {
    const { id } = await params;
    const body: unknown = await request.json();
    const parsed = parseBody(createStepSchema, body);
    if (parsed.error) return parsed.error;
    const step = await stepService.createStep(auth.user.id, auth.user.role, id, parsed.data);
    return NextResponse.json(step, { status: 201 });
  } catch (err) {
    return handleServiceError(err);
  }
}
