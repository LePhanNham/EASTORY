"use client";

import { create } from "zustand";
import type { LanguageCode } from "@/types/domain";

interface AppUIState {
  activeLanguage: LanguageCode;
  theme: "light" | "dark";
  showPinyin: boolean;
  showFurigana: boolean;
  showRomaji: boolean;
  soundEffects: boolean;
  setActiveLanguage: (lang: LanguageCode) => void;
  setTheme: (theme: "light" | "dark") => void;
  setDisplayPrefs: (prefs: {
    showPinyin?: boolean;
    showFurigana?: boolean;
    showRomaji?: boolean;
    soundEffects?: boolean;
  }) => void;
}

export const useAppStore = create<AppUIState>((set) => ({
  activeLanguage: "ja",
  theme: "light",
  showPinyin: true,
  showFurigana: true,
  showRomaji: true,
  soundEffects: true,
  setActiveLanguage: (activeLanguage) => set({ activeLanguage }),
  setTheme: (theme) => {
    if (typeof document !== "undefined") {
      document.documentElement.classList.toggle("dark", theme === "dark");
    }
    set({ theme });
  },
  setDisplayPrefs: (prefs) =>
    set((state) => ({
      showPinyin: prefs.showPinyin ?? state.showPinyin,
      showFurigana: prefs.showFurigana ?? state.showFurigana,
      showRomaji: prefs.showRomaji ?? state.showRomaji,
      soundEffects: prefs.soundEffects ?? state.soundEffects,
    })),
}));
