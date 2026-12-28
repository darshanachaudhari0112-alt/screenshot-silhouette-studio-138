import { createFileRoute, Link } from "@tanstack/react-router";

import { PageIntro, pageHead, PublicPage } from "@/components/site/shell";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { useDemo } from "@/lib/demo/store";

export const Route = createFileRoute("/faq")({
  head: () => pageHead("Frequently asked questions", "Answers about verification, money, privacy and who can use the portal."),
  component: FaqPage,
});

function FaqPage() {
  const { db } = useDemo();
  return (
    <PublicPage>
      <PageIntro title="Frequently asked questions" />
      <div className="shell max-w-3xl py-10">
        <Accordion type="single" collapsible>
          {db.faqs.map((f) => (
            <AccordionItem key={f.id} value={f.id}>
              <AccordionTrigger className="text-base">{f.question}</AccordionTrigger>
              <AccordionContent className="text-muted-foreground">{f.answer}</AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
        <p className="mt-8 text-sm">
          Still unsure?{" "}
          <Link to="/contact" className="font-semibold text-primary">
            Contact us
          </Link>
        </p>
      </div>
    </PublicPage>
  );
}
