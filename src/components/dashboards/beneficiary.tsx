import { Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";

import type { Section } from "@/components/app/dashboard-shell";
import { CaseForm } from "@/components/case-form";
import { CheckField, DataList, EmptyState, Panel, Rail, Stat, Stats, StatusBadge, TextArea } from "@/components/kit";
import { NeedForm } from "@/components/need-form";
import { Button } from "@/components/ui/button";
import { today, useDemo } from "@/lib/demo/store";
import type { Need, User } from "@/lib/demo/types";
import { date } from "@/lib/format";
import { useLang } from "@/lib/i18n";

const useMyNeeds = (user: User) => useDemo().db.needs.filter((n) => n.submittedBy === user.id);

function Overview({ user }: { user: User }) {
  const needs = useMyNeeds(user);
  const { t } = useLang();
  return (
    <>
      <Stats>
        <Stat label="Needs raised" value={needs.length} />
        <Stat label="Verified" value={needs.filter((n) => n.status === "Verified").length} />
        <Stat label="Waiting for your reply" value={needs.filter((n) => n.status === "Need More Information").length} />
        <Stat label="Being reviewed" value={needs.filter((n) => n.status === "Submitted" || n.status === "Under Review").length} />
      </Stats>
      <Panel title={`Namaste, ${user.name}`} description="Raise a need, follow its progress and tell us how the work is going.">
        <Button asChild className="rounded-full">
          <Link to="/beneficiary/{-$section}" params={{ section: "submit" }}>
            {t("I need support")}
          </Link>
        </Button>
      </Panel>
      <Submissions user={user} />
    </>
  );
}

const TRACK = ["Submitted", "Under Review", "Verified", "Project"];

function Submissions({ user }: { user: User }) {
  const needs = useMyNeeds(user);
  const { db } = useDemo();
  if (!needs.length) return <EmptyState title="You have not raised a need yet" />;
  return (
    <>
      {needs.map((n) => {
        const project = db.projects.find((p) => p.needId === n.id);
        const step = project ? 3 : n.status === "Verified" ? 2 : n.status === "Submitted" ? 0 : 1;
        return (
          <Panel key={n.id} title={n.title} description={`${n.id} · raised ${date(n.createdAt)} · ${n.village}, ${n.taluka}`} action={<StatusBadge status={n.status} />}>
            {n.status === "Not Approved" ? (
              <p className="rounded-xl bg-danger-soft p-3 text-sm text-destructive">Reason: {n.reason}</p>
            ) : (
              <Rail steps={TRACK} current={step} />
            )}
            {n.status === "Need More Information" ? (
              <Button asChild size="sm" className="mt-4 rounded-full">
                <Link to="/beneficiary/{-$section}" params={{ section: "clarifications" }}>
                  Answer the reviewer
                </Link>
              </Button>
            ) : null}
            {project && project.status !== "Submitted" && project.status !== "Rejected" ? (
              <Link to="/projects/$projectId" params={{ projectId: project.id }} className="mt-4 inline-block text-sm font-semibold text-primary">
                Follow project milestones ›
              </Link>
            ) : null}
          </Panel>
        );
      })}
    </>
  );
}

function Submit() {
  const { t } = useLang();
  const navigate = useNavigate();
  return (
    <Panel title={t("Tell us what is needed")}>
      <NeedForm onTrack={() => void navigate({ to: "/beneficiary/{-$section}", params: { section: "submissions" } })} />
    </Panel>
  );
}

function Clarification({ need }: { need: Need }) {
  const { update } = useDemo();
  const [answer, setAnswer] = useState("");
  const [error, setError] = useState<string>();
  const send = () => {
    if (!answer.trim()) return setError("Write your answer first");
    update(
      (d) => {
        const n = d.needs.find((x) => x.id === need.id);
        if (n) Object.assign(n, { answer: answer.trim(), status: "Under Review" });
      },
      { action: "Clarification answered", entity: need.id },
    );
    toast.success("Sent to the reviewer");
  };
  return (
    <Panel title={need.title} description={need.id}>
      <p className="mb-4 rounded-xl bg-warning-soft p-3 text-sm text-warning">Reviewer asks: {need.question}</p>
      <TextArea label="Your answer" value={answer} onChange={(v) => { setAnswer(v); setError(undefined); }} error={error} />
      <Button className="mt-4 rounded-full" onClick={send}>
        Send answer
      </Button>
    </Panel>
  );
}

function Clarifications({ user }: { user: User }) {
  const needs = useMyNeeds(user).filter((n) => n.status === "Need More Information");
  if (!needs.length) return <EmptyState title="No questions are waiting for you" />;
  return (
    <>
      {needs.map((n) => (
        <Clarification key={n.id} need={n} />
      ))}
    </>
  );
}

function Feedback({ user }: { user: User }) {
  const { db } = useDemo();
  return (
    <>
      <Panel title="Send confidential feedback or a complaint" description="It is never shown publicly. You get a reference number.">
        <CaseForm kinds={["Feedback", "Complaint"]} />
      </Panel>
      <Panel title="Your messages">
        <DataList
          rows={db.cases.filter((c) => c.userId === user.id)}
          rowKey={(c) => c.id}
          columns={[
            { header: "Reference", cell: (c) => c.id },
            { header: "Subject", cell: (c) => c.subject },
            { header: "Date", cell: (c) => date(c.createdAt) },
            { header: "Status", cell: (c) => <StatusBadge status={c.status} /> },
          ]}
        />
      </Panel>
    </>
  );
}

function Privacy({ user }: { user: User }) {
  const { db, update } = useDemo();
  const needs = useMyNeeds(user);

  const request = (kind: "correction" | "deletion") => {
    update(
      (d) =>
        void d.cases.unshift({
          id: `CASE-${Date.now()}`,
          kind: "Complaint",
          userId: user.id,
          name: user.name,
          contact: user.contact,
          subject: `Data ${kind} request`,
          message: `Please arrange ${kind} of my personal data.`,
          severity: "Medium",
          status: "Open",
          createdAt: today(),
          notes: [],
        }),
      { action: `Data ${kind} requested`, entity: user.id },
    );
    toast.success("Request recorded for the administrator");
  };

  return (
    <>
      <Panel title="What the public can see" description="Your name and phone number are never public. Choose whether limited need details may be listed.">
        <div className="space-y-4">
          {needs.map((n) => (
            <CheckField
              key={n.id}
              label={`Show limited details of “${n.title}” publicly`}
              checked={n.consentPublic}
              onChange={(on) =>
                update(
                  (d) => {
                    const item = d.needs.find((x) => x.id === n.id);
                    if (item) item.consentPublic = on;
                  },
                  { action: "Consent changed", entity: n.id, detail: on ? "Public listing allowed" : "Public listing withdrawn" },
                )
              }
            />
          ))}
          {needs.length ? null : <p className="text-sm text-muted-foreground">You have no needs yet.</p>}
        </div>
        {db.projects.some((p) => needs.some((n) => n.id === p.needId)) ? (
          <p className="mt-4 text-xs text-muted-foreground">
            Already-published project pages keep only non-personal scope and progress.
          </p>
        ) : null}
      </Panel>
      <Panel title="Your data">
        <div className="flex flex-wrap gap-3">
          <Button variant="outline" className="rounded-full" onClick={() => request("correction")}>
            Ask to correct my data
          </Button>
          <Button variant="outline" className="rounded-full" onClick={() => request("deletion")}>
            Ask to delete my data
          </Button>
        </div>
      </Panel>
    </>
  );
}

export const beneficiarySections: Section[] = [
  { id: "overview", label: "Overview", render: (u) => <Overview user={u} /> },
  { id: "submit", label: "Submit a need", render: () => <Submit /> },
  { id: "submissions", label: "My submissions", render: (u) => <Submissions user={u} /> },
  { id: "clarifications", label: "Clarification requests", render: (u) => <Clarifications user={u} /> },
  { id: "feedback", label: "Feedback and complaints", render: (u) => <Feedback user={u} /> },
  { id: "privacy", label: "Consent and privacy", render: (u) => <Privacy user={u} /> },
];
