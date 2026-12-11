import type { Metadata } from "next";
import { PinpointApp } from "@/components/dashboard/app";

export const metadata: Metadata = {
  title: "pinpoint: your day",
  description: "Your schedule, follow-ups and conversations in one place.",
};

export default function Dashboard() {
  return <PinpointApp />;
}
