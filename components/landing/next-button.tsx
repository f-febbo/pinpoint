/** A small glass button at the bottom of a section that jumps to the next one. */
export function NextButton({ href, label }: { href: string; label: string }) {
  return (
    <a
      href={href}
      aria-label={label}
      className="next-bob press group absolute bottom-6 left-1/2 z-30 grid size-12 -translate-x-1/2 place-items-center rounded-full border border-white/15 bg-white/[0.07] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.12),0_12px_30px_-10px_rgba(0,0,0,0.8)] backdrop-blur-xl transition-colors hover:bg-white/[0.14] sm:bottom-8"
    >
      <svg viewBox="0 0 24 24" className="size-5 transition-transform duration-200 group-hover:translate-y-0.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        <path d="M6 9.5l6 6 6-6" />
      </svg>
    </a>
  );
}
