import { useState } from "react";
import { toast } from "sonner";

import type { Section } from "@/components/app/dashboard-shell";
import { DataList, EmptyState, Modal, Panel, SelectField, Stat, Stats, StatusBadge, TextArea, TextField, useForm } from "@/components/kit";
import { Button } from "@/components/ui/button";
import { orgName, today, useDemo } from "@/lib/demo/store";
import { TALUKAS, type User, type VolunteerRole } from "@/lib/demo/types";
import { date } from "@/lib/format";

function useMine(user: User) {
  const { db } = useDemo();
  return db.volunteerRoles.flatMap((role) => {
    const signup = role.signups.find((s) => s.userId === user.id);
    return signup ? [{ role, signup }] : [];
  });
}

function Overview({ user }: { user: User }) {
  const mine = useMine(user);
  return (
    <>
      <Stats>
        <Stat label="Applications" value={mine.length} />
        <Stat label="Accepted" value={mine.filter((m) => m.signup.status === "Accepted").length} />
        <Stat label="Upcoming" value={mine.filter((m) => m.signup.status === "Accepted" && m.role.date >= today()).length} />
        <Stat label="Sessions attended" value={mine.filter((m) => m.signup.attendance === "Attended").length} />
      </Stats>
      <Schedule user={user} />
    </>
  );
}

function Profile({ user }: { user: User }) {
  const { db, update } = useDemo();
  const saved = db.volunteerProfiles[user.id];
  const form = useForm({ skills: saved?.skills ?? "", taluka: saved?.taluka ?? "", availability: saved?.availability ?? "" });
  const v = form.values;
  const save = () => {
    const ok = form.check({ skills: !v.skills.trim() && "List your skills", taluka: !v.taluka && "Choose a taluka", availability: !v.availability && "Choose when you are free" });
    if (!ok) return;
    update((d) => void (d.volunteerProfiles[user.id] = { ...v }), { action: "Volunteer profile saved", entity: user.id });
    toast.success("Profile saved");
  };
  return (
    <Panel title="Profile and skills" description="Your contact details are visible only to organisers you apply to.">
      <div className="space-y-4">
        <TextArea label="Skills" rows={3} value={v.skills} onChange={(x) => form.set("skills", x)} error={form.errors.skills} />
        <div className="grid gap-4 sm:grid-cols-2">
          <SelectField label="Taluka" options={TALUKAS} value={v.taluka} onChange={(x) => form.set("taluka", x)} error={form.errors.taluka} />
          <SelectField label="Availability" options={["Weekends", "Weekdays", "Evenings", "Flexible"]} value={v.availability} onChange={(x) => form.set("availability", x)} error={form.errors.availability} />
        </div>
        <Button className="rounded-full" onClick={save}>
          Save profile
        </Button>
      </div>
    </Panel>
  );
}

function Opportunities({ user }: { user: User }) {
  const { db, update } = useDemo();
  const open = db.volunteerRoles.filter((r) => r.date >= today());

  const apply = (role: VolunteerRole) => {
    update(
      (d) => void d.volunteerRoles.find((r) => r.id === role.id)?.signups.push({ userId: user.id, name: user.name, status: "Applied", attendance: "Pending" }),
      { action: "Volunteer applied", entity: role.id },
    );
    toast.success("Application sent to the organiser");
  };

  if (!open.length) return <EmptyState title="No upcoming opportunities" />;
  return (
    <>
      {open.map((r) => {
        const mine = r.signups.find((s) => s.userId === user.id);
        const left = r.capacity - r.signups.filter((s) => s.status === "Accepted").length;
        return (
          <Panel key={r.id} title={r.title} description={`${orgName(db, r.ngoId)} · ${date(r.date)} · ${r.location}`}>
            <p className="text-sm">
              Skills: {r.skills} · {Math.max(0, left)} of {r.capacity} places open
            </p>
            <div className="mt-4">
              {mine ? (
                <StatusBadge status={mine.status} />
              ) : (
                <Button size="sm" className="rounded-full" disabled={left <= 0} onClick={() => apply(r)}>
                  {left <= 0 ? "Full" : "Apply"}
                </Button>
              )}
            </div>
          </Panel>
        );
      })}
    </>
  );
}

