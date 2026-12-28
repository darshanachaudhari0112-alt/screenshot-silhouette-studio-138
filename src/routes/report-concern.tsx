import { createFileRoute } from "@tanstack/react-router";

import { CaseForm } from "@/components/case-form";
import { PageIntro, pageHead, PublicPage } from "@/components/site/shell";

export const Route = createFileRoute("/report-concern")({
  head: () => pageHead("Report a concern", "Report fraud, a privacy problem or a safeguarding concern. Reports are never shown publicly."),
  component: ReportConcern,
});

function ReportConcern() {
  return (
    <PublicPage>
      <PageIntro
        title="Report a concern"
        text="Fraud, conflict of interest, privacy or safeguarding. Reports are confidential, never shown publicly, and get a reference number."
      />
      <div className="shell max-w-2xl py-10">
        <p className="mb-6 text-sm font-semibold">
          This is not an emergency service. In an emergency, call 112.
        </p>
        <CaseForm kinds={["Concern", "Complaint"]} />
      </div>
    </PublicPage>
  );
}
