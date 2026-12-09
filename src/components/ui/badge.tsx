import * as React from "react";
import { cn } from "@/lib/utils";

type BadgeVariant =
  | "default"
  | "primary"
  | "success"
  | "warning"
  | "ja"
  | "zh"
  | "outline";

const variantClasses: Record<BadgeVariant, string> = {
  default: "bg-surface-subtle text-foreground border-border",
  primary: "bg-primary-soft text-primary border-primary/20",
  success: "bg-success-soft text-success border-success/20",
  warning: "bg-warning-soft text-warning border-warning/25",
  ja: "bg-ja-soft text-ja border-ja/20",
  zh: "bg-zh-soft text-zh border-zh/20",
  outline: "bg-transparent text-muted border-border",
};

export function Badge({
  children,
  variant = "default",
  className,
}: {
  children: React.ReactNode;
  variant?: BadgeVariant;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-[2px] border px-2 py-0.5 font-mono-tech text-[10px] font-medium uppercase tracking-wider",
        variantClasses[variant],
        className
      )}
    >
      {children}
    </span>
  );
}
