/** Contact, concern, complaint and feedback messages. Kept in this browser in the prototype. */
import { CircleCheck } from "lucide-react";
import { useState } from "react";

import { SelectField, TextArea, TextField, useForm } from "@/components/kit";
import { Button } from "@/components/ui/button";
import { nextId, today, useDemo } from "@/lib/demo/store";
import type { CaseRecord } from "@/lib/demo/types";

export function CaseForm({ kinds }: { kinds: CaseRecord["kind"][] }) {
  const { db, user, update } = useDemo();
  const [reference, setReference] = useState<string | null>(null);
  const form = useForm({
    kind: kinds[0] as string,
    name: "",
    contact: "",
    subject: "",
    message: "",
    severity: "Low",
  });
  const v = form.values;
  const sensitive = v.kind === "Concern" || v.kind === "Complaint";

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    const ok = form.check({
      name: !user && !v.name.trim() && "Enter your name",
      contact: !user && !v.contact.trim() && "Enter a mobile number or email",
      subject: !v.subject.trim() && "Add a subject",
      message: v.message.trim().length < 10 && "Write at least 10 characters",
    });
    if (!ok) return;
    const id = nextId(db.cases, `CASE-${today().slice(0, 4)}-`);
    update(
      (d) =>
        void d.cases.unshift({
          id,
          kind: v.kind as CaseRecord["kind"],
          userId: user?.id,
          name: user?.name ?? v.name.trim(),
          contact: user?.contact ?? v.contact.trim(),
          subject: v.subject.trim(),
          message: v.message.trim(),
          severity: v.severity as CaseRecord["severity"],
          status: "Open",
          createdAt: today(),
          notes: [],
        }),
      { action: `${v.kind} received`, entity: id },
    );
    form.reset();
    setReference(id);
  };

  if (reference) {
    return (
      <div role="status" className="rounded-2xl border bg-card p-8 text-center">
        <CircleCheck className="mx-auto size-12 text-success" />
        <p className="mt-4 text-xl font-bold">Saved with reference {reference}</p>
        <p className="mt-2 text-sm text-muted-foreground">
          This is a prototype: your message is stored only in this browser and has not been sent to anyone.
        </p>
        <Button variant="secondary" className="mt-5 rounded-full" onClick={() => setReference(null)}>
          Write another
        </Button>
      </div>
    );
  }

  return (
    <form onSubmit={submit} noValidate className="space-y-5">
      <p className="rounded-xl bg-warning-soft px-4 py-3 text-sm text-warning">
        Prototype: messages are stored only in this browser and are not sent to anyone. Do not enter real personal
        details.
      </p>
      {kinds.length > 1 ? (
        <SelectField label="Type" options={kinds} value={v.kind} onChange={(x) => form.set("kind", x)} />
      ) : null}
      {user ? null : (
        <div className="grid gap-5 sm:grid-cols-2">
          <TextField label="Your name" required value={v.name} onChange={(x) => form.set("name", x)} error={form.errors.name} />
          <TextField label="Mobile or email" required value={v.contact} onChange={(x) => form.set("contact", x)} error={form.errors.contact} />
        </div>
      )}
      <TextField label="Subject" required value={v.subject} onChange={(x) => form.set("subject", x)} error={form.errors.subject} />
      {sensitive ? (
        <SelectField label="How serious is it?" options={["Low", "Medium", "High"]} value={v.severity} onChange={(x) => form.set("severity", x)} />
      ) : null}
      <TextArea label="Message" required value={v.message} onChange={(x) => form.set("message", x)} error={form.errors.message} />
      <Button type="submit" className="rounded-full px-8">
        Send
      </Button>
    </form>
  );
}
