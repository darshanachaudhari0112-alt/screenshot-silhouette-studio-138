import { createFileRoute, Link } from "@tanstack/react-router";

import { Rail } from "@/components/kit";
import { PageIntro, pageHead, PublicPage } from "@/components/site/shell";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { CONTRIBUTION_STAGES, type Role } from "@/lib/demo/types";

export const Route = createFileRoute("/how-it-works")({
  head: () => pageHead("How it works", "Steps for communities, NGOs, companies, donors and volunteers, and the contribution stages."),
  component: HowItWorks,
});

const JOURNEYS: { role: Role; label: string; steps: string[] }[] = [
  { role: "beneficiary", label: "Community", steps: ["Choose “I need support” and your language", "Describe the need, place and people affected", "Give consent and get a reference number", "Answer any questions from the reviewer", "Follow milestones and give feedback"] },
  { role: "ngo", label: "NGO", steps: ["Create your organisation profile and add documents", "An admin reviews them and shows exactly what was checked", "Create a project from a verified need", "Apply to company funding opportunities", "Post progress, expenses and the final report"] },
  { role: "corporate", label: "Company", steps: ["Create a company profile and CSR preferences", "Discover projects or publish a funding opportunity", "Review and shortlist proposals", "Do your own due diligence and record the decision", "Transfer directly to the partner and monitor"] },
  { role: "donor", label: "Donor or business", steps: ["Browse projects that need support", "Express interest or list products and services", "Pledge, then confirm with the recipient", "Deliver or transfer directly", "Receive an acknowledgement"] },
  { role: "volunteer", label: "Volunteer", steps: ["Create a profile with your skills", "Apply for opportunities", "Attend on the scheduled date", "The organiser confirms attendance", "Keep your participation record"] },
];

function HowItWorks() {
  return (
    <PublicPage>
      <PageIntro title="How it works" text="Submit a need, verify it, turn it into a project, find partners, record contributions and publish evidence." />
      <div className="shell py-12">
        <Tabs defaultValue="beneficiary">
          <TabsList className="h-auto max-w-full flex-wrap justify-start">
            {JOURNEYS.map((j) => (
              <TabsTrigger key={j.role} value={j.role}>
                {j.label}
              </TabsTrigger>
            ))}
          </TabsList>
          {JOURNEYS.map((j) => (
            <TabsContent key={j.role} value={j.role}>
              <ol className="mt-6 grid gap-4 md:grid-cols-5">
                {j.steps.map((step, i) => (
                  <li key={step} className="rounded-3xl bg-surface p-5">
                    <span className="text-3xl font-bold text-primary">{i + 1}</span>
                    <p className="mt-3 text-sm">{step}</p>
                  </li>
                ))}
              </ol>
              <Button asChild className="mt-6 rounded-full">
                <Link to="/login" search={{ role: j.role }}>
                  Try the {j.label.toLowerCase()} dashboard
                </Link>
              </Button>
            </TabsContent>
          ))}
        </Tabs>

        <h2 className="headline mt-16">Contribution stages</h2>
        <p className="mt-3 max-w-2xl text-muted-foreground">
          Each stage is recorded separately. Transfer, receipt and use need supporting evidence. The portal never holds money.
        </p>
        <div className="mt-8">
          <Rail steps={CONTRIBUTION_STAGES} current={CONTRIBUTION_STAGES.length - 1} />
        </div>
      </div>
    </PublicPage>
  );
}
