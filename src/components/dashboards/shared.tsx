/** Screens used by more than one dashboard. */
import { Link } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";

import {
  DataList,
  EmptyState,
  FileField,
  Modal,
  Panel,
  Rail,
  SelectField,
  StatusBadge,
  TextField,
  useForm,
} from "@/components/kit";
import { progressOf, ProgressBar } from "@/components/site/cards";
import { Button } from "@/components/ui/button";
import { nextStage, projectTotals, stageActor, stageError, stageNeedsProof } from "@/lib/demo/rules";
import { orgName, today, useDemo } from "@/lib/demo/store";
import {
  CATEGORIES,
  CONTRIBUTION_STAGES,
  TALUKAS,
  type Contribution,
  type Organisation,
  type Project,
} from "@/lib/demo/types";
import { date, downloadCsv, money } from "@/lib/format";

/** Contribution ledger. `as` decides which next step this person may record. */
export function ContributionBoard({
  list,
  as,
  empty = "No contributions yet",
  onAcknowledge,
}: {
  list: Contribution[];
  as: "donor" | "recipient" | "view";
  empty?: string;
  onAcknowledge?: (contribution: Contribution) => void;
}) {
  const { db, user, update } = useDemo();
  const [active, setActive] = useState<Contribution | null>(null);
  const [proof, setProof] = useState<string[]>([]);
  const [reference, setReference] = useState("");
  const [error, setError] = useState<string>();
  const to = active ? nextStage(active.stage) : null;

  const close = () => {
    setActive(null);
    setProof([]);
    setReference("");
    setError(undefined);
  };

  const advance = () => {
    if (!active || !to || !user) return;
    const evidence = [reference.trim(), ...proof].filter(Boolean).join(", ");
    const problem = stageError(active.stage, to, evidence);
    if (problem) return setError(problem);
    update(
      (d) => {
        const c = d.contributions.find((x) => x.id === active.id);
        if (!c) return;
        c.stage = to;
        c.history.push({ stage: to, date: today(), by: user.name, ...(evidence ? { proof: evidence } : {}) });
      },
      { action: "Contribution updated", entity: active.id, detail: `${active.stage} → ${to}` },
    );
    toast.success(`Marked as ${to}`);
    close();
  };

  if (!list.length) return <EmptyState title={empty} />;

  return (
    <div className="space-y-4">
      {list.map((c) => {
        const next = nextStage(c.stage);
        const project = db.projects.find((p) => p.id === c.projectId);
        const mine = next !== null && stageActor(next) === as;
        return (
          <Panel key={c.id}>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="font-semibold">{c.description}</p>
                <p className="text-sm text-muted-foreground">
                  {c.id} · {c.donorName} · {c.donorKind === "CSR" ? "CSR contribution" : "Voluntary donation"}
                </p>
                <p className="text-sm">
                  {project?.title} · {c.type} · {money(c.value)}
                </p>
              </div>
              <StatusBadge status={c.stage} />
            </div>
            <div className="mt-4">
              <Rail steps={CONTRIBUTION_STAGES} current={CONTRIBUTION_STAGES.indexOf(c.stage)} />
            </div>
            <details className="mt-3 text-sm">
              <summary className="cursor-pointer text-primary">History and evidence</summary>
              <ul className="mt-2 space-y-1">
                {c.history.map((h, i) => (
                  <li key={i}>
                    {date(h.date)}: {h.stage} by {h.by}
                    {h.proof ? ` (evidence: ${h.proof})` : ""}
                  </li>
                ))}
              </ul>
            </details>
            <div className="mt-3 flex flex-wrap items-center gap-3">
              {mine ? (
                <Button size="sm" className="rounded-full" onClick={() => setActive(c)}>
                  Mark as {next}
                </Button>
              ) : next && as !== "view" ? (
                <p className="text-sm text-muted-foreground">
                  Waiting for the {stageActor(next) === "donor" ? "donor" : "implementing partner"} to record “{next}”.
                </p>
              ) : null}
              {onAcknowledge && ["Received", "Utilised", "Closed"].includes(c.stage) ? (
                <Button size="sm" variant="outline" className="rounded-full" onClick={() => onAcknowledge(c)}>
                  View acknowledgement
                </Button>
              ) : null}
            </div>
          </Panel>
        );
      })}
      <Modal open={Boolean(active)} onClose={close} title={`Mark as ${to ?? ""}`} description={active?.description}>
        <div className="space-y-4">
          <p className="text-sm text-muted-foreground">
            {to && stageNeedsProof(to)
              ? "A supporting document or reference is required. Never enter PINs, card or account numbers."
              : "Evidence is optional at this stage."}
          </p>
          <TextField label="Reference (receipt, delivery note or approval number)" value={reference} onChange={(v) => { setReference(v); setError(undefined); }} />
          <FileField label="Evidence file" files={proof} onChange={(v) => { setProof(v); setError(undefined); }} />
          {error ? (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          ) : null}
          <Button className="rounded-full" onClick={advance}>
            Confirm
          </Button>
        </div>
      </Modal>
    </div>
  );
}

