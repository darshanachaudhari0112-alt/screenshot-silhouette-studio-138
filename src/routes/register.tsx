import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";

import { CheckField, SelectField, TextField, useForm } from "@/components/kit";
import { DASHBOARD_PATH, pageHead, PublicPage } from "@/components/site/shell";
import { Button } from "@/components/ui/button";
import { ROLE_LABEL } from "@/lib/demo/roles";
import { nextId, today, useDemo } from "@/lib/demo/store";
import type { Organisation, Role } from "@/lib/demo/types";

export const Route = createFileRoute("/register")({
  head: () => pageHead("Create account", "Register as a community representative, NGO, company, donor or volunteer."),
  component: Register,
});

const ORG_TYPE: Partial<Record<Role, Organisation["type"]>> = { ngo: "NGO", corporate: "Company", donor: "Business" };
const ROLES: Role[] = ["beneficiary", "ngo", "corporate", "donor", "volunteer"];

function Register() {
  const { db, update, signIn } = useDemo();
  const navigate = useNavigate();
  const [step, setStep] = useState<"details" | "verify">("details");
  const form = useForm({ name: "", contact: "", password: "", role: "", orgName: "", terms: false, code: "" });
  const v = form.values;
  const role = v.role as Role;
  const needsOrg = role === "ngo" || role === "corporate";

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    const contact = v.contact.trim().toLowerCase();
    if (step === "details") {
      const ok = form.check({
        name: !v.name.trim() && "Enter your name",
        contact: !/^(\d{10}|[^\s@]+@[^\s@]+\.[^\s@]+)$/.test(contact)
          ? "Enter a 10-digit mobile number or an email"
          : db.users.some((u) => u.contact.toLowerCase() === contact) && "An account already exists",
        password: v.password.length < 6 && "Use at least 6 characters",
        role: !v.role && "Choose a role",
        orgName: needsOrg && !v.orgName.trim() && "Enter the organisation name",
        terms: !v.terms && "Accept the terms to continue",
      });
      if (ok) setStep("verify");
      return;
    }
    if (!form.check({ code: v.code !== "123456" && "Use the demo code 123456" })) return;
    const userId = nextId(db.users, "u-new-");
    const type = ORG_TYPE[role];
    const orgId = type && v.orgName.trim() ? nextId(db.orgs, "org-new-") : undefined;
    update(
      (d) => {
        d.users.push({ id: userId, name: v.name.trim(), contact, role, orgId, status: "Active", joined: today() });
        if (orgId && type) {
          d.orgs.push({
            id: orgId,
            type,
            legalName: v.orgName.trim(),
            registration: "",
            address: "",
            taluka: "Jalgaon",
            contactEmail: contact.includes("@") ? contact : "",
            website: "",
            sectors: [],
            status: "Draft",
            documents: [],
          });
        }
      },
      { action: "Account registered", entity: userId, detail: ROLE_LABEL[role] },
    );
    signIn(userId);
    void navigate({ to: DASHBOARD_PATH[role] });
  };

  return (
    <PublicPage>
      <div className="shell max-w-lg py-12">
        <h1 className="headline">Create account</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Prototype only: the account exists just in this browser and your password is not stored.
        </p>
        <form onSubmit={submit} noValidate className="mt-6 space-y-4">
          {step === "details" ? (
            <>
              <TextField label="Your name" required value={v.name} onChange={(x) => form.set("name", x)} error={form.errors.name} />
              <TextField label="Mobile or email" required value={v.contact} onChange={(x) => form.set("contact", x)} error={form.errors.contact} />
              <TextField label="Password" required type="password" value={v.password} onChange={(x) => form.set("password", x)} error={form.errors.password} />
              <SelectField label="I am joining as" required options={ROLES.map((r) => ({ value: r, label: ROLE_LABEL[r] }))} value={v.role} onChange={(x) => form.set("role", x)} error={form.errors.role} />
              {needsOrg || role === "donor" ? (
                <TextField
                  label={role === "donor" ? "Business name (leave empty if individual)" : "Organisation name"}
                  required={needsOrg}
                  value={v.orgName}
                  onChange={(x) => form.set("orgName", x)}
                  error={form.errors.orgName}
                />
              ) : null}
              <CheckField
                checked={v.terms}
                onChange={(x) => form.set("terms", x)}
                error={form.errors.terms}
                label={
                  <>
                    I accept the{" "}
                    <Link to="/privacy" className="font-semibold text-primary underline">
                      privacy notice and terms
                    </Link>
                  </>
                }
              />
              <Button type="submit" className="w-full rounded-full">
                Continue
              </Button>
            </>
          ) : (
            <>
              <p className="rounded-xl bg-info-soft p-3 text-sm">
                Demo verification: no message is sent. Enter the code 123456 for {v.contact}.
              </p>
              <TextField label="Verification code" value={v.code} onChange={(x) => form.set("code", x)} error={form.errors.code} />
              <Button type="submit" className="w-full rounded-full">
                Verify and create account
              </Button>
              <Button type="button" variant="ghost" className="w-full rounded-full" onClick={() => setStep("details")}>
                Back
              </Button>
            </>
          )}
        </form>
        <p className="mt-6 text-sm">
          Already registered?{" "}
          <Link to="/login" className="font-semibold text-primary">
            Sign in
          </Link>
        </p>
      </div>
    </PublicPage>
  );
}
