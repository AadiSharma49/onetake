import Link from "next/link";
import { auth } from "@clerk/nextjs/server";
import { getCurrentUser } from "@/lib/auth/current-user";
import { prisma } from "@/lib/db/prisma";
import type { ProjectStatus } from "@prisma/client";

const STATUS_STYLES: Record<ProjectStatus, string> = {
  DRAFT: "bg-zinc-500/10 text-zinc-600 dark:text-zinc-400",
  RECORDING: "bg-amber-500/10 text-amber-600 dark:text-amber-400",
  PROCESSING: "bg-sky-500/10 text-sky-600 dark:text-sky-400",
  READY: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
};

const STATUS_LABELS: Record<ProjectStatus, string> = {
  DRAFT: "Not recorded yet",
  RECORDING: "In progress",
  PROCESSING: "Rendering",
  READY: "Ready",
};

function relativeDate(date: Date): string {
  const days = Math.floor((Date.now() - date.getTime()) / 86_400_000);
  if (days <= 0) return "Today";
  if (days === 1) return "Yesterday";
  if (days < 7) return `${days}d ago`;
  return date.toLocaleDateString();
}

export default async function DashboardPage() {
  await auth.protect();

  const user = await getCurrentUser();
  const projects = user
    ? await prisma.project.findMany({
        where: { userId: user.id },
        orderBy: { createdAt: "desc" },
      })
    : [];

  return (
    <main className="mx-auto w-full max-w-2xl px-6 py-16">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold text-black dark:text-zinc-50">Your projects</h1>
          <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
            {projects.length === 0
              ? "Nothing here yet."
              : `${projects.length} project${projects.length === 1 ? "" : "s"}`}
          </p>
        </div>
        <Link
          href="/projects/new"
          className="rounded-full bg-accent px-4 py-2 text-sm font-medium text-accent-foreground transition-transform duration-150 hover:scale-[1.03] active:scale-[0.98]"
        >
          New project
        </Link>
      </div>

      {projects.length === 0 ? (
        <div className="mt-8 flex flex-col items-center gap-3 rounded-2xl border border-dashed border-black/[.12] bg-white/40 p-10 text-center dark:border-white/[.145] dark:bg-white/[0.02]">
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            No projects yet. Create one with a points checklist and a time limit, then record.
          </p>
          <Link href="/projects/new" className="text-sm font-medium text-accent underline">
            Create your first project
          </Link>
        </div>
      ) : (
        <ul className="mt-8 flex flex-col gap-2">
          {projects.map((project) => (
            <li key={project.id}>
              <Link
                href={`/projects/${project.id}/record`}
                className="flex items-center justify-between gap-3 rounded-2xl border border-black/[.08] bg-white/60 p-4 shadow-sm transition-colors hover:border-accent/40 dark:border-white/[.12] dark:bg-white/[0.03]"
              >
                <div className="flex flex-col gap-0.5">
                  <span className="text-sm font-medium text-black dark:text-zinc-50">
                    {project.title}
                  </span>
                  <span className="text-xs text-zinc-500 dark:text-zinc-500">
                    {relativeDate(project.createdAt)}
                  </span>
                </div>
                <span
                  className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-medium ${STATUS_STYLES[project.status]}`}
                >
                  {STATUS_LABELS[project.status]}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
