import { Link } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";

import type { Section } from "@/components/app/dashboard-shell";
import { ContributionBoard, OrgProfile, ProjectMonitor, ToggleChips } from "@/components/dashboards/shared";
import {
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
import { Button } from "@/components/ui/button";
import { isPublicProject, projectTotals } from "@/lib/demo/rules";
import { nextId, orgName, today, useDemo } from "@/lib/demo/store";
import {
  CATEGORIES,
  CONTRIBUTION_TYPES,
  TALUKAS,
  type Application,
  type Category,
  type Contribution,
  type Project,
  type User,
} from "@/lib/demo/types";
import { date, downloadCsv, money } from "@/lib/format";

/** A company only ever sees applications to its own opportunities. */
function useCompany(user: User) {
  const { db } = useDemo();
  const id = user.orgId ?? "";
  const opportunities = db.opportunities.filter((o) => o.companyId === id);
  const applications = db.applications.filter((a) => a.status !== "Draft" && opportunities.some((o) => o.id === a.opportunityId));
  const contributions = db.contributions.filter((c) => c.donorId === id);
  const supported = db.projects.filter(
    (p) => contributions.some((c) => c.projectId === p.id) || applications.some((a) => a.projectId === p.id && a.status === "Approved"),
  );
  return { id, org: db.orgs.find((o) => o.id === id), opportunities, applications, contributions, supported };
}

function Overview({ user }: { user: User }) {
  const c = useCompany(user);
  return (
    <>
      <Stats>
        <Stat label="Open opportunities" value={c.opportunities.filter((o) => o.status === "Open").length} />
        <Stat label="Applications to review" value={c.applications.filter((a) => ["Submitted", "Under Review"].includes(a.status)).length} />
        <Stat label="Projects supported" value={c.supported.length} />
        <Stat label="Committed value" value={money(c.contributions.filter((x) => x.stage !== "Interested" && x.stage !== "Pledged").reduce((s, x) => s + x.value, 0))} />
      </Stats>
      <ProjectMonitor projects={c.supported} empty="You are not supporting a project yet. Start with Discover projects." />
    </>
  );
}

function Preferences({ user }: { user: User }) {
  const { update } = useDemo();
  const { id, org } = useCompany(user);
  const form = useForm({
    sectors: (org?.sectors ?? []) as string[],
    talukas: org?.focusTalukas ?? [],
    min: String(org?.budgetMin ?? ""),
    max: String(org?.budgetMax ?? ""),
  });
  const v = form.values;
  const save = () => {
    const ok = form.check({
      max: Number(v.min) > 0 && Number(v.max) > 0 && Number(v.max) < Number(v.min) && "Maximum is below the minimum",
    });
    if (!ok) return;
    update(
      (d) => {
        const o = d.orgs.find((x) => x.id === id);
        if (o) Object.assign(o, { sectors: v.sectors, focusTalukas: v.talukas, budgetMin: Number(v.min) || 0, budgetMax: Number(v.max) || 0 });
      },
      { action: "CSR preferences saved", entity: id },
    );
    toast.success("Preferences saved. Project matches are updated.");
  };
  return (
    <Panel title="CSR focus and preferences" description="Used to explain why a project matches. There is no hidden ranking.">
      <div className="space-y-5">
        <ToggleChips label="Focus areas" options={CATEGORIES} selected={v.sectors} onChange={(x) => form.set("sectors", x)} />
        <ToggleChips label="Preferred talukas" options={TALUKAS} selected={v.talukas} onChange={(x) => form.set("talukas", x)} />
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField label="Minimum budget (₹)" type="number" value={v.min} onChange={(x) => form.set("min", x)} />
          <TextField label="Maximum budget (₹)" type="number" value={v.max} onChange={(x) => form.set("max", x)} error={form.errors.max} />
        </div>
        <Button className="rounded-full" onClick={save}>
          Save preferences
        </Button>
      </div>
    </Panel>
  );
}

function useShortlist(companyId: string) {
  const { db, update } = useDemo();
  const has = (projectId: string) => db.shortlist.some((s) => s.companyId === companyId && s.projectId === projectId);
  const toggle = (projectId: string) =>
    update(
      (d) => {
        d.shortlist = has(projectId)
          ? d.shortlist.filter((s) => !(s.companyId === companyId && s.projectId === projectId))
          : [...d.shortlist, { companyId, projectId }];
      },
      { action: has(projectId) ? "Removed from shortlist" : "Shortlisted", entity: projectId },
    );
  return { has, toggle };
}

function DiscoverCard({ project, reasons, companyId }: { project: Project; reasons: string[]; companyId: string }) {
  const { db } = useDemo();
  const shortlist = useShortlist(companyId);
  return (
    <Panel title={project.title} description={`${orgName(db, project.ngoId)} · ${project.village}, ${project.taluka} · ${money(project.budget)}`} action={<StatusBadge status={project.status} />}>
      <p className="text-sm text-muted-foreground">{project.summary}</p>
      <p className="mt-2 text-sm">
        <strong>Why this matches: </strong>
        {reasons.length ? reasons.join(", ") : "No preference matches"}
      </p>
      <div className="mt-4 flex flex-wrap gap-3">
        <Button size="sm" className="rounded-full" variant={shortlist.has(project.id) ? "secondary" : "default"} onClick={() => shortlist.toggle(project.id)}>
          {shortlist.has(project.id) ? "Remove from shortlist" : "Shortlist"}
        </Button>
        <Button asChild size="sm" variant="outline" className="rounded-full">
          <Link to="/projects/$projectId" params={{ projectId: project.id }}>
            View project
          </Link>
        </Button>
      </div>
    </Panel>
  );
}

function Discover({ user }: { user: User }) {
  const { db } = useDemo();
  const { id, org } = useCompany(user);
  const ranked = db.projects
    .filter((p) => isPublicProject(p) && p.status !== "Completed")
    .map((project) => ({
      project,
      reasons: [
        org?.sectors.includes(project.category) ? `theme (${project.category})` : "",
        org?.focusTalukas?.includes(project.taluka) ? `taluka (${project.taluka})` : "",
        org?.budgetMax && project.budget >= (org.budgetMin ?? 0) && project.budget <= org.budgetMax ? "budget fits your range" : "",
      ].filter(Boolean),
    }))
    .sort((a, b) => b.reasons.length - a.reasons.length);
  return (
    <>
      {ranked.map((r) => (
        <DiscoverCard key={r.project.id} {...r} companyId={id} />
      ))}
    </>
  );
}

function Rfp({ user }: { user: User }) {
  const { db, update } = useDemo();
  const { id: companyId, opportunities } = useCompany(user);
  const form = useForm({ title: "", theme: "", geography: "", min: "", max: "", eligibility: "", deadline: "", questions: "" });
  const v = form.values;

  const publish = () => {
    const ok = form.check({
      title: !v.title.trim() && "Enter a title",
      theme: !v.theme && "Choose a theme",
      geography: !v.geography.trim() && "Enter the area",
      min: !(Number(v.min) > 0) && "Enter an amount",
      max: !(Number(v.max) >= Number(v.min) && Number(v.max) > 0) && "Must be at least the minimum",
      eligibility: !v.eligibility.trim() && "Describe eligibility",
      deadline: !(v.deadline >= today()) && "Choose today or a later date",
      questions: !v.questions.trim() && "Add one question for applicants",
    });
    if (!ok) return;
    const id = nextId(db.opportunities, `OPP-${today().slice(0, 4)}-`);
    update(
      (d) =>
        void d.opportunities.unshift({ id, companyId, title: v.title.trim(), theme: v.theme as Category, geography: v.geography.trim(), budgetMin: Number(v.min), budgetMax: Number(v.max), eligibility: v.eligibility.trim(), deadline: v.deadline, questions: v.questions.trim(), status: "Open" }),
      { action: "Opportunity published", entity: id },
    );
    form.reset();
    toast.success("Opportunity published");
  };

  return (
    <>
      <Panel title="Your opportunities">
        <DataList
          rows={opportunities}
          rowKey={(o) => o.id}
          empty="No opportunities published"
          columns={[
            { header: "Title", cell: (o) => o.title },
            { header: "Deadline", cell: (o) => date(o.deadline) },
            { header: "Status", cell: (o) => <StatusBadge status={o.status === "Open" && o.deadline >= today() ? "Open" : "Closed"} /> },
            {
              header: "",
              cell: (o) =>
                o.status === "Open" ? (
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() =>
                      update(
                        (d) => {
                          const item = d.opportunities.find((x) => x.id === o.id);
                          if (item) item.status = "Closed";
                        },
                        { action: "Opportunity closed", entity: o.id },
                      )
                    }
                  >
                    Close
                  </Button>
                ) : null,
            },
          ]}
        />
      </Panel>
      <Panel title="Publish a funding opportunity">
        <div className="space-y-4">
          <TextField label="Title" value={v.title} onChange={(x) => form.set("title", x)} error={form.errors.title} />
          <div className="grid gap-4 sm:grid-cols-2">
            <SelectField label="Theme" options={CATEGORIES} value={v.theme} onChange={(x) => form.set("theme", x)} error={form.errors.theme} />
            <TextField label="Geography" value={v.geography} onChange={(x) => form.set("geography", x)} error={form.errors.geography} />
            <TextField label="Budget from (₹)" type="number" value={v.min} onChange={(x) => form.set("min", x)} error={form.errors.min} />
            <TextField label="Budget to (₹)" type="number" value={v.max} onChange={(x) => form.set("max", x)} error={form.errors.max} />
            <TextField label="Deadline" type="date" value={v.deadline} onChange={(x) => form.set("deadline", x)} error={form.errors.deadline} />
          </div>
          <TextArea label="Eligibility" rows={2} value={v.eligibility} onChange={(x) => form.set("eligibility", x)} error={form.errors.eligibility} />
          <TextArea label="Proposal question" rows={2} value={v.questions} onChange={(x) => form.set("questions", x)} error={form.errors.questions} />
          <Button className="rounded-full" onClick={publish}>
            Publish
          </Button>
        </div>
      </Panel>
    </>
  );
}

