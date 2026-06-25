import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import LessonRunner from "@/components/lesson-runner";

type Props = { params: Promise<{ lessonId: string }> };

export default async function LessonPage({ params }: Props) {
  const session = await auth();
  if (!session?.user) redirect("/login");

  const { lessonId } = await params;

  const lesson = await prisma.lesson.findUnique({
    where: {
      id: lessonId,
      ...(session.user.role === "STUDENT" ? { status: "PUBLISHED" } : {}),
    },
    include: { steps: { orderBy: { position: "asc" } } },
  });

  if (!lesson) redirect("/subjects");

  return (
    <LessonRunner
      lesson={{ id: lesson.id, title: lesson.title }}
      steps={lesson.steps.map((s) => ({
        id: s.id,
        position: s.position,
        type: s.type,
        prompt: s.prompt,
        options: s.options as string[] | null,
      }))}
      isStudent={session.user.role === "STUDENT"}
    />
  );
}
