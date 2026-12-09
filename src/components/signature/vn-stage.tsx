"use client";

import { motion } from "motion/react";
import { cn } from "@/lib/utils";
import type { LanguageCode } from "@/types/domain";

export type MoodState = "neutral" | "happy" | "concerned";

function inferSceneTheme(location: string, lang: LanguageCode): string {
  const s = location.toLowerCase();
  if (s.includes("narita") || s.includes("sân bay") || s.includes("quầy thông tin")) {
    return "narita";
  }
  if (s.includes("ramen") || s.includes("shinjuku") || s.includes("ichiran")) {
    return "ramen";
  }
  if (s.includes("cà phê") || s.includes("cafe") || s.includes("shibuya")) {
    return "cafe";
  }
  if (s.includes("tàu điện") || s.includes("thượng hải") || s.includes("metro")) {
    return "metro";
  }
  if (s.includes("trà") || s.includes("hạng") || s.includes("phố cổ")) {
    return "tea";
  }
  if (s.includes("khách sạn") || s.includes("triều dương")) {
    return "hotel";
  }
  return lang === "ja" ? "tokyo" : "shanghai";
}

function getCharacterPalette(speaker: string, role: string, lang: LanguageCode) {
  const isPlayer = role === "player" || speaker.includes("Minh") || speaker.includes("Bạn") || speaker.includes("Linh");
  if (isPlayer) {
    return {
      hair: "#1F2430",
      skin: "#F7D9C4",
      coat: lang === "ja" ? "#D94F45" : "#C84B31",
      collar: "#FFFFFF",
      badgeText: lang === "ja" ? "Minh (Bạn)" : "Linh / Minh",
      accessory: "scarf" as const,
    };
  }
  const lower = speaker.toLowerCase();
  if (lower.includes("ramen") || lower.includes("bếp")) {
    return {
      hair: "#2F2A28",
      skin: "#F4D1B8",
      coat: "#263238",
      collar: "#F8F4EC",
      badgeText: speaker,
      accessory: "headband" as const,
    };
  }
  if (lower.includes("cà phê") || lower.includes("quản lý") || lower.includes("khách")) {
    return {
      hair: "#3B2F2F",
      skin: "#F6D7C1",
      coat: "#4A3728",
      collar: "#F5EFE6",
      badgeText: speaker,
      accessory: "glasses" as const,
    };
  }
  if (lower.includes("sân bay") || lower.includes("lễ tân") || lower.includes("nhân viên")) {
    return {
      hair: "#1E293B",
      skin: "#F9DEC9",
      coat: "#3F5E96",
      collar: "#FFFFFF",
      badgeText: speaker,
      accessory: "cap" as const,
    };
  }
  return {
    hair: "#2A2438",
    skin: "#F5D4BC",
    coat: lang === "ja" ? "#3F5E96" : "#8E352E",
    collar: "#FBF9F5",
    badgeText: speaker,
    accessory: "none" as const,
  };
}

