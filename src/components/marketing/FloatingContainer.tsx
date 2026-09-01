import Image from "next/image";

/** Transparent photographic container with deterministic, official brand
 * artwork and the route details from the visual reference layered above it. */
export function FloatingContainer({ className = "" }: { className?: string }) {
  return (
    <div
      className={`relative drop-shadow-[0_32px_30px_rgba(10,26,31,0.28)] ${className}`}
      role="img"
      aria-label="A charcoal Shehena shipping container with its cargo doors on the left"
    >
      {/* Route lines sit behind the cut-out, exactly like the reference. */}
      <svg
        viewBox="0 0 1000 604"
        className="pointer-events-none absolute inset-0 z-0 h-full w-full overflow-visible"
        aria-hidden
      >
        <path d="M570 112 C 680 34, 845 28, 952 84" fill="none" stroke="#dce5e7" strokeWidth="3" />
        <path d="M570 112 C 650 55, 735 40, 795 42" fill="none" stroke="#ff7c46" strokeWidth="3" />
        <path d="M790 32 L818 30 L832 43 L818 57 L790 55 Z" fill="white" stroke="#ff7c46" strokeWidth="3" strokeLinejoin="round" />
        <circle cx="956" cy="86" r="12" fill="white" stroke="#ff7c46" strokeWidth="3" />
        <path d="M18 400 C 70 400, 112 420, 175 432" fill="none" stroke="#ff7c46" strokeWidth="3" />
        <circle cx="17" cy="400" r="12" fill="white" stroke="#ff7c46" strokeWidth="3" />
      </svg>

      <Image
        src="/img/hero-container-clean.png"
        alt=""
        aria-hidden
        width={1614}
        height={975}
        priority
        sizes="(min-width: 960px) 900px, 94vw"
        className="relative z-10 h-auto w-full"
      />

      {/* These are the supplied brand vectors, not generated lettering. The
          small rotations follow the two photographed corrugated planes. */}
      <Image
        src="/brand/wordmark-reverse.svg"
        alt=""
        aria-hidden
        width={1238}
        height={227}
        unoptimized
        className="pointer-events-none absolute left-[39%] top-[19%] z-20 h-auto w-[32%] origin-center rotate-[8deg] opacity-70"
      />
      <Image
        src="/brand/wordmark-reverse.svg"
        alt=""
        aria-hidden
        width={1238}
        height={227}
        unoptimized
        className="pointer-events-none absolute left-[39%] top-[57%] z-20 h-auto w-[46%] origin-center rotate-[7deg] opacity-80"
      />

      <div className="pointer-events-none absolute left-[10.5%] top-[49%] z-30 grid h-16 w-16 place-items-center rounded-full bg-accent-500 text-white shadow-[var(--shadow-cta)] sm:h-[76px] sm:w-[76px]">
        <span className="text-center text-sm font-bold leading-none sm:text-base">
          360°
          <svg viewBox="0 0 32 18" className="mx-auto mt-1 h-4 w-7" aria-hidden>
            <path d="M25 5 C21 1, 10 1, 6 6 C2 11, 8 15, 16 15" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            <path d="M13 11 L17 15 L13 18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </span>
      </div>
    </div>
  );
}
