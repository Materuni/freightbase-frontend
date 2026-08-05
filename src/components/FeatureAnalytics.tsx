"use client";
import { Card } from "@/components/primitives";
import { Donut } from "@/components/charts";

export interface StatTile { label: string; value: string | number; tone?: "brand" | "accent" | "navy" | "success" }

const TONE_CLS: Record<string, string> = {
  brand: "text-brand-600", accent: "text-accent-600", navy: "text-navy-600", success: "text-emerald-600",
};

/** The stat-row + optional donut every feature list page renders at the
 * top — built from a slice of the shared /api/v1/analytics/ payload, so it
 * never needs its own endpoint. */
export function FeatureAnalytics({
  loading, tiles, breakdown,
}: {
  loading?: boolean;
  tiles: StatTile[];
  breakdown?: { title: string; centerLabel?: string; data: { label: string; value: number }[] };
}) {
  if (loading) {
    return (
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <Card key={i} className="h-20 animate-pulse p-5">{null}</Card>
        ))}
      </div>
    );
  }

  return (
    <div className={`grid grid-cols-1 gap-4 ${breakdown ? "lg:grid-cols-3" : ""}`}>
      <div className={`grid grid-cols-2 gap-4 sm:grid-cols-4 ${breakdown ? "lg:col-span-2" : ""}`}>
        {tiles.map((t) => (
          <Card key={t.label} className="p-5">
            <div className="text-xs font-medium text-ink-500">{t.label}</div>
            <div className={`mt-1.5 text-2xl font-extrabold ${t.tone ? TONE_CLS[t.tone] : "text-ink-900"}`}>{t.value}</div>
          </Card>
        ))}
      </div>
      {breakdown && breakdown.data.length > 0 && (
        <Card className="p-5">
          <div className="mb-2 text-xs font-semibold uppercase tracking-wide text-ink-400">{breakdown.title}</div>
          <Donut data={breakdown.data} centerLabel={breakdown.centerLabel} size={120} />
        </Card>
      )}
    </div>
  );
}
