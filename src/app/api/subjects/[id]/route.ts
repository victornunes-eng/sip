import { NextResponse } from "next/server";
import { requireAuth, handleServiceError } from "@/lib/api-helpers";
import { updateSubjectSchema } from "@/services/subject.service";
import * as subjectService from "@/services/subject.service";

type Params = { params: Promise<{ id: string }> };

export async function GET(_req: Request, { params }: Params): Promise<NextResponse> {
  const auth = await requireAuth();
  if (auth.error) return auth.error;

  try {
    const { id } = await params;
    const subject = await subjectService.getSubject(auth.user.id, auth.user.role, id);
    return NextResponse.json(subject);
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
    const parsed = updateSubjectSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Dados inválidos", code: "VALIDATION_ERROR" },
        { status: 400 },
      );
    }

    const subject = await subjectService.updateSubject(
      auth.user.id,
      auth.user.role,
      id,
      parsed.data,
    );
    return NextResponse.json(subject);
  } catch (err) {
    return handleServiceError(err);
  }
}

export async function DELETE(_req: Request, { params }: Params): Promise<NextResponse> {
  const auth = await requireAuth();
  if (auth.error) return auth.error;

  try {
    const { id } = await params;
    await subjectService.deleteSubject(auth.user.id, auth.user.role, id);
    return new NextResponse(null, { status: 204 });
  } catch (err) {
    return handleServiceError(err);
  }
}
