import { createFileRoute } from "@tanstack/react-router";

import { DashboardShell } from "@/components/app/dashboard-shell";
import { adminSections } from "@/components/dashboards/admin";
import { pageHead } from "@/components/site/shell";

export const Route = createFileRoute("/admin/{-$section}")({
  head: () => pageHead("Admin console", "Admin console in the Jalgaon CSR Connect prototype."),
  component: Page,
});

function Page() {
  const { section } = Route.useParams();
  return <DashboardShell role="admin" sections={adminSections} current={section} />;
}
