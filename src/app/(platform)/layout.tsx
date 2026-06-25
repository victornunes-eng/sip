import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import { signOut } from "@/lib/auth";
import Link from "next/link";

const ROLE_LABELS: Record<string, string> = {
  STUDENT: "Aluno",
  TEACHER: "Professor",
  ADMIN: "Admin",
};

const ROLE_COLORS: Record<string, string> = {
  STUDENT: "bg-emerald-100 text-emerald-700",
  TEACHER: "bg-blue-100 text-blue-700",
  ADMIN: "bg-violet-100 text-violet-700",
};

export default async function PlatformLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await auth();
  if (!session?.user) redirect("/login");

  return (
    <div className="min-h-screen bg-slate-50">
      <nav className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/80 backdrop-blur-md">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="flex h-14 items-center justify-between">
            {/* Logo + links */}
            <div className="flex items-center gap-6">
              <Link
                href="/dashboard"
                className="flex items-center gap-2 text-slate-900 hover:text-indigo-600 transition-colors"
              >
                <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-indigo-600 text-white text-xs font-bold">
                  S
                </div>
                <span className="font-bold text-base tracking-tight">Sip</span>
              </Link>

              <div className="hidden sm:flex items-center gap-1">
                <NavLink href="/subjects">Matérias</NavLink>
                {(session.user.role === "TEACHER" || session.user.role === "ADMIN") && (
                  <NavLink href="/manage">Gerenciar</NavLink>
                )}
                {session.user.role === "ADMIN" && (
                  <NavLink href="/admin">Usuários</NavLink>
                )}
              </div>
            </div>

            {/* User */}
            <div className="flex items-center gap-3">
              <div className="hidden sm:flex items-center gap-2">
                <span className="text-sm font-medium text-slate-700">{session.user.name}</span>
                <span
                  className={`rounded-full px-2 py-0.5 text-xs font-semibold ${ROLE_COLORS[session.user.role] ?? "bg-slate-100 text-slate-600"}`}
                >
                  {ROLE_LABELS[session.user.role] ?? session.user.role}
                </span>
              </div>
              <form
                action={async () => {
                  "use server";
                  await signOut({ redirectTo: "/login" });
                }}
              >
                <button
                  type="submit"
                  className="flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium text-slate-500 hover:bg-red-50 hover:text-red-600 transition-colors"
                >
                  <svg className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
                    <path fillRule="evenodd" d="M3 3a1 1 0 00-1 1v12a1 1 0 102 0V4a1 1 0 00-1-1zm10.293 9.293a1 1 0 001.414 1.414l3-3a1 1 0 000-1.414l-3-3a1 1 0 10-1.414 1.414L14.586 9H7a1 1 0 100 2h7.586l-1.293 1.293z" clipRule="evenodd" />
                  </svg>
                  Sair
                </button>
              </form>
            </div>
          </div>
        </div>
      </nav>

      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">{children}</main>
    </div>
  );
}

function NavLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      className="rounded-lg px-3 py-1.5 text-sm font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900 transition-colors"
    >
      {children}
    </Link>
  );
}
