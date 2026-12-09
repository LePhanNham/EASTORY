"use client";

import { motion } from "motion/react";
import { Lock } from "lucide-react";
import { cn } from "@/lib/utils";

export function HankoStamp({
  kanji,
  title,
  district,
  inkColor = "#D94F45",
  unlocked = true,
  size = "md",
  tilt = -4,
  animateStamp = false,
  selected = false,
  onClick,
}: {
  kanji: string;
  title: string;
  district?: string;
  inkColor?: string;
  unlocked?: boolean;
  size?: "sm" | "md" | "lg";
  tilt?: number;
  animateStamp?: boolean;
  selected?: boolean;
  onClick?: () => void;
}) {
  const dims =
    size === "lg"
      ? "h-24 w-24 text-4xl"
      : size === "md"
        ? "h-16 w-16 text-2xl"
        : "h-12 w-12 text-lg";

  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "group relative flex flex-col items-center gap-1.5 rounded-xl p-2 text-center transition-all cursor-pointer",
        selected
          ? "bg-primary-soft/60 ring-2 ring-primary/60"
          : "hover:bg-surface-subtle/80"
      )}
    >
      <motion.div
        initial={
          animateStamp ? { scale: 2.1, opacity: 0, rotate: tilt - 12 } : false
        }
        animate={
          animateStamp
            ? { scale: 1, opacity: 1, rotate: tilt }
            : { rotate: unlocked ? tilt : 0 }
        }
        transition={{ type: "spring", stiffness: 260, damping: 18 }}
        className={cn(
          "relative flex items-center justify-center rounded-xl transition-transform group-hover:scale-105",
          dims
        )}
      >
        <svg
          viewBox="0 0 100 100"
          className="h-full w-full drop-shadow-xs"
          aria-hidden="true"
        >
          {/* Outer carved stamp stone silhouette */}
          <rect
            x="6"
            y="6"
            width="88"
            height="88"
            rx="16"
            fill={unlocked ? `${inkColor}14` : "rgba(120,115,105,0.06)"}
            stroke={unlocked ? inkColor : "rgba(120,115,105,0.35)"}
            strokeWidth={unlocked ? "4.5" : "2.5"}
            strokeDasharray={unlocked ? undefined : "5 4"}
          />
          {/* Inner hairline border */}
          <rect
            x="14"
            y="14"
            width="72"
            height="72"
            rx="10"
            fill="none"
            stroke={unlocked ? inkColor : "rgba(120,115,105,0.22)"}
            strokeWidth="1.5"
            opacity={unlocked ? "0.6" : "0.5"}
          />
          {/* Corner notch marks mimicking carved woodblock */}
          {unlocked ? (
            <>
              <circle cx="14" cy="14" r="2.2" fill={inkColor} opacity="0.65" />
              <circle cx="86" cy="86" r="2.2" fill={inkColor} opacity="0.65" />
            </>
          ) : null}
        </svg>

        <span
          className={cn(
            "absolute font-ja font-bold tracking-tight select-none",
            unlocked ? "opacity-95" : "opacity-25 text-muted"
          )}
          style={unlocked ? { color: inkColor } : undefined}
        >
          {kanji}
        </span>

        {!unlocked ? (
          <span className="absolute -right-1 -top-1 flex h-5 w-5 items-center justify-center rounded-full border border-border bg-surface text-muted shadow-xs">
            <Lock className="h-2.5 w-2.5" />
          </span>
        ) : null}
      </motion.div>

      <div className="space-y-0.5 max-w-[96px]">
        <p
          className={cn(
            "line-clamp-1 text-[11px] font-semibold leading-tight",
            unlocked ? "text-foreground" : "text-muted"
          )}
        >
          {title}
        </p>
        {district ? (
          <p className="line-clamp-1 text-[10px] text-muted">{district}</p>
        ) : null}
      </div>
    </button>
  );
}