function Review({ application: a, user, onDone }: { application: Application; user: User; onDone: () => void }) {
  const { db, update } = useDemo();
  const ngo = db.orgs.find((o) => o.id === a.ngoId);
  const form = useForm({ score: String(a.score ?? ""), comment: "" });
  const final = ["Approved", "Rejected", "Withdrawn"].includes(a.status);

  const decide = (status: Application["status"]) => {
    const needsComment = status === "Clarification" || status === "Rejected" || status === "Approved";
    const score = Number(form.values.score);
    const ok = form.check({
      comment: needsComment && !form.values.comment.trim() && "Add a comment explaining this decision",
      score: form.values.score !== "" && (score < 0 || score > 100) && "Score from 0 to 100",
    });
    if (!ok) return;
    update(
      (d) => {
        const item = d.applications.find((x) => x.id === a.id);
        if (!item) return;
        item.status = status;
        if (form.values.score !== "") item.score = score;
        item.history.push({
          date: today(),
          by: user.name,
          text: `${status}${form.values.comment.trim() ? `: ${form.values.comment.trim()}` : ""}`,
        });
      },
      { action: `Application ${status.toLowerCase()}`, entity: a.id },
    );
    toast.success(`Recorded: ${status}`);
    onDone();
  };

  return (
    <div className="space-y-4 text-sm">
      <p>
        <strong>{orgName(db, a.ngoId)}</strong> · requests {money(a.budget)} · organisation <StatusBadge status={ngo?.status ?? "Draft"} />
      </p>
      <p>
        Documents checked:{" "}
        {ngo?.documents.filter((d) => d.status === "Reviewed").map((d) => `${d.name} (${date(d.reviewedAt)})`).join(", ") || "none"}
      </p>
      {(
        [
          ["Narrative", a.narrative],
          ["Milestones", a.milestones],
          ["Team", a.team],
          ["Experience", a.experience],
        ] as const
      ).map(([label, text]) => (
        <div key={label}>
          <p className="font-semibold">{label}</p>
          <p className="whitespace-pre-line">{text}</p>
        </div>
      ))}
      <div>
        <p className="font-semibold">Decision history</p>
        <ul>
          {a.history.map((h, i) => (
            <li key={i}>
              {date(h.date)} · {h.by}: {h.text}
            </li>
          ))}
        </ul>
      </div>
      {final ? null : (
        <>
          <TextField label="Score (0 to 100)" type="number" value={form.values.score} onChange={(x) => form.set("score", x)} error={form.errors.score} />
          <TextArea label="Comment" rows={2} value={form.values.comment} onChange={(x) => form.set("comment", x)} error={form.errors.comment} />
          <p className="text-muted-foreground">Complete your own legal, financial and field checks before approving.</p>
          <div className="flex flex-wrap gap-2">
            <Button onClick={() => decide("Approved")}>Approve</Button>
            <Button variant="secondary" onClick={() => decide("Shortlisted")}>Shortlist</Button>
            <Button variant="secondary" onClick={() => decide("Under Review")}>Save review</Button>
            <Button variant="outline" onClick={() => decide("Clarification")}>Ask for clarification</Button>
            <Button variant="destructive" onClick={() => decide("Rejected")}>Reject</Button>
          </div>
        </>
      )}
    </div>
  );
}

