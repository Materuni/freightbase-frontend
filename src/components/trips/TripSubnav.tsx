"use client";
import Link from "next/link";
import { useParams, usePathname } from "next/navigation";

export function TripSubnav({ assignmentCount }: { assignmentCount: number }) {
  const { id } = useParams<{ id: string }>();
  const pathname = usePathname();
  const base = `/trips/${id}`;

  const items = [
    { href: base, label: "Overview", match: (p: string) => p === base },
    {
      href: `${base}/assignments`,
      label: `Assignments (${assignmentCount})`,
      match: (p: string) => p.startsWith(`${base}/assignments`),
    },
    { href: `${base}/finance`, label: "Finance", match: (p: string) => p.startsWith(`${base}/finance`) },
    { href: `${base}/fuel`, label: "Fuel", match: (p: string) => p.startsWith(`${base}/fuel`) },
  ];

  return (
    <div className="mb-6 flex flex-wrap gap-1 border-b border-ink-200 pb-px">
      {items.map((item) => {
        const active = item.match(pathname);
        return (
          <Link
            key={item.href}
            href={item.href}
            className={`rounded-t-lg px-4 py-2.5 text-sm font-semibold transition ${
              active
                ? "-mb-px border border-b-white border-ink-200 bg-white text-brand-700 shadow-sm"
                : "border border-transparent text-ink-500 hover:bg-ink-50 hover:text-ink-800"
            }`}
          >
            {item.label}
          </Link>
        );
      })}
    </div>
  );
}
