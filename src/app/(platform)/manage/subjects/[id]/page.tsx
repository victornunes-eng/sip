import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import { getSubjectWithModulesForManage } from "@/services/subject.service";
import { ModuleManager } from "@/components/manage/module-manager";
import Link from "next/link";

type Props = { params: Promise<{ id: string }> };

export default async function ManageSubjectPage({ params }: Props) {
  const session = await auth();
  if (!session?.user) redirect("/login");
  if (session.user.role === "STUDENT") redirect("/dashboard");

  const { id } = await params;

  let subject;
  try {
    subject = await getSubjectWithModulesForManage(session.user.id, session.user.role, id);
  } catch {
    redirect("/manage");
  }

  return (
    <div className="space-y-6">
      <div>
        <Link href="/manage" className="text-sm text-indigo-600 hover:underline">
          ← Matérias
        </Link>
        <h1 className="mt-2 text-2xl font-bold text-gray-900">{subject.name}</h1>
        <p className="mt-1 text-sm text-gray-500">
          Clique no nome para renomear. Clique no badge para publicar/despublicar.
        </p>
      </div>

      <ModuleManager subjectId={id} initialModules={subject.modules} />
    </div>
  );
}
