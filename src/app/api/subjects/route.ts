import { NextResponse } from "next/server";
import { requireAuth, handleServiceError, parseBody } from "@/lib/api-helpers";
import { createSubjectSchema } from "@/services/subject.service";
import * as subjectService from "@/services/subject.service";

export async function GET(): Promise<NextResponse> {
  const auth = await requireAuth();
  if (auth.error) return auth.error;

  try {
    const subjects = await subjectService.listSubjects(auth.user.id, auth.user.role);
    return NextResponse.json(subjects);
  } catch (err) {
    return handleServiceError(err);
  }
}

export async function POST(request: Request): Promise<NextResponse> {
  const auth = await requireAuth();
  if (auth.error) return auth.error;

  try {
    const body: unknown = await request.json();
    const parsed = parseBody(createSubjectSchema, body);
    if (parsed.error) return parsed.error;

    const subject = await subjectService.createSubject(
      auth.user.id,
      auth.user.role,
      parsed.data,
    );
    return NextResponse.json(subject, { status: 201 });
  } catch (err) {
    return handleServiceError(err);
  }
}
