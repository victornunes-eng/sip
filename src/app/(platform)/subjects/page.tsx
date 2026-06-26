import { requireSession } from "@/lib/auth";
import Link from "next/link";
import type { Status } from "@prisma/client";
import * as subjectService from "@/services/subject.service";

export const dynamic = "force-dynamic";

const SUBJECT_COLORS = ["bg-indigo-100","bg-violet-100","bg-emerald-100","bg-amber-100","bg-rose-100","bg-cyan-100"];
const SUBJECT_ICONS = ["📐","🔬","🌍","📖","🎨","💡"];

const STATUS_LABELS: Record<Status, string> = { PUBLISHED: "Publicado", DRAFT: "Rascunho" };

export default async function SubjectsPage() {
  const user = await requireSession();
  const { subjects, progressBySubject } = await subjectService.getSubjectsWithProgress(user.id!, user.role);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Matérias</h1>
        <p className="mt-1 text-sm text-slate-500">Escolha uma matéria para começar a aprender</p>
      </div>

      {subjects.length === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-2xl border-2 border-dashed border-slate-200 py-16 text-center">
          <span className="text-5xl">📚</span>
          <p className="font-medium text-slate-600">Nenhuma matéria disponível.</p>
          <p className="text-sm text-slate-400">Volte em breve ou aguarde novos conteúdos.</p>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {subjects.map((subject, i) => {
            const prog = progressBySubject[subject.id];
            const pct = prog && prog.total > 0 ? Math.round((prog.completed / prog.total) * 100) : 0;
            const allDone = prog && prog.total > 0 && prog.completed === prog.total;

            return (
              <Link key={subject.id} href={`/subjects/${subject.id}/modules`}>
                <div className="group relative overflow-hidden rounded-2xl border border-slate-200 bg-white p-5 shadow-sm hover:border-indigo-200 hover:shadow-md transition-all duration-200 hover:-translate-y-0.5 cursor-pointer h-full flex flex-col">
                  <div className="flex items-start justify-between mb-3">
                    <div className={`flex h-11 w-11 items-center justify-center rounded-xl text-2xl ${SUBJECT_COLORS[i % SUBJECT_COLORS.length]}`}>
                      {allDone ? "🏆" : SUBJECT_ICONS[i % SUBJECT_ICONS.length]}
                    </div>
                    {subject.status === "DRAFT" && (
                      <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-700">
                        {STATUS_LABELS[subject.status]}
                      </span>
                    )}
                    {allDone && (
                      <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-semibold text-emerald-700">
                        Concluída ✓
                      </span>
                    )}
                  </div>

                  <h3 className="font-semibold text-slate-900 group-hover:text-indigo-700 transition-colors">
                    {subject.name}
                  </h3>
                  {subject.description && (
                    <p className="mt-1.5 text-sm text-slate-500 line-clamp-2">{subject.description}</p>
                  )}

                  {/* Progress bar for students */}
                  {prog && prog.total > 0 && (
                    <div className="mt-3">
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-xs text-slate-400">{prog.completed}/{prog.total} lições</span>
                        <span className="text-xs font-semibold text-indigo-600">{pct}%</span>
                      </div>
                      <div className="h-1.5 w-full rounded-full bg-slate-100 overflow-hidden">
                        <div
                          className={`h-1.5 rounded-full transition-all duration-500 ${allDone ? "bg-emerald-500" : "bg-indigo-500"}`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  )}

                  <div className="mt-auto pt-3 flex items-center gap-1 text-xs font-semibold text-indigo-600">
                    {allDone ? "Refazer" : prog && prog.completed > 0 ? "Continuar" : "Começar"}
                    <svg className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" viewBox="0 0 20 20" fill="currentColor">
                      <path fillRule="evenodd" d="M7.293 14.707a1 1 0 010-1.414L10.586 10 7.293 6.707a1 1 0 011.414-1.414l4 4a1 1 0 010 1.414l-4 4a1 1 0 01-1.414 0z" clipRule="evenodd" />
                    </svg>
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
