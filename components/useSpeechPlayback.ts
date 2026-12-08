"use client";

import { useEffect, useRef, useState } from "react";
import type { CounselingLanguage } from "@/lib/voiceCounselor";

const VOICE_TAGS: Record<CounselingLanguage, string[]> = {
  hi: ["hi-IN", "hi_IN", "hi", "hin"],
  mr: ["mr-IN", "mr_IN", "mr", "mar", "hi-IN"], // Fallback to Indian voice if Marathi not installed
  gu: ["gu-IN", "gu_IN", "gu", "guj", "hi-IN"], // Fallback to Indian voice if Gujarati not installed
  en: ["en-IN", "en_IN", "en-GB", "en-US", "en"],
};

const hasTts = () => typeof window !== "undefined" && "speechSynthesis" in window;

// Chrome returns [] until "voiceschanged" fires; wait once, briefly, so first Play works.
function loadVoices(): Promise<SpeechSynthesisVoice[]> {
  const synth = window.speechSynthesis;
  const now = synth.getVoices();
  if (now.length > 0) return Promise.resolve(now);
  return new Promise((resolve) => {
    const done = () => {
      clearTimeout(timer);
      synth.removeEventListener("voiceschanged", done);
      resolve(synth.getVoices());
    };
    const timer = setTimeout(done, 1500);
    synth.addEventListener("voiceschanged", done);
  });
}

async function findVoice(code: CounselingLanguage): Promise<SpeechSynthesisVoice | null> {
  if (!hasTts()) return null;
  // Installed (local) voices only: network voices would send the counselling text to a remote service.
  const voices = (await loadVoices()).filter((v) => v.localService);
  if (voices.length === 0) return null;
  for (const tag of VOICE_TAGS[code]) {
    const match = voices.find((v) => v.lang.toLowerCase().replace(/_/g, "-").startsWith(tag.toLowerCase()));
    if (match) return match;
  }
  return null;
}

// Browser text-to-speech with play/pause/stop and an elapsed-seconds timer.
// Cancels speech and clears the timer on unmount.
export function useSpeechPlayback({
  text,
  lang,
  rate,
  estimatedDuration,
  unsupportedMessage,
  noVoiceMessage,
}: {
  text: string;
  lang: CounselingLanguage;
  rate: number;
  estimatedDuration: number;
  unsupportedMessage: string;
  noVoiceMessage: string;
}) {
  const [isPlaying, setIsPlaying] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  // Bumped by every play request, stop and unmount, so a play still waiting for voices is dropped.
  const requestRef = useRef(0);

  const clearTimer = () => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
  };

  const stop = () => {
    requestRef.current++;
    if (hasTts()) window.speechSynthesis.cancel();
    clearTimer();
    setIsPlaying(false);
    setIsPaused(false);
    setCurrentTime(0);
  };

  useEffect(
    () => () => {
      requestRef.current++;
      if (hasTts()) window.speechSynthesis.cancel();
      clearTimer();
    },
    [],
  );

  const startTimer = () => {
    clearTimer();
    timerRef.current = setInterval(() => {
      setCurrentTime((prev) => (prev >= estimatedDuration ? estimatedDuration : prev + 1));
    }, 1000);
  };

  const togglePlay = async () => {
    if (!hasTts()) {
      alert(unsupportedMessage);
      return;
    }

    if (isPlaying && !isPaused) {
      window.speechSynthesis.pause();
      setIsPaused(true);
      clearTimer();
      return;
    }

    if (isPaused) {
      window.speechSynthesis.resume();
      setIsPaused(false);
      startTimer();
      return;
    }

    const request = ++requestRef.current;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    const voice = await findVoice(lang);
    if (request !== requestRef.current) return;
    if (!voice) {
      alert(noVoiceMessage);
      return;
    }
    utterance.voice = voice;
    utterance.lang = voice.lang;
    utterance.rate = rate;
    utterance.pitch = 1.0;
    utterance.onstart = () => {
      setIsPlaying(true);
      setIsPaused(false);
      setCurrentTime(0);
      startTimer();
    };
    utterance.onend = stop;
    utterance.onerror = (e) => {
      console.warn("Speech synthesis error or canceled:", e);
      stop();
    };
    window.speechSynthesis.speak(utterance);
  };

  return { isPlaying, isPaused, currentTime, togglePlay, stop };
}
