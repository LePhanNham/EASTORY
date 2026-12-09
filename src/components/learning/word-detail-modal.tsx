"use client";

import { Bookmark, Flag, Layers, Volume2, X } from "lucide-react";
import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { speakText } from "@/engines/audio/speech";
import { cn } from "@/lib/utils";
import type { VocabularyItem } from "@/types/domain";
import { FuriganaText } from "./furigana-text";
import { PitchAccentChart } from "./pitch-accent-chart";
import { StrokeOrderViewer } from "./stroke-order-viewer";
import { ToneLegend, TonePinyinText } from "./tone-pinyin-text";

function extractDrawableChars(term: string): string[] {
  return Array.from(term).filter(
    (ch) => /[\u4e00-\u9faf\u3040-\u30ff]/.test(ch)
  );
}

export function WordDetailModal({
  item,
  onClose,
  onAction,
}: {
  item: VocabularyItem;
  onClose: () => void;
  onAction?: (action: "bookmark" | "difficult" | "add_flashcard") => void;
}) {
  const chars = extractDrawableChars(item.term);
  const [selectedChar, setSelectedChar] = useState(chars[0] ?? "");
  const isJa = item.language_code === "ja";

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-border bg-surface p-6 shadow-xl space-y-5"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Header */}
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant={item.language_code}>
                {isJa ? "Tiếng Nhật" : "Tiếng Trung"}
              </Badge>
              <Badge variant="outline">{item.level_tag}</Badge>
              <Badge variant="outline">{item.part_of_speech}</Badge>
            </div>
            <h2
              className={cn(
                "text-3xl font-semibold pt-1",
                isJa ? "font-ja" : "font-zh"
              )}
            >
              {item.term}
            </h2>
            <div className="flex flex-wrap items-center gap-2 text-sm">
              {isJa ? (
                <span className="font-medium text-foreground">
                  {item.reading_primary}
                  {item.reading_secondary ? ` (${item.reading_secondary})` : ""}
                </span>
              ) : (
                <TonePinyinText pinyin={item.reading_primary} />
              )}
              {(item.han_viet || (!isJa && item.reading_secondary)) ? (
                <Badge variant="warning">
                  Hán Việt: {item.han_viet || item.reading_secondary}
                </Badge>
              ) : null}
            </div>
          </div>

          <Button
            size="icon"
            variant="ghost"
            onClick={onClose}
            aria-label="Đóng chi tiết từ vựng"
          >
            <X className="h-5 w-5" />
          </Button>
        </div>

        {/* Meaning & Audio Controls */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-surface-subtle/60 p-4">
          <div>
            <p className="text-xs text-muted">Nghĩa tiếng Việt</p>
            <p className="text-lg font-semibold">{item.meaning_vi}</p>
          </div>
          <div className="flex items-center gap-2">
            <Button
              size="sm"
              variant="outline"
              onClick={() => speakText(item.term, item.language_code, 0.7)}
            >
              <Volume2 className="h-3.5 w-3.5" />
              0.7x Chậm
            </Button>
            <Button
              size="sm"
              variant="default"
              onClick={() => speakText(item.term, item.language_code, 0.95)}
            >
              <Volume2 className="h-3.5 w-3.5" />
              Phát âm chuẩn
            </Button>
          </div>
        </div>

        {/* Pitch Accent (JA) or Tone Legend (ZH) */}
        {isJa ? (
          <PitchAccentChart kana={item.reading_primary} pitch={item.pitch} />
        ) : (
          <ToneLegend />
        )}

        {/* Stroke Order & Trace Canvas */}
        {chars.length > 0 ? (
          <div className="space-y-3 rounded-xl border border-border p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-sm font-semibold">
                Phân tích chữ & Luyện viết theo thứ tự nét
              </p>
              <div className="flex gap-1.5">
                {chars.map((ch, idx) => (
                  <Button
                    key={`${ch}-${idx}`}
                    size="sm"
                    variant={selectedChar === ch ? "default" : "outline"}
                    className={isJa ? "font-ja" : "font-zh"}
                    onClick={() => setSelectedChar(ch)}
                  >
                    {ch}
                  </Button>
                ))}
              </div>
            </div>
            <StrokeOrderViewer
              glyph={selectedChar}
              languageCode={item.language_code}
              showPracticeCanvas
            />
          </div>
        ) : null}

        {/* Example Sentence with Furigana */}
        {item.example_native ? (
          <div className="rounded-xl border border-border bg-surface-subtle/40 p-4 space-y-1.5">
            <div className="flex items-center justify-between">
              <p className="text-xs font-medium text-muted">Câu ví dụ thực tế</p>
              <Button
                size="sm"
                variant="ghost"
                onClick={() => speakText(item.example_native!, item.language_code)}
              >
                <Volume2 className="h-3.5 w-3.5" />
                Nghe câu
              </Button>
            </div>
            <p className="text-base font-medium">
              {isJa ? (
                <FuriganaText
                  text={item.example_reading}
                  fallback={item.example_native}
                  showFurigana
                />
              ) : (
                <span className="font-zh">{item.example_native}</span>
              )}
            </p>
            {item.example_vi ? (
              <p className="text-sm text-muted">{item.example_vi}</p>
            ) : null}
          </div>
        ) : null}

        {/* Footer Actions */}
        {onAction ? (
          <div className="flex flex-wrap justify-end gap-2 border-t border-border pt-3">
            <Button
              size="sm"
              variant="outline"
              onClick={() => onAction("bookmark")}
            >
              <Bookmark className="h-3.5 w-3.5" />
              Lưu từ
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => onAction("difficult")}
            >
              <Flag className="h-3.5 w-3.5" />
              Đánh dấu khó
            </Button>
            <Button size="sm" onClick={() => onAction("add_flashcard")}>
              <Layers className="h-3.5 w-3.5" />
              Thêm vào FSRS Flashcards
            </Button>
          </div>
        ) : null}
      </div>
    </div>
  );
}
