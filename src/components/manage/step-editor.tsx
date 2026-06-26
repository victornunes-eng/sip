"use client";

import { useState } from "react";
import { StepForm } from "@/components/manage/step-form";
import { Button } from "@/components/ui/button";
import type { Step, Lesson } from "@prisma/client";

const TYPE_ICONS: Record<string, string> = { MULTIPLE_CHOICE: "⊙", TRUE_FALSE: "✓✗", FILL_BLANK: "___" };
const TYPE_LABELS: Record<string, string> = { MULTIPLE_CHOICE: "Múltipla Escolha", TRUE_FALSE: "V/F", FILL_BLANK: "Lacuna" };

type Props = { lesson: Lesson; initialSteps: Step[] };

export function StepEditor({ lesson, initialSteps }: Props) {
  const [steps, setSteps] = useState(initialSteps);
  const [lessonStatus, setLessonStatus] = useState(lesson.status);
  const [showForm, setShowForm] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deleteError, setDeleteError] = useState("");
  const [publishing, setPublishing] = useState(false);
  const [publishError, setPublishError] = useState("");

  async function deleteStep(id: string) {
    setDeletingId(id);
    setDeleteError("");
    const res = await fetch(`/api/steps/${id}`, { method: "DELETE" });
    setDeletingId(null);
    setConfirmDeleteId(null);
    if (res.ok) {
      setSteps((prev) => prev.filter((s) => s.id !== id));
    } else {
      const j = (await res.json()) as { error: string };
      setDeleteError(j.error);
    }
  }

  async function togglePublish() {
    setPublishing(true);
    setPublishError("");
    const res = await fetch(`/api/lessons/${lesson.id}/publish`, { method: "PATCH" });
    setPublishing(false);
    if (!res.ok) { const j = (await res.json()) as { error: string }; setPublishError(j.error); return; }
    const updated = (await res.json()) as Lesson;
    setLessonStatus(updated.status);
  }

  const isPublished = lessonStatus === "PUBLISHED";

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900">{lesson.title}</h1>
          <p className="text-sm text-slate-400 mt-0.5">{steps.length} step{steps.length !== 1 ? "s" : ""}</p>
        </div>
        <div className="flex flex-col items-end gap-1.5">
          <Button
            onClick={togglePublish}
            disabled={publishing}
            variant={isPublished ? "secondary" : "primary"}
            size="sm"
          >
            {publishing ? "…" : isPublished ? "⏸ Despublicar" : "🚀 Publicar lição"}
          </Button>
          <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
            isPublished ? "bg-emerald-100 text-emerald-700" : "bg-amber-100 text-amber-700"
          }`}>
            {isPublished ? "Publicada" : "Rascunho"}
          </span>
          {publishError && <p className="text-xs text-red-500 max-w-xs text-right">{publishError}</p>}
        </div>
      </div>

      {deleteError && (
        <div className="flex items-center gap-3 rounded-2xl bg-red-50 border border-red-200 px-4 py-3">
          <span className="text-red-500">⚠️</span>
          <p className="text-sm text-red-700">{deleteError}</p>
          <button onClick={() => setDeleteError("")} className="ml-auto text-red-400 hover:text-red-600 text-xs">✕</button>
        </div>
      )}

      {!isPublished && steps.length === 0 && (
        <div className="flex items-center gap-3 rounded-2xl bg-amber-50 border border-amber-200 px-4 py-3">
          <span className="text-amber-500">⚠️</span>
          <p className="text-sm text-amber-700">Adicione ao menos 1 step para poder publicar.</p>
        </div>
      )}

      {/* Steps list */}
      <div className="space-y-2">
        {steps.map((step, index) => (
          <div key={step.id} className="group flex gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm hover:border-indigo-200 transition-all">
            <div className="flex flex-col items-center gap-1.5 flex-shrink-0">
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-indigo-600 text-sm font-bold text-white">
                {index + 1}
              </span>
              <span className="text-[10px] font-mono text-slate-300">{TYPE_ICONS[step.type]}</span>
            </div>
            <div className="flex-1 min-w-0">
              <span className="inline-block rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-500 mb-1.5">
                {TYPE_LABELS[step.type]}
              </span>
              <p className="text-sm font-medium text-slate-900">{step.prompt}</p>
              {step.options && Array.isArray(step.options) && (
                <ul className="mt-2 space-y-1">
                  {(step.options as string[]).map((opt, i) => (
                    <li key={i} className={`flex items-center gap-2 rounded-lg px-3 py-1 text-xs ${
                      opt === step.correctAnswer ? "bg-emerald-50 text-emerald-700 font-semibold" : "bg-slate-50 text-slate-500"
                    }`}>
                      <span className="font-bold">{String.fromCharCode(65 + i)}.</span> {opt}
                      {opt === step.correctAnswer && <span className="ml-auto text-emerald-500 font-bold">✓</span>}
                    </li>
                  ))}
                </ul>
              )}
              {!step.options && (
                <span className="mt-1.5 inline-block rounded-lg bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
                  ✓ {step.correctAnswer}
                </span>
              )}
            </div>
            {confirmDeleteId === step.id ? (
              <div className="flex gap-1 flex-shrink-0">
                <button
                  onClick={() => deleteStep(step.id)}
                  disabled={deletingId === step.id}
                  className="rounded-xl bg-red-500 px-2 py-1 text-xs font-semibold text-white hover:bg-red-600 transition-colors"
                >
                  {deletingId === step.id ? "…" : "Confirmar"}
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
                onClick={() => setConfirmDeleteId(step.id)}
                className="hidden group-hover:flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-xl text-slate-300 hover:bg-red-50 hover:text-red-500 transition-colors"
              >
                <svg className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
                  <path fillRule="evenodd" d="M9 2a1 1 0 00-.894.553L7.382 4H4a1 1 0 000 2v10a2 2 0 002 2h8a2 2 0 002-2V6a1 1 0 100-2h-3.382l-.724-1.447A1 1 0 0011 2H9zM7 8a1 1 0 012 0v6a1 1 0 11-2 0V8zm5-1a1 1 0 00-1 1v6a1 1 0 102 0V8a1 1 0 00-1-1z" clipRule="evenodd" />
                </svg>
              </button>
            )}
          </div>
        ))}

        {showForm ? (
          <StepForm
            lessonId={lesson.id}
            onCreated={(step) => { setSteps((prev) => [...prev, step]); setShowForm(false); }}
            onCancel={() => setShowForm(false)}
          />
        ) : (
          <button
            onClick={() => setShowForm(true)}
            className="flex items-center gap-2 rounded-2xl border-2 border-dashed border-slate-200 px-4 py-4 text-sm font-medium text-slate-400 hover:border-indigo-300 hover:text-indigo-600 transition-colors w-full"
          >
            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-slate-100 text-slate-500 group-hover:bg-indigo-100 group-hover:text-indigo-600 text-sm font-bold">+</span>
            Adicionar step
          </button>
        )}
      </div>
    </div>
  );
}
