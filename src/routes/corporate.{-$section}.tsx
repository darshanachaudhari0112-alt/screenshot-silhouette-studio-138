import { createFileRoute } from "@tanstack/react-router";

import { DashboardShell } from "@/components/app/dashboard-shell";
import { corporateSections } from "@/components/dashboards/corporate";
import { pageHead } from "@/components/site/shell";

export const Route = createFileRoute("/corporate/{-$section}")({
  head: () => pageHead("Corporate CSR dashboard", "Corporate CSR dashboard in the Jalgaon CSR Connect prototype."),
  component: Page,
});

function Page() {
  const { section } = Route.useParams();
  return <DashboardShell role="corporate" sections={corporateSections} current={section} />;
}
