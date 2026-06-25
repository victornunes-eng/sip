import { NextResponse } from "next/server";
import { requireAuth, handleServiceError } from "@/lib/api-helpers";
import { createLessonSchema } from "@/services/lesson.service";
import * as lessonService from "@/services/lesson.service";

type Params = { params: Promise<{ id: string }> };

export async function GET(_req: Request, { params }: Params): Promise<NextResponse> {
  const auth = await requireAuth();
  if (auth.error) return auth.error;

  try {
    const { id } = await params;
    const lessons = await lessonService.listLessons(auth.user.id, auth.user.role, id);
    return NextResponse.json(lessons);
  } catch (err) {
    return handleServiceError(err);
  }
}

export async function POST(request: Request, { params }: Params): Promise<NextResponse> {
  const auth = await requireAuth();
  if (auth.error) return auth.error;

  try {
    const { id } = await params;
    const body: unknown = await request.json();
    const parsed = createLessonSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Dados inválidos", code: "VALIDATION_ERROR" },
        { status: 400 },
      );
    }
    const lesson = await lessonService.createLesson(auth.user.id, auth.user.role, id, parsed.data);
    return NextResponse.json(lesson, { status: 201 });
  } catch (err) {
    return handleServiceError(err);
  }
}
