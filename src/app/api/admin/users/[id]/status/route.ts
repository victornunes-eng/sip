import { NextResponse } from "next/server";
import { requireAuth, handleServiceError } from "@/lib/api-helpers";
import { updateStatusSchema } from "@/services/admin.service";
import * as adminService from "@/services/admin.service";

type Params = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, { params }: Params): Promise<NextResponse> {
  const auth = await requireAuth();
  if (auth.error) return auth.error;

  try {
    const { id } = await params;
    const body: unknown = await request.json();
    const parsed = updateStatusSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Dados inválidos", code: "VALIDATION_ERROR" },
        { status: 400 },
      );
    }
    const user = await adminService.updateUserStatus(auth.user.role, id, parsed.data);
    return NextResponse.json(user);
  } catch (err) {
    return handleServiceError(err);
  }
}
