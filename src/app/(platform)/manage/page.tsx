import { requireSession } from "@/lib/auth";
import { redirect } from "next/navigation";
import { listManageableSubjects } from "@/services/subject.service";
import { SubjectManager } from "@/components/manage/subject-manager";

export default async function ManagePage() {
  const sessionUser = await requireSession();
  if (sessionUser.role === "STUDENT") redirect("/dashboard");

  const subjects = await listManageableSubjects(sessionUser.id, sessionUser.role);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Gerenciar Conteúdo</h1>
          <p className="mt-1 text-sm text-gray-500">
            Clique no nome para renomear. Clique no badge para publicar/despublicar.
          </p>
        </div>
      </div>
      <SubjectManager initialSubjects={subjects} />
    </div>
  );
}
