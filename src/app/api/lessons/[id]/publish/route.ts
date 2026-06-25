import { NextResponse } from "next/server";
import { requireAuth, handleServiceError } from "@/lib/api-helpers";
import * as lessonService from "@/services/lesson.service";

type Params = { params: Promise<{ id: string }> };

export async function PATCH(_req: Request, { params }: Params): Promise<NextResponse> {
  const auth = await requireAuth();
  if (auth.error) return auth.error;

  try {
    const { id } = await params;
    const lesson = await lessonService.publishLesson(auth.user.id, auth.user.role, id);
    return NextResponse.json(lesson);
  } catch (err) {
    return handleServiceError(err);
  }
}
