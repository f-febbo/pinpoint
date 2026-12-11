"use client";

import { AskView } from "./ask";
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

export function PinpointApp() {
  return (
    <AppProvider>
      <ModelBoot />
      <Shell>
        <Current />
      </Shell>
    </AppProvider>
  );
}
