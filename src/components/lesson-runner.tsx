"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import Link from "next/link";

type StepType = "MULTIPLE_CHOICE" | "TRUE_FALSE" | "FILL_BLANK";

type StepData = {
  id: string;
  position: number;
  type: StepType;
  prompt: string;
  options: string[] | null;
};

type LessonData = { id: string; title: string };
type StepResult = { isCorrect: boolean; correctAnswer: string; lessonCompleted: boolean; xpEarned: number };
type Props = { lesson: LessonData; steps: StepData[]; isStudent: boolean };

const TYPE_LABELS: Record<StepType, string> = {
  MULTIPLE_CHOICE: "Múltipla Escolha",
  TRUE_FALSE: "Verdadeiro ou Falso",
  FILL_BLANK: "Preencha a Lacuna",
};

export default function LessonRunner({ lesson, steps, isStudent }: Props) {
  const [started, setStarted] = useState(false);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answer, setAnswer] = useState("");
  const [result, setResult] = useState<StepResult | null>(null);
  const [totalXp, setTotalXp] = useState(0);
  const [completed, setCompleted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const currentStep = steps[currentIndex];
  const progress = Math.round(((currentIndex + (result ? 1 : 0)) / steps.length) * 100);

  async function handleStart() {
    if (!isStudent) return;
    setLoading(true);
    const res = await fetch(`/api/lessons/${lesson.id}/start`, { method: "POST" });
    setLoading(false);
    if (!res.ok) { const j = (await res.json()) as { error?: string }; setError(j.error ?? "Erro ao iniciar"); return; }
    setStarted(true);
  }

  async function handleSubmit() {
    if (!answer.trim()) return;
    setLoading(true);
    setError("");
    const res = await fetch(`/api/steps/${currentStep.id}/answer`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ givenAnswer: answer }),
    });
    setLoading(false);
    if (!res.ok) { const j = (await res.json()) as { error?: string }; setError(j.error ?? "Erro ao responder"); return; }
    const data = (await res.json()) as StepResult;
    setResult(data);
    if (data.xpEarned > 0) setTotalXp((p) => p + data.xpEarned);
    if (data.lessonCompleted) setCompleted(true);
  }

  function handleNext() { setAnswer(""); setResult(null); setCurrentIndex((i) => i + 1); }

  // Preview for non-students
  if (!isStudent) {
    return (
      <div className="mx-auto max-w-2xl space-y-4">
        <h1 className="text-xl font-bold text-slate-900">{lesson.title}</h1>
        <p className="text-sm text-slate-400">Pré-visualização — {steps.length} etapas</p>
        <div className="space-y-3">
          {steps.map((step) => (
            <div key={step.id} className="rounded-2xl border border-slate-200 bg-white p-4">
              <span className="inline-block rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-500 mb-2">
                {TYPE_LABELS[step.type]}
              </span>
              <p className="font-medium text-slate-900">{step.prompt}</p>
              {step.options && (
                <ul className="mt-2 space-y-1">
                  {step.options.map((opt, i) => (
                    <li key={i} className="text-sm text-slate-500">
                      <span className="font-semibold">{String.fromCharCode(65 + i)}.</span> {opt}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          ))}
        </div>
      </div>
    );
  }

  // Completion screen
  if (completed || !currentStep) {
    return (
      <div className="mx-auto max-w-md">
        <div className="rounded-3xl border border-slate-200 bg-white p-8 text-center shadow-lg">
          <div className="mx-auto mb-4 flex h-20 w-20 items-center justify-center rounded-full bg-gradient-to-br from-emerald-400 to-teal-500 text-4xl shadow-lg">
            🎉
          </div>
          <h2 className="text-2xl font-bold text-slate-900">Lição concluída!</h2>
          <p className="mt-2 text-slate-500">Ótimo trabalho, continue assim!</p>

          {totalXp > 0 && (
            <div className="mt-5 inline-flex items-center gap-2 rounded-2xl bg-indigo-50 border border-indigo-100 px-5 py-3">
              <span className="text-2xl">⚡</span>
              <div className="text-left">
                <p className="text-xl font-bold text-indigo-700">+{totalXp} XP</p>
                <p className="text-xs text-indigo-400">ganhos nesta lição</p>
              </div>
            </div>
          )}

          <div className="mt-6 flex flex-col gap-2">
            <Link href="/subjects">
              <Button variant="primary" size="lg" className="w-full">
                Ver mais matérias
              </Button>
            </Link>
            <Link href="/dashboard">
              <Button variant="ghost" size="md" className="w-full">
                Ir para o painel
              </Button>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // Start screen
  if (!started) {
    return (
      <div className="mx-auto max-w-md">
        <div className="rounded-3xl border border-slate-200 bg-white p-8 text-center shadow-sm">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-indigo-600 text-3xl">
            📖
          </div>
          <h1 className="text-xl font-bold text-slate-900">{lesson.title}</h1>
          <p className="mt-2 text-slate-500">
            {steps.length} {steps.length !== 1 ? "etapas" : "etapa"} · Responda no seu ritmo
          </p>
          {error && <p className="mt-3 text-sm text-red-500">{error}</p>}
          <Button onClick={handleStart} disabled={loading} size="lg" className="mt-6 w-full">
            {loading ? "Iniciando…" : "Iniciar Lição"}
          </Button>
        </div>
      </div>
    );
  }

  const trueFalseOptions = ["Verdadeiro", "Falso"];
  const displayOptions =
    currentStep.type === "TRUE_FALSE"
      ? trueFalseOptions
      : currentStep.type === "MULTIPLE_CHOICE"
        ? (currentStep.options ?? [])
        : null;

  return (
    <div className="mx-auto max-w-xl">
      {/* Top bar */}
      <div className="mb-6 flex items-center gap-4">
        <Link href="/subjects" className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition-colors">
          <svg className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
            <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
          </svg>
        </Link>
        <div className="flex-1">
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-xs font-medium text-slate-400">{lesson.title}</span>
            <span className="text-xs font-semibold text-slate-500">{currentIndex + 1}/{steps.length}</span>
          </div>
          <div className="h-2 w-full rounded-full bg-slate-200 overflow-hidden">
            <div
              className="h-2 rounded-full bg-gradient-to-r from-indigo-500 to-violet-500 transition-all duration-500"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>
      </div>

      {/* Question card */}
      <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm space-y-5">
        <div>
          <span className="inline-block rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-600 mb-3">
            {TYPE_LABELS[currentStep.type]}
          </span>
          <p className="text-lg font-semibold text-slate-900 leading-snug">{currentStep.prompt}</p>
        </div>

        {/* Answer feedback */}
        {result ? (
          <div className={`flex items-start gap-3 rounded-2xl p-4 ${
            result.isCorrect
              ? "bg-emerald-50 border border-emerald-200"
              : "bg-red-50 border border-red-200"
          }`}>
            <span className="text-2xl flex-shrink-0">{result.isCorrect ? "✅" : "❌"}</span>
            <div>
              <p className={`font-bold ${result.isCorrect ? "text-emerald-700" : "text-red-700"}`}>
                {result.isCorrect ? "Correto!" : "Não foi dessa vez"}
              </p>
              {!result.isCorrect && (
                <p className="text-sm text-red-600 mt-0.5">
                  Resposta correta: <strong>{result.correctAnswer}</strong>
                </p>
              )}
            </div>
          </div>
        ) : (
          /* Answer input */
          <div className="space-y-2">
            {displayOptions ? (
              displayOptions.map((opt) => (
                <button
                  key={opt}
                  onClick={() => setAnswer(opt)}
                  className={`w-full rounded-2xl border px-4 py-3 text-left text-sm font-medium transition-all duration-150 ${
                    answer === opt
                      ? "border-indigo-500 bg-indigo-50 text-indigo-700 shadow-sm"
                      : "border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50"
                  }`}
                >
                  {opt}
                </button>
              ))
            ) : (
              <input
                value={answer}
                onChange={(e) => setAnswer(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleSubmit()}
                placeholder="Digite sua resposta…"
                className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 transition-all"
              />
            )}
          </div>
        )}

        {error && <p className="text-sm text-red-500">{error}</p>}
      </div>

      {/* Action button */}
      <div className="mt-4 flex justify-end">
        {result ? (
          currentIndex + 1 < steps.length ? (
            <Button onClick={handleNext} size="lg">
              Próxima →
            </Button>
          ) : (
            <Button
              size="lg"
              onClick={() => result.lessonCompleted ? setCompleted(true) : handleNext()}
              disabled={loading}
            >
              {loading ? "Finalizando…" : "Concluir lição 🎉"}
            </Button>
          )
        ) : (
          <Button onClick={handleSubmit} disabled={!answer || loading} size="lg">
            {loading ? "Enviando…" : "Responder"}
          </Button>
        )}
      </div>
    </div>
  );
}
