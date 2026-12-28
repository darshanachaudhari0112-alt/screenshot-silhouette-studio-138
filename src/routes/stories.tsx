import { createFileRoute } from "@tanstack/react-router";

import { EmptyState } from "@/components/kit";
import { ProjectCard } from "@/components/site/cards";
import { PageIntro, pageHead, PublicPage } from "@/components/site/shell";
import { useDemo } from "@/lib/demo/store";

export const Route = createFileRoute("/stories")({
  head: () => pageHead("Success stories", "Completed projects with their outcome reports, shown with sample data."),
  component: Stories,
});

function Stories() {
  const { db } = useDemo();
  const done = db.projects.filter((p) => p.status === "Completed");
  return (
    <PublicPage>
      <PageIntro title="Success stories" text="Completed projects and what was learned. These are illustrative examples, not real outcomes." />
      <div className="shell grid gap-8 py-10">
        {done.map((p) => (
          <div key={p.id} className="grid gap-6 md:grid-cols-[22rem_minmax(0,1fr)] md:items-center">
            <ProjectCard project={p} />
            <div>
              <h2 className="text-2xl font-bold">{p.report?.outcomeSummary || p.title}</h2>
              {p.report?.beneficiaryFeedback ? (
                <p className="mt-4 text-muted-foreground">Community feedback: {p.report.beneficiaryFeedback}</p>
              ) : null}
              {p.report?.lessons ? <p className="mt-2 text-muted-foreground">Lesson: {p.report.lessons}</p> : null}
            </div>
          </div>
        ))}
        {done.length ? null : <EmptyState title="No completed projects yet" />}
      </div>
    </PublicPage>
  );
}
