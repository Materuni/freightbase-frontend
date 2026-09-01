export type ModalActionIconKind =
  | "add"
  | "edit"
  | "delete"
  | "transfer"
  | "status"
  | "submit"
  | "approve"
  | "reject"
  | "view"
  | "payment"
  | "default";

const MATCHERS: Array<{ icon: ModalActionIconKind; pattern: RegExp }> = [
  { icon: "payment", pattern: /\b(payment|pay|invoice|billing|deposit)\b/i },
  { icon: "reject", pattern: /\b(reject(ion)?|decline|cancel(lation)?)\b/i },
  { icon: "approve", pattern: /\b(submit\s+for\s+approval|approval)\b/i },
  { icon: "add", pattern: /\b(add|create|new|invite)\b/i },
  { icon: "transfer", pattern: /\b(transfer|assign|handover|route)\b/i },
  { icon: "status", pattern: /\b(start trip|mark delivered|mark returning|complete trip|status|state|progress)\b/i },
  { icon: "submit", pattern: /\b(submit|send|upload|dispatch)\b/i },
  { icon: "edit", pattern: /\b(edit|update|modify|roll over)\b/i },
  { icon: "delete", pattern: /\b(delete|remove|archive)\b/i },
  { icon: "approve", pattern: /\b(approve|accept|confirm)\b/i },
  { icon: "view", pattern: /\b(view|details?|preview|read)\b/i },
];

export function getModalActionIconKind(titleText: string): ModalActionIconKind {
  const title = titleText.trim();
  if (!title) return "default";
  return MATCHERS.find(({ pattern }) => pattern.test(title))?.icon ?? "default";
}

const PATHS: Record<ModalActionIconKind, string[]> = {
  add: ["M12 5v14", "M5 12h14"],
  edit: ["M4 20h4l10.2-10.2a2 2 0 0 0 0-2.8l-1.2-1.2a2 2 0 0 0-2.8 0L4 16v4z"],
  delete: ["M4 7h16", "M9 11v6", "M15 11v6", "M7 7l1-2h8l1 2", "M7 7v11a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2V7"],
  transfer: ["M4 12h11", "M11 7l5 5-5 5", "M20 5v14"],
  status: ["M5 19V9", "M11 19V5", "M17 19v-7"],
  submit: ["M12 16V4", "M7 9l5-5 5 5", "M5 20h14"],
  approve: ["M20 6 9 17l-5-5"],
  reject: ["M18 6 6 18", "M6 6l12 12"],
  view: ["M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6-10-6-10-6z", "M12 9.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5z"],
  payment: ["M3 7h18v10H3z", "M3 11h18", "M7 15h3"],
  default: ["M12 8v4", "M12 16h.01", "M12 22a10 10 0 1 1 0-20 10 10 0 0 1 0 20z"],
};

const VARIANTS: Record<ModalActionIconKind, string> = {
  add: "bg-success-50 text-success-700 ring-1 ring-success-100",
  edit: "bg-brand-50 text-brand-700 ring-1 ring-brand-100",
  delete: "bg-error-50 text-error-700 ring-1 ring-error-100",
  transfer: "bg-brand-100 text-brand-800 ring-1 ring-brand-200",
  status: "bg-brand-50 text-brand-700 ring-1 ring-brand-100",
  submit: "bg-brand-100 text-brand-800 ring-1 ring-brand-200",
  approve: "bg-success-50 text-success-700 ring-1 ring-success-100",
  reject: "bg-error-50 text-error-700 ring-1 ring-error-100",
  view: "bg-warning-50 text-warning-700 ring-1 ring-warning-100",
  payment: "bg-brand-50 text-brand-700 ring-1 ring-brand-100",
  default: "bg-ink-100 text-ink-700 ring-1 ring-ink-200",
};

export function ModalActionIconBadge({
  kind,
  size = "md",
  children,
}: {
  kind: ModalActionIconKind;
  size?: "md" | "lg";
  children?: React.ReactNode;
}) {
  const box = size === "lg" ? "h-12 w-12 rounded-2xl" : "h-11 w-11 rounded-xl";
  return (
    <span className={`inline-flex shrink-0 items-center justify-center shadow-sm ${box} ${VARIANTS[kind]}`}>
      {children ? (
        <span className="grid place-items-center [&>svg]:h-5 [&>svg]:w-5">{children}</span>
      ) : (
        <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" aria-hidden>
          {PATHS[kind].map((d) => (
            <path key={d} d={d} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
          ))}
        </svg>
      )}
    </span>
  );
}