export function CharacterPortrait({
  speaker,
  role = "npc",
  languageCode,
  mood = "neutral",
  size = "md",
  active = true,
}: {
  speaker: string;
  role?: string;
  languageCode: LanguageCode;
  mood?: MoodState;
  size?: "sm" | "md" | "lg";
  active?: boolean;
}) {
  const pal = getCharacterPalette(speaker, role, languageCode);
  const dim =
    size === "lg" ? "h-32 w-28" : size === "md" ? "h-24 w-20" : "h-14 w-14";

  return (
    <motion.div
      initial={{ y: 8, opacity: 0.7 }}
      animate={{
        y: active ? 0 : 4,
        opacity: active ? 1 : 0.65,
        scale: active ? 1 : 0.94,
      }}
      transition={{ duration: 0.25 }}
      className={cn("relative shrink-0 select-none", dim)}
    >
      <svg viewBox="0 0 120 140" className="h-full w-full drop-shadow-sm">
        {/* Soft Halo Backing */}
        <circle
          cx="60"
          cy="66"
          r="52"
          fill={
            mood === "happy"
              ? "rgba(22,163,74,0.12)"
              : mood === "concerned"
                ? "rgba(217,119,6,0.14)"
                : "rgba(255,255,255,0.22)"
          }
        />

        {/* Shoulders & Coat */}
        <path
          d="M16 140 C18 106, 36 96, 60 96 C84 96, 102 106, 104 140 Z"
          fill={pal.coat}
        />
        <path d="M48 96 L60 116 L72 96 Z" fill={pal.collar} />

        {/* Scarf for protagonist */}
        {pal.accessory === "scarf" ? (
          <path
            d="M36 102 Q60 112 84 102 L82 115 Q60 123 38 115 Z"
            fill="#F3C14B"
          />
        ) : null}

        {/* Neck & Head */}
        <rect x="52" y="80" width="16" height="20" rx="6" fill={pal.skin} />
        <ellipse cx="60" cy="56" rx="25" ry="28" fill={pal.skin} />

        {/* Hair Back + Bangs */}
        <path
          d="M33 52 C33 24, 87 24, 87 52 C87 38, 72 34, 60 35 C48 34, 33 38, 33 52 Z"
          fill={pal.hair}
        />
        <path
          d="M35 46 Q48 36 60 44 Q72 36 85 46 Q74 24 60 24 Q44 24 35 46 Z"
          fill={pal.hair}
        />

        {/* Accessory */}
        {pal.accessory === "headband" ? (
          <rect x="35" y="34" width="50" height="7" rx="3" fill="#D94F45" />
        ) : null}
        {pal.accessory === "cap" ? (
          <path d="M35 34 Q60 16 85 34 L94 38 L34 36 Z" fill="#2B426B" />
        ) : null}

        {/* Eyes & Eyebrows */}
        {mood === "happy" ? (
          <>
            <path d="M44 56 Q49 51 54 56" stroke="#1E1E24" strokeWidth="2.6" fill="none" strokeLinecap="round" />
            <path d="M66 56 Q71 51 76 56" stroke="#1E1E24" strokeWidth="2.6" fill="none" strokeLinecap="round" />
          </>
        ) : (
          <>
            <circle cx="49" cy="56" r="3.2" fill="#1E1E24" />
            <circle cx="71" cy="56" r="3.2" fill="#1E1E24" />
            <circle cx="50" cy="55" r="1" fill="#FFFFFF" />
            <circle cx="72" cy="55" r="1" fill="#FFFFFF" />
          </>
        )}

        {mood === "concerned" ? (
          <>
            <path d="M43 49 L54 51" stroke="#1E1E24" strokeWidth="2" strokeLinecap="round" />
            <path d="M77 49 L66 51" stroke="#1E1E24" strokeWidth="2" strokeLinecap="round" />
          </>
        ) : null}

        {pal.accessory === "glasses" ? (
          <g stroke="#2F2A28" strokeWidth="1.8" fill="none">
            <rect x="42" y="51" width="14" height="10" rx="3" />
            <rect x="64" y="51" width="14" height="10" rx="3" />
            <line x1="56" y1="56" x2="64" y2="56" />
          </g>
        ) : null}

        {/* Cheek blush */}
        <circle cx="42" cy="64" r="3.5" fill="#E87A70" opacity="0.35" />
        <circle cx="78" cy="64" r="3.5" fill="#E87A70" opacity="0.35" />

        {/* Mouth */}
        {mood === "happy" ? (
          <path d="M53 69 Q60 76 67 69" stroke="#9A342A" strokeWidth="2.4" fill="none" strokeLinecap="round" />
        ) : mood === "concerned" ? (
          <path d="M54 73 Q60 69 66 73" stroke="#7A423A" strokeWidth="2.2" fill="none" strokeLinecap="round" />
        ) : (
          <path d="M55 70 Q60 73 65 70" stroke="#8C4A42" strokeWidth="2.2" fill="none" strokeLinecap="round" />
        )}
      </svg>
    </motion.div>
  );
}