function Applications({ user, only }: { user: User; only?: Application["status"] }) {
  const { db } = useDemo();
  const { applications } = useCompany(user);
  const [openId, setOpenId] = useState<string | null>(null);
  const open = applications.find((a) => a.id === openId);
  return (
    <Panel title={only ? "Shortlisted proposals" : "Applications received"}>
      <DataList
        rows={only ? applications.filter((a) => a.status === only) : applications}
        rowKey={(a) => a.id}
        empty="No applications here yet"
        columns={[
          { header: "Proposal", cell: (a) => a.title },
          { header: "NGO", cell: (a) => orgName(db, a.ngoId) },
          { header: "Amount", cell: (a) => money(a.budget) },
          { header: "Score", cell: (a) => a.score ?? "—" },
          { header: "Status", cell: (a) => <StatusBadge status={a.status} /> },
          { header: "", cell: (a) => <Button size="sm" variant="outline" onClick={() => setOpenId(a.id)}>Review</Button> },
        ]}
      />
      <Modal open={Boolean(open)} onClose={() => setOpenId(null)} title={open?.title ?? "Review"}>
        {open ? <Review application={open} user={user} onDone={() => setOpenId(null)} /> : null}
      </Modal>
    </Panel>
  );
}

function Shortlist({ user }: { user: User }) {
  const { db } = useDemo();
  const { id } = useCompany(user);
  const shortlist = useShortlist(id);
  const projects = db.projects.filter((p) => shortlist.has(p.id));
  return (
    <>
      {projects.length ? null : <EmptyState title="No shortlisted projects" />}
      {projects.map((p) => (
        <DiscoverCard key={p.id} project={p} reasons={["you shortlisted it"]} companyId={id} />
      ))}
      <Applications user={user} only="Shortlisted" />
    </>
  );
}

