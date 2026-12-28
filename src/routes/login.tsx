import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { z } from "zod";

import { Modal, TextField, useForm } from "@/components/kit";
import { DASHBOARD_PATH, pageHead, PublicPage } from "@/components/site/shell";
import { Button } from "@/components/ui/button";
import { ROLE_LABEL } from "@/lib/demo/roles";
import { useDemo } from "@/lib/demo/store";
import type { User } from "@/lib/demo/types";

export const Route = createFileRoute("/login")({
  validateSearch: z.object({ role: z.string().optional() }),
  head: () => pageHead("Sign in", "Sign in to a sample dashboard."),
  component: Login,
});

function Login() {
  const { db, signIn } = useDemo();
  const { role } = Route.useSearch();
  const navigate = useNavigate();
  const form = useForm({ contact: "", password: "" });
  const [resetOpen, setResetOpen] = useState(false);

  const enter = (user: User) => {
    signIn(user.id);
    void navigate({ to: DASHBOARD_PATH[user.role] });
  };

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    const contact = form.values.contact.trim().toLowerCase();
    const user = db.users.find((u) => u.contact.toLowerCase() === contact);
    const ok = form.check({
      contact: !user
        ? "No demo account with this mobile or email"
        : user.status === "Suspended" && "This account is suspended",
      password: form.values.password.length < 6 && "Enter at least 6 characters (any password works in the demo)",
    });
    if (ok && user) enter(user);
  };

  const demo = db.users.filter((u) => u.id !== "u-ngo2" && u.contact.endsWith("@demo.in"));
  demo.sort((a, b) => Number(b.role === role) - Number(a.role === role));

  return (
    <PublicPage>
      <div className="shell grid max-w-4xl gap-10 py-12 md:grid-cols-2">
        <div>
          <h1 className="headline">Sign in</h1>
          <p className="mt-2 text-sm text-muted-foreground">Prototype sign-in: passwords are not checked or stored.</p>
          <form onSubmit={submit} noValidate className="mt-6 space-y-4">
            <TextField label="Mobile or email" value={form.values.contact} onChange={(v) => form.set("contact", v)} error={form.errors.contact} />
            <TextField label="Password" type="password" value={form.values.password} onChange={(v) => form.set("password", v)} error={form.errors.password} />
            <Button type="submit" className="w-full rounded-full">
              Sign in
            </Button>
          </form>
          <div className="mt-4 flex flex-wrap justify-between gap-2 text-sm">
            <Button variant="link" className="h-auto p-0" onClick={() => setResetOpen(true)}>
              Forgot password?
            </Button>
            <Link to="/register" className="font-semibold text-primary">
              Create an account
            </Link>
          </div>
        </div>
        <div className="rounded-3xl bg-surface p-6">
          <h2 className="text-lg font-semibold">Try a demo account</h2>
          <ul className="mt-4 space-y-2">
            {demo.map((u) => (
              <li key={u.id}>
                <button
                  type="button"
                  onClick={() => enter(u)}
                  className="flex w-full items-center justify-between gap-3 rounded-xl bg-card px-4 py-3 text-left transition-shadow hover:shadow-md"
                >
                  <span className="min-w-0">
                    <span className="block font-semibold">{ROLE_LABEL[u.role]}</span>
                    <span className="block truncate text-xs text-muted-foreground">
                      {u.name} · {u.contact}
                    </span>
                  </span>
                  <span aria-hidden className="text-primary">
                    ›
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      </div>
      <ResetPassword open={resetOpen} onClose={() => setResetOpen(false)} />
    </PublicPage>
  );
}

function ResetPassword({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { db } = useDemo();
  const [codeSent, setCodeSent] = useState(false);
  const form = useForm({ contact: "", code: "", password: "" });
  const v = form.values;

  const close = () => {
    setCodeSent(false);
    form.reset();
    onClose();
  };

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    if (!codeSent) {
      const found = db.users.some((u) => u.contact.toLowerCase() === v.contact.trim().toLowerCase());
      if (form.check({ contact: !found && "No demo account with this mobile or email" })) setCodeSent(true);
      return;
    }
    const ok = form.check({
      code: v.code !== "123456" && "Use the demo code 123456",
      password: v.password.length < 6 && "Use at least 6 characters",
    });
    if (ok) {
      toast.success("Password reset (demo). Sign in with any password of 6 characters or more.");
      close();
    }
  };

  return (
    <Modal open={open} onClose={close} title="Reset password" description="Demo flow: no message is sent.">
      <form onSubmit={submit} noValidate className="space-y-4">
        <TextField label="Your mobile or email" value={v.contact} onChange={(x) => form.set("contact", x)} error={form.errors.contact} />
        {codeSent ? (
          <>
            <TextField label="Verification code" hint="Demo code: 123456" value={v.code} onChange={(x) => form.set("code", x)} error={form.errors.code} />
            <TextField label="New password" type="password" value={v.password} onChange={(x) => form.set("password", x)} error={form.errors.password} />
          </>
        ) : null}
        <Button type="submit" className="rounded-full">
          {codeSent ? "Set new password" : "Send code"}
        </Button>
      </form>
    </Modal>
  );
}
