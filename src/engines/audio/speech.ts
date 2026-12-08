"use client";

import type { LanguageCode } from "@/types/domain";

export function speakText(text: string, languageCode: LanguageCode, rate = 0.92) {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) {
    return false;
  }

  try {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = languageCode === "ja" ? "ja-JP" : "zh-CN";
    utterance.rate = rate;
    window.speechSynthesis.speak(utterance);
    return true;
  } catch {
    return false;
  }
}

export function playFeedbackTone(type: "correct" | "wrong" | "complete", enabled = true) {
  if (!enabled || typeof window === "undefined") return;
  const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return;

  try {
    const ctx = new AudioCtx();
    const now = ctx.currentTime;

    const playNote = (freq: number, start: number, duration: number, vol = 0.08) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(vol, start);
      gain.gain.exponentialRampToValueAtTime(0.001, start + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + duration);
    };

    if (type === "correct") {
      playNote(523.25, now, 0.12);
      playNote(659.25, now + 0.09, 0.18);
    } else if (type === "wrong") {
      playNote(260, now, 0.14, 0.06);
      playNote(220, now + 0.1, 0.18, 0.06);
    } else {
      playNote(523.25, now, 0.12);
      playNote(659.25, now + 0.1, 0.12);
      playNote(783.99, now + 0.2, 0.25);
    }
  } catch {
    // Ignore audio context restrictions
  }
}