function Decisions({ user }: { user: User }) {
  const { applications } = useCompany(user);
  const rows = applications
    .flatMap((a) => a.history.map((h, i) => ({ ...h, key: `${a.id}-${i}`, title: a.title })))
    .sort((a, b) => b.date.localeCompare(a.date));
  return (
    <Panel title="Decision log" description="Entries cannot be edited or removed.">
      <DataList
        rows={rows}
        rowKey={(r) => r.key}
        columns={[
          { header: "Date", cell: (r) => date(r.date) },
          { header: "Proposal", cell: (r) => r.title },
          { header: "By", cell: (r) => r.by },
          { header: "Entry", cell: (r) => r.text },
        ]}
      />
    </Panel>
  );
}

function Commitments({ user }: { user: User }) {
  const { db, update } = useDemo();
  const { id: companyId, contributions } = useCompany(user);
  const form = useForm({ projectId: "", type: "Money", description: "", value: "" });
  const v = form.values;
  const open = db.projects.filter((p) => isPublicProject(p) && p.status !== "Completed");

  const record = () => {
    const ok = form.check({
      projectId: !v.projectId && "Choose a project",
      description: !v.description.trim() && "Describe the commitment",
      value: !(Number(v.value) > 0) && "Enter a value above zero",
    });
    if (!ok) return;
    const id = nextId(db.contributions, `CON-${today().slice(0, 4)}-`);
    const item: Contribution = {
      id,
      projectId: v.projectId,
      donorId: companyId,
      donorName: orgName(db, companyId),
      donorKind: "CSR",
      type: v.type as Contribution["type"],
      description: v.description.trim(),
      value: Number(v.value),
      stage: "Pledged",
      date: today(),
      history: [{ stage: "Pledged", date: today(), by: user.name }],
    };
    update((d) => void d.contributions.unshift(item), { action: "Commitment recorded", entity: id });
    form.reset();
    toast.success("Recorded as Pledged. Funds move directly to the partner, outside this portal.");
  };

  return (
    <>
      <Panel title="Record a commitment">
        <div className="space-y-4">
          <SelectField label="Project" options={open.map((p) => ({ value: p.id, label: p.title }))} value={v.projectId} onChange={(x) => form.set("projectId", x)} error={form.errors.projectId} />
          <div className="grid gap-4 sm:grid-cols-2">
            <SelectField label="Type" options={CONTRIBUTION_TYPES} value={v.type} onChange={(x) => form.set("type", x)} />
            <TextField label="Amount or value (₹)" type="number" value={v.value} onChange={(x) => form.set("value", x)} error={form.errors.value} />
          </div>
          <TextField label="Description" value={v.description} onChange={(x) => form.set("description", x)} error={form.errors.description} />
          <Button className="rounded-full" onClick={record}>
            Record pledge
          </Button>
        </div>
      </Panel>
      <ContributionBoard list={contributions} as="donor" />
    </>
  );
}

