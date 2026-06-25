import { NextResponse } from "next/server";
import { requireAuth, handleServiceError } from "@/lib/api-helpers";
import * as progressService from "@/services/progress.service";

type Params = { params: Promise<{ id: string }> };

export async function GET(_req: Request, { params }: Params): Promise<NextResponse> {
  const auth = await requireAuth();
  if (auth.error) return auth.error;

  if (auth.user.role === "STUDENT") {
    return NextResponse.json({ error: "Sem permissão", code: "FORBIDDEN" }, { status: 403 });
  }

  try {
    const { id } = await params;
    const analytics = await progressService.getLessonAnalytics(auth.user.id, auth.user.role, id);
    return NextResponse.json(analytics);
  } catch (err) {
    return handleServiceError(err);
  }
}
