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
  const rawLines = markdown.split(/\r?\n/).map((l) => l.trimEnd());
  type Block =
    | { type: "line"; line: string }
    | { type: "table"; headers: string[]; rows: string[][] };

  const blocks: Block[] = [];
  let i = 0;
  while (i < rawLines.length) {
    const cur = rawLines[i].trim();
    const next = (rawLines[i + 1] ?? "").trim();
    if (
      cur.startsWith("|") &&
      cur.endsWith("|") &&
      next.startsWith("|") &&
      /^\|[\s:|-]+\|$/.test(next)
    ) {
      const parseRow = (row: string) =>
        row
          .slice(1, -1)
          .split("|")
          .map((c) => c.trim());
      const headers = parseRow(cur);
      const rows: string[][] = [];
      i += 2;
      while (i < rawLines.length) {
        const rLine = rawLines[i].trim();
        if (!rLine.startsWith("|") || !rLine.endsWith("|")) break;
        rows.push(parseRow(rLine));
        i++;
      }
      blocks.push({ type: "table", headers, rows });
      continue;
    }
    if (cur !== "" || blocks[blocks.length - 1]?.type !== "line" || (blocks[blocks.length - 1] as { type: "line"; line: string })?.line !== "") {
      blocks.push({ type: "line", line: rawLines[i] });
    }
    i++;
  }

  return (
    <div className="space-y-2.5 text-sm leading-relaxed text-foreground/90">
      {blocks.map((block, idx) => {
        if (block.type === "table") {
          return (
            <div
              key={idx}
              className="my-2 overflow-x-auto rounded-lg border border-border bg-surface"
            >
              <table className="w-full border-collapse text-left text-xs sm:text-sm">
                <thead className="bg-surface-subtle text-muted">
                  <tr>
                    {block.headers.map((h, hIdx) => (
                      <th
                        key={hIdx}
                        className="border-b border-border px-3 py-2 font-semibold whitespace-nowrap"
                      >
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/70">
                  {block.rows.map((row, rIdx) => (
                    <tr key={rIdx} className="hover:bg-surface-subtle/50">
                      {row.map((cell, cIdx) => {
                        const cleanSpeak = stripFuriganaMarkup(cell);
                        const canSpeak = cIdx === 0 && hasAsianScript(cleanSpeak);
                        return (
                          <td key={cIdx} className="px-3 py-2 align-top">
                            <div className="flex items-center gap-1.5">
                              <span>
                                {renderInlineFormatted(
                                  cell,
                                  languageCode,
                                  showFurigana
                                )}
                              </span>
                              {canSpeak ? (
                                <button
                                  type="button"
                                  onClick={() => speakText(cleanSpeak, languageCode)}
                                  className="shrink-0 rounded p-0.5 text-muted hover:bg-surface-subtle hover:text-foreground cursor-pointer"
                                  aria-label={`Nghe ${cleanSpeak}`}
                                  title="Nghe phát âm"
                                >
                                  <Volume2 className="h-3 w-3" />
                                </button>
                              ) : null}
                            </div>
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          );
        }

        const trimmed = block.line.trim();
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
