import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import { getLessonWithStepsAndModuleForManage } from "@/services/lesson.service";
import { StepEditor } from "@/components/manage/step-editor";
import Link from "next/link";

type Props = { params: Promise<{ id: string }> };

export default async function ManageLessonPage({ params }: Props) {
  const session = await auth();
  if (!session?.user) redirect("/login");
  if (session.user.role === "STUDENT") redirect("/dashboard");

  const { id } = await params;

  let lesson;
  try {
    lesson = await getLessonWithStepsAndModuleForManage(session.user.id, session.user.role, id);
  } catch {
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

      <StepEditor lesson={lessonData} initialSteps={steps} />
    </div>
  );
}