/** Progress and money summary for a set of projects, with CSV export. */
export function ProjectMonitor({ projects, empty }: { projects: Project[]; empty: string }) {
  const { db } = useDemo();
  const totals = (p: Project) => projectTotals(p.id, db.contributions, db.expenses);

  const exportCsv = () =>
    downloadCsv("project-report.csv", [
      ["ID", "Project", "Partner", "Status", "Budget", "Committed", "Received", "Utilised", "Progress %"],
      ...projects.map((p) => {
        const t = totals(p);
        return [p.id, p.title, orgName(db, p.ngoId), p.status, p.budget, t.committed, t.received, t.spent, progressOf(p)];
      }),
    ]);

  if (!projects.length) return <EmptyState title={empty} />;
  return (
    <>
      <div className="flex justify-end">
        <Button variant="outline" size="sm" className="rounded-full" onClick={exportCsv}>
          Download CSV
        </Button>
      </div>
      {projects.map((p) => {
        const t = totals(p);
        const last = p.updates.at(-1);
        return (
          <Panel key={p.id} title={p.title} description={orgName(db, p.ngoId)} action={<StatusBadge status={p.status} />}>
            <ProgressBar value={progressOf(p)} label={`${p.title} progress`} />
            <p className="mt-2 text-sm">
              {progressOf(p)}% complete · received {money(t.received)} · utilised {money(t.spent)} of {money(p.budget)}
            </p>
            <p className="mt-2 text-sm text-muted-foreground">
              {last ? `Latest update ${date(last.date)}: ${last.text}` : "No progress updates yet."}
            </p>
            {p.status !== "Submitted" && p.status !== "Rejected" ? (
              <Link to="/projects/$projectId" params={{ projectId: p.id }} className="mt-3 inline-block text-sm font-semibold text-primary">
                Full report ›
              </Link>
            ) : null}
          </Panel>
        );
      })}
    </>
  );
}

export function OrgProfile({ orgId }: { orgId: string }) {
  const { db, update } = useDemo();
  const org = db.orgs.find((o) => o.id === orgId);
  const form = useForm({
    legalName: org?.legalName ?? "",
    registration: org?.registration ?? "",
    address: org?.address ?? "",
    taluka: org?.taluka ?? "",
    contactEmail: org?.contactEmail ?? "",
    website: org?.website ?? "",
    sectors: (org?.sectors ?? []) as string[],
  });
  const v = form.values;
  if (!org) return <EmptyState title="No organisation on this account" />;

  const save = (event: React.FormEvent) => {
    event.preventDefault();
    const ok = form.check({
      legalName: !v.legalName.trim() && "Enter the legal name",
      registration: !v.registration.trim() && "Enter the registration, CIN or Udyam number",
      address: !v.address.trim() && "Enter the address",
      contactEmail: !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.contactEmail) && "Enter a valid email",
    });
    if (!ok) return;
    const critical = v.legalName !== org.legalName || v.registration !== org.registration;
    const reReview = critical && org.status === "Verified";
    update(
      (d) => {
        const o = d.orgs.find((x) => x.id === orgId);
        if (!o) return;
        Object.assign(o, v, { sectors: v.sectors as Organisation["sectors"] });
        if (reReview) o.status = "Pending";
      },
      { action: "Profile saved", entity: orgId, detail: reReview ? "Sent for re-review" : "" },
    );
    toast.success(reReview ? "Saved. Key details changed, so the profile will be reviewed again." : "Profile saved");
  };

  return (
    <Panel action={<StatusBadge status={org.status} />} title="Organisation profile" description="Changing the legal name or registration number triggers a new review.">
      <form onSubmit={save} noValidate className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField label="Legal name" required value={v.legalName} onChange={(x) => form.set("legalName", x)} error={form.errors.legalName} />
          <TextField label="Registration / CIN / Udyam number" required value={v.registration} onChange={(x) => form.set("registration", x)} error={form.errors.registration} />
          <TextField label="Address" required value={v.address} onChange={(x) => form.set("address", x)} error={form.errors.address} />
          <SelectField label="Taluka" options={TALUKAS} value={v.taluka} onChange={(x) => form.set("taluka", x)} />
          <TextField label="Contact email" required type="email" value={v.contactEmail} onChange={(x) => form.set("contactEmail", x)} error={form.errors.contactEmail} />
          <TextField label="Website" value={v.website} onChange={(x) => form.set("website", x)} />
        </div>
        <ToggleChips
          label="Sectors"
          options={CATEGORIES}
          selected={v.sectors}
          onChange={(x) => form.set("sectors", x)}
        />
        <Button type="submit" className="rounded-full">
          Save profile
        </Button>
      </form>
    </Panel>
  );
}

