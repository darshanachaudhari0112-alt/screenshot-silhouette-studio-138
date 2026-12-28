import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";

import { EmptyState, SelectField, TextField } from "@/components/kit";
import { ProjectCard } from "@/components/site/cards";
import { PageIntro, pageHead, PublicPage } from "@/components/site/shell";
import { Button } from "@/components/ui/button";
import { isPublicProject, projectTotals } from "@/lib/demo/rules";
import { useDemo } from "@/lib/demo/store";
import { BENEFICIARY_TYPES, CATEGORIES, SUPPORT_TYPES, TALUKAS } from "@/lib/demo/types";

const search = z.object({
  q: z.string().optional(),
  category: z.string().optional(),
  taluka: z.string().optional(),
  status: z.string().optional(),
  support: z.string().optional(),
  group: z.string().optional(),
  budget: z.string().optional(),
  readiness: z.string().optional(),
});
type Search = z.infer<typeof search>;

const BUDGETS = [
  { value: "low", label: "Up to ₹3 lakh", min: 0, max: 300000 },
  { value: "mid", label: "₹3–8 lakh", min: 300001, max: 800000 },
  { value: "high", label: "Above ₹8 lakh", min: 800001, max: Infinity },
];

export const Route = createFileRoute("/projects/")({
  validateSearch: search,
  head: () => pageHead("Browse projects", "Search verified community projects in Jalgaon by sector, taluka, budget and support needed."),
  component: Projects,
});

function Projects() {
  const { db } = useDemo();
  const filters = Route.useSearch();
  const navigate = Route.useNavigate();

  const set = (key: keyof Search, value: string) =>
    void navigate({
      search: (prev) => {
        const next: Search = { ...prev };
        if (value && value !== "all") next[key] = value;
        else delete next[key];
        return next;
      },
      replace: true,
      resetScroll: false,
    });

  const q = (filters.q ?? "").toLowerCase();
  const budget = BUDGETS.find((b) => b.value === filters.budget);
  const results = db.projects.filter((p) => {
    const funded = projectTotals(p.id, db.contributions, db.expenses).committed >= p.budget;
    return (
      isPublicProject(p) &&
      (!q || `${p.title} ${p.summary} ${p.village} ${p.id}`.toLowerCase().includes(q)) &&
      (!filters.category || p.category === filters.category) &&
      (!filters.taluka || p.taluka === filters.taluka) &&
      (!filters.status || p.status === filters.status) &&
      (!filters.support || p.supportTypes.includes(filters.support)) &&
      (!filters.group || p.beneficiaryType === filters.group) &&
      (!budget || (p.budget >= budget.min && p.budget <= budget.max)) &&
      (!filters.readiness || (p.status !== "Completed" && !funded && p.verifiedOn && p.milestones.length > 0))
    );
  });

  const all = (label: string) => ({ value: "all", label });

  return (
    <PublicPage>
      <PageIntro title="Browse projects" text="Every project here is made-up sample data for the prototype. Only public fields are shown." />
      <div className="shell py-10">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <TextField label="Keyword or village" value={filters.q ?? ""} onChange={(v) => set("q", v)} />
          <SelectField label="Sector" value={filters.category ?? "all"} onChange={(v) => set("category", v)} options={[all("All sectors"), ...CATEGORIES]} />
          <SelectField label="Taluka" value={filters.taluka ?? "all"} onChange={(v) => set("taluka", v)} options={[all("All talukas"), ...TALUKAS]} />
          <SelectField label="Status" value={filters.status ?? "all"} onChange={(v) => set("status", v)} options={[all("Any status"), "Published", "Applications Open", "Active", "On Hold", "Completed"]} />
          <SelectField label="Support needed" value={filters.support ?? "all"} onChange={(v) => set("support", v)} options={[all("Any support"), ...SUPPORT_TYPES]} />
          <SelectField label="Beneficiary group" value={filters.group ?? "all"} onChange={(v) => set("group", v)} options={[all("Any group"), ...BENEFICIARY_TYPES]} />
          <SelectField label="Budget" value={filters.budget ?? "all"} onChange={(v) => set("budget", v)} options={[all("Any budget"), ...BUDGETS]} />
          <SelectField label="Readiness" value={filters.readiness ?? "all"} onChange={(v) => set("readiness", v)} options={[all("Any readiness"), { value: "ready", label: "Ready for support" }]} />
        </div>
        <div className="mt-6 flex items-center justify-between gap-3">
          <p aria-live="polite" className="text-sm text-muted-foreground">
            {results.length} {results.length === 1 ? "project" : "projects"}
          </p>
          <Button variant="ghost" size="sm" onClick={() => void navigate({ search: {}, replace: true, resetScroll: false })}>
            Clear filters
          </Button>
        </div>
        <div className="mt-4 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {results.map((project) => (
            <ProjectCard key={project.id} project={project} />
          ))}
        </div>
        {results.length ? null : <EmptyState title="No projects match these filters">Try removing a filter.</EmptyState>}
      </div>
    </PublicPage>
  );
}
