import { createFileRoute, Link } from "@tanstack/react-router";

import { StatusBadge } from "@/components/kit";
import { PageIntro, pageHead, PublicPage } from "@/components/site/shell";
import { Button } from "@/components/ui/button";
import { orgName, today, useDemo } from "@/lib/demo/store";
import { date, money } from "@/lib/format";

export const Route = createFileRoute("/opportunities")({
  head: () => pageHead("CSR opportunities", "Funding opportunities published by companies for eligible implementing partners."),
  component: Opportunities,
});

function Opportunities() {
  const { db } = useDemo();
  return (
    <PublicPage>
      <PageIntro
        title="CSR opportunities"
        text="Sample funding calls from companies. NGOs with reviewed documents can apply while a call is open. Listing here does not confirm CSR eligibility."
      />
      <ul className="shell space-y-4 py-10">
        {db.opportunities.map((o) => {
          const open = o.status === "Open" && o.deadline >= today();
          return (
            <li key={o.id} className="grid gap-5 rounded-3xl border p-6 md:grid-cols-[minmax(0,1fr)_auto] md:items-center">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <StatusBadge status={open ? "Open" : "Closed"} />
                  <span className="text-sm text-muted-foreground">{orgName(db, o.companyId)}</span>
                </div>
                <h2 className="mt-2 text-xl font-semibold">{o.title}</h2>
                <p className="mt-1 text-sm">
                  {o.theme} · {o.geography} · {money(o.budgetMin)} to {money(o.budgetMax)}
                </p>
                <p className="mt-2 text-sm text-muted-foreground">Eligibility: {o.eligibility}</p>
                <p className="text-sm text-muted-foreground">Apply by {date(o.deadline)}</p>
              </div>
              {open ? (
                <Button asChild className="rounded-full">
                  <Link to="/ngo/{-$section}" params={{ section: "opportunities" }}>
                    Apply as NGO
                  </Link>
                </Button>
              ) : (
                <Button disabled className="rounded-full">
                  Closed
                </Button>
              )}
            </li>
          );
        })}
      </ul>
    </PublicPage>
  );
}
