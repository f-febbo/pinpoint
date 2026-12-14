"use client";

import { AnimatePresence } from "motion/react";
import type { ReactNode } from "react";
import { feed, roles, span } from "./data";
import { D } from "./dates";
import { agenda, involves, nextDay } from "./derive";
import { useApp } from "./store";
import { Avatar, Icon, Sheet, SourceIcon } from "./ui";

const ME = "Frankie Miles";

/** Anyone's name or face, as a way into everything Pinpoint knows about them. */
export function PersonLink({ name, children, className = "" }: { name: string; children: ReactNode; className?: string }) {
  const { setPerson } = useApp();
  if (name === ME || !roles[name]) return <span className={className}>{children}</span>;
  return (
    <button type="button" onClick={() => setPerson(name)} aria-label={`Open ${name}`} className={`rounded-[10px] text-left transition-opacity hover:opacity-75 ${className}`}>
      {children}
    </button>
  );
}

export function FaceLinks({ names, size }: { names: string[]; size?: string }) {
  return (
    <span className="flex -space-x-1.5">
      {names.map((n) => (
        <PersonLink key={n} name={n} className="!rounded-full">
          <Avatar name={n} size={size} />
        </PersonLink>
      ))}
    </span>
  );
}

function Block({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="mt-6">
      <p className="text-[13px] font-semibold text-white/55">{title}</p>
      <ul className="mt-2 space-y-2">{children}</ul>
    </div>
  );
}

/** One person: when you see them next, what's open between you, and what they last said. */
function PersonSheet({ name }: { name: string }) {
  const { setPerson, followups, recordings, clash, now, go, openRecording } = useApp();
  const first = name.split(" ")[0];
  const close = () => setPerson(null);

  const later = agenda(clash).find((e) => e.people.includes(name) && e.end > now);
  const after = later ? undefined : nextDay(clash).find((e) => e.people.includes(name));
  const meet = later ?? after;
  const open = followups.filter((f) => !f.done && involves(f, name));
  const owe = open.filter((f) => f.who === "you");
  const owed = open.filter((f) => f.who === "them");
  const said = recordings
    .flatMap((r) => r.lines.map((l) => ({ r, l })).filter((x) => x.l.who === name))
    .sort((a, b) => Number(!!b.l.tag) - Number(!!a.l.tag))
    .slice(0, 3);
  const sent = feed.filter((f) => f.raw.from === name || f.raw.subject === name);

  const row = "flex w-full items-center gap-3 rounded-[12px] border border-white/[0.07] bg-white/[0.03] p-3 text-left transition-colors hover:border-white/15";
  return (
    <Sheet label={name} onClose={close}>
      <div className="mt-6 flex items-center gap-4">
        <Avatar name={name} size="size-16" />
        <div className="min-w-0">
          <h2 className="text-[24px] font-semibold leading-tight tracking-[-0.02em]">{name}</h2>
          <p className="mt-0.5 text-[14px] text-white/60">{roles[name].replace(/^your /, "Your ")}</p>
        </div>
      </div>

      {meet && (
        <Block title="Next Together">
          <li>
            <button
              type="button"
              onClick={() => {
                close();
                go("today");
              }}
              className={row}
            >
              <SourceIcon source={meet.source} size="size-8" />
              <span className="min-w-0 flex-1 leading-tight">
                <span className="block truncate text-[14px] font-semibold">{meet.title}</span>
                <span className="block text-[12px] tabular-nums text-white/55">
                  {later ? "Today" : D.tue.long}, {span(meet)}
                </span>
              </span>
            </button>
          </li>
        </Block>
      )}

      {owe.length > 0 && (
        <Block title={`You Owe ${first}`}>
          {owe.map((f) => (
            <li key={f.id}>
              <button
                type="button"
                onClick={() => {
                  close();
                  go("followups");
                }}
                className={row}
              >
                <SourceIcon source={f.source} size="size-8" />
                <span className="min-w-0 flex-1 leading-tight">
                  <span className="block truncate text-[14px] font-semibold">{f.text}</span>
                  <span className="block truncate text-[12px] text-white/55">{f.heard}</span>
                </span>
                <span className="shrink-0 text-[12px] tabular-nums text-white/55">{f.due}</span>
              </button>
            </li>
          ))}
        </Block>
      )}

      {owed.length > 0 && (
        <Block title={`Waiting on ${first}`}>
          {owed.map((f) => (
            <li key={f.id} className={row.replace("hover:border-white/15", "")}>
              <SourceIcon source={f.source} size="size-8" />
              <span className="min-w-0 flex-1 leading-tight">
                <span className="block truncate text-[14px] font-semibold">{f.text}</span>
                <span className="block truncate text-[12px] text-white/55">{f.heard}</span>
              </span>
            </li>
          ))}
        </Block>
      )}

      {said.length > 0 && (
        <Block title={`What ${first} Said`}>
          {said.map(({ r, l }) => (
            <li key={r.id + l.at}>
              <button type="button" onClick={() => openRecording(r.id, l.at)} className={`${row} !items-start`}>
                <SourceIcon source="pinpoint" size="size-8" />
                <span className="min-w-0 flex-1">
                  <span className="block text-[14px] leading-snug">“{l.text}”</span>
                  <span className="mt-1 flex items-center gap-1 text-[12px] tabular-nums text-white/55">
                    {r.title}, {l.at}
                    <Icon.back className="size-3 rotate-180" />
                  </span>
                </span>
              </button>
            </li>
          ))}
        </Block>
      )}

      {sent.length > 0 && (
        <Block title="From Your Apps">
          {sent.map((f) => (
            <li key={f.id} className={row.replace("hover:border-white/15", "").replace("items-center", "items-start")}>
              <SourceIcon source={f.raw.icon} size="size-8" />
              <span className="min-w-0 flex-1 text-[13px] leading-snug text-white/60">
                <span className="block font-semibold text-white/85">{f.raw.subject && f.raw.subject !== name ? f.raw.subject : f.raw.from}</span>
                {f.raw.body}
              </span>
            </li>
          ))}
        </Block>
      )}

      {!meet && !open.length && !said.length && !sent.length && <p className="mt-8 text-[14px] text-white/55">Nothing open with {first} right now.</p>}
    </Sheet>
  );
}

/** Mounted once, so a person can be opened from any page. */
export function People() {
  const { person } = useApp();
  return <AnimatePresence>{person && <PersonSheet key={person} name={person} />}</AnimatePresence>;
}
