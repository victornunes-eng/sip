"use client";

import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import type { Step, StepType } from "@prisma/client";

type StepFormData = {
  type: StepType;
  prompt: string;
  options: string[];
  correctAnswer: string;
};

type Props = {
  lessonId: string;
  onCreated: (step: Step) => void;
  onCancel: () => void;
};

const TYPE_OPTIONS: { value: StepType; label: string; desc: string; icon: string }[] = [
  { value: "MULTIPLE_CHOICE", label: "Múltipla Escolha", desc: "4+ opções, 1 correta", icon: "⊙" },
  { value: "TRUE_FALSE", label: "Verdadeiro/Falso", desc: "Afirmação V ou F", icon: "✓✗" },
  { value: "FILL_BLANK", label: "Lacuna", desc: "Resposta em texto livre", icon: "___" },
];

export function StepForm({ lessonId, onCreated, onCancel }: Props) {
  const [form, setForm] = useState<StepFormData>({
    type: "MULTIPLE_CHOICE",
    prompt: "",
    options: ["", "", "", ""],
    correctAnswer: "",
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");
    const payload: Record<string, unknown> = {
      type: form.type,
      prompt: form.prompt.trim(),
      correctAnswer: form.correctAnswer.trim(),
    };
    if (form.type === "MULTIPLE_CHOICE") {
      const filtered = form.options.map((o) => o.trim()).filter(Boolean);
      if (filtered.length < 2) { setError("Adicione pelo menos 2 alternativas."); return; }
      if (!filtered.includes(form.correctAnswer.trim())) { setError("A resposta correta precisa ser igual a uma das alternativas."); return; }
      payload.options = filtered;
    }
    if (form.type === "TRUE_FALSE" && !["Verdadeiro", "Falso"].includes(form.correctAnswer.trim())) {
      setError('Selecione "Verdadeiro" ou "Falso" como resposta correta.');
      return;
    }
    setLoading(true);
    const res = await fetch(`/api/lessons/${lessonId}/steps`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    setLoading(false);
    if (!res.ok) { const j = (await res.json()) as { error: string }; setError(j.error); return; }
    onCreated((await res.json()) as Step);
  }

  function updateOption(index: number, value: string) {
    setForm((f) => { const options = [...f.options]; options[index] = value; return { ...f, options }; });
  }

  return (
    <form onSubmit={handleSubmit} className="rounded-2xl border border-indigo-200 bg-indigo-50/40 p-5 space-y-5">
      <h3 className="font-bold text-slate-900">Novo Step</h3>

      {/* Type selector */}
      <div className="grid grid-cols-3 gap-2">
        {TYPE_OPTIONS.map((t) => (
          <button
            key={t.value}
            type="button"
            onClick={() => setForm((f) => ({ ...f, type: t.value, correctAnswer: "", options: ["", "", "", ""] }))}
            className={`flex flex-col gap-0.5 rounded-xl border p-3 text-left transition-all ${
              form.type === t.value
                ? "border-indigo-500 bg-indigo-100 text-indigo-700 shadow-sm"
                : "border-slate-200 bg-white text-slate-500 hover:border-slate-300"
            }`}
          >
            <span className="text-base">{t.icon}</span>
            <span className="text-xs font-bold leading-tight">{t.label}</span>
            <span className="text-[10px] leading-tight opacity-60">{t.desc}</span>
          </button>
        ))}
      </div>

      {/* Prompt */}
      <div className="flex flex-col gap-1.5">
        <label className="text-xs font-semibold text-slate-600 uppercase tracking-wide">Enunciado</label>
        <textarea
          required
          value={form.prompt}
          onChange={(e) => setForm((f) => ({ ...f, prompt: e.target.value }))}
          placeholder="Digite a pergunta ou frase com lacuna…"
          rows={2}
          className="rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 resize-none transition-all"
        />
      </div>

      {/* MC options */}
      {form.type === "MULTIPLE_CHOICE" && (
        <div className="space-y-2">
          <label className="text-xs font-semibold text-slate-600 uppercase tracking-wide">Alternativas</label>
          {form.options.map((opt, i) => (
            <div key={i} className="flex items-center gap-2">
              <span className="w-6 flex-shrink-0 text-center text-xs font-bold text-slate-400">{String.fromCharCode(65 + i)}</span>
              <input
                value={opt}
                onChange={(e) => updateOption(i, e.target.value)}
                placeholder={`Alternativa ${String.fromCharCode(65 + i)}`}
                className="flex-1 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-400/20 transition-all"
              />
            </div>
          ))}
          <button type="button" onClick={() => setForm((f) => ({ ...f, options: [...f.options, ""] }))}
            className="text-xs text-indigo-600 hover:underline">
            + Adicionar alternativa
          </button>
        </div>
      )}

      {/* V/F selector */}
      {form.type === "TRUE_FALSE" && (
        <div className="space-y-1.5">
          <label className="text-xs font-semibold text-slate-600 uppercase tracking-wide">Resposta correta</label>
          <div className="flex gap-2">
            {["Verdadeiro", "Falso"].map((opt) => (
              <button key={opt} type="button"
                onClick={() => setForm((f) => ({ ...f, correctAnswer: opt }))}
                className={`flex-1 rounded-xl border py-2.5 text-sm font-semibold transition-all ${
                  form.correctAnswer === opt
                    ? "border-indigo-500 bg-indigo-100 text-indigo-700"
                    : "border-slate-200 bg-white text-slate-500 hover:border-slate-300"
                }`}>
                {opt === "Verdadeiro" ? "✓ Verdadeiro" : "✗ Falso"}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Correct answer for MC/blank */}
      {form.type !== "TRUE_FALSE" && (
        <div className="space-y-1.5">
          <label className="text-xs font-semibold text-slate-600 uppercase tracking-wide">
            {form.type === "MULTIPLE_CHOICE" ? "Resposta correta (copie exatamente)" : "Resposta correta"}
          </label>
          <input
            required
            value={form.correctAnswer}
            onChange={(e) => setForm((f) => ({ ...f, correctAnswer: e.target.value }))}
            placeholder={form.type === "MULTIPLE_CHOICE" ? "Ex: Paris" : "Ex: fotossíntese"}
            className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 transition-all"
          />
        </div>
      )}

      {error && (
        <div className="flex items-center gap-2 rounded-xl bg-red-50 border border-red-200 px-3 py-2.5">
          <svg className="h-4 w-4 flex-shrink-0 text-red-500" viewBox="0 0 20 20" fill="currentColor">
            <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
          </svg>
          <p className="text-xs text-red-700">{error}</p>
        </div>
      )}

      <div className="flex gap-2">
        <Button type="submit" disabled={loading} className="flex-1">
          {loading ? "Salvando…" : "Adicionar Step"}
        </Button>
        <Button type="button" variant="secondary" onClick={onCancel}>Cancelar</Button>
      </div>
    </form>
  );
}
