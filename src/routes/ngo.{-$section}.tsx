import { createFileRoute } from "@tanstack/react-router";

import { DashboardShell } from "@/components/app/dashboard-shell";
import { ngoSections } from "@/components/dashboards/ngo";
import { pageHead } from "@/components/site/shell";

export const Route = createFileRoute("/ngo/{-$section}")({
  head: () => pageHead("NGO dashboard", "NGO dashboard in the Jalgaon CSR Connect prototype."),
  component: Page,
});

function Page() {
  const { section } = Route.useParams();
  return <DashboardShell role="ngo" sections={ngoSections} current={section} />;
}
