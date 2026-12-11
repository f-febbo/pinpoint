"use client";

import { useSyncExternalStore } from "react";
import type { MLCEngineInterface } from "@mlc-ai/web-llm";

/**
 * The on-device language model (Llama 3.2 1B via WebLLM + WebGPU).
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

const F16 = "Llama-3.2-1B-Instruct-q4f16_1-MLC";
const F32 = "Llama-3.2-1B-Instruct-q4f32_1-MLC";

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
    if (cached) load(); // already downloaded once: just start it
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

/** Streams an answer token by token. Throws if the model isn't ready. */
export async function generate(system: string, question: string, onText: (full: string) => void) {
  if (!engine) throw new Error("model not ready");
  const stream = await engine.chat.completions.create({
    messages: [
      { role: "system", content: system },
      { role: "user", content: question },
    ],
    stream: true,
    temperature: 0.2,
    max_tokens: 180,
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
