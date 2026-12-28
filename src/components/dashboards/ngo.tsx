import { Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";

import type { Section } from "@/components/app/dashboard-shell";
import { ContributionBoard, OrgDocuments, OrgProfile, ProjectMonitor, ToggleChips } from "@/components/dashboards/shared";
import {
  DataList,
  EmptyState,
  FileField,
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
import { applyError, completionError, projectTotals } from "@/lib/demo/rules";
import { nextId, orgName, today, useDemo } from "@/lib/demo/store";
import {
  SUPPORT_TYPES,
  type Application,
  type Milestone,
  type Opportunity,
  type Project,
  type User,
} from "@/lib/demo/types";
import { date, downloadCsv, money } from "@/lib/format";

const useMyProjects = (user: User) => useDemo().db.projects.filter((p) => p.ngoId === user.orgId);

function Overview({ user }: { user: User }) {
  const { db } = useDemo();
  const projects = useMyProjects(user);
  const org = db.orgs.find((o) => o.id === user.orgId);
  return (
    <>
      <Stats>
        <Stat label="Projects" value={projects.length} />
        <Stat label="Active" value={projects.filter((p) => p.status === "Active").length} />
        <Stat label="Applications" value={db.applications.filter((a) => a.ngoId === user.orgId).length} />
        <Stat label="Funds received" value={money(projects.reduce((s, p) => s + projectTotals(p.id, db.contributions, db.expenses).received, 0))} />
      </Stats>
      {org && org.status !== "Verified" ? (
        <Panel title="Finish verification" description="Complete your profile and add documents to apply for CSR opportunities." action={<StatusBadge status={org.status} />}>
          <Button asChild className="rounded-full">
            <Link to="/ngo/{-$section}" params={{ section: "profile" }}>
              Complete profile
            </Link>
          </Button>
        </Panel>
      ) : null}
      <ProjectMonitor projects={projects} empty="No projects yet. Create one from a verified need." />
    </>
  );
}

function Projects({ user }: { user: User }) {
  const projects = useMyProjects(user);
  return (
    <Panel
      title="My projects"
      action={
        <Button asChild size="sm" className="rounded-full">
          <Link to="/ngo/{-$section}" params={{ section: "create" }}>
            Create project
          </Link>
        </Button>
      }
    >
      <DataList
        rows={projects}
        rowKey={(p) => p.id}
        columns={[
          { header: "Project", cell: (p) => <><strong>{p.title}</strong><br /><span className="text-muted-foreground">{p.id}</span></> },
          { header: "Where", cell: (p) => `${p.village}, ${p.taluka}` },
          { header: "Budget", cell: (p) => money(p.budget) },
          { header: "Status", cell: (p) => <StatusBadge status={p.status} /> },
          {
            header: "",
            cell: (p) =>
              p.status !== "Submitted" && p.status !== "Rejected" ? (
                <Link to="/projects/$projectId" params={{ projectId: p.id }} className="font-semibold text-primary">
                  Open
                </Link>
              ) : (
                <span className="text-muted-foreground">Awaiting admin</span>
              ),
          },
        ]}
      />
    </Panel>
  );
}

function CreateProject({ user }: { user: User }) {
  const { db, update } = useDemo();
  const navigate = useNavigate();
  const [newNeed, setNewNeed] = useState(false);
  const available = db.needs.filter((n) => n.status === "Verified" && !db.projects.some((p) => p.needId === n.id && p.status !== "Rejected"));
  const form = useForm({
    needId: "",
    title: "",
    summary: "",
    budget: "",
    start: "",
    end: "",
    milestone1: "",
    due1: "",
    milestone2: "",
    due2: "",
    indicator: "",
    target: "",
    support: [] as string[],
  });
  const v = form.values;

  const chooseNeed = (id: string) => {
    const need = db.needs.find((n) => n.id === id);
    if (!need) return;
    form.reset({ ...v, needId: id, title: need.title, summary: need.description, budget: String(need.estimatedCost), support: need.supportTypes });
  };

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    const ok = form.check({
      needId: !v.needId && "Choose a verified need",
      title: !v.title.trim() && "Enter a title",
      summary: !v.summary.trim() && "Describe the scope and objectives",
      budget: !(Number(v.budget) > 0) && "Enter a budget above zero",
      start: !v.start && "Choose a start date",
      end: !v.end ? "Choose an end date" : v.end < v.start && "End date is before the start date",
      milestone1: !v.milestone1.trim() && "Add at least one milestone",
      due1: !v.due1 && "Choose a date",
      indicator: !v.indicator.trim() && "Name one expected output",
      target: !(Number(v.target) > 0) && "Enter a target above zero",
    });
    const need = db.needs.find((n) => n.id === v.needId);
    if (!ok || !need || !user.orgId) return;
    const id = nextId(db.projects, `PRJ-${today().slice(0, 4)}-`);
    const milestones: Milestone[] = [[v.milestone1, v.due1], [v.milestone2, v.due2]].flatMap(([title, due], i) =>
      title?.trim() ? [{ id: `${id}-m${i}`, title: title.trim(), due: due || v.end, status: "Planned" as const }] : [],
    );
    const project: Project = {
      id,
      needId: need.id,
      ngoId: user.orgId,
      title: v.title.trim(),
      summary: v.summary.trim(),
      category: need.category,
      taluka: need.taluka,
      village: need.village,
      beneficiaryType: need.beneficiaryType,
      beneficiaryCount: need.beneficiaryCount,
      budget: Number(v.budget),
      supportTypes: v.support,
      startDate: v.start,
      endDate: v.end,
      status: "Submitted",
      verifiedOn: need.verifiedAt,
      milestones,
      updates: [],
      metrics: [{ id: `${id}-x`, indicator: v.indicator.trim(), unit: "", baseline: 0, target: Number(v.target), actual: 0 }],
    };
    update((d) => void d.projects.push(project), { action: "Project submitted", entity: id, detail: project.title });
    toast.success(`${id} sent for admin review`);
    void navigate({ to: "/ngo/{-$section}", params: { section: "projects" } });
  };

  return (
    <>
      <Panel title="Create a project from a verified need" description="An administrator reviews it before it is published.">
        <form onSubmit={submit} noValidate className="space-y-4">
          <SelectField label="Verified need" required options={available.map((n) => ({ value: n.id, label: `${n.title} (${n.taluka})` }))} value={v.needId} onChange={chooseNeed} error={form.errors.needId} />
          {available.length ? null : <p className="text-sm text-muted-foreground">Every verified need already has a project.</p>}
          <TextField label="Project title" required value={v.title} onChange={(x) => form.set("title", x)} error={form.errors.title} />
          <TextArea label="Scope and objectives" required value={v.summary} onChange={(x) => form.set("summary", x)} error={form.errors.summary} />
          <div className="grid gap-4 sm:grid-cols-3">
            <TextField label="Budget (₹)" required type="number" value={v.budget} onChange={(x) => form.set("budget", x)} error={form.errors.budget} />
            <TextField label="Start date" required type="date" value={v.start} onChange={(x) => form.set("start", x)} error={form.errors.start} />
            <TextField label="End date" required type="date" value={v.end} onChange={(x) => form.set("end", x)} error={form.errors.end} />
          </div>
          <div className="grid gap-4 sm:grid-cols-[2fr_1fr]">
            <TextField label="Milestone 1" required value={v.milestone1} onChange={(x) => form.set("milestone1", x)} error={form.errors.milestone1} />
            <TextField label="Milestone 1 due" required type="date" value={v.due1} onChange={(x) => form.set("due1", x)} error={form.errors.due1} />
            <TextField label="Milestone 2" value={v.milestone2} onChange={(x) => form.set("milestone2", x)} />
            <TextField label="Milestone 2 due" type="date" value={v.due2} onChange={(x) => form.set("due2", x)} />
            <TextField label="Expected output (e.g. students trained)" required value={v.indicator} onChange={(x) => form.set("indicator", x)} error={form.errors.indicator} />
            <TextField label="Target number" required type="number" value={v.target} onChange={(x) => form.set("target", x)} error={form.errors.target} />
          </div>
          <ToggleChips label="Support needed" options={SUPPORT_TYPES} selected={v.support} onChange={(x) => form.set("support", x)} />
          <Button type="submit" className="rounded-full">
            Submit for review
          </Button>
        </form>
      </Panel>
      <Panel title="Need not listed?" description="Submit a new need for review first.">
        {newNeed ? (
          <NeedForm />
        ) : (
          <Button variant="outline" className="rounded-full" onClick={() => setNewNeed(true)}>
            Submit a new need
          </Button>
        )}
      </Panel>
    </>
  );
}

function ApplyForm({ user, opportunity, onDone }: { user: User; opportunity: Opportunity; onDone: () => void }) {
  const { db, update } = useDemo();
  const projects = useMyProjects(user);
  const form = useForm({ projectId: "", title: "", narrative: "", budget: "", milestones: "", team: "", experience: "", answer: "" });
  const v = form.values;

  const save = (status: "Draft" | "Submitted") => {
    const full = status === "Submitted";
    const ok = form.check({
      title: !v.title.trim() && "Enter a title",
      narrative: full && !v.narrative.trim() && "Describe the proposal",
      budget: full && !(Number(v.budget) > 0) && "Enter the requested amount",
      milestones: full && !v.milestones.trim() && "List the milestones",
      team: full && !v.team.trim() && "Describe the team",
      experience: full && !v.experience.trim() && "Describe past experience",
      answer: full && !v.answer.trim() && "Answer the company's question",
    });
    const org = db.orgs.find((o) => o.id === user.orgId);
    if (!ok || !user.orgId || (full && applyError(org, opportunity, today()))) return;
    const id = nextId(db.applications, `APP-${today().slice(0, 4)}-`);
    const application: Application = {
      id,
      opportunityId: opportunity.id,
      ngoId: user.orgId,
      projectId: v.projectId || undefined,
      title: v.title.trim(),
      narrative: `${v.narrative.trim()}${v.answer.trim() ? `\n\n${opportunity.questions} ${v.answer.trim()}` : ""}`,
      budget: Number(v.budget) || 0,
      milestones: v.milestones.trim(),
      team: v.team.trim(),
      experience: v.experience.trim(),
      status,
      history: [{ date: today(), by: orgName(db, user.orgId), text: full ? "Application submitted" : "Draft saved" }],
    };
    update((d) => void d.applications.unshift(application), { action: full ? "Application submitted" : "Draft saved", entity: id });
    toast.success(full ? "Application submitted" : "Draft saved in My applications");
    onDone();
  };

  return (
    <div className="space-y-4">
      <SelectField label="Link a project (optional)" options={projects.map((p) => ({ value: p.id, label: p.title }))} value={v.projectId} onChange={(x) => form.set("projectId", x)} />
      <TextField label="Proposal title" required value={v.title} onChange={(x) => form.set("title", x)} error={form.errors.title} />
      <TextArea label="Narrative" required value={v.narrative} onChange={(x) => form.set("narrative", x)} error={form.errors.narrative} />
      <TextField label="Requested amount (₹)" required type="number" value={v.budget} onChange={(x) => form.set("budget", x)} error={form.errors.budget} />
      <TextArea label="Milestones" required rows={2} value={v.milestones} onChange={(x) => form.set("milestones", x)} error={form.errors.milestones} />
      <TextArea label="Team" required rows={2} value={v.team} onChange={(x) => form.set("team", x)} error={form.errors.team} />
      <TextArea label="Experience" required rows={2} value={v.experience} onChange={(x) => form.set("experience", x)} error={form.errors.experience} />
      <TextArea label={opportunity.questions} required rows={2} value={v.answer} onChange={(x) => form.set("answer", x)} error={form.errors.answer} />
      <div className="flex flex-wrap gap-3">
        <Button className="rounded-full" onClick={() => save("Submitted")}>
          Submit application
        </Button>
        <Button variant="outline" className="rounded-full" onClick={() => save("Draft")}>
          Save draft
        </Button>
      </div>
    </div>
  );
}

function Opportunities({ user }: { user: User }) {
  const { db } = useDemo();
  const org = db.orgs.find((o) => o.id === user.orgId);
  const [applying, setApplying] = useState<Opportunity | null>(null);
  return (
    <>
      {db.opportunities.map((o) => {
        const blocked = applyError(org, o, today());
        const existing = db.applications.find((a) => a.opportunityId === o.id && a.ngoId === user.orgId && a.status !== "Withdrawn");
        return (
          <Panel key={o.id} title={o.title} description={`${orgName(db, o.companyId)} · apply by ${date(o.deadline)}`} action={<StatusBadge status={o.status === "Open" && o.deadline >= today() ? "Open" : "Closed"} />}>
            <p className="text-sm">
              {o.theme} · {o.geography} · {money(o.budgetMin)} to {money(o.budgetMax)}
            </p>
            <p className="mt-1 text-sm text-muted-foreground">Eligibility: {o.eligibility}</p>
            <div className="mt-4 flex flex-wrap items-center gap-3">
              {existing ? (
                <Button asChild variant="outline" size="sm" className="rounded-full">
                  <Link to="/ngo/{-$section}" params={{ section: "applications" }}>
                    Applied: {existing.status}
                  </Link>
                </Button>
              ) : (
                <>
                  <Button size="sm" className="rounded-full" disabled={Boolean(blocked)} onClick={() => setApplying(o)}>
                    Apply
                  </Button>
                  {blocked ? <p className="text-sm text-muted-foreground">{blocked}</p> : null}
                </>
              )}
            </div>
          </Panel>
        );
      })}
      <Modal open={Boolean(applying)} onClose={() => setApplying(null)} title={applying?.title ?? "Apply"} description="Proposal application">
        {applying ? <ApplyForm user={user} opportunity={applying} onDone={() => setApplying(null)} /> : null}
      </Modal>
    </>
  );
}

function ApplicationCard({ application: a }: { application: Application }) {
  const { db, update } = useDemo();
  const [reply, setReply] = useState("");
  const [error, setError] = useState<string>();
  const opportunity = db.opportunities.find((o) => o.id === a.opportunityId);
  const org = db.orgs.find((o) => o.id === a.ngoId);
  const blocked = opportunity ? applyError(org, opportunity, today()) : "Opportunity removed";
  const complete = a.narrative && a.budget > 0 && a.milestones && a.team && a.experience;

  const move = (status: Application["status"], text: string) => {
    update(
      (d) => {
        const item = d.applications.find((x) => x.id === a.id);
        if (!item) return;
        item.status = status;
        item.history.push({ date: today(), by: org?.legalName ?? "NGO", text });
      },
      { action: `Application ${status.toLowerCase()}`, entity: a.id },
    );
    toast.success(text);
  };

  return (
    <Panel title={a.title} description={`${a.id} · ${opportunity?.title ?? ""} · ${money(a.budget)}`} action={<StatusBadge status={a.status} />}>
      <ul className="space-y-1 text-sm">
        {a.history.map((h, i) => (
          <li key={i}>
            <span className="text-muted-foreground">{date(h.date)}</span> {h.by}: {h.text}
          </li>
        ))}
      </ul>
      {a.status === "Clarification" ? (
        <div className="mt-4 space-y-3">
          <TextArea label="Your clarification" rows={3} value={reply} onChange={(x) => { setReply(x); setError(undefined); }} error={error} />
          <Button size="sm" className="rounded-full" onClick={() => (reply.trim() ? move("Under Review", `Clarification: ${reply.trim()}`) : setError("Write a reply first"))}>
            Send clarification
          </Button>
        </div>
      ) : null}
      <div className="mt-4 flex flex-wrap items-center gap-3">
        {a.status === "Draft" ? (
          <>
            <Button size="sm" className="rounded-full" disabled={Boolean(blocked) || !complete} onClick={() => move("Submitted", "Application submitted")}>
              Submit draft
            </Button>
            {!complete ? <p className="text-sm text-muted-foreground">This draft is incomplete. Withdraw it and apply again with all fields.</p> : null}
          </>
        ) : null}
        {["Approved", "Rejected", "Withdrawn"].includes(a.status) ? null : (
          <Button size="sm" variant="outline" className="rounded-full" onClick={() => move("Withdrawn", "Application withdrawn")}>
            Withdraw
          </Button>
        )}
      </div>
    </Panel>
  );
}

function Applications({ user }: { user: User }) {
  const { db } = useDemo();
  const mine = db.applications.filter((a) => a.ngoId === user.orgId);
  if (!mine.length) return <EmptyState title="No applications yet" />;
  return (
    <>
      {mine.map((a) => (
        <ApplicationCard key={a.id} application={a} />
      ))}
    </>
  );
}

/** Shared project picker for the delivery screens. */
function WithProject({
  user,
  statuses,
  children,
}: {
  user: User;
  statuses: string[];
  children: (project: Project) => React.ReactNode;
}) {
  const projects = useMyProjects(user).filter((p) => statuses.includes(p.status));
  const [id, setId] = useState("");
  const project = projects.find((p) => p.id === id) ?? projects[0];
  if (!project) return <EmptyState title="No published projects to report on yet" />;
  return (
    <>
      <div className="max-w-md">
        <SelectField label="Project" options={projects.map((p) => ({ value: p.id, label: p.title }))} value={project.id} onChange={setId} />
      </div>
      <div key={project.id} className="space-y-6">
        {children(project)}
      </div>
    </>
  );
}

const LIVE = ["Published", "Applications Open", "Active", "On Hold"];

function Milestones({ project }: { project: Project }) {
  const { update } = useDemo();
  const add = useForm({ title: "", due: "" });
  const post = useForm({ text: "", percent: "", blockers: "", next: "", files: [] as string[] });

  const change = (mutate: (p: Project) => void, action: string) =>
    update(
      (d) => {
        const p = d.projects.find((x) => x.id === project.id);
        if (p) mutate(p);
      },
      { action, entity: project.id },
    );

  const addMilestone = () => {
    if (!add.check({ title: !add.values.title.trim() && "Enter a milestone", due: !add.values.due && "Choose a date" })) return;
    change((p) => void p.milestones.push({ id: `m-${Date.now()}`, title: add.values.title.trim(), due: add.values.due, status: "Planned" }), "Milestone added");
    add.reset();
  };

  const postUpdate = () => {
    const percent = Number(post.values.percent);
    const ok = post.check({
      text: !post.values.text.trim() && "Describe what happened",
      percent: (post.values.percent === "" || percent < 0 || percent > 100) && "Enter 0 to 100",
    });
    if (!ok) return;
    change((p) => {
      p.updates.push({
        id: `up-${Date.now()}`,
        date: today(),
        text: post.values.text.trim(),
        percent,
        blockers: post.values.blockers.trim(),
        nextSteps: post.values.next.trim(),
        files: post.values.files,
      });
      if (p.status === "Published" || p.status === "Applications Open") p.status = "Active";
    }, "Progress update posted");
    post.reset();
    toast.success("Update posted on the project page");
  };

  return (
    <>
      <Panel title="Milestones">
        <ul className="space-y-3">
          {project.milestones.map((m) => (
            <li key={m.id} className="grid items-end gap-3 sm:grid-cols-[minmax(0,1fr)_12rem]">
              <p className="text-sm">
                {m.title}
                <span className="block text-muted-foreground">Due {date(m.due)}</span>
              </p>
              <SelectField
                label={`Status of ${m.title}`}
                options={["Planned", "In progress", "Done"]}
                value={m.status}
                onChange={(status) =>
                  change((p) => {
                    const item = p.milestones.find((x) => x.id === m.id);
                    if (item) item.status = status as Milestone["status"];
                  }, "Milestone updated")
                }
              />
            </li>
          ))}
        </ul>
        <div className="mt-6 grid items-start gap-3 border-t pt-5 sm:grid-cols-[minmax(0,1fr)_12rem_auto]">
          <TextField label="New milestone" value={add.values.title} onChange={(x) => add.set("title", x)} error={add.errors.title} />
          <TextField label="Due date" type="date" value={add.values.due} onChange={(x) => add.set("due", x)} error={add.errors.due} />
          <Button className="rounded-full sm:mt-7" onClick={addMilestone}>
            Add
          </Button>
        </div>
      </Panel>
      <Panel title="Post a progress update">
        <div className="space-y-4">
          <TextArea label="What happened" required value={post.values.text} onChange={(x) => post.set("text", x)} error={post.errors.text} />
          <TextField label="Completion (%)" required type="number" value={post.values.percent} onChange={(x) => post.set("percent", x)} error={post.errors.percent} />
          <TextField label="Blockers" value={post.values.blockers} onChange={(x) => post.set("blockers", x)} />
          <TextField label="Next steps" value={post.values.next} onChange={(x) => post.set("next", x)} />
          <FileField label="Photos or documents" files={post.values.files} onChange={(x) => post.set("files", x)} />
          <Button className="rounded-full" onClick={postUpdate}>
            Post update
          </Button>
        </div>
      </Panel>
    </>
  );
}

function Expenses({ project }: { project: Project }) {
  const { db, update } = useDemo();
  const form = useForm({ date: today(), category: "", vendor: "", amount: "", receipt: [] as string[] });
  const v = form.values;
  const rows = db.expenses.filter((e) => e.projectId === project.id);
  const totals = projectTotals(project.id, db.contributions, db.expenses);

  const add = () => {
    const ok = form.check({
      date: !v.date && "Choose a date",
      category: !v.category && "Choose a category",
      vendor: !v.vendor.trim() && "Enter the vendor or reference",
      amount: !(Number(v.amount) > 0) && "Enter an amount above zero",
      receipt: !v.receipt.length && "A receipt is required",
    });
    if (!ok) return;
    const id = nextId(db.expenses, "EXP-");
    update(
      (d) =>
        void d.expenses.push({ id, projectId: project.id, date: v.date, category: v.category, vendor: v.vendor.trim(), amount: Number(v.amount), receipt: v.receipt.join(", "), review: "Pending" }),
      { action: "Expense recorded", entity: id, detail: money(Number(v.amount)) },
    );
    form.reset();
  };

  return (
    <>
      <Stats>
        <Stat label="Approved budget" value={money(project.budget)} />
        <Stat label="Received" value={money(totals.received)} />
        <Stat label="Spent" value={money(totals.spent)} />
        <Stat label="Balance" value={money(totals.balance)} hint={totals.balance < 0 ? "Spending is higher than money received" : "Received minus spent"} />
      </Stats>
      <Panel
        title="Expense entries"
        action={
          <Button variant="outline" size="sm" className="rounded-full" onClick={() => downloadCsv(`${project.id}-expenses.csv`, [["ID", "Date", "Category", "Vendor", "Amount", "Receipt", "Review"], ...rows.map((e) => [e.id, e.date, e.category, e.vendor, e.amount, e.receipt, e.review])])}>
            Download CSV
          </Button>
        }
      >
        <DataList
          rows={rows}
          rowKey={(e) => e.id}
          empty="No expenses recorded"
          columns={[
            { header: "Date", cell: (e) => date(e.date) },
            { header: "Category", cell: (e) => e.category },
            { header: "Vendor", cell: (e) => e.vendor },
            { header: "Amount", cell: (e) => money(e.amount) },
            { header: "Receipt", cell: (e) => e.receipt },
            { header: "Review", cell: (e) => <StatusBadge status={e.review} /> },
          ]}
        />
      </Panel>
      <Panel title="Add an expense">
        <div className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <TextField label="Date" type="date" value={v.date} onChange={(x) => form.set("date", x)} error={form.errors.date} />
            <SelectField label="Category" options={["Equipment", "Materials", "Civil work", "Electrical work", "Training", "Travel", "Maintenance", "Other"]} value={v.category} onChange={(x) => form.set("category", x)} error={form.errors.category} />
            <TextField label="Vendor or reference" value={v.vendor} onChange={(x) => form.set("vendor", x)} error={form.errors.vendor} />
            <TextField label="Amount (₹)" type="number" value={v.amount} onChange={(x) => form.set("amount", x)} error={form.errors.amount} />
          </div>
          <FileField label="Receipt" files={v.receipt} onChange={(x) => form.set("receipt", x)} error={form.errors.receipt} />
          <Button className="rounded-full" onClick={add}>
            Record expense
          </Button>
        </div>
      </Panel>
    </>
  );
}

function Impact({ project }: { project: Project }) {
  const { update } = useDemo();
  const form = useForm({ outcome: project.report?.outcomeSummary ?? "", feedback: project.report?.beneficiaryFeedback ?? "", lessons: project.report?.lessons ?? "", evidence: project.report?.evidence ?? [] });
  const [error, setError] = useState<string>();
  const v = form.values;

  const setActual = (metricId: string, actual: number) =>
    update(
      (d) => {
        const m = d.projects.find((p) => p.id === project.id)?.metrics.find((x) => x.id === metricId);
        if (m) m.actual = actual;
      },
      { action: "Impact value updated", entity: project.id },
    );

  const complete = () => {
    const report = { outcomeSummary: v.outcome, beneficiaryFeedback: v.feedback, lessons: v.lessons, evidence: v.evidence };
    const problem = completionError(report, { isAdmin: false });
    if (problem) return setError(problem);
    update(
      (d) => {
        const p = d.projects.find((x) => x.id === project.id);
        if (!p) return;
        p.report = { ...report, submittedAt: today() };
        p.status = "Completed";
      },
      { action: "Completion report submitted", entity: project.id },
    );
    toast.success("Project marked Completed");
  };

  return (
    <>
      <Panel title="Planned and actual results">
        <div className="space-y-4">
          {project.metrics.map((m) => (
            <div key={m.id} className="grid items-end gap-3 sm:grid-cols-[minmax(0,1fr)_10rem]">
              <p className="text-sm">
                {m.indicator}
                <span className="block text-muted-foreground">
                  Baseline {m.baseline}, target {m.target} {m.unit}
                </span>
              </p>
              <TextField label={`Actual: ${m.indicator}`} type="number" value={String(m.actual)} onChange={(x) => setActual(m.id, Number(x) || 0)} />
            </div>
          ))}
        </div>
      </Panel>
      <Panel title="Completion report" description="All four items are required before a project can be marked Completed.">
        <div className="space-y-4">
          <TextArea label="Outcome summary" value={v.outcome} onChange={(x) => { form.set("outcome", x); setError(undefined); }} />
          <TextArea label="Beneficiary feedback" value={v.feedback} onChange={(x) => { form.set("feedback", x); setError(undefined); }} />
          <TextArea label="Lessons learned" value={v.lessons} onChange={(x) => { form.set("lessons", x); setError(undefined); }} />
          <FileField label="Completion evidence" files={v.evidence} onChange={(x) => { form.set("evidence", x); setError(undefined); }} />
          {error ? (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          ) : null}
          <Button className="rounded-full" onClick={complete}>
            Submit and mark completed
          </Button>
        </div>
      </Panel>
    </>
  );
}

function Volunteers({ user }: { user: User }) {
  const { db, update } = useDemo();
  const projects = useMyProjects(user);
  const form = useForm({ projectId: "", title: "", skills: "", date: "", location: "", capacity: "" });
  const v = form.values;

  const post = () => {
    const ok = form.check({
      projectId: !v.projectId && "Choose a project",
      title: !v.title.trim() && "Enter a title",
      skills: !v.skills.trim() && "List the skills",
      date: !v.date && "Choose a date",
      location: !v.location.trim() && "Enter a location",
      capacity: !(Number(v.capacity) > 0) && "Enter how many volunteers",
    });
    if (!ok || !user.orgId) return;
    const id = nextId(db.volunteerRoles, "VOL-");
    const ngoId = user.orgId;
    update((d) => void d.volunteerRoles.push({ id, ngoId, projectId: v.projectId, title: v.title.trim(), skills: v.skills.trim(), date: v.date, location: v.location.trim(), capacity: Number(v.capacity), signups: [] }), { action: "Volunteer opportunity posted", entity: id });
    form.reset();
    toast.success("Opportunity posted");
  };

  const setSignup = (roleId: string, userId: string, patch: { status?: "Accepted" | "Declined"; attendance?: "Attended" | "Absent" }) =>
    update(
      (d) => {
        const s = d.volunteerRoles.find((r) => r.id === roleId)?.signups.find((x) => x.userId === userId);
        if (s) Object.assign(s, patch);
      },
      { action: "Volunteer record updated", entity: roleId },
    );

  return (
    <>
      {db.volunteerRoles
        .filter((r) => r.ngoId === user.orgId)
        .map((r) => {
          const full = r.signups.filter((s) => s.status === "Accepted").length >= r.capacity;
          return (
            <Panel key={r.id} title={r.title} description={`${date(r.date)} · ${r.location} · ${r.capacity} places`}>
              <DataList
                rows={r.signups}
                rowKey={(s) => s.userId}
                empty="No applicants yet"
                columns={[
                  { header: "Volunteer", cell: (s) => s.name },
                  { header: "Contact", cell: (s) => db.users.find((u) => u.id === s.userId)?.contact ?? "—" },
                  { header: "Application", cell: (s) => <StatusBadge status={s.status} /> },
                  { header: "Attendance", cell: (s) => <StatusBadge status={s.attendance} /> },
                  {
                    header: "Actions",
                    cell: (s) => (
                      <div className="flex flex-wrap gap-2">
                        {s.status === "Applied" ? (
                          <>
                            <Button size="sm" disabled={full} onClick={() => setSignup(r.id, s.userId, { status: "Accepted" })}>Accept</Button>
                            <Button size="sm" variant="outline" onClick={() => setSignup(r.id, s.userId, { status: "Declined" })}>Decline</Button>
                          </>
                        ) : null}
                        {s.status === "Accepted" && s.attendance === "Pending" ? (
                          <>
                            <Button size="sm" onClick={() => setSignup(r.id, s.userId, { attendance: "Attended" })}>Attended</Button>
                            <Button size="sm" variant="outline" onClick={() => setSignup(r.id, s.userId, { attendance: "Absent" })}>Absent</Button>
                          </>
                        ) : null}
                      </div>
                    ),
                  },
                ]}
              />
            </Panel>
          );
        })}
      <Panel title="Post a volunteer opportunity">
        <div className="space-y-4">
          <SelectField label="Project" options={projects.map((p) => ({ value: p.id, label: p.title }))} value={v.projectId} onChange={(x) => form.set("projectId", x)} error={form.errors.projectId} />
          <div className="grid gap-4 sm:grid-cols-2">
            <TextField label="Title" value={v.title} onChange={(x) => form.set("title", x)} error={form.errors.title} />
            <TextField label="Skills needed" value={v.skills} onChange={(x) => form.set("skills", x)} error={form.errors.skills} />
            <TextField label="Date" type="date" value={v.date} onChange={(x) => form.set("date", x)} error={form.errors.date} />
            <TextField label="Location" value={v.location} onChange={(x) => form.set("location", x)} error={form.errors.location} />
            <TextField label="Places" type="number" value={v.capacity} onChange={(x) => form.set("capacity", x)} error={form.errors.capacity} />
          </div>
          <Button className="rounded-full" onClick={post}>
            Post opportunity
          </Button>
        </div>
      </Panel>
    </>
  );
}

function Contributions({ user }: { user: User }) {
  const { db } = useDemo();
  const ids = useMyProjects(user).map((p) => p.id);
  return <ContributionBoard list={db.contributions.filter((c) => ids.includes(c.projectId))} as="recipient" />;
}

export const ngoSections: Section[] = [
  { id: "overview", label: "Overview", render: (u) => <Overview user={u} /> },
  { id: "profile", label: "Organisation profile", render: (u) => <OrgProfile orgId={u.orgId ?? ""} /> },
  { id: "verification", label: "Verification checklist", render: (u) => <OrgDocuments orgId={u.orgId ?? ""} /> },
  { id: "projects", label: "My projects", render: (u) => <Projects user={u} /> },
  { id: "create", label: "Create project", render: (u) => <CreateProject user={u} /> },
  { id: "opportunities", label: "Funding opportunities", render: (u) => <Opportunities user={u} /> },
  { id: "applications", label: "Applications", render: (u) => <Applications user={u} /> },
  { id: "milestones", label: "Milestones and updates", render: (u) => <WithProject user={u} statuses={LIVE}>{(p) => <Milestones project={p} />}</WithProject> },
  { id: "contributions", label: "Contributions", render: (u) => <Contributions user={u} /> },
  { id: "expenses", label: "Expense reports", render: (u) => <WithProject user={u} statuses={[...LIVE, "Completed"]}>{(p) => <Expenses project={p} />}</WithProject> },
  { id: "impact", label: "Impact reports", render: (u) => <WithProject user={u} statuses={[...LIVE, "Completed"]}>{(p) => <Impact project={p} />}</WithProject> },
  { id: "volunteers", label: "Volunteers", render: (u) => <Volunteers user={u} /> },
];
