import { createFileRoute } from "@tanstack/react-router";

import { DashboardShell } from "@/components/app/dashboard-shell";
import { volunteerSections } from "@/components/dashboards/volunteer";
import { pageHead } from "@/components/site/shell";

export const Route = createFileRoute("/volunteer/{-$section}")({
  head: () => pageHead("Volunteer dashboard", "Volunteer dashboard in the Jalgaon CSR Connect prototype."),
  component: Page,
});

function Page() {
  const { section } = Route.useParams();
  return <DashboardShell role="volunteer" sections={volunteerSections} current={section} />;
}
