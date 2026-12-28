import { Link } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";

import type { Section } from "@/components/app/dashboard-shell";
import {
  Bars,
  CheckField,
  DataList,
  EmptyState,
  Modal,
  Panel,
  SelectField,
  Stat,
  Stats,
  StatusBadge,
  TextArea,
  TextField,
  useForm,
} from "@/components/kit";
import { NeedForm } from "@/components/need-form";
import { Button } from "@/components/ui/button";
import { completionError, verifyNeedError } from "@/lib/demo/rules";
import { ROLE_LABEL } from "@/lib/demo/roles";
import { orgName, today, useDemo } from "@/lib/demo/store";
import {
  NEED_CHECKS,
  type CaseRecord,
  type Database,
  type Need,
  type Organisation,
  type OrgDocument,
  type Project,
  type Role,
  type User,
} from "@/lib/demo/types";
import { date, downloadCsv, money } from "@/lib/format";

const openNeeds = (db: Database) => db.needs.filter((n) => n.status !== "Verified" && n.status !== "Not Approved");
const pendingOrgs = (db: Database) => db.orgs.filter((o) => o.status === "Pending" || o.documents.some((d) => d.status === "Pending"));
const pendingProjects = (db: Database) => db.projects.filter((p) => p.status === "Submitted");

function group<T>(items: T[], key: (item: T) => string, value: (item: T) => number = () => 1): [string, number][] {
  const totals = new Map<string, number>();
  for (const item of items) totals.set(key(item), (totals.get(key(item)) ?? 0) + value(item));
  return [...totals].sort((a, b) => b[1] - a[1]);
}

function Overview() {
  const { db } = useDemo();
  return (
    <>
      <Stats>
        <Stat label="Needs to verify" value={openNeeds(db).length} />
        <Stat label="Organisations to review" value={pendingOrgs(db).length} />
        <Stat label="Projects to approve" value={pendingProjects(db).length} />
        <Stat label="Open complaints and messages" value={db.cases.filter((c) => c.status !== "Closed").length} />
      </Stats>
      <Verification />
    </>
  );
}

function Verification() {
  const { db } = useDemo();
  const queue = [
    ...openNeeds(db).map((n) => ({ id: n.id, type: "Need", title: n.title, status: n.status as string, section: "needs" })),
    ...pendingOrgs(db).map((o) => ({ id: o.id, type: "Organisation", title: o.legalName, status: o.status as string, section: "organisations" })),
    ...pendingProjects(db).map((p) => ({ id: p.id, type: "Project", title: p.title, status: p.status as string, section: "projects" })),
  ];
  return (
    <Panel title="Verification queue">
      <DataList
        rows={queue}
        rowKey={(q) => q.id}
        empty="The queue is clear"
        columns={[
          { header: "Type", cell: (q) => q.type },
          { header: "Title", cell: (q) => q.title },
          { header: "Reference", cell: (q) => q.id },
          { header: "Status", cell: (q) => <StatusBadge status={q.status} /> },
          {
            header: "",
            cell: (q) => (
              <Button asChild size="sm" variant="outline">
                <Link to="/admin/{-$section}" params={{ section: q.section }}>
                  Open
                </Link>
              </Button>
            ),
          },
        ]}
      />
    </Panel>
  );
}

