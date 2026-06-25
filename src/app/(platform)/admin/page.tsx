import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import AdminUsersTable from "@/components/admin-users-table";
import { prisma } from "@/lib/prisma";

export default async function AdminPage() {
  const session = await auth();
  if (!session?.user) redirect("/login");
  if (session.user.role !== "ADMIN") redirect("/dashboard");

  const users = await prisma.user.findMany({
    select: { id: true, name: true, email: true, role: true, xp: true, streak: true, active: true },
    orderBy: { createdAt: "asc" },
  });

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-gray-900">Administração — Usuários</h1>
      <AdminUsersTable users={users} />
    </div>
  );
}
