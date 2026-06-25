"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import type { Role } from "@prisma/client";

type User = { id: string; name: string; email: string; role: Role; xp: number; streak: number; active: boolean };
type Props = { users: User[] };

const ROLE_LABELS: Record<Role, string> = { STUDENT: "Aluno", TEACHER: "Professor", ADMIN: "Admin" };
const ROLE_COLORS: Record<Role, string> = {
  STUDENT: "bg-slate-100 text-slate-600",
  TEACHER: "bg-blue-100 text-blue-700",
  ADMIN: "bg-violet-100 text-violet-700",
};

export default function AdminUsersTable({ users: initialUsers }: Props) {
  const [users, setUsers] = useState(initialUsers);
  const [loadingId, setLoadingId] = useState<string | null>(null);
  const [error, setError] = useState("");

  async function promoteRole(userId: string, newRole: Role) {
    setLoadingId(userId);
    setError("");
    const res = await fetch(`/api/admin/users/${userId}/role`, {
      method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ role: newRole }),
    });
    setLoadingId(null);
    if (!res.ok) { setError(((await res.json()) as { error?: string }).error ?? "Erro ao atualizar papel"); return; }
    const updated = (await res.json()) as User;
    setUsers((prev) => prev.map((u) => (u.id === userId ? { ...u, role: updated.role } : u)));
  }

  async function toggleActive(userId: string, active: boolean) {
    setLoadingId(userId);
    setError("");
    const res = await fetch(`/api/admin/users/${userId}/status`, {
      method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ active }),
    });
    setLoadingId(null);
    if (!res.ok) { setError(((await res.json()) as { error?: string }).error ?? "Erro ao atualizar status"); return; }
    const updated = (await res.json()) as User;
    setUsers((prev) => prev.map((u) => (u.id === userId ? { ...u, active: updated.active } : u)));
  }

  return (
    <div className="space-y-4">
      {error && (
        <div className="flex items-center gap-2 rounded-xl bg-red-50 border border-red-200 px-4 py-3">
          <span className="text-red-500">⚠️</span>
          <p className="text-sm text-red-700">{error}</p>
        </div>
      )}

      <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="min-w-full">
            <thead>
              <tr className="border-b border-slate-100 bg-slate-50">
                {["Usuário", "Papel", "XP", "Sequência", "Status", "Ações"].map((h) => (
                  <th key={h} className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-400">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {users.map((user) => (
                <tr key={user.id} className="hover:bg-slate-50/70 transition-colors">
                  <td className="px-4 py-3.5">
                    <div>
                      <p className="text-sm font-semibold text-slate-900">{user.name}</p>
                      <p className="text-xs text-slate-400">{user.email}</p>
                    </div>
                  </td>
                  <td className="px-4 py-3.5">
                    <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${ROLE_COLORS[user.role]}`}>
                      {ROLE_LABELS[user.role]}
                    </span>
                  </td>
                  <td className="px-4 py-3.5">
                    <div className="flex items-center gap-1.5">
                      <span className="text-sm">⚡</span>
                      <span className="text-sm font-semibold text-slate-700">{user.xp}</span>
                    </div>
                  </td>
                  <td className="px-4 py-3.5">
                    <div className="flex items-center gap-1.5">
                      <span className="text-sm">🔥</span>
                      <span className="text-sm font-semibold text-slate-700">{user.streak}</span>
                    </div>
                  </td>
                  <td className="px-4 py-3.5">
                    <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold ${
                      user.active ? "bg-emerald-100 text-emerald-700" : "bg-red-100 text-red-600"
                    }`}>
                      <span className={`h-1.5 w-1.5 rounded-full ${user.active ? "bg-emerald-500" : "bg-red-400"}`} />
                      {user.active ? "Ativo" : "Inativo"}
                    </span>
                  </td>
                  <td className="px-4 py-3.5">
                    <div className="flex items-center gap-1.5">
                      {user.role === "STUDENT" && (
                        <Button variant="secondary" size="sm" disabled={loadingId === user.id}
                          onClick={() => promoteRole(user.id, "TEACHER")}>
                          → Professor
                        </Button>
                      )}
                      {user.role === "TEACHER" && (
                        <Button variant="secondary" size="sm" disabled={loadingId === user.id}
                          onClick={() => promoteRole(user.id, "ADMIN")}>
                          → Admin
                        </Button>
                      )}
                      <Button
                        variant={user.active ? "danger" : "secondary"} size="sm"
                        disabled={loadingId === user.id}
                        onClick={() => toggleActive(user.id, !user.active)}>
                        {user.active ? "Desativar" : "Ativar"}
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <p className="text-xs text-slate-400">{users.length} usuário{users.length !== 1 ? "s" : ""} no total</p>
    </div>
  );
}
