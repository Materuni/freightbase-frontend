/** Parse a local calendar date. Avoids UTC off-by-one from `new Date("YYYY-MM-DD")`. */
export function parseYmd(value: string): Date | null {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(year, month - 1, day);
  if (date.getFullYear() !== year || date.getMonth() !== month - 1 || date.getDate() !== day) return null;
  return date;
}

export function formatYmd(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function formatYmdRange(start: string, end: string, empty = "Select date range"): string {
  if (!start && !end) return empty;
  if (start && end && start === end) return start;
  if (start && end) return `${start} – ${end}`;
  return start || end;
}