export function ToggleChips({
  label,
  options,
  selected,
  onChange,
}: {
  label: string;
  options: readonly string[];
  selected: string[];
  onChange: (next: string[]) => void;
}) {
  return (
    <fieldset>
      <legend className="mb-2 text-sm font-medium">{label}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map((option) => {
          const on = selected.includes(option);
          return (
            <Button
              key={option}
              type="button"
              size="sm"
              variant={on ? "default" : "outline"}
              aria-pressed={on}
              className="rounded-full"
              onClick={() => onChange(on ? selected.filter((s) => s !== option) : [...selected, option])}
            >
              {option}
            </Button>
          );
        })}
      </div>
    </fieldset>
  );
}

export function OrgDocuments({ orgId }: { orgId: string }) {
  const { db, update } = useDemo();
  const org = db.orgs.find((o) => o.id === orgId);
  const form = useForm({ name: "", files: [] as string[] });
  if (!org) return <EmptyState title="No organisation on this account" />;

  const upload = () => {
    const ok = form.check({
      name: !form.values.name && "Choose the document type",
      files: !form.values.files.length && "Choose a file",
    });
    if (!ok) return;
    update(
      (d) => {
        const o = d.orgs.find((x) => x.id === orgId);
        if (!o) return;
        o.documents.push({
          id: `d-${Date.now()}`,
          name: form.values.name,
          fileName: form.values.files.join(", "),
          status: "Pending",
          uploadedAt: today(),
        });
        if (o.status !== "Verified") o.status = "Pending";
      },
      { action: "Document added", entity: orgId, detail: form.values.name },
    );
    form.reset();
    toast.success("Added to the review queue");
  };

  return (
    <>
      <Panel title="Verification checklist" description="Reviewers record exactly which documents they checked and when." action={<StatusBadge status={org.status} />}>
        {org.reason ? <p className="mb-4 rounded-xl bg-warning-soft p-3 text-sm text-warning">Reviewer note: {org.reason}</p> : null}
        <DataList
          rows={org.documents}
          rowKey={(d) => d.id}
          empty="No documents added yet"
          columns={[
            { header: "Document", cell: (d) => d.name },
            { header: "File", cell: (d) => d.fileName },
            { header: "Status", cell: (d) => <StatusBadge status={d.status} /> },
            { header: "Checked", cell: (d) => date(d.reviewedAt) },
            { header: "Note", cell: (d) => d.note ?? "—" },
          ]}
        />
      </Panel>
      <Panel title="Add a document">
        <div className="space-y-4">
          <SelectField
            label="Document type"
            options={["Registration certificate", "CSR-1 registration", "PAN / CIN", "12A / 80G certificates", "Audit or activity report"]}
            value={form.values.name}
            onChange={(x) => form.set("name", x)}
            error={form.errors.name}
          />
          <FileField label="File" files={form.values.files} onChange={(x) => form.set("files", x)} error={form.errors.files} />
          <Button className="rounded-full" onClick={upload}>
            Submit for review
          </Button>
        </div>
      </Panel>
    </>
  );
}
