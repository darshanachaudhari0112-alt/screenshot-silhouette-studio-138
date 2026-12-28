import { createFileRoute } from "@tanstack/react-router";

import { DashboardShell } from "@/components/app/dashboard-shell";
import { donorSections } from "@/components/dashboards/donor";
import { pageHead } from "@/components/site/shell";

export const Route = createFileRoute("/donor/{-$section}")({
  head: () => pageHead("Donor and business dashboard", "Donor and business dashboard in the Jalgaon CSR Connect prototype."),
  component: Page,
});

function Page() {
  const { section } = Route.useParams();
  return <DashboardShell role="donor" sections={donorSections} current={section} />;
}
