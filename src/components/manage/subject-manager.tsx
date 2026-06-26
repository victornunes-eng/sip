"use client";

import { useState } from "react";
import Link from "next/link";
import { InlineEdit } from "@/components/manage/inline-edit";
import { InlineCreateForm } from "@/components/manage/inline-create-form";
import type { Subject } from "@prisma/client";

type Props = { initialSubjects: Subject[] };

export function SubjectManager({ initialSubjects }: Props) {
  const [subjects, setSubjects] = useState(initialSubjects);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  async function createSubject(name: string) {
    const res = await fetch("/api/subjects", {
      method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name }),
    });
    if (!res.ok) { const j = (await res.json()) as { error: string }; throw new Error(j.error); }
    const created = (await res.json()) as Subject;
    setSubjects((prev) => [...prev, created]);
  }

  async function renameSubject(id: string, name: string) {
    const res = await fetch(`/api/subjects/${id}`, {
      method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name }),
    });
    if (!res.ok) return;
    const updated = (await res.json()) as Subject;
    setSubjects((prev) => prev.map((s) => (s.id === id ? updated : s)));
  }

  async function toggleStatus(subject: Subject) {
    const newStatus = subject.status === "PUBLISHED" ? "DRAFT" : "PUBLISHED";
    const res = await fetch(`/api/subjects/${subject.id}`, {
      method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ status: newStatus }),
    });
    if (res.ok) setSubjects((prev) => prev.map((s) => (s.id === subject.id ? { ...s, status: newStatus } : s)));
  }

  async function deleteSubject(id: string) {
    setDeletingId(id);
    await fetch(`/api/subjects/${id}`, { method: "DELETE" });
    setSubjects((prev) => prev.filter((s) => s.id !== id));
    setDeletingId(null);
    setConfirmDeleteId(null);
  }

  return (
    <div className="space-y-2">
      {subjects.length === 0 && (
        <div className="flex flex-col items-center gap-2 rounded-2xl border-2 border-dashed border-slate-200 py-10 text-center">
          <span className="text-3xl">📚</span>
          <p className="text-sm text-slate-400">Nenhuma matéria ainda. Crie a primeira abaixo.</p>
        </div>
      )}

      {subjects.map((subject) => (
        <div key={subject.id} className="group flex items-center gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3 shadow-sm hover:border-indigo-200 hover:shadow-md transition-all">
          <div className="flex-1 min-w-0">
            <InlineEdit
              value={subject.name}
              onSave={(name) => renameSubject(subject.id, name)}
              className="text-sm font-semibold text-slate-900"
            />
          </div>
          <button onClick={() => toggleStatus(subject)}
            className={`rounded-full px-2.5 py-1 text-xs font-semibold transition-colors flex-shrink-0 ${
              subject.status === "PUBLISHED" ? "bg-emerald-100 text-emerald-700 hover:bg-emerald-200" : "bg-amber-100 text-amber-700 hover:bg-amber-200"
            }`}>
            {subject.status === "PUBLISHED" ? "✓ Publicado" : "◯ Rascunho"}
          </button>
          <Link href={`/manage/subjects/${subject.id}`}
            className="rounded-xl bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-600 hover:bg-indigo-100 transition-colors flex-shrink-0">
            Módulos →
          </Link>
          {confirmDeleteId === subject.id ? (
            <div className="flex gap-1 flex-shrink-0">
              <button
                onClick={() => deleteSubject(subject.id)}
                disabled={deletingId === subject.id}
                className="rounded-xl bg-red-500 px-2 py-1 text-xs font-semibold text-white hover:bg-red-600 transition-colors"
              >
                {deletingId === subject.id ? "…" : "Confirmar"}
              </button>
              <button
                onClick={() => setConfirmDeleteId(null)}
                className="rounded-xl bg-slate-100 px-2 py-1 text-xs font-semibold text-slate-600 hover:bg-slate-200 transition-colors"
              >
                Cancelar
              </button>
            </div>
          ) : (
            <button onClick={() => setConfirmDeleteId(subject.id)} disabled={deletingId === subject.id}
              className="hidden group-hover:flex h-8 w-8 items-center justify-center rounded-xl text-slate-300 hover:bg-red-50 hover:text-red-500 transition-colors flex-shrink-0">
              <svg className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
                <path fillRule="evenodd" d="M9 2a1 1 0 00-.894.553L7.382 4H4a1 1 0 000 2v10a2 2 0 002 2h8a2 2 0 002-2V6a1 1 0 100-2h-3.382l-.724-1.447A1 1 0 0011 2H9zM7 8a1 1 0 012 0v6a1 1 0 11-2 0V8zm5-1a1 1 0 00-1 1v6a1 1 0 102 0V8a1 1 0 00-1-1z" clipRule="evenodd" />
              </svg>
            </button>
          )}
        </div>
      ))}

      <InlineCreateForm placeholder="Nome da matéria…" submitLabel="Nova matéria" onSubmit={createSubject} />
    </div>
  );
}
