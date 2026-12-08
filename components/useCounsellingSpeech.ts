"use client";

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import type { CounselingLanguage } from "@/lib/voiceCounselor";

type Status = "idle" | "loading" | "playing" | "paused" | "error";
type Playback = {
  utterance?: SpeechSynthesisUtterance;
  context?: AudioContext;
  source?: AudioBufferSourceNode;
  worker?: Worker;
  timeout?: ReturnType<typeof setTimeout>;
  transitioning?: boolean;
  paused?: boolean;
};
let nativeOwner: SpeechSynthesisUtterance | null = null;

function installedVoice(language: CounselingLanguage) {
  return window.speechSynthesis?.getVoices().find((voice) => {
    const tag = voice.lang.toLowerCase().replace(/_/g, "-");
    return voice.localService && (tag === language || tag.startsWith(`${language}-`));
  });
}

export function useCounsellingSpeech(patientId: string, text: string, language: CounselingLanguage, rate: number) {
  const key = useMemo(() => ({ patientId, text, language, rate }), [patientId, text, language, rate]);
  const [playback, setPlayback] = useState<{ key: typeof key; status: Status } | null>(null);
  const [currentTime, setCurrentTime] = useState(0);
  const [audioDuration, setAudioDuration] = useState<number | null>(null);
  const active = useRef<Playback | null>(null);
  const preferBundledVoice = useRef(false);
  const status = playback?.key === key ? playback.status : "idle";
  const setStatus = useCallback((status: Status) => setPlayback({ key, status }), [key]);

  const dispose = useCallback(() => {
    const session = active.current;
    active.current = null;
    if (!session) return;
    clearTimeout(session.timeout);
    session.worker?.terminate();
    if (session.utterance) {
      session.utterance.onstart = null;
      session.utterance.onend = null;
      session.utterance.onerror = null;
      if (nativeOwner === session.utterance) {
        nativeOwner = null;
        window.speechSynthesis.cancel();
      }
    }
    if (session.source) session.source.onended = null;
    void session.context?.close().catch(() => {});
  }, []);

  const stop = useCallback(() => {
    dispose();
    setStatus("idle");
    setCurrentTime(0);
    setAudioDuration(null);
  }, [dispose, setStatus]);

  useLayoutEffect(() => dispose, [dispose, key]);
  useEffect(() => {
    if (status !== "playing") return;
    const timer = setInterval(() => setCurrentTime((seconds) => seconds + 1), 1_000);
    return () => clearInterval(timer);
  }, [status]);

  async function toggle() {
    const fail = (session: Playback) => {
      if (active.current !== session) return;
      if (session.utterance) preferBundledVoice.current = true;
      dispose();
      setStatus("error");
    };
    const existing = active.current;
    if (existing) {
      if (existing.transitioning || (status !== "paused" && status !== "playing")) return;
      existing.transitioning = true;
      const pause = !existing.paused;
      try {
        if (existing.context) {
          await (pause ? existing.context.suspend() : existing.context.resume());
        } else if (pause) {
          window.speechSynthesis.pause();
        } else {
          window.speechSynthesis.resume();
        }
        if (active.current === existing) {
          existing.paused = pause;
          setStatus(pause ? "paused" : "playing");
        }
      } catch {
        fail(existing);
      } finally {
        existing.transitioning = false;
      }
      return;
    }

    const session: Playback = {};
    active.current = session;
    setStatus("loading");
    setCurrentTime(0);
    setAudioDuration(null);
    session.timeout = setTimeout(() => fail(session), 20_000);

    try {
      const voice = preferBundledVoice.current ? undefined : installedVoice(language);
      if (voice && !nativeOwner) {
        const utterance = new SpeechSynthesisUtterance(text);
        session.utterance = utterance;
        nativeOwner = utterance;
        utterance.voice = voice;
        utterance.lang = voice.lang;
        utterance.rate = rate;
        utterance.onstart = () => {
          if (active.current !== session) return;
          clearTimeout(session.timeout);
          setStatus("playing");
        };
        utterance.onend = () => {
          if (nativeOwner === utterance) nativeOwner = null;
          if (active.current === session) stop();
        };
        utterance.onerror = () => fail(session);
        window.speechSynthesis.speak(utterance);
        return;
      }

      const context = new AudioContext();
      session.context = context;
      const unlocked = context.resume();
      void unlocked.catch(() => fail(session));
      const worker = new Worker("/counselling-voice/worker.mjs", { type: "module" });
      session.worker = worker;
      worker.onerror = () => fail(session);
      worker.onmessage = async ({ data }: MessageEvent<{ samples?: Int16Array; sampleRate?: number }>) => {
        if (active.current !== session) return;
        worker.terminate();
        session.worker = undefined;
        try {
          if (!(data.samples instanceof Int16Array) || !data.samples.length || !data.sampleRate) {
            return fail(session);
          }
          await unlocked;
          if (active.current !== session) return;
          const buffer = context.createBuffer(1, data.samples.length, data.sampleRate);
          const channel = buffer.getChannelData(0);
          for (let i = 0; i < channel.length; i++) channel[i] = data.samples[i] / 32768;
          const source = context.createBufferSource();
          session.source = source;
          source.buffer = buffer;
          source.connect(context.destination);
          source.onended = () => { if (active.current === session) stop(); };
          source.start();
          clearTimeout(session.timeout);
          setAudioDuration(buffer.duration);
          setStatus("playing");
        } catch {
          fail(session);
        }
      };
      worker.postMessage({ text, language, rate });
    } catch {
      fail(session);
    }
  }

  const estimate = Math.max(15, Math.round(text.trim().split(/\s+/).length / (2.2 * rate)));
  const duration = playback?.key === key ? audioDuration ?? estimate : estimate;
  return { status, toggle, stop, duration, currentTime: status === "idle" ? 0 : Math.min(currentTime, duration) };
}
