import { NextResponse } from "next/server";
import { requireAuth, handleServiceError } from "@/lib/api-helpers";
import * as adminService from "@/services/admin.service";

export async function GET(): Promise<NextResponse> {
  const auth = await requireAuth();
  if (auth.error) return auth.error;

  try {
    const users = await adminService.listUsers(auth.user.role);
    return NextResponse.json(users);
  } catch (err) {
    return handleServiceError(err);
  }
}
