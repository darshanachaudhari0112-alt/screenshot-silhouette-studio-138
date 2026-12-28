/** Need intake: used by beneficiaries, NGOs and the admin's assisted intake. */
import { CircleCheck } from "lucide-react";
import { useState } from "react";

import { CheckField, FileField, SelectField, TextArea, TextField, useForm } from "@/components/kit";
import { Button } from "@/components/ui/button";
import { nextId, today, useDemo } from "@/lib/demo/store";
import { BENEFICIARY_TYPES, CATEGORIES, SUPPORT_TYPES, TALUKAS, type Category, type Need } from "@/lib/demo/types";
import { useLang } from "@/lib/i18n";

const EMPTY = {
  title: "",
  category: "",
  taluka: "",
  village: "",
  beneficiaryType: "",
  count: "",
  description: "",
  urgency: "Medium",
  cost: "",
  support: [] as string[],
  evidence: [] as string[],
  contactName: "",
  phone: "",
  assistedConsent: "",
  consent: false,
  consentPublic: false,
};

export function NeedForm({
  assisted = false,
  onTrack,
}: {
  /** Field worker or admin submitting on a community representative's behalf. */
  assisted?: boolean;
  onTrack?: () => void;
}) {
  const { db, user, update } = useDemo();
  const { t } = useLang();
  const form = useForm(EMPTY);
  const [reference, setReference] = useState<string | null>(null);
  const v = form.values;

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    const required = t("This field is required");
    const positive = (s: string) => (Number(s) > 0 ? false : t("Enter a number above zero"));
    const ok = form.check({
      title: !v.title.trim() && required,
      category: !v.category && required,
      taluka: !v.taluka && required,
      village: !v.village.trim() && required,
      beneficiaryType: !v.beneficiaryType && required,
      count: positive(v.count),
      description: !v.description.trim() && required,
      cost: positive(v.cost),
      support: !v.support.length && t("Choose at least one"),
      contactName: !v.contactName.trim() && required,
      phone: !/^\d{10}$/.test(v.phone.replace(/[\s-]/g, "")) && t("Enter a 10-digit mobile number"),
      assistedConsent: assisted && !v.assistedConsent && required,
      consent: !v.consent && t("Consent is needed to submit"),
    });
    if (!ok || !user) return;
    const id = nextId(db.needs, `NEED-${today().slice(0, 4)}-`, 4);
    const need: Need = {
      id,
      title: v.title.trim(),
      description: v.description.trim(),
      category: v.category as Category,
      taluka: v.taluka,
      village: v.village.trim(),
      beneficiaryType: v.beneficiaryType,
      beneficiaryCount: Number(v.count),
      urgency: v.urgency as Need["urgency"],
      estimatedCost: Number(v.cost),
      supportTypes: v.support,
      evidence: v.evidence,
      consentPublic: v.consentPublic,
      status: "Submitted",
      submittedBy: user.id,
      contactName: v.contactName.trim(),
      contactPhone: v.phone,
      checks: [],
      createdAt: today(),
      ...(assisted ? { assistedBy: `${user.name} (consent: ${v.assistedConsent})` } : {}),
    };
    update((d) => void d.needs.unshift(need), { action: "Need submitted", entity: id, detail: need.title });
    form.reset();
    setReference(id);
  };

  if (reference) {
    return (
      <div role="status" className="rounded-2xl border bg-card p-8 text-center">
        <CircleCheck className="mx-auto size-12 text-success" />
        <h2 className="mt-4 text-2xl font-bold">{t("Your need was submitted")}</h2>
        <p className="mt-2 text-muted-foreground">{t("Keep this reference number")}</p>
        <p className="mt-3 font-mono text-2xl font-bold">{reference}</p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          {onTrack ? (
            <Button className="rounded-full" onClick={onTrack}>
              {t("Track status")}
            </Button>
          ) : null}
          <Button variant="secondary" className="rounded-full" onClick={() => setReference(null)}>
            {t("Submit another")}
          </Button>
        </div>
      </div>
    );
  }

  const options = (list: readonly string[]) => list.map((value) => ({ value, label: t(value) }));
  const common = (key: keyof typeof EMPTY) => ({ error: form.errors[key], required: true });
  const toggleSupport = (type: string, on: boolean) =>
    form.set("support", on ? [...v.support, type] : v.support.filter((s) => s !== type));

  return (
    <form onSubmit={submit} noValidate className="space-y-5">
      <p className="text-sm text-muted-foreground">{t("Fields marked * are required.")}</p>
      <TextField label={t("Short title")} value={v.title} onChange={(x) => form.set("title", x)} {...common("title")} />
      <div className="grid gap-5 sm:grid-cols-2">
        <SelectField label={t("Category")} placeholder={t("Choose one")} options={options(CATEGORIES)} value={v.category} onChange={(x) => form.set("category", x)} {...common("category")} />
        <SelectField label={t("Taluka")} placeholder={t("Choose one")} options={options(TALUKAS)} value={v.taluka} onChange={(x) => form.set("taluka", x)} {...common("taluka")} />
        <TextField label={t("Village or ward")} value={v.village} onChange={(x) => form.set("village", x)} {...common("village")} />
        <SelectField label={t("Who is affected")} placeholder={t("Choose one")} options={options(BENEFICIARY_TYPES)} value={v.beneficiaryType} onChange={(x) => form.set("beneficiaryType", x)} {...common("beneficiaryType")} />
        <TextField type="number" label={t("How many people")} value={v.count} onChange={(x) => form.set("count", x)} {...common("count")} />
        <TextField type="number" label={t("Estimated cost (₹)")} value={v.cost} onChange={(x) => form.set("cost", x)} {...common("cost")} />
      </div>
      <TextArea label={t("Describe the problem")} value={v.description} onChange={(x) => form.set("description", x)} {...common("description")} />
      <SelectField label={t("Urgency")} options={options(["Low", "Medium", "High"])} value={v.urgency} onChange={(x) => form.set("urgency", x)} />
      <fieldset>
        <legend className="mb-2 text-sm font-medium">{t("Support needed")} *</legend>
        <div className="grid gap-3 sm:grid-cols-2">
          {SUPPORT_TYPES.map((type) => (
            <CheckField key={type} label={t(type)} checked={v.support.includes(type)} onChange={(on) => toggleSupport(type, on)} />
          ))}
        </div>
        {form.errors.support ? <p role="alert" className="mt-1 text-sm text-destructive">{form.errors.support}</p> : null}
      </fieldset>
      <FileField label={t("Supporting evidence (photo or document)")} hint={t("Demo only: the file name is recorded, the file is not uploaded.")} files={v.evidence} onChange={(x) => form.set("evidence", x)} />
      <div className="grid gap-5 sm:grid-cols-2">
        <TextField label={t("Contact name (kept private)")} value={v.contactName} onChange={(x) => form.set("contactName", x)} {...common("contactName")} />
        <TextField type="tel" label={t("Mobile number (kept private)")} value={v.phone} onChange={(x) => form.set("phone", x)} {...common("phone")} />
      </div>
      {assisted ? (
        <SelectField label="How was consent given?" options={["Signed form", "Verbal, witnessed", "Institution letter"]} value={v.assistedConsent} onChange={(x) => form.set("assistedConsent", x)} {...common("assistedConsent")} />
      ) : null}
      <CheckField label={`${t("I agree that these details may be processed to check this need.")} *`} checked={v.consent} onChange={(x) => form.set("consent", x)} error={form.errors.consent} />
      <CheckField label={t("You may show limited, non-personal project details publicly.")} checked={v.consentPublic} onChange={(x) => form.set("consentPublic", x)} />
      <Button type="submit" size="lg" className="rounded-full px-8">
        {t("Submit need")}
      </Button>
    </form>
  );
}
