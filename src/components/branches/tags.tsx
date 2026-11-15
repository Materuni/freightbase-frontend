import { methodLabel } from "@/components/branches/types";

/** Cash green, Bank blue, Mobile purple, Cheque grey — as on Thosmamis. */
const METHOD_TAG: Record<string, string> = {
  cash: "bg-green-100 text-green-700 dark:bg-green-500/15 dark:text-green-300",
  bank: "bg-blue-100 text-blue-700 dark:bg-blue-500/15 dark:text-blue-300",
  mobile: "bg-purple-100 text-purple-700 dark:bg-purple-500/15 dark:text-purple-300",
  cheque: "bg-ink-100 text-ink-700",
};

/** Pending yellow, Approved green, Rejected red. */
const STATUS_TAG = {
  waiting: "bg-yellow-100 text-yellow-700 dark:bg-yellow-500/15 dark:text-yellow-300",
  done: "bg-green-100 text-green-700 dark:bg-green-500/15 dark:text-green-300",
  gone: "bg-red-100 text-red-700 dark:bg-red-500/15 dark:text-red-300",
} as const;

const TAG = "inline-flex items-center whitespace-nowrap rounded px-2 py-1 text-xs font-medium";

export function MethodTag({ method }: { method?: string | null }) {
  if (!method) return <span className="text-ink-300">—</span>;
  return <span className={`${TAG} ${METHOD_TAG[method] ?? "bg-ink-100 text-ink-700"}`}>{methodLabel(method)}</span>;
}

export function StatusTag({ status }: { status: { label: string; tone: keyof typeof STATUS_TAG } }) {
  return <span className={`${TAG} ${STATUS_TAG[status.tone]}`}>{status.label}</span>;
}
