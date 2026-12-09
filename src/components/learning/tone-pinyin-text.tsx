"use client";

import { cn } from "@/lib/utils";

const TONE_1 = /[āēīōūǖĀĒĪŌŪǕ]/;
const TONE_2 = /[áéíóúǘÁÉÍÓÚǗ]/;
const TONE_3 = /[ǎěǐǒǔǚǍĚǏǑǓǙ]/;
const TONE_4 = /[àèìòùǜÀÈÌÒÙǛ]/;

function detectTone(syllable: string): 1 | 2 | 3 | 4 | 0 {
  if (TONE_1.test(syllable)) return 1;
  if (TONE_2.test(syllable)) return 2;
  if (TONE_3.test(syllable)) return 3;
  if (TONE_4.test(syllable)) return 4;
  return 0;
}

const TONE_CLASSES: Record<0 | 1 | 2 | 3 | 4, string> = {
  0: "text-muted",
  1: "text-sky-600 dark:text-sky-400",
  2: "text-emerald-600 dark:text-emerald-400",
  3: "text-amber-600 dark:text-amber-400",
  4: "text-rose-600 dark:text-rose-400",
};

export function TonePinyinText({
  pinyin,
  className,
}: {
  pinyin?: string | null;
  className?: string;
}) {
  if (!pinyin) return null;
  const parts = pinyin.split(/(\s+)/);

  return (
    <span className={cn("font-medium", className)}>
      {parts.map((part, idx) => {
        if (!part.trim()) return <span key={idx}>{part}</span>;
        const tone = detectTone(part);
        return (
          <span key={idx} className={TONE_CLASSES[tone]}>
            {part}
          </span>
        );
      })}
    </span>
  );
}

export function ToneLegend() {
  return (
    <div className="flex flex-wrap items-center gap-3 text-[11px]">
      <span className="text-muted">Màu thanh điệu:</span>
      <span className={TONE_CLASSES[1]}>Thanh 1 (ā)</span>
      <span className={TONE_CLASSES[2]}>Thanh 2 (á)</span>
      <span className={TONE_CLASSES[3]}>Thanh 3 (ǎ)</span>
      <span className={TONE_CLASSES[4]}>Thanh 4 (à)</span>
      <span className={TONE_CLASSES[0]}>Khinh thanh</span>
    </div>
  );
}