function NeedReview({ need, onDone }: { need: Need; onDone: () => void }) {
  const { db, update } = useDemo();
  const [note, setNote] = useState("");
  const [error, setError] = useState<string>();
  const similar = db.needs.filter((n) => n.id !== need.id && n.category === need.category && (n.taluka === need.taluka || n.village === need.village));
  const projectsNearby = db.projects.filter((p) => p.needId !== need.id && p.category === need.category && p.taluka === need.taluka);

  const patch = (changes: Partial<Need>, action: string, detail = "") =>
    update(
      (d) => {
        const n = d.needs.find((x) => x.id === need.id);
        if (n) Object.assign(n, changes);
      },
      { action, entity: need.id, detail },
    );

  const decide = (status: Need["status"]) => {
    if (status === "Verified") {
      const problem = verifyNeedError(need);
      if (problem) return setError(problem);
      patch({ status, verifiedAt: today() }, "Need verified", `${need.status} → ${status}`);
    } else {
      if (!note.trim()) return setError("Write the reason or question first.");
      patch(
        status === "Need More Information" ? { status, question: note.trim() } : { status, reason: note.trim() },
        status === "Not Approved" ? "Need not approved" : "More information requested",
        note.trim(),
      );
    }
    toast.success(`Need marked ${status}`);
    onDone();
  };

  return (
    <div className="space-y-4 text-sm">
      <p>{need.description}</p>
      <p>
        {need.category} · {need.village}, {need.taluka} · {need.beneficiaryCount} people · {money(need.estimatedCost)} · urgency {need.urgency}
      </p>
      <p>Evidence: {need.evidence.join(", ") || "none attached"}</p>
      <p className="rounded-xl bg-surface p-3">
        Private contact: {need.contactName}, {need.contactPhone}
        {need.assistedBy ? ` · assisted by ${need.assistedBy}` : ""} · public listing {need.consentPublic ? "allowed" : "not allowed"}
      </p>
      {need.answer ? <p>Submitter's answer: {need.answer}</p> : null}
      {similar.length || projectsNearby.length ? (
        <div className="rounded-xl bg-warning-soft p-3 text-warning">
          <p className="font-semibold">Possible duplicates to check (nothing is rejected automatically)</p>
          <ul>
            {similar.map((n) => (
              <li key={n.id}>
                {n.id}: {n.title} ({n.village})
              </li>
            ))}
            {projectsNearby.map((p) => (
              <li key={p.id}>
                {p.id}: {p.title} ({p.village})
              </li>
            ))}
          </ul>
        </div>
      ) : (
        <p className="text-muted-foreground">No similar records found.</p>
      )}
      <fieldset className="space-y-2">
        <legend className="mb-2 font-semibold">Mandatory checks</legend>
        {NEED_CHECKS.map((check) => (
          <CheckField
            key={check}
            label={check}
            checked={need.checks.includes(check)}
            onChange={(on) => {
              setError(undefined);
              patch({ checks: on ? [...need.checks, check] : need.checks.filter((c) => c !== check), ...(need.status === "Submitted" ? { status: "Under Review" } : {}) }, "Verification check changed", `${check}: ${on ? "done" : "not done"}`);
            }}
          />
        ))}
      </fieldset>
      <TextArea label="Reason or question (needed to reject or ask for more)" rows={2} value={note} onChange={(x) => { setNote(x); setError(undefined); }} />
      {error ? (
        <p role="alert" className="text-destructive">
          {error}
        </p>
      ) : null}
      <div className="flex flex-wrap gap-2">
        <Button onClick={() => decide("Verified")}>Verify need</Button>
        <Button variant="outline" onClick={() => decide("Need More Information")}>Ask for information</Button>
        <Button variant="destructive" onClick={() => decide("Not Approved")}>Do not approve</Button>
        <Button variant="ghost" onClick={() => patch({ flagged: !need.flagged }, need.flagged ? "Flag removed" : "Need flagged")}>
          {need.flagged ? "Remove flag" : "Flag"}
        </Button>
      </div>
    </div>
  );
}

function Needs() {
  const { db } = useDemo();
  const [openId, setOpenId] = useState<string | null>(null);
  const need = db.needs.find((n) => n.id === openId);
  return (
    <>
      <Panel title="Need moderation">
        <DataList
          rows={db.needs}
          rowKey={(n) => n.id}
          columns={[
            { header: "Need", cell: (n) => <>{n.flagged ? "⚑ " : ""}{n.title}<br /><span className="text-muted-foreground">{n.id}</span></> },
            { header: "Taluka", cell: (n) => n.taluka },
            { header: "Checks", cell: (n) => `${n.checks.length}/${NEED_CHECKS.length}` },
            { header: "Status", cell: (n) => <StatusBadge status={n.status} /> },
            { header: "", cell: (n) => <Button size="sm" variant="outline" onClick={() => setOpenId(n.id)}>Review</Button> },
          ]}
        />
      </Panel>
      <Modal open={Boolean(need)} onClose={() => setOpenId(null)} title={need?.title ?? "Review"} description={need ? `${need.id} · ${need.status}` : undefined}>
        {need ? <NeedReview need={need} onDone={() => setOpenId(null)} /> : null}
      </Modal>
    </>
  );
}

function OrgReview({ org }: { org: Organisation }) {
  const { update } = useDemo();
  const [note, setNote] = useState("");
  const [error, setError] = useState<string>();

  const setDocument = (doc: OrgDocument, status: OrgDocument["status"]) => {
    if (status !== "Reviewed" && !note.trim()) return setError("Write the reason first.");
    update(
      (d) => {
        const item = d.orgs.find((o) => o.id === org.id)?.documents.find((x) => x.id === doc.id);
        if (item) Object.assign(item, { status, reviewedAt: today(), note: status === "Reviewed" ? undefined : note.trim() });
      },
      { action: `Document ${status.toLowerCase()}`, entity: org.id, detail: doc.name },
    );
  };

  const setOrg = (status: Organisation["status"]) => {
    if (status === "Verified" && (!org.documents.length || org.documents.some((d) => d.status !== "Reviewed")))
      return setError("Review every document before verifying the organisation.");
    if (status === "Rejected" && !note.trim()) return setError("Write the reason first.");
    update(
      (d) => {
        const o = d.orgs.find((x) => x.id === org.id);
        if (o) Object.assign(o, { status, reason: status === "Rejected" ? note.trim() : undefined });
      },
      { action: `Organisation ${status.toLowerCase()}`, entity: org.id, detail: note.trim() },
    );
    toast.success(`Organisation marked ${status}`);
  };

  return (
    <div className="space-y-4 text-sm">
      <p>
        {org.type} · {org.registration || "No registration number"} · {org.address || "No address"}
      </p>
      {org.documents.length ? null : <p className="text-muted-foreground">No documents submitted.</p>}
      <ul className="space-y-3">
        {org.documents.map((doc) => (
          <li key={doc.id} className="rounded-xl border p-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span>
                <strong>{doc.name}</strong> · {doc.fileName} · added {date(doc.uploadedAt)}
              </span>
              <StatusBadge status={doc.status} />
            </div>
            <div className="mt-2 flex flex-wrap gap-2">
              <Button size="sm" onClick={() => setDocument(doc, "Reviewed")}>Mark reviewed</Button>
              <Button size="sm" variant="outline" onClick={() => setDocument(doc, "More information")}>Ask for more</Button>
              <Button size="sm" variant="outline" onClick={() => setDocument(doc, "Rejected")}>Reject</Button>
            </div>
          </li>
        ))}
      </ul>
      <TextArea label="Reason (needed to ask for more or reject)" rows={2} value={note} onChange={(x) => { setNote(x); setError(undefined); }} />
      {error ? (
        <p role="alert" className="text-destructive">
          {error}
        </p>
      ) : null}
      <div className="flex flex-wrap gap-2">
        <Button onClick={() => setOrg("Verified")}>Verify organisation</Button>
        <Button variant="destructive" onClick={() => setOrg("Rejected")}>Reject organisation</Button>
      </div>
    </div>
  );
}

function Organisations() {
  const { db } = useDemo();
  const [openId, setOpenId] = useState<string | null>(null);
  const org = db.orgs.find((o) => o.id === openId);
  return (
    <>
      <Panel title="Organisation review">
        <DataList
          rows={db.orgs}
          rowKey={(o) => o.id}
          columns={[
            { header: "Organisation", cell: (o) => o.legalName },
            { header: "Type", cell: (o) => o.type },
            { header: "Documents", cell: (o) => `${o.documents.filter((d) => d.status === "Reviewed").length}/${o.documents.length} reviewed` },
            { header: "Status", cell: (o) => <StatusBadge status={o.status} /> },
            { header: "", cell: (o) => <Button size="sm" variant="outline" onClick={() => setOpenId(o.id)}>Review</Button> },
          ]}
        />
      </Panel>
      <Modal open={Boolean(org)} onClose={() => setOpenId(null)} title={org?.legalName ?? "Review"} description={org ? `Status: ${org.status}` : undefined}>
        {org ? <OrgReview org={org} /> : null}
      </Modal>
    </>
  );
}

function ProjectReview({ project }: { project: Project }) {
  const { db, update } = useDemo();
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string>();

  const patch = (changes: Partial<Project>, action: string) => {
    update(
      (d) => {
        const p = d.projects.find((x) => x.id === project.id);
        if (p) Object.assign(p, changes);
      },
      { action, entity: project.id, detail: reason.trim() },
    );
    toast.success(action);
    setReason("");
  };
  const needReason = (run: () => void) => (reason.trim() ? run() : setError("Write the reason first."));

  const override = () =>
    needReason(() => {
      const report = { outcomeSummary: "", beneficiaryFeedback: "", lessons: "", evidence: [], overrideReason: reason.trim() };
      const problem = completionError(report, { isAdmin: true });
      if (problem) return setError(problem);
      patch({ status: "Completed", report: { ...report, submittedAt: today() } }, "Project closed by override");
    });

  return (
    <Panel title={project.title} description={`${project.id} · ${orgName(db, project.ngoId)} · ${money(project.budget)}`} action={<StatusBadge status={project.status} />}>
      <p className="text-sm">{project.summary}</p>
      {project.status === "Completed" || project.status === "Rejected" ? null : (
        <div className="mt-4 space-y-3">
          <TextField label={`Reason for ${project.id}`} value={reason} onChange={(x) => { setReason(x); setError(undefined); }} error={error} />
          <div className="flex flex-wrap gap-2">
            {project.status === "Submitted" ? (
              <>
                <Button size="sm" onClick={() => patch({ status: "Applications Open" }, "Project published")}>Publish</Button>
                <Button size="sm" variant="destructive" onClick={() => needReason(() => patch({ status: "Rejected" }, "Project rejected"))}>Reject</Button>
              </>
            ) : (
              <>
                {project.status === "On Hold" ? (
                  <Button size="sm" onClick={() => patch({ status: "Active", holdReason: undefined }, "Project resumed")}>Resume</Button>
                ) : (
                  <Button size="sm" variant="outline" onClick={() => needReason(() => patch({ status: "On Hold", holdReason: reason.trim() }, "Project put on hold"))}>Put on hold</Button>
                )}
                <Button size="sm" variant="outline" onClick={override}>Close by override</Button>
              </>
            )}
          </div>
        </div>
      )}
    </Panel>
  );
}

function Projects() {
  const { db, update } = useDemo();
  const projects = [...db.projects].sort((a, b) => Number(b.status === "Submitted") - Number(a.status === "Submitted"));
  const expenses = db.expenses.filter((e) => e.review !== "Reviewed");
  const review = (id: string, status: "Reviewed" | "Query raised") =>
    update(
      (d) => {
        const e = d.expenses.find((x) => x.id === id);
        if (e) e.review = status;
      },
      { action: `Expense ${status.toLowerCase()}`, entity: id },
    );
  return (
    <>
      <Panel title="Expense evidence to review">
        <DataList
          rows={expenses}
          rowKey={(e) => e.id}
          empty="All expenses are reviewed"
          columns={[
            { header: "Project", cell: (e) => db.projects.find((p) => p.id === e.projectId)?.title },
            { header: "Amount", cell: (e) => money(e.amount) },
            { header: "Receipt", cell: (e) => e.receipt },
            { header: "Review", cell: (e) => <StatusBadge status={e.review} /> },
            {
              header: "",
              cell: (e) => (
                <div className="flex gap-2">
                  <Button size="sm" onClick={() => review(e.id, "Reviewed")}>Accept</Button>
                  <Button size="sm" variant="outline" onClick={() => review(e.id, "Query raised")}>Query</Button>
                </div>
              ),
            },
          ]}
        />
      </Panel>
      {projects.map((p) => (
        <ProjectReview key={p.id} project={p} />
      ))}
    </>
  );
}

function CaseCard({ item }: { item: CaseRecord }) {
  const { update } = useDemo();
  const [note, setNote] = useState("");
  const move = (status: CaseRecord["status"]) => {
    update(
      (d) => {
        const c = d.cases.find((x) => x.id === item.id);
        if (!c) return;
        c.status = status;
        c.notes.push({ date: today(), text: `${status}${note.trim() ? `: ${note.trim()}` : ""}` });
      },
      { action: `Case ${status.toLowerCase()}`, entity: item.id },
    );
    setNote("");
  };
  return (
    <Panel title={item.subject} description={`${item.id} · ${item.kind} · ${item.severity} · ${date(item.createdAt)}`} action={<StatusBadge status={item.status} />}>
      <p className="text-sm">{item.message}</p>
      <p className="mt-2 text-sm text-muted-foreground">
        From {item.name}, {item.contact}
      </p>
      {item.notes.length ? (
        <ul className="mt-3 text-sm">
          {item.notes.map((n, i) => (
            <li key={i}>
              {date(n.date)} · {n.text}
            </li>
          ))}
        </ul>
      ) : null}
      {item.status === "Closed" ? null : (
        <div className="mt-4 space-y-3">
          <TextField label={`Note for ${item.id}`} value={note} onChange={setNote} />
          <div className="flex flex-wrap gap-2">
            <Button size="sm" variant="secondary" onClick={() => move("In review")}>Start review</Button>
            <Button size="sm" variant="outline" onClick={() => move("Escalated")}>Escalate</Button>
            <Button size="sm" onClick={() => move("Closed")}>Close</Button>
          </div>
        </div>
      )}
    </Panel>
  );
}

function Complaints() {
  const { db } = useDemo();
  if (!db.cases.length) return <EmptyState title="No complaints or messages" />;
  return (
    <>
      {db.cases.map((c) => (
        <CaseCard key={c.id} item={c} />
      ))}
    </>
  );
}

function Users({ admin }: { admin: User }) {
  const { db, update } = useDemo();
  const change = (id: string, changes: Partial<User>, action: string) =>
    update(
      (d) => {
        const u = d.users.find((x) => x.id === id);
        if (u) Object.assign(u, changes);
      },
      { action, entity: id },
    );
  return (
    <Panel title="Users and roles" description="Role changes are recorded in the audit log. You cannot change your own account.">
      <DataList
        rows={db.users}
        rowKey={(u) => u.id}
        columns={[
          { header: "Name", cell: (u) => <>{u.name}<br /><span className="text-muted-foreground">{u.contact}</span></> },
          {
            header: "Role",
            cell: (u) =>
              u.id === admin.id || u.orgId ? (
                ROLE_LABEL[u.role]
              ) : (
                <div className="max-w-56">
                  <SelectField label={`Role of ${u.name}`} options={(["beneficiary", "donor", "volunteer", "admin"] as Role[]).map((r) => ({ value: r, label: ROLE_LABEL[r] }))} value={u.role} onChange={(role) => change(u.id, { role: role as Role }, `Role changed to ${role}`)} />
                </div>
              ),
          },
          { header: "Status", cell: (u) => <StatusBadge status={u.status} /> },
          {
            header: "",
            cell: (u) =>
              u.id === admin.id ? null : (
                <Button size="sm" variant="outline" onClick={() => change(u.id, { status: u.status === "Active" ? "Suspended" : "Active" }, u.status === "Active" ? "Account suspended" : "Account restored")}>
                  {u.status === "Active" ? "Suspend" : "Restore"}
                </Button>
              ),
          },
        ]}
      />
    </Panel>
  );
}

function Audit() {
  const { db } = useDemo();
  return (
    <Panel
      title="Audit log"
      description="Newest first. Entries cannot be edited here."
      action={
        <Button size="sm" variant="outline" className="rounded-full" onClick={() => downloadCsv("audit-log.csv", [["Time (UTC)", "Actor", "Role", "Action", "Record", "Detail"], ...db.audit.map((a) => [a.at, a.actor, a.role, a.action, a.entity, a.detail])])}>
          Download CSV
        </Button>
      }
    >
      <DataList
        rows={db.audit.slice(0, 100)}
        rowKey={(a) => a.id}
        columns={[
          { header: "Time (UTC)", cell: (a) => a.at },
          { header: "Who", cell: (a) => a.actor },
          { header: "Action", cell: (a) => a.action },
          { header: "Record", cell: (a) => a.entity },
          { header: "Detail", cell: (a) => a.detail || "—" },
        ]}
      />
    </Panel>
  );
}

function Analytics() {
  const { db } = useDemo();
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const inRange = (d: string) => (!from || d >= from) && (!to || d <= to);
  const needs = db.needs.filter((n) => inRange(n.createdAt));
  const contributions = db.contributions.filter((c) => inRange(c.date));
  const charts: [string, [string, number][], ((n: number) => string)?][] = [
    ["Needs by sector", group(needs, (n) => n.category)],
    ["Needs by taluka", group(needs, (n) => n.taluka)],
    ["Projects by status", group(db.projects, (p) => p.status)],
    ["Project budget by sector", group(db.projects, (p) => p.category, (p) => p.budget), money],
    ["Contribution value by donor type", group(contributions, (c) => c.donorKind, (c) => c.value), money],
    ["Contribution value by stage", group(contributions, (c) => c.stage, (c) => c.value), money],
    ["Outcome targets reached", db.projects.flatMap((p) => p.metrics.filter((m) => m.actual > 0).map((m): [string, number] => [`${m.indicator} (${p.title})`, Math.round((m.actual / m.target) * 100)])), (n) => `${n}%`],
  ];
  return (
    <>
      <Panel title="Date range" description="Applies to needs and contributions.">
        <div className="grid items-end gap-4 sm:grid-cols-3">
          <TextField label="From" type="date" value={from} onChange={setFrom} />
          <TextField label="To" type="date" value={to} onChange={setTo} />
          <Button className="rounded-full" onClick={() => downloadCsv("analytics.csv", [["Chart", "Label", "Value"], ...charts.flatMap(([title, data]) => data.map(([label, n]) => [title, label, n]))])}>
            Download CSV
          </Button>
        </div>
      </Panel>
      <div className="grid gap-6 xl:grid-cols-2">
        {charts.map(([title, data, format]) => (
          <Panel key={title} title={title}>
            <Bars data={data} {...(format ? { format } : {})} />
          </Panel>
        ))}
      </div>
    </>
  );
}

function Content() {
  const { db, update } = useDemo();
  const [announcement, setAnnouncement] = useState(db.announcement);
  const faq = useForm({ question: "", answer: "" });
  const publish = (text: string) => {
    update((d) => void (d.announcement = text.trim()), { action: "Announcement changed", entity: "site" });
    setAnnouncement(text.trim());
    toast.success(text.trim() ? "Announcement shown on the public site" : "Announcement removed");
  };
  const add = () => {
    if (!faq.check({ question: !faq.values.question.trim() && "Enter a question", answer: !faq.values.answer.trim() && "Enter an answer" })) return;
    update((d) => void d.faqs.push({ id: `f-${Date.now()}`, question: faq.values.question.trim(), answer: faq.values.answer.trim() }), { action: "FAQ added", entity: "site" });
    faq.reset();
  };
  return (
    <>
      <Panel title="Site announcement" description="Shown under the menu on public pages.">
        <TextField label="Announcement" value={announcement} onChange={setAnnouncement} />
        <div className="mt-4 flex gap-3">
          <Button className="rounded-full" onClick={() => publish(announcement)}>Save</Button>
          <Button variant="outline" className="rounded-full" onClick={() => publish("")}>Remove</Button>
        </div>
      </Panel>
      <Panel title="FAQ">
        <ul className="divide-y">
          {db.faqs.map((f) => (
            <li key={f.id} className="flex items-center justify-between gap-3 py-2 text-sm">
              <span>{f.question}</span>
              <Button size="sm" variant="ghost" aria-label={`Remove question: ${f.question}`} onClick={() => update((d) => void (d.faqs = d.faqs.filter((x) => x.id !== f.id)), { action: "FAQ removed", entity: "site" })}>
                Remove
              </Button>
            </li>
          ))}
        </ul>
        <div className="mt-4 space-y-4 border-t pt-4">
          <TextField label="New question" value={faq.values.question} onChange={(x) => faq.set("question", x)} error={faq.errors.question} />
          <TextArea label="Answer" rows={3} value={faq.values.answer} onChange={(x) => faq.set("answer", x)} error={faq.errors.answer} />
          <Button className="rounded-full" onClick={add}>Add question</Button>
        </div>
      </Panel>
    </>
  );
}

function Intake() {
  return (
    <Panel title="Assisted intake" description="Submit a need for a community representative, with their consent. Your name is recorded as the helper.">
      <NeedForm assisted />
    </Panel>
  );
}

export const adminSections: Section[] = [
  { id: "overview", label: "Overview", render: () => <Overview /> },
  { id: "verification", label: "Verification queue", render: () => <Verification /> },
  { id: "needs", label: "Need moderation", render: () => <Needs /> },
  { id: "intake", label: "Assisted intake", render: () => <Intake /> },
  { id: "organisations", label: "Organisation review", render: () => <Organisations /> },
  { id: "projects", label: "Project review", render: () => <Projects /> },
  { id: "complaints", label: "Complaints", render: () => <Complaints /> },
  { id: "users", label: "Users and roles", render: (u) => <Users admin={u} /> },
  { id: "audit", label: "Audit log", render: () => <Audit /> },
  { id: "analytics", label: "Analytics", render: () => <Analytics /> },
  { id: "content", label: "Content management", render: () => <Content /> },
];
