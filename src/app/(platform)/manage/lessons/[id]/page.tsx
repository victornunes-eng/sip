import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { StepEditor } from "@/components/manage/step-editor";
import Link from "next/link";

type Props = { params: Promise<{ id: string }> };

export default async function ManageLessonPage({ params }: Props) {
  const session = await auth();
  if (!session?.user) redirect("/login");
  if (session.user.role === "STUDENT") redirect("/dashboard");

  const { id } = await params;

  const lesson = await prisma.lesson.findUnique({
    where: { id },
    include: {
      steps: { orderBy: { position: "asc" } },
      module: {
        include: {
          subject: { select: { id: true, name: true, authorId: true } },
        },
      },
    },
  });

  if (!lesson) redirect("/manage");
  if (session.user.role === "TEACHER" && lesson.module.subject.authorId !== session.user.id) {
    redirect("/manage");
  }

  const { module: mod, steps, ...lessonData } = lesson;

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2 text-sm text-gray-500">
        <Link href="/manage" className="text-indigo-600 hover:underline">
          Matérias
        </Link>
        <span>/</span>
        <Link href={`/manage/subjects/${mod.subject.id}`} className="text-indigo-600 hover:underline">
          {mod.subject.name}
        </Link>
        <span>/</span>
        <Link href={`/manage/modules/${mod.id}`} className="text-indigo-600 hover:underline">
          {mod.title}
        </Link>
        <span>/</span>
        <span className="font-medium text-gray-900">{lessonData.title}</span>
      </div>

      <StepEditor
        lesson={lessonData}
        initialSteps={steps}
        backHref={`/manage/modules/${mod.id}`}
      />
    </div>
  );
}
