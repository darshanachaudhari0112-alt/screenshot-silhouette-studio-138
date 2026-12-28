import { createFileRoute, Link } from "@tanstack/react-router";
import { BadgeCheck, Printer } from "lucide-react";

import { InterestButton } from "@/components/interest-button";
import { EmptyState, Panel, Stat, Stats, StatusBadge } from "@/components/kit";
import { COVERS, progressOf, ProgressBar } from "@/components/site/cards";
import { pageHead, PublicPage } from "@/components/site/shell";
import { Button } from "@/components/ui/button";
import { isPublicProject, projectTotals } from "@/lib/demo/rules";
import { orgName, useDemo } from "@/lib/demo/store";
import { date, money } from "@/lib/format";

export const Route = createFileRoute("/projects/$projectId")({
  head: () => pageHead("Project details", "Scope, verification, milestones, contributions and outcomes for a community project in Jalgaon."),
  component: ProjectDetail,
});

function ProjectDetail() {
  const { projectId } = Route.useParams();
  const { db, ready } = useDemo();
  const project = db.projects.find((p) => p.id === projectId);

  if (!project || !isPublicProject(project)) {
    return (
      <PublicPage>
        <div className="shell py-20">
          {ready ? (
            <EmptyState title="This project is not public">
              <Link to="/projects" className="font-semibold text-primary">
                Back to projects
              </Link>
            </EmptyState>
          ) : (
            <p className="text-center text-muted-foreground">Loading…</p>
          )}
        </div>
      </PublicPage>
    );
  }

  const totals = projectTotals(project.id, db.contributions, db.expenses);
  const inKind = db.contributions.filter((c) => c.projectId === project.id && c.type !== "Money" && c.stage !== "Interested");
  const progress = progressOf(project);

  return (
    <PublicPage>
      <article className="shell py-8 sm:py-12">
        <Link to="/projects" className="no-print text-sm font-semibold text-primary">
          ‹ All projects
        </Link>
        <div className="mt-4 grid gap-8 lg:grid-cols-[1.2fr_1fr] lg:items-center">
          <img src={COVERS[project.category]} alt="" width={900} height={675} className="no-print aspect-[4/3] w-full rounded-3xl object-cover" />
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge status={project.status} />
              <span className="text-sm text-muted-foreground">{project.id}</span>
            </div>
            <h1 className="headline mt-3">{project.title}</h1>
            <p className="mt-3 text-lg text-muted-foreground">{project.summary}</p>
            <p className="mt-4 text-sm">
              {project.village}, {project.taluka} taluka · {project.category}
            </p>
            <p className="text-sm">
              Implementing partner: <strong>{orgName(db, project.ngoId)}</strong>
            </p>
            {project.verifiedOn ? (
              <p className="mt-4 flex gap-2 rounded-xl bg-success-soft p-3 text-sm text-success">
                <BadgeCheck className="size-5 shrink-0" />
                <span>
                  Need details verified by the platform reviewer on {date(project.verifiedOn)}. This is not a guarantee of
                  project success or CSR eligibility.
                </span>
              </p>
            ) : null}
            {project.status === "On Hold" && project.holdReason ? (
              <p className="mt-3 rounded-xl bg-warning-soft p-3 text-sm text-warning">On hold: {project.holdReason}</p>
            ) : null}
            <div className="no-print mt-5 flex flex-wrap gap-3">
              {project.status === "Completed" ? null : <InterestButton projectId={project.id} />}
              <Button variant="outline" className="rounded-full" onClick={() => window.print()}>
                <Printer /> Print or save as PDF
              </Button>
            </div>
          </div>
        </div>

        <div className="mt-10">
          <Stats>
            <Stat label="Target budget" value={money(project.budget)} />
            <Stat label="Received" value={money(totals.received)} hint={`Committed ${money(totals.committed)} · Pledged ${money(totals.pledged)}`} />
            <Stat label="Utilised" value={money(totals.spent)} />
            <Stat label="People to benefit" value={project.beneficiaryCount.toLocaleString("en-IN")} hint={project.beneficiaryType} />
          </Stats>
        </div>

        <div className="mt-6 grid gap-6 lg:grid-cols-2">
          <Panel title="Milestones">
            <div className="mb-4">
              <ProgressBar value={progress} label="Project progress" />
              <p className="mt-1 text-sm text-muted-foreground">
                {progress}% complete · {date(project.startDate)} to {date(project.endDate)}
              </p>
            </div>
            <ul className="space-y-3">
              {project.milestones.map((m) => (
                <li key={m.id} className="flex items-start justify-between gap-3 text-sm">
                  <span>
                    {m.title}
                    <span className="block text-xs text-muted-foreground">Due {date(m.due)}</span>
                  </span>
                  <StatusBadge status={m.status} />
                </li>
              ))}
            </ul>
          </Panel>

          <Panel title="Outputs and outcomes">
            <ul className="space-y-3">
              {project.metrics.map((m) => (
                <li key={m.id} className="text-sm">
                  <div className="flex justify-between gap-3">
                    <span>{m.indicator}</span>
                    <strong>
                      {m.actual} of {m.target} {m.unit}
                    </strong>
                  </div>
                  <ProgressBar value={m.target ? (m.actual / m.target) * 100 : 0} label={m.indicator} />
                </li>
              ))}
            </ul>
            {inKind.length ? (
              <>
                <h3 className="mt-6 font-semibold">In-kind support</h3>
                <ul className="mt-2 space-y-1 text-sm">
                  {inKind.map((c) => (
                    <li key={c.id}>
                      {c.description} <span className="text-muted-foreground">({c.stage})</span>
                    </li>
                  ))}
                </ul>
              </>
            ) : null}
          </Panel>

          <Panel title="Progress updates" className="lg:col-span-2">
            {project.updates.length ? (
              <ol className="space-y-4">
                {[...project.updates].reverse().map((u) => (
                  <li key={u.id} className="border-l-2 border-primary pl-4 text-sm">
                    <p className="font-semibold">
                      {date(u.date)} · {u.percent}%
                    </p>
                    <p>{u.text}</p>
                    {u.blockers ? <p className="text-warning">Blocker: {u.blockers}</p> : null}
                    {u.nextSteps ? <p className="text-muted-foreground">Next: {u.nextSteps}</p> : null}
                  </li>
                ))}
              </ol>
            ) : (
              <p className="text-sm text-muted-foreground">No updates yet. Work has not started.</p>
            )}
          </Panel>

          {project.report ? (
            <Panel title="Completion report" description={`Submitted ${date(project.report.submittedAt)}. No independent impact evaluation is implied.`} className="lg:col-span-2">
              <dl className="space-y-3 text-sm">
                <div>
                  <dt className="font-semibold">Outcome</dt>
                  <dd>{project.report.outcomeSummary || "Not provided"}</dd>
                </div>
                <div>
                  <dt className="font-semibold">Beneficiary feedback</dt>
                  <dd>{project.report.beneficiaryFeedback || "Not provided"}</dd>
                </div>
                <div>
                  <dt className="font-semibold">Lessons</dt>
                  <dd>{project.report.lessons || "Not provided"}</dd>
                </div>
                {project.report.overrideReason ? (
                  <div>
                    <dt className="font-semibold">Closed by administrator override</dt>
                    <dd>{project.report.overrideReason}</dd>
                  </div>
                ) : null}
              </dl>
            </Panel>
          ) : null}
        </div>
      </article>
    </PublicPage>
  );
}
