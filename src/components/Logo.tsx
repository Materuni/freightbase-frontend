import Image from "next/image";

/**
 * Brand marks from the supplied logo pack (public/brand).
 *
 * Two variants ship rather than one recoloured file, because the wordmark is
 * not monochrome — the swash through "Shehena" stays #FF7C46 in both, while
 * the letterforms flip #104B59 ↔ #FFFFFF. Recolouring a single asset with CSS
 * would take the swash with it, which the brand rules forbid.
 *
 * Theme here is class-driven (html.dark), not `prefers-color-scheme`, so the
 * swap is a Tailwind `dark:` variant rather than a <picture> media query.
 *
 * `unoptimized` is deliberate: these are vectors, and Next's image pipeline
 * will not process SVG without `dangerouslyAllowSVG`.
 */

const WORDMARK = { w: 1238, h: 227 } as const;
const MARK = { w: 200, h: 149 } as const;

/** Full wordmark. Size it by height — `className` sets the box height. */
export function Logo({
  className = "h-8",
  reverse = false,
}: {
  className?: string;
  /** Force the white wordmark, for dark grounds that do not follow the theme
   *  (photography, the deep-teal auth panel). */
  reverse?: boolean;
}) {
  if (reverse) {
    return (
      <span className={`inline-block ${className}`}>
        <Image
          src="/brand/wordmark-reverse.svg"
          alt="Shehena"
          width={WORDMARK.w}
          height={WORDMARK.h}
          unoptimized
          priority
          className="h-full w-auto"
        />
      </span>
    );
  }

  return (
    <span className={`inline-block ${className}`}>
      <Image
        src="/brand/wordmark-light.svg"
        alt="Shehena"
        width={WORDMARK.w}
        height={WORDMARK.h}
        unoptimized
        priority
        className="h-full w-auto dark:hidden"
      />
      <Image
        src="/brand/wordmark-dark.svg"
        alt=""
        aria-hidden
        width={WORDMARK.w}
        height={WORDMARK.h}
        unoptimized
        className="hidden h-full w-auto dark:block"
      />
    </span>
  );
}

/** Standalone "sh" mark, for tight spaces where the wordmark would fall under
 *  its 120px minimum width. */
export function LogoMark({
  className = "h-8",
  reverse = false,
}: {
  className?: string;
  reverse?: boolean;
}) {
  return (
    <span className={`inline-block ${className}`}>
      <Image
        src={reverse ? "/brand/mark-reverse.svg" : "/brand/mark-primary.svg"}
        alt="Shehena"
        width={MARK.w}
        height={MARK.h}
        unoptimized
        className="h-full w-auto"
      />
    </span>
  );
}
