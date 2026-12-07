"use client";

import { useEffect, useRef, useState } from "react";
import type { CounselingLanguage } from "@/lib/voiceCounselor";

const VOICE_TAGS: Record<CounselingLanguage, string[]> = {
  hi: ["hi-IN", "hi_IN", "hi", "hin"],
  mr: ["mr-IN", "mr_IN", "mr", "mar", "hi-IN"], // Fallback to Indian voice if Marathi not installed
  gu: ["gu-IN", "gu_IN", "gu", "guj", "hi-IN"], // Fallback to Indian voice if Gujarati not installed
  en: ["en-IN", "en_IN", "en-GB", "en-US", "en"],
};

const DEFAULT_LANG: Record<CounselingLanguage, string> = { hi: "hi-IN", mr: "mr-IN", gu: "gu-IN", en: "en-IN" };

const hasTts = () => typeof window !== "undefined" && "speechSynthesis" in window;

function findVoice(code: CounselingLanguage): SpeechSynthesisVoice | null {
  if (!hasTts()) return null;
  const voices = window.speechSynthesis.getVoices();
  if (!voices || voices.length === 0) return null;
  for (const tag of VOICE_TAGS[code]) {
    const match = voices.find((v) => v.lang.toLowerCase().replace(/_/g, "-").startsWith(tag.toLowerCase()));
    if (match) return match;
  }
  return voices.find((v) => v.lang.startsWith("en")) || voices[0] || null;
}

// Browser text-to-speech with play/pause/stop and an elapsed-seconds timer.
// Cancels speech and clears the timer on unmount.
export function useSpeechPlayback({
  text,
  lang,
  rate,
  estimatedDuration,
  unsupportedMessage,
}: {
  text: string;
  lang: CounselingLanguage;
  rate: number;
  estimatedDuration: number;
  unsupportedMessage: string;
}) {
  const [isPlaying, setIsPlaying] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const clearTimer = () => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
  };

  const stop = () => {
    if (hasTts()) window.speechSynthesis.cancel();
    clearTimer();
    setIsPlaying(false);
    setIsPaused(false);
    setCurrentTime(0);
  };

  useEffect(
    () => () => {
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

  const togglePlay = () => {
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

    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    const voice = findVoice(lang);
    if (voice) {
      utterance.voice = voice;
      utterance.lang = voice.lang;
    } else {
      utterance.lang = DEFAULT_LANG[lang];
    }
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
