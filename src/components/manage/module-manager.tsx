"use client";

import { useState } from "react";
import Link from "next/link";
import { InlineEdit } from "@/components/manage/inline-edit";
import { InlineCreateForm } from "@/components/manage/inline-create-form";
import type { Module } from "@prisma/client";

type Props = {
  subjectId: string;
  initialModules: Module[];
};

export function ModuleManager({ subjectId, initialModules }: Props) {
  const [modules, setModules] = useState(initialModules);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  async function createModule(title: string) {
    const res = await fetch(`/api/subjects/${subjectId}/modules`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title }),
    });
    if (!res.ok) {
      const j = (await res.json()) as { error: string };
      throw new Error(j.error);
    }
    const created = (await res.json()) as Module;
    setModules((prev) => [...prev, created]);
  }

  async function renameModule(id: string, title: string) {
    const res = await fetch(`/api/modules/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title }),
    });
    if (!res.ok) return;
    const updated = (await res.json()) as Module;
    setModules((prev) => prev.map((m) => (m.id === id ? updated : m)));
  }

  async function toggleStatus(mod: Module) {
    const newStatus = mod.status === "PUBLISHED" ? "DRAFT" : "PUBLISHED";
    const res = await fetch(`/api/modules/${mod.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: newStatus }),
    });
    if (!res.ok) return;
    const updated = (await res.json()) as Module;
    setModules((prev) => prev.map((m) => (m.id === mod.id ? updated : m)));
  }

  async function deleteModule(id: string) {
    setDeletingId(id);
    await fetch(`/api/modules/${id}`, { method: "DELETE" });
    setModules((prev) => prev.filter((m) => m.id !== id));
    setDeletingId(null);
    setConfirmDeleteId(null);
  }

  return (
    <div className="space-y-3">
      {modules.length === 0 && (
        <p className="text-sm text-gray-400 text-center py-4">
          Nenhum módulo ainda. Crie o primeiro abaixo.
        </p>
      )}

      {modules.map((mod) => (
        <div
          key={mod.id}
          className="group flex items-center gap-3 rounded-xl border border-gray-200 bg-white px-4 py-3 shadow-sm hover:border-indigo-200 hover:shadow-md transition-all"
        >
          <span className="flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-full bg-indigo-100 text-xs font-bold text-indigo-600">
            {mod.position}
          </span>

          <div className="flex-1 min-w-0">
            <InlineEdit
              value={mod.title}
              onSave={(title) => renameModule(mod.id, title)}
              className="text-base font-semibold text-gray-900"
              placeholder="Título do módulo"
            />
          </div>

          <button
            onClick={() => toggleStatus(mod)}
            className={`rounded-full px-2.5 py-1 text-xs font-semibold transition-colors ${
              mod.status === "PUBLISHED"
                ? "bg-green-100 text-green-700 hover:bg-green-200"
                : "bg-amber-100 text-amber-700 hover:bg-amber-200"
            }`}
          >
            {mod.status === "PUBLISHED" ? "Publicado" : "Rascunho"}
          </button>

          <Link
            href={`/manage/modules/${mod.id}`}
            className="rounded-lg bg-indigo-50 px-3 py-1.5 text-xs font-medium text-indigo-600 hover:bg-indigo-100 transition-colors"
          >
            Lições →
          </Link>

          {confirmDeleteId === mod.id ? (
            <div className="flex gap-1 flex-shrink-0">
              <button
                onClick={() => deleteModule(mod.id)}
                disabled={deletingId === mod.id}
                className="rounded-xl bg-red-500 px-2 py-1 text-xs font-semibold text-white hover:bg-red-600 transition-colors"
              >
                {deletingId === mod.id ? "…" : "Confirmar"}
              </button>
              <button
                onClick={() => setConfirmDeleteId(null)}
                className="rounded-xl bg-slate-100 px-2 py-1 text-xs font-semibold text-slate-600 hover:bg-slate-200 transition-colors"
              >
                Cancelar
              </button>
            </div>
          ) : (
            <button
              onClick={() => setConfirmDeleteId(mod.id)}
              className="hidden group-hover:block rounded-lg p-1.5 text-red-400 hover:bg-red-50 hover:text-red-600 transition-colors"
              title="Excluir"
            >
              <svg className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
                <path fillRule="evenodd" d="M9 2a1 1 0 00-.894.553L7.382 4H4a1 1 0 000 2v10a2 2 0 002 2h8a2 2 0 002-2V6a1 1 0 100-2h-3.382l-.724-1.447A1 1 0 0011 2H9zM7 8a1 1 0 012 0v6a1 1 0 11-2 0V8zm5-1a1 1 0 00-1 1v6a1 1 0 102 0V8a1 1 0 00-1-1z" clipRule="evenodd" />
              </svg>
            </button>
          )}
        </div>
      ))}

      <InlineCreateForm
        placeholder="Título do módulo…"
        submitLabel="Novo módulo"
        onSubmit={createModule}
      />
    </div>
  );
}
