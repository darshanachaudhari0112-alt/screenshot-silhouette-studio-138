import { Link } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";

import type { Section } from "@/components/app/dashboard-shell";
import { ContributionBoard } from "@/components/dashboards/shared";
import { InterestButton } from "@/components/interest-button";
import { DataList, Modal, Panel, SelectField, Stat, Stats, StatusBadge, TextField, useForm } from "@/components/kit";
import { Button } from "@/components/ui/button";
import { isPublicProject, projectTotals } from "@/lib/demo/rules";
import { nextId, orgName, today, useDemo } from "@/lib/demo/store";
import { TALUKAS, type Contribution, type Offer, type User } from "@/lib/demo/types";
import { date, money } from "@/lib/format";

/** A business gives under its organisation; an individual under their own account. */
function useMine(user: User) {
  const { db } = useDemo();
  const id = user.orgId ?? user.id;
  return { id, contributions: db.contributions.filter((c) => c.donorId === id) };
}

function Overview({ user }: { user: User }) {
  const { contributions } = useMine(user);
  return (
    <>
      <Stats>
        <Stat label="My contributions" value={contributions.length} />
        <Stat label="Pledged, not yet sent" value={contributions.filter((c) => ["Interested", "Pledged", "Approved"].includes(c.stage)).length} />
        <Stat label="Confirmed received" value={contributions.filter((c) => ["Received", "Utilised", "Closed"].includes(c.stage)).length} />
        <Stat label="Total value offered" value={money(contributions.reduce((s, c) => s + c.value, 0))} />
      </Stats>
      <Opportunities />
    </>
  );
}

function Opportunities() {
  const { db } = useDemo();
  const open = db.projects.filter((p) => isPublicProject(p) && p.status !== "Completed");
  return (
    <>
      {open.map((p) => (
        <Panel key={p.id} title={p.title} description={`${orgName(db, p.ngoId)} · ${p.village}, ${p.taluka}`} action={<StatusBadge status={p.status} />}>
          <p className="text-sm">{p.summary}</p>
          <p className="mt-2 text-sm text-muted-foreground">
            Needs: {p.supportTypes.join(", ")} · {money(Math.max(0, p.budget - projectTotals(p.id, db.contributions, db.expenses).committed))} of funding still open
          </p>
          <div className="mt-4 flex flex-wrap gap-3">
            <InterestButton projectId={p.id} size="sm" />
            <Button asChild size="sm" variant="outline" className="rounded-full">
              <Link to="/projects/$projectId" params={{ projectId: p.id }}>
                View project
              </Link>
            </Button>
          </div>
        </Panel>
      ))}
    </>
  );
}

