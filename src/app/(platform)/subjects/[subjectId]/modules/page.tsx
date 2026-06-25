import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import Link from "next/link";
import type { Status } from "@prisma/client";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ subjectId: string }> };

const STATUS_LABELS: Record<Status, string> = { PUBLISHED: "Publicado", DRAFT: "Rascunho" };

export default async function ModulesPage({ params }: Props) {
  const session = await auth();
  if (!session?.user) redirect("/login");

  const { subjectId } = await params;

  const subject = await prisma.subject.findUnique({ where: { id: subjectId } });
  if (!subject) redirect("/subjects");

  const modules = await prisma.module.findMany({
    where: {
      subjectId,
      ...(session.user.role === "STUDENT" ? { status: "PUBLISHED" } : {}),
    },
    orderBy: { position: "asc" },
    include: {
      lessons: {
        where: session.user.role === "STUDENT" ? { status: "PUBLISHED" } : {},
        orderBy: { position: "asc" },
      },
    },
  });

  // Load all lesson IDs in one query and find which ones are completed
  const allLessonIds = modules.flatMap((m) => m.lessons.map((l) => l.id));
  const completedProgresses = await prisma.lessonProgress.findMany({
    where: {
      userId: session.user.id,
      lessonId: { in: allLessonIds },
      status: "COMPLETED",
    },
    select: { lessonId: true },
  });
  const completedSet = new Set(completedProgresses.map((p) => p.lessonId));

  const totalLessons = allLessonIds.length;
  const totalCompleted = completedSet.size;
  const progressPct = totalLessons > 0 ? Math.round((totalCompleted / totalLessons) * 100) : 0;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <Link
          href="/subjects"
          className="inline-flex items-center gap-1.5 text-sm text-slate-500 hover:text-indigo-600 transition-colors mb-3"
        >
          <svg className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
            <path fillRule="evenodd" d="M9.707 16.707a1 1 0 01-1.414 0l-6-6a1 1 0 010-1.414l6-6a1 1 0 011.414 1.414L5.414 9H17a1 1 0 110 2H5.414l4.293 4.293a1 1 0 010 1.414z" clipRule="evenodd" />
          </svg>
          Matérias
        </Link>
        <h1 className="text-2xl font-bold text-slate-900">{subject.name}</h1>
        {subject.description && (
          <p className="mt-1 text-slate-500">{subject.description}</p>
        )}
        <div className="mt-3 flex items-center gap-4 text-sm text-slate-400">
          <span>{modules.length} módulo{modules.length !== 1 ? "s" : ""}</span>
          <span>·</span>
          <span>{totalLessons} lição{totalLessons !== 1 ? "ões" : ""}</span>
          {totalCompleted > 0 && (
            <>
              <span>·</span>
              <span className="text-emerald-600 font-medium">
                {totalCompleted} concluída{totalCompleted !== 1 ? "s" : ""}
              </span>
            </>
          )}
        </div>
      </div>

      {/* Overall progress bar */}
      {totalLessons > 0 && (
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-semibold text-slate-700">Seu progresso</span>
            <span className="text-sm font-bold text-indigo-600">{progressPct}%</span>
          </div>
          <div className="h-2.5 w-full rounded-full bg-slate-100 overflow-hidden">
            <div
              className="h-2.5 rounded-full bg-gradient-to-r from-indigo-500 to-violet-500 transition-all duration-500"
              style={{ width: `${progressPct}%` }}
            />
          </div>
          <p className="mt-2 text-xs text-slate-400">
            {totalCompleted} de {totalLessons} lições concluídas
          </p>
        </div>
      )}

      {modules.length === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-2xl border-2 border-dashed border-slate-200 py-16 text-center">
          <span className="text-5xl">📦</span>
          <p className="font-medium text-slate-600">Nenhum módulo disponível.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {modules.map((mod) => {
            const modLessons = mod.lessons;
            const modCompleted = modLessons.filter((l) => completedSet.has(l.id)).length;

            return (
              <div key={mod.id} className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">
                {/* Module header */}
                <div className="flex items-center gap-3 border-b border-slate-100 bg-slate-50/80 px-5 py-3.5">
                  <span className={`flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-full text-xs font-bold text-white ${
                    modCompleted === modLessons.length && modLessons.length > 0
                      ? "bg-emerald-500"
                      : "bg-indigo-600"
                  }`}>
                    {modCompleted === modLessons.length && modLessons.length > 0 ? "✓" : mod.position}
                  </span>
                  <h2 className="font-semibold text-slate-900 flex-1">{mod.title}</h2>
                  {modLessons.length > 0 && (
                    <span className="text-xs text-slate-400">
                      {modCompleted}/{modLessons.length}
                    </span>
                  )}
                  {mod.status === "DRAFT" && (
                    <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-700">
                      {STATUS_LABELS[mod.status]}
                    </span>
                  )}
                </div>

                {/* Lessons */}
                {mod.lessons.length === 0 ? (
                  <p className="px-5 py-4 text-sm text-slate-400">Nenhuma lição ainda.</p>
                ) : (
                  <ul className="divide-y divide-slate-100">
                    {mod.lessons.map((lesson) => {
                      const done = completedSet.has(lesson.id);
                      return (
                        <li key={lesson.id}>
                          <Link
                            href={`/lessons/${lesson.id}`}
                            className="group flex items-center gap-3 px-5 py-3.5 hover:bg-indigo-50/60 transition-colors"
                          >
                            {/* Status indicator */}
                            {done ? (
                              <span className="flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-full bg-emerald-100 text-emerald-600 text-xs font-bold">
                                ✓
                              </span>
                            ) : (
                              <span className="flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-full border border-slate-200 bg-white text-xs text-slate-500 group-hover:border-indigo-300 group-hover:text-indigo-600 transition-colors">
                                {lesson.position}
                              </span>
                            )}

                            <span className={`flex-1 text-sm font-medium transition-colors ${
                              done ? "text-slate-400" : "text-slate-700 group-hover:text-indigo-700"
                            }`}>
                              {lesson.title}
                            </span>

                            {done && (
                              <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-600">
                                Concluída
                              </span>
                            )}
                            {lesson.status === "DRAFT" && (
                              <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-600">
                                Rascunho
                              </span>
                            )}
                            <svg className="h-4 w-4 flex-shrink-0 text-slate-300 group-hover:text-indigo-400 transition-colors" viewBox="0 0 20 20" fill="currentColor">
                              <path fillRule="evenodd" d="M7.293 14.707a1 1 0 010-1.414L10.586 10 7.293 6.707a1 1 0 011.414-1.414l4 4a1 1 0 010 1.414l-4 4a1 1 0 01-1.414 0z" clipRule="evenodd" />
                            </svg>
                          </Link>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
