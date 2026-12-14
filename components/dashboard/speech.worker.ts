// Speech to text on this device (Whisper tiny, about 40 MB, downloaded once).
// The audio is handed to this worker and never leaves the browser.
import { pipeline } from "@huggingface/transformers";

type Hear = (audio: Float32Array) => Promise<{ text: string } | { text: string }[]>;
let hear: Promise<Hear> | null = null;
const get = () => (hear ??= pipeline("automatic-speech-recognition", "Xenova/whisper-tiny.en", { dtype: "q8" }) as unknown as Promise<Hear>);

self.onmessage = async (msg: MessageEvent<{ id: number; audio?: Float32Array }>) => {
  const { id, audio } = msg.data;
  try {
    const run = await get();
    if (!audio) return self.postMessage({ id, ready: true });
    const out = await run(audio);
    self.postMessage({ id, text: (Array.isArray(out) ? out[0]?.text : out.text) ?? "" });
  } catch (e) {
    hear = null;
    self.postMessage({ id, error: e instanceof Error ? e.message : String(e) });
  }
};
