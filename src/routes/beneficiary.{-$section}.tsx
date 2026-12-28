import { createFileRoute } from "@tanstack/react-router";

import { DashboardShell } from "@/components/app/dashboard-shell";
import { beneficiarySections } from "@/components/dashboards/beneficiary";
import { pageHead } from "@/components/site/shell";

export const Route = createFileRoute("/beneficiary/{-$section}")({
  head: () => pageHead("Community dashboard", "Community dashboard in the Jalgaon CSR Connect prototype."),
  component: Page,
});

function Page() {
  const { section } = Route.useParams();
  return <DashboardShell role="beneficiary" sections={beneficiarySections} current={section} />;
}