function Monitoring({ user }: { user: User }) {
  const { db, update } = useDemo();
  const { supported } = useCompany(user);
  const form = useForm({ projectId: "", message: "" });
  const send = () => {
    const v = form.values;
    if (!form.check({ projectId: !v.projectId && "Choose a project", message: !v.message.trim() && "Write your feedback" })) return;
    update(
      (d) =>
        void d.cases.unshift({ id: `CASE-${Date.now()}`, kind: "Feedback", userId: user.id, name: user.name, contact: user.contact, projectId: v.projectId, subject: "Donor feedback on project", message: v.message.trim(), severity: "Low", status: "Open", createdAt: today(), notes: [] }),
      { action: "Donor feedback sent", entity: v.projectId },
    );
    form.reset();
    toast.success("Feedback recorded");
  };
  return (
    <>
      <ProjectMonitor projects={supported} empty="Nothing to monitor yet" />
      {supported.length ? (
        <Panel title="Give feedback">
          <div className="space-y-4">
            <SelectField label="Project" options={db.projects.filter((p) => supported.some((s) => s.id === p.id)).map((p) => ({ value: p.id, label: p.title }))} value={form.values.projectId} onChange={(x) => form.set("projectId", x)} error={form.errors.projectId} />
            <TextArea label="Feedback" rows={3} value={form.values.message} onChange={(x) => form.set("message", x)} error={form.errors.message} />
            <Button className="rounded-full" onClick={send}>
              Send feedback
            </Button>
          </div>
        </Panel>
      ) : null}
    </>
  );
}

function Reports({ user }: { user: User }) {
  const { db } = useDemo();
  const { contributions, applications } = useCompany(user);
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const rows = contributions.filter((c) => (!from || c.date >= from) && (!to || c.date <= to));

  return (
    <>
      <Panel title="Contribution report" description="Filter by date, then download. Only your company's records are included.">
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField label="From" type="date" value={from} onChange={setFrom} />
          <TextField label="To" type="date" value={to} onChange={setTo} />
        </div>
        <div className="mt-4">
          <DataList
            rows={rows}
            rowKey={(c) => c.id}
            empty="No contributions in these dates"
            columns={[
              { header: "Date", cell: (c) => date(c.date) },
              { header: "Project", cell: (c) => db.projects.find((p) => p.id === c.projectId)?.title },
              { header: "Value", cell: (c) => money(c.value) },
              { header: "Stage", cell: (c) => <StatusBadge status={c.stage} /> },
              { header: "Utilised on project", cell: (c) => money(projectTotals(c.projectId, db.contributions, db.expenses).spent) },
            ]}
          />
        </div>
        <div className="no-print mt-4 flex flex-wrap gap-3">
          <Button
            className="rounded-full"
            onClick={() =>
              downloadCsv("contributions.csv", [
                ["ID", "Date", "Project", "Type", "Value", "Stage"],
                ...rows.map((c) => [c.id, c.date, db.projects.find((p) => p.id === c.projectId)?.title ?? "", c.type, c.value, c.stage]),
              ])
            }
          >
            Download CSV
          </Button>
          <Button variant="outline" className="rounded-full" onClick={() => window.print()}>
            Print or save as PDF
          </Button>
          <Button
            variant="outline"
            className="rounded-full"
            onClick={() =>
              downloadCsv("applications.csv", [
                ["ID", "Proposal", "NGO", "Amount", "Score", "Status"],
                ...applications.map((a) => [a.id, a.title, orgName(db, a.ngoId), a.budget, a.score ?? "", a.status]),
              ])
            }
          >
            Download applications CSV
          </Button>
        </div>
      </Panel>
    </>
  );
}

export const corporateSections: Section[] = [
  { id: "overview", label: "Overview", render: (u) => <Overview user={u} /> },
  { id: "profile", label: "Company profile", render: (u) => <OrgProfile orgId={u.orgId ?? ""} /> },
  { id: "preferences", label: "CSR focus", render: (u) => <Preferences user={u} /> },
  { id: "discover", label: "Discover projects", render: (u) => <Discover user={u} /> },
  { id: "rfp", label: "Create RFP", render: (u) => <Rfp user={u} /> },
  { id: "applications", label: "Applications", render: (u) => <Applications user={u} /> },
  { id: "shortlist", label: "Shortlist", render: (u) => <Shortlist user={u} /> },
  { id: "decisions", label: "Decision log", render: (u) => <Decisions user={u} /> },
  { id: "commitments", label: "Commitments", render: (u) => <Commitments user={u} /> },
  { id: "monitoring", label: "Project monitoring", render: (u) => <Monitoring user={u} /> },
  { id: "reports", label: "Reports", render: (u) => <Reports user={u} /> },
];
