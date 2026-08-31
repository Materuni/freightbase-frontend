/**
 * The floating ISO container that anchors the top of the homepage.
 *
 * Drawn rather than photographed on purpose. The reference layout uses a
 * studio cut-out of a branded container; no such frame exists under a licence
 * we can use, and a hand-keyed cut-out of a photograph taken outdoors looks
 * exactly like what it is. Vector art reads as deliberate, carries the brand
 * palette natively, and can wear the Shehena mark on its flank the way the
 * reference wears its own.
 *
 * Geometry is a fixed axonometric projection built from three axes:
 *   U (length) = (560,  90)   V (depth) = (150, -78)   W (height) = (0, -230)
 * from the near-bottom-left corner at (120, 470). Because W is exactly
 * vertical, the long flank is a plain skewY of U's slope — which is what lets
 * ordinary text sit on it without per-glyph transforms.
 *
 * The viewBox is cropped to 40,80 960x600 so the drawing is not padded with
 * dead space. Anything positioned against it in HTML must map through that
 * origin — the callers' percentages depend on it.
 */
export function FloatingContainer({ className = "" }: { className?: string }) {
  const SKEW = 9.126; // atan(90 / 560) in degrees

  /* Door-end surface coordinates: u runs 0..1 across the depth axis V from
     the flank's far edge, t runs 0..1 down the height axis W from the roof. */
  const endX = (u: number) => 680 + 150 * u;
  const endY = (u: number, t: number) => 330 - 78 * u + 230 * t;
  const end = (u: number, t: number) => `${endX(u)},${endY(u, t)}`;

  return (
    <svg
      viewBox="40 80 960 600"
      className={className}
      role="img"
      aria-label="A Shehena shipping container, illustrating one job file carrying every record behind a shipment"
    >
      <defs>
        <linearGradient id="fc-flank" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#15596a" />
          <stop offset="1" stopColor="#0a333e" />
        </linearGradient>
        <linearGradient id="fc-top" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#22738a" />
          <stop offset="1" stopColor="#14586a" />
        </linearGradient>
        {/* The doors read as a detached flap if they go much darker than the
            flank — they need to stay recognisably the same painted steel. */}
        <linearGradient id="fc-end" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#0f4453" />
          <stop offset="1" stopColor="#092c36" />
        </linearGradient>
        <filter id="fc-shadow" x="-30%" y="-30%" width="160%" height="180%">
          <feDropShadow dx="0" dy="38" stdDeviation="34" floodColor="#061f26" floodOpacity="0.34" />
        </filter>
        <filter id="fc-blur" x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="26" />
        </filter>
      </defs>

      {/* Contact shadow on the ground plane. */}
      <ellipse cx="500" cy="612" rx="330" ry="34" fill="#0a333e" opacity="0.22" filter="url(#fc-blur)" />

      {/* Callout leaders. The reference runs thin lines off the container to
          feature badges; here they point at the two records a job actually
          carries, which the page labels in HTML alongside this drawing. */}
      <g stroke="#ff7c46" strokeWidth="2" fill="none" strokeLinecap="round">
        <path d="M300 168 C 380 108, 560 96, 726 104" />
        <circle cx="732" cy="104" r="7" fill="#ff7c46" stroke="none" />
        <path d="M150 452 C 108 486, 84 512, 70 548" />
        <circle cx="68" cy="554" r="7" fill="#ff7c46" stroke="none" />
      </g>

      <g filter="url(#fc-shadow)" transform="rotate(-5 500 380)">
        {/* Top face: D(120,240) C(680,330) F(830,252) G(270,162) */}
        <polygon points="120,240 680,330 830,252 270,162" fill="url(#fc-top)" />

        {/* Door end, C→F→E→B. Drawn in absolute coordinates rather than
            through a unit-square matrix: `vector-effect` is not an inherited
            property, so hairlines placed inside a 150x230 matrix render at
            150x their nominal width. */}
        <polygon points={`${end(0, 0)} ${end(1, 0)} ${end(1, 1)} ${end(0, 1)}`} fill="url(#fc-end)" />
        <line
          x1={endX(0.5)} y1={endY(0.5, 0.04)} x2={endX(0.5)} y2={endY(0.5, 0.96)}
          stroke="#061f26" strokeWidth="2.5" opacity="0.75"
        />
        <g stroke="#2f8ba3" strokeWidth="3" opacity="0.55" strokeLinecap="round">
          {[0.2, 0.34, 0.66, 0.8].map((u) => (
            <line key={u} x1={endX(u)} y1={endY(u, 0.08)} x2={endX(u)} y2={endY(u, 0.92)} />
          ))}
        </g>
        <polygon
          points={`${end(0.05, 0.05)} ${end(0.95, 0.05)} ${end(0.95, 0.95)} ${end(0.05, 0.95)}`}
          fill="none" stroke="#2f8ba3" strokeWidth="2" opacity="0.4"
        />

        {/* Long flank. W is vertical, so a skewY of U's slope is exact. */}
        <g transform={`translate(120 240) skewY(${SKEW})`}>
          <rect x="0" y="0" width="560" height="230" fill="url(#fc-flank)" />

          {/* Corrugation. */}
          <g stroke="#061f26" strokeOpacity="0.28" strokeWidth="3">
            {Array.from({ length: 26 }, (_, i) => 22 + i * 20).map((x) => (
              <line key={x} x1={x} y1="14" x2={x} y2="216" />
            ))}
          </g>
          <g stroke="#5aa7bb" strokeOpacity="0.16" strokeWidth="2">
            {Array.from({ length: 26 }, (_, i) => 25 + i * 20).map((x) => (
              <line key={x} x1={x} y1="14" x2={x} y2="216" />
            ))}
          </g>

          {/* Top and bottom rails. */}
          <rect x="0" y="0" width="560" height="14" fill="#0a333e" />
          <rect x="0" y="216" width="560" height="14" fill="#061f26" />

          {/* Corner castings. */}
          <rect x="0" y="0" width="26" height="26" fill="#0a2e37" />
          <rect x="534" y="0" width="26" height="26" fill="#0a2e37" />
          <rect x="0" y="204" width="26" height="26" fill="#061f26" />
          <rect x="534" y="204" width="26" height="26" fill="#061f26" />

          {/* Brand mark on the flank. The reverse wordmark is referenced
              rather than inlined — the traced paths are 60KB, which has no
              business being in the page HTML. It inherits the skew, so it
              sits on the steel rather than floating in front of it.
              Wordmark viewBox is 1238x227 → 5.454:1. */}
          <image
            href="/brand/wordmark-reverse.svg"
            x="52" y="74" width="420" height="77"
            preserveAspectRatio="xMinYMid meet"
          />
          <text
            x="54" y="182"
            fill="#86c4d5" fontSize="19" fontWeight="700" letterSpacing="6"
            fontFamily="var(--font-display), var(--font-sans), sans-serif"
          >
            SHE U 104 759 · 20FT
          </text>
        </g>

        {/* Edge highlights. Without them the three faces read as three
            separate shapes rather than one solid. */}
        <g stroke="#5aa7bb" fill="none" strokeLinecap="round">
          <line x1="120" y1="240" x2="680" y2="330" strokeOpacity="0.6" strokeWidth="3" />
          <line x1="680" y1="330" x2="830" y2="252" strokeOpacity="0.45" strokeWidth="3" />
          <line x1="270" y1="162" x2="830" y2="252" strokeOpacity="0.3" strokeWidth="2.5" />
          <line x1="120" y1="240" x2="270" y2="162" strokeOpacity="0.3" strokeWidth="2.5" />
        </g>
        <line x1="830" y1="252" x2="830" y2="482" stroke="#0a2e37" strokeWidth="3" />
      </g>
    </svg>
  );
}