function Applications({ user }: { user: User }) {
  const { update } = useDemo();
  const mine = useMine(user);
  return (
    <Panel title="My applications">
      <DataList
        rows={mine}
        rowKey={(m) => m.role.id}
        empty="You have not applied yet"
        columns={[
          { header: "Activity", cell: (m) => m.role.title },
          { header: "Date", cell: (m) => date(m.role.date) },
          { header: "Status", cell: (m) => <StatusBadge status={m.signup.status} /> },
          {
            header: "",
            cell: (m) =>
              m.signup.attendance === "Pending" && m.role.date >= today() ? (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() =>
                    update(
                      (d) => {
                        const role = d.volunteerRoles.find((r) => r.id === m.role.id);
                        if (role) role.signups = role.signups.filter((s) => s.userId !== user.id);
                      },
                      { action: "Volunteer application withdrawn", entity: m.role.id },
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
  );
}

function Schedule({ user }: { user: User }) {
  const upcoming = useMine(user)
    .filter((m) => m.signup.status === "Accepted" && m.role.date >= today())
    .sort((a, b) => a.role.date.localeCompare(b.role.date));
  return (
    <Panel title="Upcoming schedule">
      <DataList
        rows={upcoming}
        rowKey={(m) => m.role.id}
        empty="Nothing scheduled"
        columns={[
          { header: "Date", cell: (m) => date(m.role.date) },
          { header: "Activity", cell: (m) => m.role.title },
          { header: "Place", cell: (m) => m.role.location },
        ]}
      />
    </Panel>
  );
}

function Attendance({ user }: { user: User }) {
  const { update } = useDemo();
  const accepted = useMine(user).filter((m) => m.signup.status === "Accepted");
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  if (!accepted.length) return <EmptyState title="No accepted activities yet" />;
  return (
    <>
      {accepted.map(({ role, signup }) => (
        <Panel key={role.id} title={role.title} description={date(role.date)} action={<StatusBadge status={signup.attendance} />}>
          <p className="text-sm text-muted-foreground">Attendance is confirmed by the organiser.</p>
          {signup.attendance === "Attended" ? (
            signup.feedback ? (
              <p className="mt-3 text-sm">Your feedback: {signup.feedback}</p>
            ) : (
              <div className="mt-3 space-y-3">
                <TextField label="Your feedback" value={drafts[role.id] ?? ""} onChange={(x) => setDrafts({ ...drafts, [role.id]: x })} />
                <Button
                  size="sm"
                  className="rounded-full"
                  disabled={!drafts[role.id]?.trim()}
                  onClick={() =>
                    update(
                      (d) => {
                        const s = d.volunteerRoles.find((r) => r.id === role.id)?.signups.find((x) => x.userId === user.id);
                        if (s) s.feedback = drafts[role.id]?.trim();
                      },
                      { action: "Volunteer feedback", entity: role.id },
                    )
                  }
                >
                  Send feedback
                </Button>
              </div>
            )
          ) : null}
        </Panel>
      ))}
    </>
  );
}

function Record_({ user }: { user: User }) {
  const attended = useMine(user).filter((m) => m.signup.attendance === "Attended");
  const [open, setOpen] = useState(false);
  return (
    <Panel
      title="Participation record"
      action={
        attended.length ? (
          <Button size="sm" className="rounded-full" onClick={() => setOpen(true)}>
            View certificate
          </Button>
        ) : null
      }
    >
      <DataList
        rows={attended}
        rowKey={(m) => m.role.id}
        empty="Attended sessions will appear here"
        columns={[
          { header: "Date", cell: (m) => date(m.role.date) },
          { header: "Activity", cell: (m) => m.role.title },
          { header: "Place", cell: (m) => m.role.location },
        ]}
      />
      <Modal open={open} onClose={() => setOpen(false)} title="Certificate of participation">
        <div className="rounded-2xl border-4 border-navy p-8 text-center">
          <p className="text-sm text-muted-foreground">Jalgaon CSR Connect (college-project prototype)</p>
          <p className="mt-4">This records that</p>
          <p className="text-3xl font-bold">{user.name}</p>
          <p className="mt-2">attended {attended.length} volunteering session(s):</p>
          <p className="mt-2 font-semibold">{attended.map((m) => m.role.title).join(", ")}</p>
          <p className="mt-4 text-xs text-muted-foreground">Sample certificate with made-up data.</p>
        </div>
        <Button className="no-print rounded-full" onClick={() => window.print()}>
          Print or save as PDF
        </Button>
      </Modal>
    </Panel>
  );
}

export const volunteerSections: Section[] = [
  { id: "overview", label: "Overview", render: (u) => <Overview user={u} /> },
  { id: "profile", label: "Profile and skills", render: (u) => <Profile user={u} /> },
  { id: "opportunities", label: "Opportunities", render: (u) => <Opportunities user={u} /> },
  { id: "applications", label: "Applications", render: (u) => <Applications user={u} /> },
  { id: "schedule", label: "Schedule", render: (u) => <Schedule user={u} /> },
  { id: "attendance", label: "Attendance", render: (u) => <Attendance user={u} /> },
  { id: "record", label: "Participation record", render: (u) => <Record_ user={u} /> },
];
