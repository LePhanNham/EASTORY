import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatMinutesVi(minutes: number): string {
  if (minutes < 60) return `${minutes} phút`;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return m > 0 ? `${h}g ${m}p` : `${h} giờ`;
}

export function computeLevelFromXp(totalXp: number): {
  level: number;
  currentLevelXp: number;
  nextLevelXp: number;
  progressPercent: number;
} {
  // Progressive curve: Level 1 = 0..100, Level 2 = 100..250, etc.
  let level = 1;
  let threshold = 100;
  let remaining = Math.max(0, totalXp);

  while (remaining >= threshold) {
    remaining -= threshold;
    level += 1;
    threshold = 100 + (level - 1) * 50;
  }

  return {
    level,
    currentLevelXp: remaining,
    nextLevelXp: threshold,
    progressPercent: Math.min(100, Math.round((remaining / threshold) * 100)),
  };
}

export function todayIsoDate(): string {
  return new Date().toISOString().slice(0, 10);
}
