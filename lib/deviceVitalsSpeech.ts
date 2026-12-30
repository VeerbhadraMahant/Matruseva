import type { SttLang } from "./localSpeech";

export const VITALS_SAMPLE_RATE = 16_000;
export type DeviceSpeechRequest = { samples: Float32Array<ArrayBuffer>; language: SttLang };
export type DeviceSpeechResponse =
  | { kind: "preparing" | "transcribing" | "error" }
  | { kind: "result"; transcript: string };

export async function transcribeOnDevice(
  loadWorker: () => Worker,
  audio: Blob,
  language: SttLang,
  signal: AbortSignal,
  updateStage: (stage: "preparing" | "transcribing") => void,
): Promise<string> {
  const context = new OfflineAudioContext(1, 1, VITALS_SAMPLE_RATE);
  const decoded = await context.decodeAudioData(await audio.arrayBuffer());
  signal.throwIfAborted();
  const frames = Math.min(decoded.length, 26 * VITALS_SAMPLE_RATE);
  const samples = new Float32Array(frames);
  for (let channel = 0; channel < decoded.numberOfChannels; channel++) {
    const pcm = decoded.getChannelData(channel);
    for (let i = 0; i < frames; i++) samples[i] += pcm[i] / decoded.numberOfChannels;
  }
  if (!samples.some((sample) => Math.abs(sample) >= 0.005)) return "";

  return new Promise<string>((resolve, reject) => {
    const worker = loadWorker();
    function cleanup() {
      worker.removeEventListener("message", receive);
      worker.removeEventListener("error", failed);
      signal.removeEventListener("abort", cancelled);
    }
    function failed() {
      cleanup();
      reject(new Error("On-device speech recognition failed"));
    }
    function cancelled() {
      cleanup();
      reject(signal.reason);
    }
    function receive(event: MessageEvent<DeviceSpeechResponse>) {
      const response = event.data;
      if (response.kind === "preparing" || response.kind === "transcribing") updateStage(response.kind);
      if (response.kind === "error") failed();
      if (response.kind === "result") {
        cleanup();
        resolve(response.transcript);
      }
    }
    worker.addEventListener("message", receive);
    worker.addEventListener("error", failed);
    signal.addEventListener("abort", cancelled, { once: true });
    try {
      worker.postMessage({ samples, language } satisfies DeviceSpeechRequest, [samples.buffer]);
    } catch {
      failed();
    }
  });
}