export function VnSceneBackdrop({
  location,
  languageCode,
  speakerName,
  speakerRole,
  mood = "neutral",
}: {
  location: string;
  languageCode: LanguageCode;
  speakerName: string;
  speakerRole: string;
  mood?: MoodState;
}) {
  const theme = inferSceneTheme(location, languageCode);
  const isJa = languageCode === "ja";

  const bgColorClass =
    theme === "ramen" || theme === "tea"
      ? "bg-[#1A1614]"
      : theme === "narita" || theme === "metro"
        ? "bg-[#121620]"
        : theme === "cafe"
          ? "bg-[#1C1815]"
          : isJa
            ? "bg-[#14171F]"
            : "bg-[#1B1312]";

  const isPlayerSpeaking =
    speakerRole === "player" ||
    speakerName.includes("Minh") ||
    speakerName.includes("Bạn") ||
    speakerName.includes("Linh");

  return (
    <div
      className={cn(
        "relative h-56 sm:h-64 w-full overflow-hidden text-white border-b border-border",
        bgColorClass
      )}
    >
      {/* Ukiyo-e Architectural Stage SVG Backdrop (flat editorial tones, zero noisy AI rainbow gradients) */}
      <svg
        viewBox="0 0 800 260"
        preserveAspectRatio="xMidYMid slice"
        className="absolute inset-0 h-full w-full"
        aria-hidden="true"
      >
        {/* Fine Shoji Structural Hairlines */}
        <g stroke="rgba(255,255,255,0.06)" strokeWidth="1">
          <line x1="160" y1="0" x2="160" y2="260" />
          <line x1="400" y1="0" x2="400" y2="260" />
          <line x1="640" y1="0" x2="640" y2="260" />
          <line x1="0" y1="86" x2="800" y2="86" />
          <line x1="0" y1="172" x2="800" y2="172" />
        </g>

        {/* Stark Vermilion / Ivory Moon Disc */}
        <circle
          cx="670"
          cy="74"
          r="34"
          fill={isJa ? "#C93B2B" : "#D64535"}
          opacity="0.72"
        />

        {/* Minimalist Landmark Horizon */}
        {isJa ? (
          <>
            <path d="M50 260 L220 128 L252 128 L420 260 Z" fill="rgba(255,255,255,0.05)" />
            <rect x="0" y="218" width="800" height="42" fill="rgba(0,0,0,0.45)" />
          </>
        ) : (
          <>
            <rect x="520" y="96" width="38" height="164" fill="rgba(255,255,255,0.05)" />
            <rect x="615" y="76" width="44" height="184" fill="rgba(255,255,255,0.05)" />
            <line x1="585" y1="36" x2="585" y2="260" stroke="rgba(201,59,43,0.45)" strokeWidth="3" />
            <circle cx="585" cy="112" r="12" fill="rgba(201,59,43,0.5)" />
          </>
        )}

        {/* Traditional Lantern Silhouettes */}
        <rect x="82" y="18" width="16" height="44" rx="2" fill="#C93B2B" opacity="0.75" />
        <rect x="712" y="24" width="14" height="38" rx="2" fill="#C93B2B" opacity="0.65" />
      </svg>

      {/* Scene Monospace Telemetry Strip */}
      <div className="relative z-10 flex items-center justify-between px-5 pt-4 font-mono-tech text-[10px] tracking-widest uppercase">
        <span className="inline-flex items-center gap-2 border border-white/20 bg-black/45 px-2.5 py-1">
          <span className="h-1.5 w-1.5 bg-primary" />
          {location}
        </span>
        <span className="border border-white/20 bg-black/45 px-2.5 py-1">
          {mood === "happy"
            ? "THÁI ĐỘ: HÀI LÒNG"
            : mood === "concerned"
              ? "THÁI ĐỘ: GƯỢNG GẠO"
              : "TRẠNG THÁI: ĐANG THOẠI"}
        </span>
      </div>

      {/* Dual Character Stage (Protagonist Left, NPC Right) */}
      <div className="relative z-10 flex h-44 sm:h-48 items-end justify-between px-6 sm:px-14 pb-2">
        <div className="flex flex-col items-center">
          <CharacterPortrait
            speaker={isJa ? "Minh" : "Linh"}
            role="player"
            languageCode={languageCode}
            mood={isPlayerSpeaking ? mood : "neutral"}
            size="lg"
            active={isPlayerSpeaking}
          />
        </div>

        <div className="flex flex-col items-center">
          <CharacterPortrait
            speaker={isPlayerSpeaking ? (isJa ? "Kenji" : "Tiểu Vương") : speakerName}
            role={isPlayerSpeaking ? "npc" : speakerRole}
            languageCode={languageCode}
            mood={!isPlayerSpeaking ? mood : "neutral"}
            size="lg"
            active={!isPlayerSpeaking}
          />
        </div>
      </div>
    </div>
  );
}
