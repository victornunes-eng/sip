import { NextResponse } from "next/server";
import { requireAuth, handleServiceError, parseBody } from "@/lib/api-helpers";
import { updateRoleSchema } from "@/services/admin.service";
import * as adminService from "@/services/admin.service";

type Params = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, { params }: Params): Promise<NextResponse> {
  const auth = await requireAuth();
  if (auth.error) return auth.error;

  try {
    const { id } = await params;
    const body: unknown = await request.json();
    const parsed = parseBody(updateRoleSchema, body);
    if (parsed.error) return parsed.error;
    const user = await adminService.updateUserRole(auth.user.role, id, parsed.data);
    return NextResponse.json(user);
  } catch (err) {
    return handleServiceError(err);
  }
}
