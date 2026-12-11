import { env, pipeline } from "@huggingface/transformers";
import type { DeviceSpeechRequest, DeviceSpeechResponse } from "./deviceVitalsSpeech";

declare const self: DedicatedWorkerGlobalScope;

const ENGLISH = { name: "Xenova/whisper-base", revision: "64da57285918e20ea79ea5c88eed7197933abaa8" };
const INDIC = { name: "Xenova/whisper-small", revision: "2d67713f236afa48a18992566e7647f6ca848e13" };
const UNSUPPORTED_SCRIPT = /(?=[\p{L}\p{M}])[^\p{Script_Extensions=Latin}\p{Script_Extensions=Devanagari}]/u;
env.allowLocalModels = false;
if (env.backends.onnx.wasm) {
  // Bundle the matching runtime with the app. Only model weights come from the Hub.
  env.backends.onnx.wasm.wasmPaths = {
    mjs: new URL("onnxruntime-web/ort-wasm-simd-threaded.mjs", import.meta.url).href,
    wasm: new URL("onnxruntime-web/ort-wasm-simd-threaded.wasm", import.meta.url).href,
  };
  env.backends.onnx.wasm.numThreads = 1;
}

function loadTranscriber(model: typeof ENGLISH) {
  env.remotePathTemplate = `{model}/resolve/${model.revision}/`;
  return pipeline("automatic-speech-recognition", model.name, { device: "wasm", dtype: "q8", revision: model.revision });
}
let active: { model: typeof ENGLISH; transcriber: ReturnType<typeof loadTranscriber> } | undefined;
function send(response: DeviceSpeechResponse) {
  self.postMessage(response);
}

self.onmessage = async ({ data }: MessageEvent<DeviceSpeechRequest>) => {
  try {
    const model = data.language === "en-IN" ? ENGLISH : INDIC;
    if (active?.model !== model) {
      send({ kind: "preparing" });
      if (active) await (await active.transcriber).dispose();
      active = { model, transcriber: loadTranscriber(model) };
    }
    const recognize = await active.transcriber;
    send({ kind: "transcribing" });
    const output = await recognize(data.samples, { language: data.language.slice(0, 2), task: "transcribe", max_new_tokens: 96 });
    const result = Array.isArray(output) ? output[0] : output;
    const transcript = result?.text.trim() ?? "";
    send({ kind: "result", transcript: UNSUPPORTED_SCRIPT.test(transcript) ? "" : transcript });
  } catch {
    active = undefined;
    send({ kind: "error" });
  }
};
