import { NextResponse } from "next/server";
import { requireAuth, handleServiceError } from "@/lib/api-helpers";
import { updateLessonSchema } from "@/services/lesson.service";
import * as lessonService from "@/services/lesson.service";

type Params = { params: Promise<{ id: string }> };

export async function GET(_req: Request, { params }: Params): Promise<NextResponse> {
  const auth = await requireAuth();
  if (auth.error) return auth.error;

  try {
    const { id } = await params;
    const lesson = await lessonService.getLesson(auth.user.id, auth.user.role, id);
    return NextResponse.json(lesson);
  } catch (err) {
    return handleServiceError(err);
  }
}

export async function PATCH(request: Request, { params }: Params): Promise<NextResponse> {
  const auth = await requireAuth();
  if (auth.error) return auth.error;

  try {
    const { id } = await params;
    const body: unknown = await request.json();
    const parsed = updateLessonSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Dados inválidos", code: "VALIDATION_ERROR" },
        { status: 400 },
      );
    }
    const lesson = await lessonService.updateLesson(auth.user.id, auth.user.role, id, parsed.data);
    return NextResponse.json(lesson);
  } catch (err) {
    return handleServiceError(err);
  }
}

export async function DELETE(_req: Request, { params }: Params): Promise<NextResponse> {
  const auth = await requireAuth();
  if (auth.error) return auth.error;

  try {
    const { id } = await params;
    await lessonService.deleteLesson(auth.user.id, auth.user.role, id);
    return new NextResponse(null, { status: 204 });
  } catch (err) {
    return handleServiceError(err);
  }
}
