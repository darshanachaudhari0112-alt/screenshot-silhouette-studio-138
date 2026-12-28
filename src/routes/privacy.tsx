import { createFileRoute } from "@tanstack/react-router";

import { PageIntro, pageHead, PublicPage } from "@/components/site/shell";

export const Route = createFileRoute("/privacy")({
  head: () => pageHead("Privacy notice and terms", "Draft privacy notice and terms of use for the prototype."),
  component: Privacy,
});

const SECTIONS = [
  ["Draft notice", "This is a draft for an academic prototype. It needs review by a legal and data-protection professional before any real use, including under the Digital Personal Data Protection Act, 2023."],
  ["What is stored", "Anything you type in this prototype stays in your own browser. Nothing is sent to a server. Do not enter real personal information."],
  ["What a live version would collect", "Only the data needed to check, deliver and report a project: contact details, need details, organisation documents and contribution evidence."],
  ["What is public", "Limited project details and aggregated beneficiary numbers, only with consent. Names, phone numbers, health or financial details and precise home locations stay private."],
  ["Children", "Stories or photographs involving children need guardian and institutional permission and extra care."],
  ["Your choices", "You can ask to correct or delete information and withdraw consent for public display from the community dashboard."],
  ["Terms", "The portal is not a government service and does not guarantee CSR eligibility, tax benefits or funding. Donors are responsible for their own due diligence. Misuse can lead to suspension."],
];

function Privacy() {
  return (
    <PublicPage>
      <PageIntro title="Privacy notice and terms" />
      <div className="shell max-w-3xl space-y-8 py-10">
        {SECTIONS.map(([title, text]) => (
          <section key={title}>
            <h2 className="text-xl font-semibold">{title}</h2>
            <p className="mt-2 text-muted-foreground">{text}</p>
          </section>
        ))}
      </div>
    </PublicPage>
  );
}