function Offers({ user }: { user: User }) {
  const { db, update } = useDemo();
  const { id: ownerId } = useMine(user);
  const form = useForm({ type: "Goods", item: "", quantity: "", value: "", taluka: "" });
  const v = form.values;

  const add = () => {
    const ok = form.check({
      item: !v.item.trim() && "Describe the product or service",
      quantity: !v.quantity.trim() && "Enter a quantity",
      value: !(Number(v.value) > 0) && "Enter an estimated value",
      taluka: !v.taluka && "Choose a taluka",
    });
    if (!ok) return;
    const id = nextId(db.offers, `OFF-${today().slice(0, 4)}-`);
    update(
      (d) =>
        void d.offers.unshift({ id, ownerId, ownerName: user.orgId ? orgName(db, user.orgId) : user.name, type: v.type as Offer["type"], item: v.item.trim(), quantity: v.quantity.trim(), value: Number(v.value), taluka: v.taluka, status: "Listed", date: today() }),
      { action: "Offer listed", entity: id },
    );
    form.reset();
    toast.success("Offer listed");
  };

  return (
    <>
      <Panel title="My offers">
        <DataList
          rows={db.offers.filter((o) => o.ownerId === ownerId)}
          rowKey={(o) => o.id}
          empty="No offers yet"
          columns={[
            { header: "Item", cell: (o) => o.item },
            { header: "Quantity", cell: (o) => o.quantity },
            { header: "Value", cell: (o) => money(o.value) },
            { header: "Listed", cell: (o) => date(o.date) },
            { header: "Status", cell: (o) => <StatusBadge status={o.status} /> },
            {
              header: "",
              cell: (o) =>
                o.status === "Listed" ? (
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() =>
                      update(
                        (d) => {
                          const item = d.offers.find((x) => x.id === o.id);
                          if (item) item.status = "Withdrawn";
                        },
                        { action: "Offer withdrawn", entity: o.id },
                      )
                    }
                  >
                    Withdraw
                  </Button>
                ) : null,
            },
          ]}
        />
      </Panel>
      <Panel title="Offer products or services">
        <div className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <SelectField label="Kind" options={["Goods", "Service", "Expertise"]} value={v.type} onChange={(x) => form.set("type", x)} />
            <TextField label="What are you offering?" value={v.item} onChange={(x) => form.set("item", x)} error={form.errors.item} />
            <TextField label="Quantity" placeholder="e.g. 10 desks" value={v.quantity} onChange={(x) => form.set("quantity", x)} error={form.errors.quantity} />
            <TextField label="Estimated value (₹)" type="number" value={v.value} onChange={(x) => form.set("value", x)} error={form.errors.value} />
            <SelectField label="Taluka" options={TALUKAS} value={v.taluka} onChange={(x) => form.set("taluka", x)} error={form.errors.taluka} />
          </div>
          <Button className="rounded-full" onClick={add}>
            List offer
          </Button>
        </div>
      </Panel>
    </>
  );
}

function Pledges({ user }: { user: User }) {
  return <ContributionBoard list={useMine(user).contributions} as="donor" empty="No pledges yet. Express interest in a project first." />;
}

function Delivery({ user }: { user: User }) {
  const list = useMine(user).contributions.filter((c) => ["Approved", "Transferred", "Received"].includes(c.stage));
  return <ContributionBoard list={list} as="donor" empty="Nothing is on its way right now" />;
}

function Acknowledgements({ user }: { user: User }) {
  const { db } = useDemo();
  const [shown, setShown] = useState<Contribution | null>(null);
  const list = useMine(user).contributions.filter((c) => ["Received", "Utilised", "Closed"].includes(c.stage));
  const project = shown ? db.projects.find((p) => p.id === shown.projectId) : undefined;
  return (
    <>
      <ContributionBoard list={list} as="view" empty="Acknowledgements appear once a partner confirms receipt" onAcknowledge={setShown} />
      <Modal open={Boolean(shown)} onClose={() => setShown(null)} title="Acknowledgement">
        {shown && project ? (
          <div className="space-y-3 text-sm">
            <p className="text-base">
              {orgName(db, project.ngoId)} acknowledges receipt of <strong>{shown.description}</strong> ({shown.type},{" "}
              {money(shown.value)}) from {shown.donorName} for “{project.title}”.
            </p>
            <p>Reference: {shown.id}</p>
            <p className="rounded-xl bg-warning-soft p-3 text-warning">
              Sample acknowledgement from a prototype. It is not a tax receipt or CSR certificate.
            </p>
            <Button className="no-print rounded-full" onClick={() => window.print()}>
              Print or save as PDF
            </Button>
          </div>
        ) : null}
      </Modal>
    </>
  );
}

export const donorSections: Section[] = [
  { id: "overview", label: "Overview", render: (u) => <Overview user={u} /> },
  { id: "opportunities", label: "Contribution opportunities", render: () => <Opportunities /> },
  { id: "offers", label: "Offer products and services", render: (u) => <Offers user={u} /> },
  { id: "pledges", label: "My pledges", render: (u) => <Pledges user={u} /> },
  { id: "delivery", label: "Delivery and receipt", render: (u) => <Delivery user={u} /> },
  { id: "acknowledgements", label: "Acknowledgements", render: (u) => <Acknowledgements user={u} /> },
];
