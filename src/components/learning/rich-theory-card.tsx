"use client";

import { Volume2 } from "lucide-react";
import { Fragment } from "react";
import { FuriganaText } from "@/components/learning/furigana-text";
import { speakText } from "@/engines/audio/speech";
import type { LanguageCode } from "@/types/domain";

function stripFuriganaMarkup(text: string): string {
  return text.replace(/\{([^|{}]+)\|[^{}]+\}/g, "$1");
}

function hasAsianScript(text: string): boolean {
  return /[\u3040-\u30ff\u3400-\u9fff]/.test(text);
}

function renderInlineFormatted(
  text: string,
  lang: LanguageCode,
  showFurigana: boolean
) {
  // Split by **bold** or *italic* segments
  const parts = text.split(/(\*\*[^*]+\*\*|\*[^*]+\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith("**") && part.endsWith("**")) {
      const inner = part.slice(2, -2);
      if (inner.includes("{") && inner.includes("|")) {
        return (
          <strong key={idx} className="font-semibold text-foreground">
            <FuriganaText text={inner} showFurigana={showFurigana} />
          </strong>
        );
      }
      return (
        <strong key={idx} className="font-semibold text-foreground">
          {inner}
        </strong>
      );
    }
    if (part.startsWith("*") && part.endsWith("*")) {
      return (
        <em key={idx} className="italic text-muted">
          {part.slice(1, -1)}
        </em>
      );
    }
    if (part.includes("{") && part.includes("|")) {
      return (
        <FuriganaText key={idx} text={part} showFurigana={showFurigana} />
      );
    }
    if (hasAsianScript(part) && lang === "ja") {
      return (
        <span key={idx} className="font-ja">
          {part}
        </span>
      );
    }
    if (hasAsianScript(part) && lang === "zh") {
      return (
        <span key={idx} className="font-zh">
          {part}
        </span>
      );
    }
    return <Fragment key={idx}>{part}</Fragment>;
  });
}

export function RichTheoryCard({
  markdown,
  languageCode,
  showFurigana = true,
}: {
  markdown: string;
  languageCode: LanguageCode;
  showFurigana?: boolean;
}) {
  const lines = markdown
    .split(/\r?\n/)
    .map((l) => l.trimEnd())
    .filter((l, idx, arr) => !(l === "" && arr[idx - 1] === ""));

  return (
    <div className="space-y-2.5 text-sm leading-relaxed text-foreground/90">
      {lines.map((line, idx) => {
        const trimmed = line.trim();
        if (!trimmed) {
          return <div key={idx} className="h-1" />;
        }

        if (trimmed.startsWith("### ")) {
          return (
            <h3
              key={idx}
              className="pt-1 text-xs font-semibold uppercase tracking-wider text-primary"
            >
              {trimmed.slice(4)}
            </h3>
          );
        }

        if (trimmed.startsWith("## ")) {
          return (
            <h2 key={idx} className="pt-1 text-base font-semibold text-foreground">
              {trimmed.slice(3)}
            </h2>
          );
        }

        if (trimmed.startsWith("- ") || trimmed.startsWith("• ")) {
          const content = trimmed.slice(2);
          const boldMatch = /\*\*([^*]+)\*\*/.exec(content);
          const speakTarget = boldMatch
            ? stripFuriganaMarkup(boldMatch[1])
            : hasAsianScript(content)
              ? stripFuriganaMarkup(content.split(/[:—(]/)[0] ?? "")
              : "";

          return (
            <div
              key={idx}
              className="flex items-start justify-between gap-2 rounded-lg border border-border/70 bg-surface p-2.5"
            >
              <div className="flex items-start gap-2">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-primary" />
                <div>
                  {renderInlineFormatted(content, languageCode, showFurigana)}
                </div>
              </div>
              {speakTarget && hasAsianScript(speakTarget) ? (
                <button
                  type="button"
                  onClick={() => speakText(speakTarget, languageCode)}
                  className="shrink-0 rounded-md p-1 text-muted hover:bg-surface-subtle hover:text-foreground cursor-pointer"
                  aria-label={`Nghe ${speakTarget}`}
                  title="Nghe phát âm"
                >
                  <Volume2 className="h-3.5 w-3.5" />
                </button>
              ) : null}
            </div>
          );
        }

        return (
          <p key={idx} className="text-sm text-muted leading-relaxed">
            {renderInlineFormatted(trimmed, languageCode, showFurigana)}
          </p>
        );
      })}
    </div>
  );
}
