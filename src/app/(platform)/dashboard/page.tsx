import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import Link from "next/link";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const session = await auth();
  if (!session?.user) redirect("/login");

  const [user, subjects, progressCount] = await Promise.all([
    prisma.user.findUniqueOrThrow({
      where: { id: session.user.id },
      select: { xp: true, streak: true, name: true },
    }),
    prisma.subject.findMany({
      where: { status: "PUBLISHED" },
      orderBy: { createdAt: "asc" },
      take: 6,
    }),
    prisma.lessonProgress.count({
      where: { userId: session.user.id, status: "COMPLETED" },
    }),
  ]);

  const firstName = user.name.split(" ")[0];

  return (
    <div className="space-y-8">
      {/* Hero greeting */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-indigo-600 to-violet-600 p-6 text-white shadow-lg">
        <div className="relative z-10">
          <p className="text-indigo-200 text-sm font-medium mb-1">Olá, {firstName}! 👋</p>
          <h1 className="text-2xl font-bold">Continue de onde parou</h1>
          <p className="mt-1 text-indigo-200 text-sm">
            Cada lição te deixa mais perto do seu objetivo.
          </p>
          <Link
            href="/subjects"
            className="mt-4 inline-flex items-center gap-2 rounded-xl bg-white/20 hover:bg-white/30 transition-colors px-4 py-2 text-sm font-semibold"
          >
            Ver matérias
            <svg className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
              <path fillRule="evenodd" d="M10.293 3.293a1 1 0 011.414 0l6 6a1 1 0 010 1.414l-6 6a1 1 0 01-1.414-1.414L14.586 11H3a1 1 0 110-2h11.586l-4.293-4.293a1 1 0 010-1.414z" clipRule="evenodd" />
            </svg>
          </Link>
        </div>
        {/* Decorative circles */}
        <div className="absolute right-0 top-0 h-40 w-40 translate-x-16 -translate-y-8 rounded-full bg-white/10" />
        <div className="absolute right-12 bottom-0 h-24 w-24 translate-y-8 rounded-full bg-white/10" />
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-4">
        <StatCard
          value={user.xp}
          label="XP Total"
          icon="⚡"
          color="indigo"
        />
        <StatCard
          value={user.streak}
          label="Dias seguidos"
          icon="🔥"
          color="orange"
        />
        <StatCard
          value={progressCount}
          label="Lições concluídas"
          icon="✅"
          color="emerald"
        />
      </div>

      {/* Subjects */}
      <div>
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-bold text-slate-900">Matérias disponíveis</h2>
          <Link
            href="/subjects"
            className="flex items-center gap-1 text-sm font-medium text-indigo-600 hover:text-indigo-700"
          >
            Ver todas
            <svg className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
              <path fillRule="evenodd" d="M7.293 14.707a1 1 0 010-1.414L10.586 10 7.293 6.707a1 1 0 011.414-1.414l4 4a1 1 0 010 1.414l-4 4a1 1 0 01-1.414 0z" clipRule="evenodd" />
            </svg>
          </Link>
        </div>

        {subjects.length === 0 ? (
          <div className="flex flex-col items-center gap-3 rounded-2xl border-2 border-dashed border-slate-200 py-12 text-center">
            <span className="text-4xl">📚</span>
            <p className="text-slate-500 text-sm">Nenhuma matéria publicada ainda.</p>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {subjects.map((subject, i) => (
              <Link key={subject.id} href={`/subjects/${subject.id}/modules`}>
                <div className="group relative overflow-hidden rounded-2xl border border-slate-200 bg-white p-5 shadow-sm hover:border-indigo-200 hover:shadow-md transition-all duration-200 hover:-translate-y-0.5 cursor-pointer">
                  <div className={`mb-3 flex h-10 w-10 items-center justify-center rounded-xl text-xl ${SUBJECT_COLORS[i % SUBJECT_COLORS.length]}`}>
                    {SUBJECT_ICONS[i % SUBJECT_ICONS.length]}
                  </div>
                  <h3 className="font-semibold text-slate-900 group-hover:text-indigo-700 transition-colors">
                    {subject.name}
                  </h3>
                  {subject.description && (
                    <p className="mt-1 text-sm text-slate-500 line-clamp-2">{subject.description}</p>
                  )}
                  <div className="mt-3 flex items-center gap-1 text-xs font-medium text-indigo-600">
                    Começar
                    <svg className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" viewBox="0 0 20 20" fill="currentColor">
                      <path fillRule="evenodd" d="M7.293 14.707a1 1 0 010-1.414L10.586 10 7.293 6.707a1 1 0 011.414-1.414l4 4a1 1 0 010 1.414l-4 4a1 1 0 01-1.414 0z" clipRule="evenodd" />
                    </svg>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

const SUBJECT_COLORS = [
  "bg-indigo-100",
  "bg-violet-100",
  "bg-emerald-100",
  "bg-amber-100",
  "bg-rose-100",
  "bg-cyan-100",
];
const SUBJECT_ICONS = ["📐", "🔬", "🌍", "📖", "🎨", "💡"];

function StatCard({
  value,
  label,
  icon,
  color,
}: {
  value: number;
  label: string;
  icon: string;
  color: "indigo" | "orange" | "emerald";
}) {
  const colors = {
    indigo: "from-indigo-50 to-indigo-100/50 border-indigo-200/50",
    orange: "from-orange-50 to-amber-100/50 border-amber-200/50",
    emerald: "from-emerald-50 to-emerald-100/50 border-emerald-200/50",
  };
  const textColors = {
    indigo: "text-indigo-700",
    orange: "text-orange-600",
    emerald: "text-emerald-700",
  };

  return (
    <div className={`rounded-2xl border bg-gradient-to-br p-4 ${colors[color]}`}>
      <p className="text-xl mb-1">{icon}</p>
      <p className={`text-2xl font-bold ${textColors[color]}`}>{value}</p>
      <p className="text-xs text-slate-500 mt-0.5 leading-tight">{label}</p>
    </div>
  );
}
