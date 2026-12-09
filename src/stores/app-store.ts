"use client";

import { create } from "zustand";
import {
  getPaletteMeta,
  type EditorialPaletteId,
} from "@/lib/theme/palettes";
import type { LanguageCode } from "@/types/domain";

const PALETTE_STORAGE_KEY = "eastory-palette";

function applyPaletteToDom(paletteId: EditorialPaletteId) {
  if (typeof document === "undefined") return;
  const meta = getPaletteMeta(paletteId);
  document.documentElement.classList.toggle("dark", meta.polarity === "dark");
  document.documentElement.setAttribute("data-palette", paletteId);
  try {
    localStorage.setItem(PALETTE_STORAGE_KEY, paletteId);
  } catch {
    // Ignore storage restriction
  }
}

export function readStoredPalette(fallbackPolarity: "light" | "dark"): EditorialPaletteId {
  if (typeof window !== "undefined") {
    try {
      const saved = localStorage.getItem(PALETTE_STORAGE_KEY) as EditorialPaletteId | null;
      if (saved === "washi" || saved === "ryokucha" || saved === "sumi" || saved === "aizome") {
        if (getPaletteMeta(saved).polarity === fallbackPolarity) {
          return saved;
        }
      }
    } catch {
      // Ignore storage restriction
    }
  }
  return fallbackPolarity === "dark" ? "sumi" : "washi";
}

interface AppUIState {
  activeLanguage: LanguageCode;
  theme: "light" | "dark";
  palette: EditorialPaletteId;
  showPinyin: boolean;
  showFurigana: boolean;
  showRomaji: boolean;
  soundEffects: boolean;
  setActiveLanguage: (lang: LanguageCode) => void;
  setTheme: (theme: "light" | "dark") => void;
  setPalette: (palette: EditorialPaletteId) => void;
  setDisplayPrefs: (prefs: {
    showPinyin?: boolean;
    showFurigana?: boolean;
    showRomaji?: boolean;
    soundEffects?: boolean;
  }) => void;
}

export const useAppStore = create<AppUIState>((set, get) => ({
  activeLanguage: "ja",
  theme: "light",
  palette: "washi",
  showPinyin: true,
  showFurigana: true,
  showRomaji: true,
  soundEffects: true,
  setActiveLanguage: (activeLanguage) => set({ activeLanguage }),
  setTheme: (theme) => {
    const currentPalette = get().palette;
    const currentMeta = getPaletteMeta(currentPalette);
    const nextPalette =
      currentMeta.polarity === theme
        ? currentPalette
        : readStoredPalette(theme);
    applyPaletteToDom(nextPalette);
    set({ theme, palette: nextPalette });
  },
  setPalette: (palette) => {
    const meta = getPaletteMeta(palette);
    applyPaletteToDom(palette);
    set({ palette, theme: meta.polarity });
  },
  setDisplayPrefs: (prefs) =>
    set((state) => ({
      showPinyin: prefs.showPinyin ?? state.showPinyin,
      showFurigana: prefs.showFurigana ?? state.showFurigana,
      showRomaji: prefs.showRomaji ?? state.showRomaji,
      soundEffects: prefs.soundEffects ?? state.soundEffects,
    })),
}));
