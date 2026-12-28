import { Link } from "@tanstack/react-router";
import { MapPin } from "lucide-react";

import { StatusBadge } from "@/components/kit";
import { projectTotals } from "@/lib/demo/rules";
import { useDemo } from "@/lib/demo/store";
import type { Category, Project } from "@/lib/demo/types";
import { money } from "@/lib/format";
import { useLang } from "@/lib/i18n";
import agriculture from "@/assets/cover-agriculture.jpg";
import education from "@/assets/cover-education.jpg";
import environment from "@/assets/cover-environment.jpg";
import health from "@/assets/cover-health.jpg";
import livelihood from "@/assets/cover-livelihood.jpg";
import water from "@/assets/cover-water.jpg";

export const COVERS: Record<Category, string> = {
  "Water and sanitation": water,
  "Education and digital inclusion": education,
  "Healthcare and nutrition": health,
  "Agriculture and livelihoods": agriculture,
  "Women empowerment": livelihood,
  "Youth skills and employment": education,
  Environment: environment,
};

export function progressOf(project: Project) {
  return project.updates.reduce((max, u) => Math.max(max, u.percent), 0);
}

export function ProgressBar({ value, label }: { value: number; label: string }) {
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuenow={value}
      aria-valuemin={0}
      aria-valuemax={100}
      className="h-1.5 rounded-full bg-secondary"
    >
      <div className="h-1.5 rounded-full bg-primary" style={{ width: `${Math.min(100, value)}%` }} />
    </div>
  );
}

export function ProjectCard({ project }: { project: Project }) {
  const { db } = useDemo();
  const { t } = useLang();
  const totals = projectTotals(project.id, db.contributions, db.expenses);
  const progress = progressOf(project);
  return (
    <article className="group relative flex min-w-0 flex-col overflow-hidden rounded-3xl border bg-card transition-shadow focus-within:ring-3 focus-within:ring-ring hover:shadow-xl">
      <img
        src={COVERS[project.category]}
        alt=""
        loading="lazy"
        width={900}
        height={675}
        className="aspect-[4/3] w-full object-cover"
      />
      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-center justify-between gap-2">
          <p className="truncate text-xs font-semibold text-primary">{t(project.category)}</p>
          <StatusBadge status={project.status} />
        </div>
        <h3 className="mt-2 text-lg font-semibold leading-snug">
          <Link to="/projects/$projectId" params={{ projectId: project.id }} className="after:absolute after:inset-0">
            {project.title}
          </Link>
        </h3>
        <p className="mt-1.5 flex items-center gap-1 text-sm text-muted-foreground">
          <MapPin className="size-3.5 shrink-0" />
          <span className="truncate">
            {project.village}, {t(project.taluka)}
          </span>
        </p>
        <div className="mt-auto pt-5">
          <ProgressBar value={progress} label={`${project.title} progress`} />
          <div className="mt-2 flex justify-between gap-2 text-sm">
            <span>{progress}% complete</span>
            <span className="text-muted-foreground">
              {money(totals.received)} of {money(project.budget)} received
            </span>
          </div>
        </div>
      </div>
    </article>
  );
}
