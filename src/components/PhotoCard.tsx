import Image from "next/image";

/**
 * A photographic panel treated with a brand-color duotone overlay so any
 * source photo reads as part of the same visual system, not a mismatched
 * stock image. Purely atmospheric — no factual claim about what's depicted.
 */
export function PhotoCard({
  seed, width, height, className = "", overlay = "navy", priority = false, children,
}: {
  seed: string; width: number; height: number; className?: string;
  overlay?: "navy" | "brand" | "dark"; priority?: boolean; children?: React.ReactNode;
}) {
  const overlays = {
    navy: "bg-gradient-to-br from-navy-700/80 via-ink-950/55 to-brand-600/60",
    brand: "bg-gradient-to-br from-brand-700/75 via-ink-950/50 to-accent-600/45",
    dark: "bg-gradient-to-t from-ink-950/90 via-ink-950/30 to-ink-950/10",
  } as const;

  return (
    <div className={`relative overflow-hidden ${className}`}>
      <Image
        src={`https://picsum.photos/seed/${seed}/${width}/${height}`}
        alt=""
        fill
        priority={priority}
        sizes="(max-width: 768px) 100vw, 50vw"
        className="object-cover"
      />
      <div className={`absolute inset-0 ${overlays[overlay]}`} />
      {children}
    </div>
  );
}
