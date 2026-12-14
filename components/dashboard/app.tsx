"use client";

import { MotionConfig } from "motion/react";
import { useEffect, useRef, useSyncExternalStore } from "react";
import { useActions } from "./actions";
import { AskRuntime, AskView } from "./ask";
import { feed, fmt, today } from "./data";
import { leaveAt } from "./derive";
import { useModel } from "./local-model";
import { Shell } from "./shell";
import { AppProvider, useApp } from "./store";
import { TodayView } from "./today";
import { FollowUpsView, RecordingsView, SettingsView } from "./views";

function Current() {
  const { view } = useApp();
  if (view === "ask") return <AskView />;
  if (view === "followups") return <FollowUpsView />;
  if (view === "recordings") return <RecordingsView />;
  if (view === "settings") return <SettingsView />;
  return <TodayView />;
}

/** Starts loading the on-device model the moment the app opens. */
function ModelBoot() {
  useModel();
  return null;
}

/** Things that happen on their own as the afternoon goes by. */
function Moments() {
  const { setArrived, toast, now, routing, go } = useApp();
  const { startRoute } = useActions();
  const budget = today.find((e) => e.id === "budget")!;
  const live = useRef({ routing, now, toast, go, startRoute });
  useEffect(() => {
    live.current = { routing, now, toast, go, startRoute };
  });

  // a little after you open the app, the room change comes in
  useEffect(() => {
    const id = setTimeout(() => {
      setArrived(true);
      const s = live.current;
      if (s.routing || s.now >= leaveAt(budget)) return;
      s.toast({ icon: "google-maps", title: feed[0].title, body: feed[0].body, action: { label: "View", run: () => s.go("today") } });
    }, 20000);
    return () => clearTimeout(id);
  }, [setArrived, budget]);

  // and when it's time to go, Pinpoint says so
  const told = useRef(false);
  const due = !routing && now >= leaveAt(budget) && now < budget.start;
  useEffect(() => {
    if (!due || told.current) return;
    told.current = true;
    const s = live.current;
    s.toast({
      icon: "google-maps",
      title: "Time to Leave",
      body: `${budget.place} is a ${budget.walk} min walk, and ${budget.title} starts at ${fmt(budget.start)}.`,
      action: { label: "Start Route", run: () => s.startRoute(budget) },
    });
  }, [due, budget]);

  // if you kept both, the nudge you were promised
  const { clash } = useApp();
  const nudged = useRef(false);
  const wrap = clash === "kept" && now >= 15 + 40 / 60 && now < 15.75;
  useEffect(() => {
    if (!wrap || nudged.current) return;
    nudged.current = true;
    live.current.toast({ title: "Wrap Up with Dana", body: "The dentist is at 3:45, Dr. Lee’s at 210 Main St." });
  }, [wrap]);
  return null;
}

const never = () => () => {};

export function PinpointApp() {
  // the app reads today's date, the clock and saved progress, so it renders in the browser only
  const here = useSyncExternalStore(never, () => true, () => false);
  if (!here) return <div className="min-h-svh bg-app" />;
  return (
    <MotionConfig reducedMotion="user">
      <AppProvider>
        <ModelBoot />
        <AskRuntime />
        <Moments />
        <Shell>
          <Current />
        </Shell>
      </AppProvider>
    </MotionConfig>
  );
}
