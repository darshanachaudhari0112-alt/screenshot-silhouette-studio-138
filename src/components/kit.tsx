/** Shared building blocks used by the public site and every dashboard. */
import { Check, FileUp, Inbox } from "lucide-react";
import { useId, useState, type ReactNode } from "react";

import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { cn } from "@/lib/utils";

const TONES: Record<string, string> = {
  success: "bg-success-soft text-success",
  warning: "bg-warning-soft text-warning",
  info: "bg-info-soft text-accent-foreground",
  danger: "bg-danger-soft text-destructive",
  neutral: "bg-secondary text-secondary-foreground",
};

const STATUS_TONE: Record<string, keyof typeof TONES> = {
  Verified: "success",
  Completed: "success",
  Approved: "success",
  Received: "success",
  Utilised: "success",
  Reviewed: "success",
  Accepted: "success",
  Attended: "success",
  Done: "success",
  Active: "info",
  Published: "info",
  "Applications Open": "info",
  Open: "info",
  Transferred: "info",
  "Under Review": "warning",
  Pending: "warning",
  "Need More Information": "warning",
  "More information": "warning",
  Clarification: "warning",
  "On Hold": "warning",
  "Query raised": "warning",
  Escalated: "danger",
  Rejected: "danger",
  "Not Approved": "danger",
  Suspended: "danger",
  High: "danger",
};

export function StatusBadge({ status, label }: { status: string; label?: string }) {
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold",
        TONES[STATUS_TONE[status] ?? "neutral"],
      )}
    >
      {label ?? status}
    </span>
  );
}

type FieldProps = { label: string; error?: string | undefined; hint?: string | undefined; required?: boolean };

function FieldFrame({
  id,
  label,
  error,
  hint,
  required,
  children,
}: FieldProps & { id: string; children: ReactNode }) {
  return (
    <div className="min-w-0">
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium">
        {label}
        {required ? " *" : ""}
      </label>
      {children}
      {hint ? <p className="mt-1 text-xs text-muted-foreground">{hint}</p> : null}
      {error ? (
        <p id={`${id}-error`} role="alert" className="mt-1 text-sm text-destructive">
          {error}
        </p>
      ) : null}
    </div>
  );
}

export function TextField({
  value,
  onChange,
  type = "text",
  placeholder,
  ...frame
}: FieldProps & {
  value: string;
  onChange: (value: string) => void;
  type?: string;
  placeholder?: string;
}) {
  const id = useId();
  return (
    <FieldFrame id={id} {...frame}>
      <input
        id={id}
        type={type}
        value={value}
        placeholder={placeholder}
        aria-invalid={Boolean(frame.error)}
        aria-describedby={frame.error ? `${id}-error` : undefined}
        onChange={(e) => onChange(e.target.value)}
        className="field-control"
      />
    </FieldFrame>
  );
}

export function TextArea({
  value,
  onChange,
  rows = 4,
  ...frame
}: FieldProps & { value: string; onChange: (value: string) => void; rows?: number }) {
  const id = useId();
  return (
    <FieldFrame id={id} {...frame}>
      <textarea
        id={id}
        rows={rows}
        value={value}
        aria-invalid={Boolean(frame.error)}
        aria-describedby={frame.error ? `${id}-error` : undefined}
        onChange={(e) => onChange(e.target.value)}
        className="field-control"
      />
    </FieldFrame>
  );
}

export type Option = string | { value: string; label: string };

export function SelectField({
  value,
  onChange,
  options,
  placeholder = "Choose one",
  ...frame
}: FieldProps & {
  value: string;
  onChange: (value: string) => void;
  options: readonly Option[];
  placeholder?: string;
}) {
  const id = useId();
  return (
    <FieldFrame id={id} {...frame}>
      <Select value={value} onValueChange={onChange}>
        <SelectTrigger id={id} aria-invalid={Boolean(frame.error)} className="field-control h-11">
          <SelectValue placeholder={placeholder} />
        </SelectTrigger>
        <SelectContent>
          {options.map((option) => {
            const item = typeof option === "string" ? { value: option, label: option } : option;
            return (
              <SelectItem key={item.value} value={item.value}>
                {item.label}
              </SelectItem>
            );
          })}
        </SelectContent>
      </Select>
    </FieldFrame>
  );
}

