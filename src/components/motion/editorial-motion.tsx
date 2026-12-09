"use client";

import { animate, motion, useMotionValue } from "motion/react";
import { useEffect, useState, type ReactNode } from "react";
import { cn } from "@/lib/utils";

const EDITORIAL_EASE = [0.22, 1, 0.36, 1] as const;

export function EditorialReveal({
  children,
  delay = 0,
  className,
}: {
  children: ReactNode;
  delay?: number;
  className?: string;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.42, delay, ease: EDITORIAL_EASE }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function AnimatedNumber({
  value,
  suffix = "",
  className,
}: {
  value: number;
  suffix?: string;
  className?: string;
}) {
  const mv = useMotionValue(0);
  const [display, setDisplay] = useState(value);

  useEffect(() => {
    const controls = animate(mv, value, {
      duration: 0.65,
      ease: EDITORIAL_EASE,
      onUpdate: (latest) => setDisplay(Math.round(latest)),
    });
    return () => controls.stop();
  }, [mv, value]);

  return (
    <span className={cn("font-mono-tech tabular-nums", className)}>
      {display.toLocaleString("vi-VN")}
      {suffix}
    </span>
  );
}

export function HairlineProgress({
  percent,
  barClassName,
  className,
}: {
  percent: number;
  barClassName?: string;
  className?: string;
}) {
  const clamped = Math.max(0, Math.min(100, percent));
  return (
    <div
      className={cn(
        "h-1.5 w-full overflow-hidden bg-surface-subtle",
        className
      )}
    >
      <motion.div
        initial={{ scaleX: 0 }}
        animate={{ scaleX: clamped / 100 }}
        transition={{ duration: 0.65, ease: EDITORIAL_EASE }}
        style={{ transformOrigin: "left center" }}
        className={cn("h-full w-full bg-primary", barClassName)}
      />
    </div>
  );
}
