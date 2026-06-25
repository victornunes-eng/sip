import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { SubjectManager } from "@/components/manage/subject-manager";

export default async function ManagePage() {
  const session = await auth();
  if (!session?.user) redirect("/login");
  if (session.user.role === "STUDENT") redirect("/dashboard");

  const subjects = await prisma.subject.findMany({
    where:
      session.user.role === "ADMIN"
        ? {}
        : { authorId: session.user.id },
    orderBy: { createdAt: "asc" },
  });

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