export function CheckField({
  checked,
  onChange,
  label,
  error,
}: {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: ReactNode;
  error?: string | undefined;
}) {
  const id = useId();
  return (
    <div>
      <div className="flex items-start gap-3">
        <Checkbox id={id} checked={checked} onCheckedChange={(v) => onChange(v === true)} className="mt-0.5 size-5" />
        <label htmlFor={id} className="text-sm leading-snug">
          {label}
        </label>
      </div>
      {error ? (
        <p role="alert" className="mt-1 text-sm text-destructive">
          {error}
        </p>
      ) : null}
    </div>
  );
}

/** Records file names only. Nothing is uploaded in the prototype. */
export function FileField({
  files,
  onChange,
  label,
  hint = "Demo only: the file name is recorded, the file is not uploaded.",
  error,
}: FieldProps & { files: string[]; onChange: (files: string[]) => void }) {
  const id = useId();
  return (
    <FieldFrame id={id} label={label} hint={hint} error={error}>
      <label className="flex cursor-pointer items-center gap-3 rounded-lg border border-dashed border-input bg-surface px-4 py-3 text-sm focus-within:ring-3 focus-within:ring-ring">
        <FileUp className="size-5 shrink-0 text-primary" />
        <span className="min-w-0 truncate">{files.length ? files.join(", ") : "Choose file"}</span>
        <input
          id={id}
          type="file"
          multiple
          className="sr-only"
          onChange={(e) => onChange(Array.from(e.target.files ?? [], (f) => f.name))}
        />
      </label>
    </FieldFrame>
  );
}

/** Small form state helper with per-field errors. */
export function useForm<T extends Record<string, unknown>>(initial: T) {
  const [values, setValues] = useState<T>(initial);
  const [errors, setErrors] = useState<Partial<Record<keyof T, string>>>({});
  return {
    values,
    errors,
    set: <K extends keyof T>(key: K, value: T[K]) => {
      setValues((v) => ({ ...v, [key]: value }));
      setErrors((e) => ({ ...e, [key]: undefined }));
    },
    reset: (next: T = initial) => {
      setValues(next);
      setErrors({});
    },
    /** Returns true when there are no errors. */
    check: (found: Partial<Record<keyof T, string | false | undefined>>) => {
      const clean: Partial<Record<keyof T, string>> = {};
      for (const key of Object.keys(found) as (keyof T)[]) {
        const message = found[key];
        if (message) clean[key] = message;
      }
      setErrors(clean);
      return Object.keys(clean).length === 0;
    },
  };
}

export function Panel({
  title,
  description,
  action,
  children,
  className,
}: {
  title?: string;
  description?: string;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={cn("min-w-0 rounded-2xl border bg-card p-5 sm:p-6", className)}>
      {title || action ? (
        <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            {title ? <h2 className="text-lg font-semibold">{title}</h2> : null}
            {description ? <p className="mt-1 text-sm text-muted-foreground">{description}</p> : null}
          </div>
          {action}
        </div>
      ) : null}
      {children}
    </section>
  );
}

export function Stat({ label, value, hint }: { label: string; value: ReactNode; hint?: string }) {
  return (
    <div className="min-w-0 rounded-2xl border bg-card p-4 sm:p-5">
      <p className="text-sm text-muted-foreground">{label}</p>
      <p className="mt-1 text-2xl font-bold tracking-tight sm:text-3xl">{value}</p>
      {hint ? <p className="mt-1 text-xs text-muted-foreground">{hint}</p> : null}
    </div>
  );
}

export function Stats({ children }: { children: ReactNode }) {
  return <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">{children}</div>;
}

export function EmptyState({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="flex flex-col items-center rounded-2xl border border-dashed px-6 py-10 text-center">
      <Inbox className="size-8 text-muted-foreground" />
      <p className="mt-3 font-semibold">{title}</p>
      {children ? <div className="mt-2 text-sm text-muted-foreground">{children}</div> : null}
    </div>
  );
}

