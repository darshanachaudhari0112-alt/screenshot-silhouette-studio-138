/** "Express interest": records a non-binding first stage in the contribution ledger. */
import { Link } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";

import { Modal, SelectField, TextArea, TextField, useForm } from "@/components/kit";
import { Button } from "@/components/ui/button";
import { nextId, orgName, today, useDemo } from "@/lib/demo/store";
import { CONTRIBUTION_TYPES, type Contribution } from "@/lib/demo/types";

export function InterestButton({ projectId, size = "default" }: { projectId: string; size?: "default" | "sm" }) {
  const { db, user, update } = useDemo();
  const [open, setOpen] = useState(false);
  const form = useForm({ type: "Money", description: "", value: "" });
  const v = form.values;
  const canContribute = user?.role === "donor" || user?.role === "corporate";

  const save = () => {
    const ok = form.check({
      description: !v.description.trim() && "Describe what you can offer",
      value: !(Number(v.value) > 0) && "Enter an estimated value above zero",
    });
    if (!ok || !user) return;
    const id = nextId(db.contributions, `CON-${today().slice(0, 4)}-`);
    const donorId = user.orgId ?? user.id;
    const contribution: Contribution = {
      id,
      projectId,
      donorId,
      donorName: user.orgId ? orgName(db, user.orgId) : user.name,
      donorKind: user.role === "corporate" ? "CSR" : "Voluntary",
      type: v.type as Contribution["type"],
      description: v.description.trim(),
      value: Number(v.value),
      stage: "Interested",
      date: today(),
      history: [{ stage: "Interested", date: today(), by: user.name }],
    };
    update((d) => void d.contributions.unshift(contribution), { action: "Interest recorded", entity: id });
    toast.success("Interest recorded. No money has moved and nothing is binding.");
    form.reset();
    setOpen(false);
  };

  if (!canContribute) {
    return (
      <Button asChild size={size} className="rounded-full">
        <Link to="/login" search={{ role: "donor" }}>
          Sign in to contribute
        </Link>
      </Button>
    );
  }

  return (
    <>
      <Button size={size} className="rounded-full" onClick={() => setOpen(true)}>
        Express interest
      </Button>
      <Modal open={open} onClose={() => setOpen(false)} title="Express interest" description="This is not a payment or a binding pledge.">
        <div className="space-y-4">
          <SelectField label="Type of contribution" options={CONTRIBUTION_TYPES} value={v.type} onChange={(x) => form.set("type", x)} />
          <TextArea label="What can you offer?" required rows={3} value={v.description} onChange={(x) => form.set("description", x)} error={form.errors.description} />
          <TextField label="Estimated value (₹)" required type="number" value={v.value} onChange={(x) => form.set("value", x)} error={form.errors.value} />
          <Button className="rounded-full" onClick={save}>
            Record interest
          </Button>
        </div>
      </Modal>
    </>
  );
}
