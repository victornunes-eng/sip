import { NextResponse } from "next/server";
import { requireAuth, handleServiceError } from "@/lib/api-helpers";
import { createModuleSchema } from "@/services/module.service";
import * as moduleService from "@/services/module.service";

type Params = { params: Promise<{ id: string }> };

export async function GET(_req: Request, { params }: Params): Promise<NextResponse> {
  const auth = await requireAuth();
  if (auth.error) return auth.error;

  try {
    const { id } = await params;
    const modules = await moduleService.listModules(auth.user.id, auth.user.role, id);
    return NextResponse.json(modules);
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
    const parsed = createModuleSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Dados inválidos", code: "VALIDATION_ERROR" },
        { status: 400 },
      );
    }
    const mod = await moduleService.createModule(auth.user.id, auth.user.role, id, parsed.data);
    return NextResponse.json(mod, { status: 201 });
  } catch (err) {
    return handleServiceError(err);
  }
}
