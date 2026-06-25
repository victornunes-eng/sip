"use client";

import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";

type Props = {
  placeholder: string;
  submitLabel: string;
  onSubmit: (value: string) => Promise<void>;
  extraField?: {
    placeholder: string;
    value: string;
    onChange: (v: string) => void;
  };
};

export function InlineCreateForm({ placeholder, submitLabel, onSubmit, extraField }: Props) {
  const [open, setOpen] = useState(false);
  const [value, setValue] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!value.trim()) return;
    setLoading(true);
    setError("");
    try {
      await onSubmit(value.trim());
      setValue("");
      setOpen(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro ao criar");
    } finally {
      setLoading(false);
    }
  }

  if (!open) {
    return (
      <button
        onClick={() => setOpen(true)}
        className="flex items-center gap-2 rounded-lg border-2 border-dashed border-gray-200 px-4 py-3 text-sm font-medium text-gray-400 hover:border-indigo-300 hover:text-indigo-600 transition-colors w-full"
      >
        <span className="text-lg leading-none">+</span>
        {submitLabel}
      </button>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="flex flex-col gap-2 rounded-lg border border-indigo-200 bg-indigo-50/50 p-3"
    >
      <input
        autoFocus
        value={value}
        onChange={(e) => setValue(e.target.value)}
        placeholder={placeholder}
        className="rounded-md border border-gray-300 bg-white px-3 py-2 text-sm shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
      />
      {extraField && (
        <input
          value={extraField.value}
          onChange={(e) => extraField.onChange(e.target.value)}
          placeholder={extraField.placeholder}
          className="rounded-md border border-gray-300 bg-white px-3 py-2 text-sm shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
        />
      )}
      {error && <p className="text-xs text-red-600">{error}</p>}
      <div className="flex gap-2">
        <Button type="submit" disabled={loading || !value.trim()} className="flex-1 text-sm">
          {loading ? "Salvando…" : "Criar"}
        </Button>
        <Button
          type="button"
          variant="secondary"
          onClick={() => { setOpen(false); setValue(""); setError(""); }}
          className="text-sm"
        >
          Cancelar
        </Button>
      </div>
    </form>
  );
}
