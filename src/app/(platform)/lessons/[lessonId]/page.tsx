import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import { getLesson } from "@/services/lesson.service";
import LessonRunner from "@/components/lesson-runner";

type Props = { params: Promise<{ lessonId: string }> };

export default async function LessonPage({ params }: Props) {
  const session = await auth();
  if (!session?.user) redirect("/login");

  const { lessonId } = await params;

  let lesson;
  try {
    lesson = await getLesson(session.user.id, session.user.role, lessonId);
  } catch {
    redirect("/subjects");
  }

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
