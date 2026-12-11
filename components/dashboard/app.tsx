"use client";

import { AskView } from "./ask";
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

export function PinpointApp() {
  return (
    <AppProvider>
      <Shell>
        <Current />
      </Shell>
    </AppProvider>
  );
}
