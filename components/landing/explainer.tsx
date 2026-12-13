"use client";

import { AnimatePresence, motion } from "motion/react";
import { useRef, useState } from "react";

const ease = [0.23, 1, 0.32, 1] as const;

const base = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

type Clip = { file: string; title: string; length: string; spoken: string; webm?: boolean };
const clips: Clip[] = [
  { file: "pinpoint-explainer", title: "Watch the Explainer", length: "2:25", spoken: "2 minutes 25 seconds", webm: true },
  { file: "pinpoint-calendar", title: "Calendar", length: "0:19", spoken: "19 seconds" },
  { file: "pinpoint-email", title: "Email", length: "0:15", spoken: "15 seconds" },
];

/** A video with a cover that hands off to native controls on play. */
function Player({ file, title, length, spoken, webm }: Clip) {
  const video = useRef<HTMLVideoElement>(null);
  const [started, setStarted] = useState(false);

  const play = () => {
    setStarted(true);
    video.current?.play();
  };

  return (
    <figure className="relative overflow-hidden rounded-[22px] border border-white/10 bg-bg-2 shadow-[0_2px_4px_rgba(0,0,0,0.3),0_30px_80px_-30px_rgba(46,107,255,0.45)]">
      <video
        ref={video}
        className="block aspect-video w-full bg-black object-cover"
        poster={`${base}/video/${file}-poster.webp`}
        preload="metadata"
        playsInline
        controls={started}
        onPlay={() => setStarted(true)}
        aria-label={`${title}, video`}
      >
        <source src={`${base}/video/${file}.mp4`} type="video/mp4" />
        {webm && <source src={`${base}/video/${file}.webm`} type="video/webm" />}
      </video>
      <AnimatePresence>
        {!started && (
          <motion.button
            type="button"
            onClick={play}
            initial={false}
            exit={{ opacity: 0, transition: { duration: 0.16, ease } }}
            whileTap={{ scale: 0.97 }}
            className="group absolute inset-0 grid place-items-center bg-[linear-gradient(180deg,rgba(5,6,13,0)_40%,rgba(5,6,13,0.75))]"
            aria-label={`Play video: ${title}, ${spoken}`}
          >
            <span className="grid size-14 place-items-center rounded-full bg-white/90 text-bg shadow-[0_8px_30px_rgba(0,0,0,0.45)] backdrop-blur transition-transform duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] group-hover:scale-105">
              <svg viewBox="0 0 24 24" className="ml-0.5 size-6" fill="currentColor" aria-hidden>
                <path d="M8 5.5v13l10.5-6.5z" />
              </svg>
            </span>
            <span className="absolute bottom-4 left-5 text-left">
              <span className="block text-[15px] font-medium text-white">{title}</span>
              <span className="block text-[13px] tabular-nums text-white/70">{length}</span>
            </span>
          </motion.button>
        )}
      </AnimatePresence>
    </figure>
  );
}

/** The explainer and the two feature clips, side by side. */
export function Videos() {
  return (
    <div className="grid gap-4 sm:grid-cols-2 sm:gap-5 lg:grid-cols-3">
      {clips.map((c, i) => (
        <div key={c.file} className={i === 0 ? "sm:col-span-2 lg:col-span-1" : undefined}>
          <Player {...c} />
        </div>
      ))}
    </div>
  );
}
