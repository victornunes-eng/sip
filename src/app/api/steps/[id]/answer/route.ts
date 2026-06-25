import { NextResponse } from "next/server";
import { requireAuth, handleServiceError, parseBody } from "@/lib/api-helpers";
import * as progressService from "@/services/progress.service";
import { answerStepSchema } from "@/services/progress.service";

type Params = { params: Promise<{ id: string }> };

export async function POST(request: Request, { params }: Params): Promise<NextResponse> {
  const auth = await requireAuth();
  if (auth.error) return auth.error;

  if (auth.user.role !== "STUDENT") {
    return NextResponse.json({ error: "Apenas alunos podem responder etapas", code: "FORBIDDEN" }, { status: 403 });
  }

  try {
    const { id } = await params;
    const body: unknown = await request.json();
    const parsed = parseBody(answerStepSchema, body);
    if (parsed.error) return parsed.error;
    const result = await progressService.answerStep(auth.user.id, id, parsed.data.givenAnswer);
    return NextResponse.json(result);
  } catch (err) {
    return handleServiceError(err);
  }
}
