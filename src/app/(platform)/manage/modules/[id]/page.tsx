import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import { getModuleWithLessonsForManage } from "@/services/module.service";
import { LessonManager } from "@/components/manage/lesson-manager";
import Link from "next/link";

type Props = { params: Promise<{ id: string }> };

export default async function ManageModulePage({ params }: Props) {
  const session = await auth();
  if (!session?.user) redirect("/login");
  if (session.user.role === "STUDENT") redirect("/dashboard");

  const { id } = await params;

  let mod;
  try {
    mod = await getModuleWithLessonsForManage(session.user.id, session.user.role, id);
  } catch {
    redirect("/manage");
  }

  return (
    <div className="space-y-6">
      <div>
        <div className="flex items-center gap-2 text-sm text-gray-500">
          <Link href="/manage" className="text-indigo-600 hover:underline">
            Matérias
          </Link>
          <span>/</span>
          <Link href={`/manage/subjects/${mod.subject.id}`} className="text-indigo-600 hover:underline">
            {mod.subject.name}
          </Link>
          <span>/</span>
          <span className="text-gray-900 font-medium">{mod.title}</span>
        </div>
        <h1 className="mt-2 text-2xl font-bold text-gray-900">{mod.title}</h1>
        <p className="mt-1 text-sm text-gray-500">
          Clique no nome para renomear. Clique em "Editar Steps" para gerenciar o conteúdo da lição.
        </p>
      </div>

      <LessonManager moduleId={id} initialLessons={mod.lessons} />
    </div>
  );
}
