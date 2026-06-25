import { prisma } from "@/lib/prisma";
import { AppError } from "@/lib/errors";
import type { Role } from "@prisma/client";

export async function resolveContentAuthorId(lessonId: string): Promise<string | undefined> {
  const lesson = await prisma.lesson.findUnique({
    where: { id: lessonId },
    select: { module: { select: { subject: { select: { authorId: true } } } } },
  });
  return lesson?.module.subject.authorId;
}

export function assertCanEditContent(
  role: Role,
  userId: string,
  authorId: string | undefined,
): void {
  if (role === "STUDENT") throw new AppError("Sem permissão", "FORBIDDEN", 403);
  if (role !== "ADMIN" && authorId !== userId) {
    throw new AppError("Sem permissão", "FORBIDDEN", 403);
  }
}
