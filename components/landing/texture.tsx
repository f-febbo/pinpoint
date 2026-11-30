/**
 * Quiet background patterns, one per section, each tied to what the section is about.
 * They sit behind content, fade toward the edges, and never compete with the cards.
 */
type Kind = "grid" | "hatch" | "waves" | "rings" | "halftone";

const fade = (at: string) => `radial-gradient(60% 65% at ${at}, #000 0%, rgba(0,0,0,0.5) 55%, transparent 85%)`;

export function Texture({ kind, at = "50% 50%" }: { kind: Kind; at?: string }) {
  if (kind === "hatch") {
    // fine diagonal pinstripes, colored by wide diagonal bands (blue, violet, cantaloupe)
    // that sweep across the page, so the color shifts left to right and carries between sections
    const bands =
      "repeating-linear-gradient(115deg, rgba(109,151,255,0.42) 0px, rgba(170,120,255,0.42) 520px, rgba(255,164,102,0.46) 1040px, rgba(170,120,255,0.42) 1560px, rgba(109,151,255,0.42) 2080px)";
    const fadeY = "linear-gradient(180deg, transparent 0, #000 320px, #000 calc(100% - 200px), transparent 100%)";
    const layer = (stripes: string, opacity: number) => (
      <div
        className="absolute inset-0"
        style={{
          backgroundImage: bands,
          opacity,
          maskImage: `${stripes}, ${fadeY}`,
          maskComposite: "intersect",
          WebkitMaskComposite: "source-in",
        }}
      />
    );
    return (
      <div aria-hidden className="pointer-events-none absolute inset-0 z-[1]">
        {layer("repeating-linear-gradient(135deg, #000 0 1px, transparent 1px 12px)", 0.62)}
        {layer("repeating-linear-gradient(45deg, #000 0 1px, transparent 1px 24px)", 0.22)}
      </div>
    );
  }

  if (kind === "grid") {
    // a calendar grid: hour lines with fainter half-hour lines between
    return (
      <div
        aria-hidden
        className="absolute inset-0"
        style={{
          backgroundImage:
            "linear-gradient(rgba(109,151,255,0.22) 1px, transparent 1px), linear-gradient(90deg, rgba(109,151,255,0.22) 1px, transparent 1px), linear-gradient(rgba(109,151,255,0.09) 1px, transparent 1px)",
          backgroundSize: "112px 64px, 112px 64px, 112px 32px",
          backgroundPosition: "center",
          maskImage: fade(at),
        }}
      />
    );
  }

  if (kind === "waves") {
    // stacked voice waveforms, loudest through the middle
    const lines = Array.from({ length: 22 }, (_, i) => i);
    return (
      <svg aria-hidden className="absolute inset-0 size-full" preserveAspectRatio="none" viewBox="0 0 1440 900" style={{ maskImage: fade(at) }}>
        {lines.map((i) => {
          const y = 60 + i * 37;
          const amp = 6 + 26 * Math.exp(-(((i - 11) / 5) ** 2));
          const f = 0.006 + (i % 5) * 0.0012;
          const pts = Array.from({ length: 121 }, (_, k) => {
            const x = k * 12;
            const env = Math.sin((k / 120) * Math.PI);
            return `${x},${(y + Math.sin(x * f + i * 0.9) * amp * env * (0.6 + 0.4 * Math.sin(x * 0.021 + i))).toFixed(1)}`;
          }).join(" ");
          return <polyline key={i} points={pts} fill="none" stroke={i % 4 === 1 ? "rgba(255,164,102,0.32)" : "rgba(109,151,255,0.24)"} strokeWidth="1.2" />;
        })}
      </svg>
    );
  }

  if (kind === "rings") {
    // concentric rings, like a perimeter around something kept safe
    return (
      <div
        aria-hidden
        className="absolute inset-0"
        style={{
          backgroundImage: `repeating-radial-gradient(circle at ${at}, rgba(109,151,255,0.16) 0 1px, transparent 1px 44px)`,
          maskImage: fade(at),
        }}
      />
    );
  }

  // halftone: dots that shrink away from the light source
  return (
    <div aria-hidden className="absolute inset-0" style={{ maskImage: fade(at) }}>
      <div
        className="absolute inset-0"
        style={{
          backgroundImage: "radial-gradient(rgba(255,164,102,0.32) 1.6px, transparent 2px)",
          backgroundSize: "14px 14px",
          maskImage: `radial-gradient(35% 45% at ${at}, #000, transparent 75%)`,
        }}
      />
      <div
        className="absolute inset-0"
        style={{
          backgroundImage: "radial-gradient(rgba(109,151,255,0.28) 0.9px, transparent 1.3px)",
          backgroundSize: "14px 14px",
          backgroundPosition: "7px 7px",
        }}
      />
    </div>
  );
}
