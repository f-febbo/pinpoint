"use client";

import { useSyncExternalStore } from "react";
import type { MLCEngineInterface } from "@mlc-ai/web-llm";

/**
 * The on-device language model (Qwen 2.5 0.5B via WebLLM + WebGPU, about 280 MB).
 * Nothing is sent anywhere: the weights download once, then everything runs on
 * this device. Shared across the app so it survives switching tabs.
 */
export type ModelStatus =
  | { kind: "checking" }
  | { kind: "unsupported"; reason: string }
  | { kind: "idle"; cached: boolean }
  | { kind: "loading"; progress: number; text: string }
  | { kind: "ready" }
  | { kind: "error"; message: string };

const F16 = "Qwen2.5-0.5B-Instruct-q4f16_1-MLC";
const F32 = "Qwen2.5-0.5B-Instruct-q4f32_1-MLC";

let status: ModelStatus = { kind: "checking" };
let engine: MLCEngineInterface | null = null;
let model = F16;
let checked = false;
const subs = new Set<() => void>();
const emit = (s: ModelStatus) => {
  status = s;
  subs.forEach((f) => f());
};

async function check() {
  if (checked) return;
  checked = true;
  type GPU = { requestAdapter: () => Promise<{ features: Set<string> } | null> };
  const gpu = (navigator as Navigator & { gpu?: GPU }).gpu;
  if (!gpu) return emit({ kind: "unsupported", reason: "This browser can’t run on-device models yet." });
  try {
    const adapter = await gpu.requestAdapter();
    if (!adapter) return emit({ kind: "unsupported", reason: "No compatible graphics found on this device." });
    model = adapter.features.has("shader-f16") ? F16 : F32;
    const { hasModelInCache } = await import("@mlc-ai/web-llm");
    const cached = await hasModelInCache(model).catch(() => false);
    emit({ kind: "idle", cached });
    load(); // start right away, so it's usually ready by the time you open Ask
  } catch {
    emit({ kind: "unsupported", reason: "This device can’t run on-device models." });
  }
}

export async function load() {
  if (engine || status.kind === "loading") return;
  emit({ kind: "loading", progress: 0, text: "Starting" });
  try {
    const { CreateWebWorkerMLCEngine } = await import("@mlc-ai/web-llm");
    const worker = new Worker(new URL("./llm.worker.ts", import.meta.url), { type: "module" });
    engine = await CreateWebWorkerMLCEngine(worker, model, {
      initProgressCallback: (r) => emit({ kind: "loading", progress: r.progress, text: r.text }),
    });
    emit({ kind: "ready" });
  } catch (e) {
    engine = null;
    emit({ kind: "error", message: e instanceof Error ? e.message : String(e) });
  }
}

/* ---------- suggested questions, written by the model ---------- */

let suggestions: string[] | null = null;
let suggesting = false;
const sugSubs = new Set<() => void>();

/** Asks the model for the questions Frankie would most likely ask right now. Runs once. */
export async function suggest(system: string, fallback: string[]) {
  if (suggestions || suggesting) return;
  suggesting = true;
  const done = (list: string[]) => {
    suggestions = list;
    sugSubs.forEach((f) => f());
  };
  const timer = setTimeout(() => done(fallback), 20000); // never leave the skeleton up forever
  try {
    const raw = await generate(
      system.replace(/Answer in one to three[\s\S]*?markdown\./, "Follow the instruction exactly."),
      "Write the 4 questions Frankie is most likely to ask you right now, based only on the facts above. Each one short (under 9 words), specific, and ending with a question mark. One per line, no numbering.",
      () => {},
      { temperature: 0.7, max_tokens: 120 },
    );
    const list = raw
      .split("\n")
      .map((l) => l.replace(/^[\s\-*\d.)"]+|["\s]+$/g, "").trim())
      .filter((l) => l.endsWith("?") && l.length > 8 && l.length <= 70);
    const uniq = [...new Set(list)].slice(0, 4);
    clearTimeout(timer);
    if (!suggestions) done(uniq.length >= 3 ? [...uniq, ...fallback].slice(0, 4) : fallback);
  } catch {
    clearTimeout(timer);
    if (!suggestions) done(fallback);
  }
}

export function useSuggestions() {
  return useSyncExternalStore(
    (f) => {
      sugSubs.add(f);
      return () => sugSubs.delete(f);
    },
    () => suggestions,
    () => null,
  );
}

/** Streams an answer token by token. Throws if the model isn't ready. */
export async function generate(
  system: string,
  question: string,
  onText: (full: string) => void,
  opts: { temperature?: number; max_tokens?: number } = {},
) {
  if (!engine) throw new Error("model not ready");
  const stream = await engine.chat.completions.create({
    messages: [
      { role: "system", content: system },
      { role: "user", content: question },
    ],
    stream: true,
    temperature: opts.temperature ?? 0.2,
    max_tokens: opts.max_tokens ?? 180,
  });
  let full = "";
  for await (const chunk of stream) {
    full += chunk.choices[0]?.delta?.content ?? "";
    onText(full.replace(/\*\*/g, ""));
  }
  return full.trim();
}

export function useModel() {
  return useSyncExternalStore(
    (f) => {
      subs.add(f);
      check();
      return () => subs.delete(f);
    },
    () => status,
    () => status,
  );
}
