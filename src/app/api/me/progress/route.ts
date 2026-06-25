import { NextResponse } from "next/server";
import { requireAuth, handleServiceError } from "@/lib/api-helpers";
import * as progressService from "@/services/progress.service";

export async function GET(): Promise<NextResponse> {
  const auth = await requireAuth();
  if (auth.error) return auth.error;

  try {
    const progress = await progressService.getStudentProgress(auth.user.id);
    return NextResponse.json(progress);
  } catch (err) {
    return handleServiceError(err);
  }
}
