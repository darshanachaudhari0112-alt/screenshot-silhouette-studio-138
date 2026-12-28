import { createFileRoute, Link } from "@tanstack/react-router";

import { PageIntro, pageHead, PublicPage } from "@/components/site/shell";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/about")({
  head: () => pageHead("About", "Why Jalgaon CSR Connect exists, its principles and what it is not."),
  component: About,
});

const PRINCIPLES = [
  ["Beneficiary first", "Start with the problem and the people affected, not publicity."],
  ["Trust by evidence", "Show what was checked, by whom, when, and what remains unverified."],
  ["Local by default", "District, taluka, village and Marathi support come first."],
  ["Inclusion", "Mobile-friendly, low-data, accessible forms and assisted submission."],
  ["No false assurance", "A badge is not legal certification or a guarantee of impact."],
  ["Traceable contributions", "Pledged, approved, transferred, received and spent stay separate."],
  ["Privacy and dignity", "Collect the minimum and never expose vulnerable people."],
  ["Outcome led", "Report what changed, not only money raised or photos."],
];

const NOT = [
  "A government portal, regulator, CSR auditor or certification authority",
  "A bank, payment service, escrow account or wallet",
  "A replacement for MCA filings, CSR-1, board approvals or legal due diligence",
  "An emergency service, medical advice platform or public grievance authority",
];

function About() {
  return (
    <PublicPage>
      <PageIntro
        title="One platform for Jalgaon's real problems"
        text="Schools, villages and groups often lack a clear route to donors and partners, while companies struggle to find and monitor local projects. This prototype connects them."
      />
      <div className="shell py-12">
        <h2 className="headline">Our principles</h2>
        <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {PRINCIPLES.map(([title, text]) => (
            <li key={title} className="rounded-3xl bg-surface p-6">
              <h3 className="font-semibold">{title}</h3>
              <p className="mt-2 text-sm text-muted-foreground">{text}</p>
            </li>
          ))}
        </ul>
        <div className="mt-12 rounded-3xl bg-navy p-8 text-navy-foreground">
          <h2 className="text-2xl font-bold">What this portal is not</h2>
          <ul className="mt-4 list-disc space-y-2 pl-5 text-navy-muted">
            {NOT.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </div>
        <div className="mt-10 flex flex-wrap gap-3">
          <Button asChild className="rounded-full">
            <Link to="/how-it-works">See how it works</Link>
          </Button>
          <Button asChild variant="outline" className="rounded-full">
            <Link to="/contact">Contact the team</Link>
          </Button>
        </div>
      </div>
    </PublicPage>
  );
}
