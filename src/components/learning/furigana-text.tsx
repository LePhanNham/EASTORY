"use client";

import { Fragment } from "react";
import { cn } from "@/lib/utils";

interface FuriganaToken {
  base: string;
  ruby?: string;
}

export function parseFuriganaTokens(input: string): FuriganaToken[] {
  const tokens: FuriganaToken[] = [];
  const regex = /\{([^|{}]+)\|([^{}]+)\}/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = regex.exec(input)) !== null) {
    if (match.index > lastIndex) {
      tokens.push({ base: input.slice(lastIndex, match.index) });
    }
    tokens.push({ base: match[1], ruby: match[2] });
    lastIndex = regex.lastIndex;
  }

  if (lastIndex < input.length) {
    tokens.push({ base: input.slice(lastIndex) });
  }

  return tokens;
}

export function FuriganaText({
  text,
  fallback,
  showFurigana = true,
  className,
}: {
  text?: string | null;
  fallback?: string | null;
  showFurigana?: boolean;
  className?: string;
}) {
  const source = text || fallback || "";
  if (!source) return null;

  const hasMarkup = source.includes("{") && source.includes("|");
  const fontClass = className?.includes("font-") ? "" : "font-ja";

  if (!hasMarkup) {
    return <span className={cn(fontClass, className)}>{source}</span>;
  }

  const tokens = parseFuriganaTokens(source);
  return (
    <span className={cn(fontClass, "leading-loose", className)}>
      {tokens.map((t, i) =>
        t.ruby && showFurigana ? (
          <ruby key={i} className="mx-0.5">
            {t.base}
            <rp>(</rp>
            <rt className="text-[10px] font-normal text-muted select-none">
              {t.ruby}
            </rt>
            <rp>)</rp>
          </ruby>
        ) : (
          <Fragment key={i}>{t.base}</Fragment>
        )
      )}
    </span>
  );
}
