import { prisma } from "@/lib/prisma";

type PositionableModel = "module" | "lesson" | "step";
type ParentField = "subjectId" | "moduleId" | "lessonId";

type ModelDelegate = {
  findFirst: (args: {
    where: Record<string, unknown>;
    orderBy: { position: "desc" };
    select: { position: true };
  }) => Promise<{ position: number } | null>;
  updateMany: (args: {
    where: Record<string, unknown>;
    data: { position: { decrement: number } };
  }) => Promise<unknown>;
};

function delegate(model: PositionableModel): ModelDelegate {
  return prisma[model] as unknown as ModelDelegate;
}

export async function getNextPosition(
  model: PositionableModel,
  parentField: ParentField,
  parentId: string,
): Promise<number> {
  const last = await delegate(model).findFirst({
    where: { [parentField]: parentId },
    orderBy: { position: "desc" },
    select: { position: true },
  });
  return (last?.position ?? 0) + 1;
}

export async function reindexAfterDelete(
  model: PositionableModel,
  parentField: ParentField,
  parentId: string,
  deletedPosition: number,
): Promise<void> {
  await delegate(model).updateMany({
    where: { [parentField]: parentId, position: { gt: deletedPosition } },
    data: { position: { decrement: 1 } },
  });
}
