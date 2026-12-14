"use client";

import { useSyncExternalStore } from "react";

/**
 * Record Note: the microphone, then speech to text in a worker on this device.
 * One recorder for the whole app, so every Record button shows the same state.
 */
export type RecState = { phase: "idle" | "recording" | "transcribing"; started: number; modelReady: boolean };

let state: RecState = { phase: "idle", started: 0, modelReady: false };
const subs = new Set<() => void>();
const emit = (p: Partial<RecState>) => {
  state = { ...state, ...p };
  subs.forEach((f) => f());
};

let worker: Worker | null = null;
let seq = 1;
const waiting = new Map<number, { ok: (text: string) => void; no: (e: Error) => void }>();

function speech() {
  if (worker) return worker;
  worker = new Worker(new URL("./speech.worker.ts", import.meta.url), { type: "module" });
  worker.onmessage = (m: MessageEvent<{ id: number; ready?: boolean; text?: string; error?: string }>) => {
    const { id, ready, text, error } = m.data;
    if (ready) return emit({ modelReady: true });
    const w = waiting.get(id);
    waiting.delete(id);
    if (error) w?.no(new Error(error));
    else {
      emit({ modelReady: true });
      w?.ok(text ?? "");
    }
  };
  worker.postMessage({ id: 0 }); // start fetching the speech model while you talk
  return worker;
}

let stream: MediaStream | null = null;
let media: MediaRecorder | null = null;
let audio: AudioContext | null = null;
let meter: AnalyserNode | null = null;
let chunks: Blob[] = [];
let buf: Uint8Array<ArrayBuffer> | null = null;

/** How loud the room is right now, 0 to 1. */
export function level() {
  if (!meter || !buf) return 0;
  meter.getByteTimeDomainData(buf);
  let sum = 0;
  for (const v of buf) sum += ((v - 128) / 128) ** 2;
  return Math.min(1, Math.sqrt(sum / buf.length) * 4);
}

function release() {
  stream?.getTracks().forEach((t) => t.stop());
  audio?.close().catch(() => {});
  stream = media = audio = meter = buf = null;
}

/** Throws if there's no microphone or it wasn't allowed. */
export async function startRecording() {
  if (state.phase !== "idle") return;
  if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") throw new Error("no microphone");
  stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
  speech();
  audio = new AudioContext();
  meter = audio.createAnalyser();
  meter.fftSize = 512;
  buf = new Uint8Array(meter.fftSize);
  audio.createMediaStreamSource(stream).connect(meter);
  chunks = [];
  media = new MediaRecorder(stream);
  media.ondataavailable = (e) => e.data.size && chunks.push(e.data);
  media.start();
  emit({ phase: "recording", started: Date.now() });
}

/** Throws the recording away. */
export function cancelRecording() {
  if (state.phase !== "recording") return;
  media?.stop();
  release();
  emit({ phase: "idle" });
}

/** Stops, then returns what was said and how long it ran. */
export async function stopRecording(): Promise<{ text: string; secs: number }> {
  if (state.phase !== "recording" || !media) throw new Error("not recording");
  const secs = Math.max(1, Math.round((Date.now() - state.started) / 1000));
  const rec = media;
  emit({ phase: "transcribing" });
  try {
    await new Promise<void>((done) => {
      rec.onstop = () => done();
      rec.stop();
    });
    const type = rec.mimeType;
    release();
    const bytes = await new Blob(chunks, { type }).arrayBuffer();
    // Whisper wants one channel at 16 kHz
    const ctx = new AudioContext({ sampleRate: 16000 });
    const decoded = await ctx.decodeAudioData(bytes);
    ctx.close().catch(() => {});
    const pcm = new Float32Array(decoded.length);
    for (let c = 0; c < decoded.numberOfChannels; c++) {
      const ch = decoded.getChannelData(c);
      for (let i = 0; i < ch.length; i++) pcm[i] += ch[i] / decoded.numberOfChannels;
    }
    const id = seq++;
    const text = await new Promise<string>((ok, no) => {
      waiting.set(id, { ok, no });
      speech().postMessage({ id, audio: pcm }, [pcm.buffer]);
    });
    // drop the model's stage directions, like [BLANK_AUDIO] or (wind blowing)
    return { text: text.replace(/\[[^\]]*\]|\([^)]*\)/g, " ").replace(/\s+/g, " ").trim(), secs };
  } finally {
    release();
    emit({ phase: "idle" });
  }
}

export function useRecorder() {
  return useSyncExternalStore(
    (f) => {
      subs.add(f);
      return () => subs.delete(f);
    },
    () => state,
    () => state,
  );
}

/* ---------- turning what you said into a note ---------- */

const CUE = /\b(?:remind me to|remember to|don[’']?t (?:let me )?forget to|i (?:still )?(?:need|have|want) to|i[’']?ve got to|i (?:should|must|gotta)|we (?:need|have) to|make sure (?:to|i|we)|todo:?|to do:?)\s+(.+)/i;
const KEEP = /\b((?:follow up|check in|circle back) (?:with|on)\s+.+)/i;
const WHEN = /[,\s]*\b(?:by|before|on|for)?\s*(?:today|tonight|tomorrow(?: morning| afternoon)?|next week|(?:this |next )?(?:mon|tues|wednes|thurs|fri|satur|sun)day)\s*[.!]?$/i;

/** The to-do inside a spoken note, if there is one: "Remind me to call Sam tomorrow" becomes "Call Sam". */
export function taskIn(said: string): string | null {
  const first = said.split(/(?<=[.!?])\s+/).find((s) => CUE.test(s) || KEEP.test(s));
  if (!first) return null;
  let t = (first.match(CUE)?.[1] ?? first.match(KEEP)![1]).replace(/[.!?]+$/, "").trim();
  const trimmed = t.replace(WHEN, "").trim();
  if (trimmed.split(" ").length >= 2) t = trimmed;
  if (!t) return null;
  t = t.length > 80 ? `${t.slice(0, 77).trimEnd()}…` : t;
  return t[0].toUpperCase() + t.slice(1);
}
