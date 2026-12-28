import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";

import { EmptyState, SelectField, StatusBadge } from "@/components/kit";
import { PageIntro, pageHead, PublicPage } from "@/components/site/shell";
import { Button } from "@/components/ui/button";
import { publicNeeds } from "@/lib/demo/rules";
import { useDemo } from "@/lib/demo/store";
import { CATEGORIES, TALUKAS } from "@/lib/demo/types";
import { date, money } from "@/lib/format";

export const Route = createFileRoute("/needs")({
  head: () => pageHead("Verified community needs", "Privacy-safe list of verified community needs in Jalgaon district."),
  component: Needs,
});

function Needs() {
  const { db } = useDemo();
  const [category, setCategory] = useState("all");
  const [taluka, setTaluka] = useState("all");
  const needs = publicNeeds(db.needs).filter(
    (n) => (category === "all" || n.category === category) && (taluka === "all" || n.taluka === taluka),
  );

  return (
    <PublicPage>
      <PageIntro title="Verified community needs" text="Only verified needs with consent are listed. Names, phone numbers and precise locations stay private.">
        <Button asChild className="rounded-full">
          <Link to="/beneficiary/{-$section}" params={{ section: "submit" }}>
            Raise a need
          </Link>
        </Button>
      </PageIntro>
      <div className="shell py-10">
        <div className="grid gap-4 sm:max-w-2xl sm:grid-cols-2">
          <SelectField label="Sector" value={category} onChange={setCategory} options={[{ value: "all", label: "All sectors" }, ...CATEGORIES]} />
          <SelectField label="Taluka" value={taluka} onChange={setTaluka} options={[{ value: "all", label: "All talukas" }, ...TALUKAS]} />
        </div>
        <ul className="mt-8 grid gap-4 md:grid-cols-2">
          {needs.map((n) => {
            const project = db.projects.find((p) => p.needId === n.id && p.status !== "Submitted" && p.status !== "Rejected");
            return (
              <li key={n.id} className="flex flex-col rounded-3xl border p-6">
                <div className="flex flex-wrap items-center gap-2">
                  <StatusBadge status="Verified" label={`Need verified ${date(n.verifiedAt)}`} />
                  {n.urgency === "High" ? <StatusBadge status="High" label="High urgency" /> : null}
                </div>
                <h2 className="mt-3 text-xl font-semibold">{n.title}</h2>
                <p className="mt-2 text-sm text-muted-foreground">{n.description}</p>
                <p className="mt-3 text-sm">
                  {n.village}, {n.taluka} · {n.beneficiaryCount.toLocaleString("en-IN")} people · about {money(n.estimatedCost)}
                </p>
                <p className="mt-1 text-sm text-muted-foreground">Needs: {n.supportTypes.join(", ")}</p>
                <div className="mt-auto pt-4 text-sm font-semibold text-primary">
                  {project ? (
                    <Link to="/projects/$projectId" params={{ projectId: project.id }}>
                      View project ›
                    </Link>
                  ) : (
                    <Link to="/ngo/{-$section}" params={{ section: "create" }}>
                      NGOs: turn this into a project ›
                    </Link>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
        {needs.length ? null : <EmptyState title="No verified needs match these filters" />}
      </div>
    </PublicPage>
  );
}