export type Column<T> = { header: string; cell: (row: T) => ReactNode };

/** A table on wide screens and stacked cards on phones. */
export function DataList<T>({
  rows,
  columns,
  rowKey,
  empty = "Nothing here yet",
}: {
  rows: T[];
  columns: Column<T>[];
  rowKey: (row: T) => string;
  empty?: string;
}) {
  if (!rows.length) return <EmptyState title={empty} />;
  return (
    <>
      <div className="hidden overflow-x-auto md:block">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b text-muted-foreground">
              {columns.map((c) => (
                <th key={c.header} scope="col" className="px-3 py-2 font-medium first:pl-0 last:pr-0">
                  {c.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={rowKey(row)} className="border-b align-top last:border-0">
                {columns.map((c) => (
                  <td key={c.header} className="px-3 py-3 first:pl-0 last:pr-0">
                    {c.cell(row)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <ul className="space-y-3 md:hidden">
        {rows.map((row) => (
          <li key={rowKey(row)} className="rounded-xl border p-4">
            <dl className="space-y-2 text-sm">
              {columns.map((c) => (
                <div key={c.header} className="grid grid-cols-[6.5rem_minmax(0,1fr)] gap-2">
                  <dt className="text-muted-foreground">{c.header}</dt>
                  <dd className="min-w-0 break-words">{c.cell(row)}</dd>
                </div>
              ))}
            </dl>
          </li>
        ))}
      </ul>
    </>
  );
}

export function Modal({
  open,
  onClose,
  title,
  description,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string | undefined;
  children: ReactNode;
}) {
  return (
    <Dialog open={open} onOpenChange={(next) => (next ? undefined : onClose())}>
      <DialogContent className="max-h-[90vh] overflow-y-auto rounded-2xl sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription className={description ? undefined : "sr-only"}>
            {description ?? title}
          </DialogDescription>
        </DialogHeader>
        {children}
      </DialogContent>
    </Dialog>
  );
}

/** Horizontal step tracker: the need-to-impact journey and contribution stages. */
export function Rail({ steps, current, labels }: { steps: readonly string[]; current: number; labels?: string[] }) {
  return (
    <ol className="flex w-full overflow-x-auto pb-1">
      {steps.map((step, index) => {
        const done = index <= current;
        return (
          <li key={step} aria-current={index === current ? "step" : undefined} className="min-w-20 flex-1">
            <div className="flex items-center">
              <span className={cn("h-0.5 flex-1", index === 0 ? "bg-transparent" : done ? "bg-primary" : "bg-border")} />
              <span
                className={cn(
                  "flex size-6 shrink-0 items-center justify-center rounded-full border-2 text-[11px] font-bold",
                  done ? "border-primary bg-primary text-primary-foreground" : "bg-card text-muted-foreground",
                )}
              >
                {done && index < current ? <Check className="size-3.5" /> : index + 1}
              </span>
              <span
                className={cn(
                  "h-0.5 flex-1",
                  index === steps.length - 1 ? "bg-transparent" : index < current ? "bg-primary" : "bg-border",
                )}
              />
            </div>
            <p className={cn("mt-1.5 px-1 text-center text-xs", done ? "font-semibold" : "text-muted-foreground")}>
              {labels?.[index] ?? step}
            </p>
          </li>
        );
      })}
    </ol>
  );
}

export function Bars({ data, format }: { data: [string, number][]; format?: (n: number) => string }) {
  const max = Math.max(1, ...data.map(([, n]) => n));
  if (!data.length) return <EmptyState title="No data yet" />;
  return (
    <ul className="space-y-3">
      {data.map(([label, n]) => (
        <li key={label}>
          <div className="flex justify-between gap-3 text-sm">
            <span className="min-w-0 truncate">{label}</span>
            <span className="shrink-0 font-semibold">{format ? format(n) : n}</span>
          </div>
          <div className="mt-1 h-2 rounded-full bg-secondary">
            <div className="h-2 rounded-full bg-primary" style={{ width: `${(n / max) * 100}%` }} />
          </div>
        </li>
      ))}
    </ul>
  );
}
