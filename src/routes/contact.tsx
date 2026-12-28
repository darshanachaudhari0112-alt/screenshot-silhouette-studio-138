import { createFileRoute } from "@tanstack/react-router";

import { CaseForm } from "@/components/case-form";
import { PageIntro, pageHead, PublicPage } from "@/components/site/shell";

export const Route = createFileRoute("/contact")({
  head: () => pageHead("Contact", "Ask the Jalgaon CSR Connect student team a question."),
  component: Contact,
});

function Contact() {
  return (
    <PublicPage>
      <PageIntro title="Contact us" text="Questions about the prototype, partnerships or assisted need submission." />
      <div className="shell max-w-2xl py-10">
        <CaseForm kinds={["Contact"]} />
      </div>
    </PublicPage>
  );
}
