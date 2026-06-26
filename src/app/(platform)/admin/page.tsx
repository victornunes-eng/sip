import { requireSession } from "@/lib/auth";
import { redirect } from "next/navigation";
import AdminUsersTable from "@/components/admin-users-table";
import * as adminService from "@/services/admin.service";

export default async function AdminPage() {
  const user = await requireSession();
  if (user.role !== "ADMIN") redirect("/dashboard");

  const users = await adminService.listUsers(user.role);

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-gray-900">Administração — Usuários</h1>
      <AdminUsersTable users={users} />
    </div>
  );
}
