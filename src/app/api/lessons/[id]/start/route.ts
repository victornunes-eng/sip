import { NextResponse } from "next/server";
import { requireAuth, handleServiceError } from "@/lib/api-helpers";
import * as progressService from "@/services/progress.service";

type Params = { params: Promise<{ id: string }> };

export async function POST(_req: Request, { params }: Params): Promise<NextResponse> {
  const auth = await requireAuth();
  if (auth.error) return auth.error;

  if (auth.user.role !== "STUDENT") {
    return NextResponse.json({ error: "Apenas alunos podem iniciar lições", code: "FORBIDDEN" }, { status: 403 });
  }

  try {
    const { id } = await params;
    const progress = await progressService.startLesson(auth.user.id, id);
    return NextResponse.json(progress, { status: 201 });
  } catch (err) {
    return handleServiceError(err);
  }
}
