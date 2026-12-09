"use client";

import { Badge } from "@/components/ui/badge";

const SMALL_KANA = new Set([
  "ゃ", "ゅ", "ょ", "ぁ", "ぃ", "ぅ", "ぇ", "ぉ", "ゎ",
  "ャ", "ュ", "ョ", "ァ", "ィ", "ゥ", "ェ", "ォ", "ヮ",
]);

export function splitMorae(kana: string): string[] {
  const morae: string[] = [];
  for (const ch of Array.from(kana.trim())) {
    if (SMALL_KANA.has(ch) && morae.length > 0) {
      morae[morae.length - 1] += ch;
    } else if (ch !== " " && ch !== "・") {
      morae.push(ch);
    }
  }
  return morae;
}

export function getPitchPatternLabel(dropPos: number, moraCount: number): string {
  if (dropPos === 0) return "Heiban (Ngang [0])";
  if (dropPos === 1) return "Atamadaka (Đầu cao [1])";
  if (dropPos === moraCount) return `Odaka (Cuối cao [${dropPos}])`;
  return `Nakadaka (Giữa cao [${dropPos}])`;
}

export function PitchAccentChart({
  kana,
  pitch,
  compact = false,
}: {
  kana: string;
  pitch?: number[];
  compact?: boolean;
}) {
  if (!pitch || pitch.length === 0) return null;
  const drop = pitch[0];
  const morae = splitMorae(kana);
  if (morae.length === 0) return null;

  // Compute High (true) or Low (false) for each mora + trailing particle dot
  const levels: boolean[] = morae.map((_, idx) => {
    const pos = idx + 1;
    if (drop === 0) return pos > 1;
    if (drop === 1) return pos === 1;
    return pos > 1 && pos <= drop;
  });
  // Particle mora after word
  const particleHigh = drop === 0;

  if (compact) {
    return (
      <Badge variant="ja" className="text-[11px]">
        Cao độ [{drop}] · {drop === 0 ? "Heiban" : drop === 1 ? "Atamadaka" : "Nakadaka"}
      </Badge>
    );
  }

  const stepW = 34;
  const padX = 20;
  const highY = 16;
  const lowY = 40;
  const totalDots = levels.length + 1;
  const width = padX * 2 + (totalDots - 1) * stepW;

  const points = [
    ...levels.map((isH, i) => ({ x: padX + i * stepW, y: isH ? highY : lowY, isParticle: false })),
    { x: padX + levels.length * stepW, y: particleHigh ? highY : lowY, isParticle: true },
  ];

  const polyPoints = points.map((p) => `${p.x},${p.y}`).join(" ");

  return (
    <div className="rounded-lg border border-border bg-surface-subtle/60 p-3 space-y-1.5">
      <div className="flex items-center justify-between gap-2 text-xs">
        <span className="font-medium text-muted">Đồ thị cao độ (Pitch Accent)</span>
        <span className="font-medium text-ja">
          {getPitchPatternLabel(drop, morae.length)}
        </span>
      </div>

      <div className="overflow-x-auto">
        <svg
          width={Math.max(160, width)}
          height={68}
          viewBox={`0 0 ${Math.max(160, width)} 68`}
          className="overflow-visible"
        >
          <polyline
            fill="none"
            stroke="var(--ja-accent)"
            strokeWidth="2.2"
            points={polyPoints}
          />
          {points.map((pt, i) => (
            <g key={i}>
              <circle
                cx={pt.x}
                cy={pt.y}
                r={pt.isParticle ? 4 : 4.5}
                fill={pt.isParticle ? "var(--surface)" : "var(--ja-accent)"}
                stroke="var(--ja-accent)"
                strokeWidth="2"
              />
              <text
                x={pt.x}
                y={62}
                textAnchor="middle"
                fontSize="12"
                className="font-ja fill-foreground"
              >
                {pt.isParticle ? "(が)" : morae[i]}
              </text>
            </g>
          ))}
        </svg>
      </div>
    </div>
  );
}
