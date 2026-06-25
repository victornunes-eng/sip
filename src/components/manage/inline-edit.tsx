"use client";

import { useState, useRef, useEffect, type KeyboardEvent } from "react";

type Props = {
  value: string;
  onSave: (value: string) => Promise<void>;
  className?: string;
  placeholder?: string;
};

export function InlineEdit({ value, onSave, className = "", placeholder }: Props) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(value);
  const [saving, setSaving] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (editing) inputRef.current?.select();
  }, [editing]);

  async function commit() {
    const trimmed = draft.trim();
    if (!trimmed || trimmed === value) {
      setDraft(value);
      setEditing(false);
      return;
    }
    setSaving(true);
    await onSave(trimmed);
    setSaving(false);
    setEditing(false);
  }

  function handleKey(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Enter") commit();
    if (e.key === "Escape") {
      setDraft(value);
      setEditing(false);
    }
  }

  if (editing) {
    return (
      <input
        ref={inputRef}
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={commit}
        onKeyDown={handleKey}
        disabled={saving}
        placeholder={placeholder}
        className={`rounded border border-indigo-400 bg-white px-2 py-0.5 text-sm font-medium outline-none ring-2 ring-indigo-200 ${className}`}
      />
    );
  }

  return (
    <span
      onClick={() => setEditing(true)}
      title="Clique para editar"
      className={`cursor-text rounded px-1 py-0.5 hover:bg-indigo-50 hover:text-indigo-700 transition-colors ${className}`}
    >
      {value}
    </span>
  );
}
