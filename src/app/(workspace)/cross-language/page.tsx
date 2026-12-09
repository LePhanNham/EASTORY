"use client";

import { useMutation, useQuery } from "@tanstack/react-query";
import { AlertTriangle, CheckCircle2, Layers, Search, Volume2 } from "lucide-react";
import { useState } from "react";
import { TonePinyinText } from "@/components/learning/tone-pinyin-text";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { EmptyState, ErrorState, Skeleton } from "@/components/ui/state-blocks";
import { speakText } from "@/engines/audio/speech";

interface CrossLanguageItem {
  id: string;
  glyph: string;
  zh_simplified: string;
  zh_traditional: string;
  zh_pinyin: string;
  han_viet: string;
  ja_word: string;
  ja_kana: string;
  ja_onyomi: string;
  ja_kunyomi: string;
  zh_meaning_vi: string;
  ja_meaning_vi: string;
  is_false_friend: boolean;
  comparison_note_vi: string;
}

export default function CrossLanguagePage() {
  const [filter, setFilter] = useState<"all" | "cognates" | "false_friends">("all");
  const [query, setQuery] = useState("");
  const [toast, setToast] = useState<string | null>(null);

  const { data, isLoading, isError, refetch } = useQuery<{
    items: CrossLanguageItem[];
  }>({
    queryKey: ["cross-language", filter, query],
    queryFn: async () => {
      const params = new URLSearchParams({ filter });
      if (query) params.set("query", query);
      const res = await fetch(`/api/cross-language?${params.toString()}`);
      if (!res.ok) throw new Error("Không thể tải dữ liệu đối chiếu");
      return res.json();
    },
  });

  const addFlashcardMutation = useMutation({
    mutationFn: async ({
      item,
      lang,
    }: {
      item: CrossLanguageItem;
      lang: "ja" | "zh";
    }) => {
      const res = await fetch("/api/flashcards", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          language_code: lang,
          front_text: lang === "ja" ? item.ja_word : item.zh_simplified,
          front_reading: lang === "ja" ? item.ja_kana : item.zh_pinyin,
          back_meaning:
            lang === "ja"
              ? `${item.ja_meaning_vi} (HV: ${item.han_viet})`
              : `${item.zh_meaning_vi} (HV: ${item.han_viet})`,
          example_text: item.comparison_note_vi,
          deck_type: "topic",
          deck_name: "Đối chiếu Trung–Nhật",
        }),
      });
      if (!res.ok) throw new Error("Không thể lưu thẻ");
      return res.json();
    },
    onSuccess: () => {
      setToast("Đã thêm cặp đối chiếu vào Smart Flashcards FSRS.");
      setTimeout(() => setToast(null), 2500);
    },
  });

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-border bg-surface p-6 space-y-2">
        <Badge variant="primary">Cross-Language · Hán tự ↔ Kanji ↔ Hán Việt</Badge>
        <h1 className="text-2xl font-semibold tracking-tight">
          Học đối chiếu chữ Hán Trung – Nhật cho người Việt
        </h1>
        <p className="text-sm text-muted">
          Tận dụng lợi thế âm Hán Việt để học song song tiếng Trung và tiếng
          Nhật, đồng thời nhận diện rõ các cặp <strong>False Friends</strong>{" "}
          (giống mặt chữ nhưng khác nghĩa).
        </p>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-3 h-4 w-4 text-muted" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Tìm theo chữ Hán, âm Hán Việt hoặc nghĩa..."
            className="pl-9"
          />
        </div>
        <div className="flex flex-wrap gap-1.5">
          <Button
            size="sm"
            variant={filter === "all" ? "default" : "outline"}
            onClick={() => setFilter("all")}
          >
            Tất cả
          </Button>
          <Button
            size="sm"
            variant={filter === "cognates" ? "default" : "outline"}
            onClick={() => setFilter("cognates")}
          >
            <CheckCircle2 className="h-3.5 w-3.5" />
            Tương đồng
          </Button>
          <Button
            size="sm"
            variant={filter === "false_friends" ? "default" : "outline"}
            onClick={() => setFilter("false_friends")}
          >
            <AlertTriangle className="h-3.5 w-3.5" />
            False Friends (Khác nghĩa)
          </Button>
        </div>
      </div>

      {toast ? (
        <div className="rounded-lg border border-success/40 bg-success-soft px-4 py-2 text-xs font-medium text-success">
          {toast}
        </div>
      ) : null}

      {isLoading ? (
        <div className="grid gap-4 md:grid-cols-2">
          <Skeleton className="h-52" />
          <Skeleton className="h-52" />
        </div>
      ) : isError || !data ? (
        <ErrorState
          message="Không thể tải dữ liệu đối chiếu."
          onRetry={() => refetch()}
        />
      ) : data.items.length === 0 ? (
        <EmptyState
          title="Chưa có dữ liệu đối chiếu phù hợp"
          description="Thử từ khóa khác hoặc bỏ bộ lọc."
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {data.items.map((item) => (
            <Card
              key={item.id}
              className={
                item.is_false_friend ? "border-warning/50" : undefined
              }
            >
              <CardContent className="space-y-4 p-5">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-baseline gap-3">
                    <span className="font-zh text-3xl font-semibold">
                      {item.glyph}
                    </span>
                    <Badge variant="outline">Hán Việt: {item.han_viet}</Badge>
                  </div>
                  {item.is_false_friend ? (
                    <Badge variant="warning">
                      <AlertTriangle className="h-3 w-3" />
                      Khác nghĩa (False Friend)
                    </Badge>
                  ) : (
                    <Badge variant="success">Cùng gốc nghĩa</Badge>
                  )}
                </div>

                {/* Side by Side Mandarin vs Japanese */}
                <div className="grid grid-cols-2 gap-3">
                  <div className="rounded-xl border border-zh/25 bg-zh-soft/40 p-3 space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-semibold text-zh">
                        TIẾNG TRUNG
                      </span>
                      <Button
                        size="icon"
                        variant="ghost"
                        className="h-6 w-6"
                        onClick={() =>
                          speakText(
                            item.zh_simplified.replace(/\s*\(.*?\)\s*/g, ""),
                            "zh"
                          )
                        }
                        aria-label={`Nghe tiếng Trung ${item.zh_simplified}`}
                      >
                        <Volume2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                    <p className="font-zh text-xl font-medium">
                      {item.zh_simplified}
                    </p>
                    {item.zh_traditional !== item.zh_simplified ? (
                      <p className="font-zh text-[11px] text-muted">
                        Phồn: {item.zh_traditional}
                      </p>
                    ) : null}
                    <p className="text-xs">
                      <TonePinyinText pinyin={item.zh_pinyin} />
                    </p>
                    <p className="text-xs font-medium pt-1">
                      {item.zh_meaning_vi}
                    </p>
                  </div>

                  <div className="rounded-xl border border-ja/25 bg-ja-soft/40 p-3 space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-semibold text-ja">
                        TIẾNG NHẬT
                      </span>
                      <Button
                        size="icon"
                        variant="ghost"
                        className="h-6 w-6"
                        onClick={() => speakText(item.ja_word, "ja")}
                        aria-label={`Nghe tiếng Nhật ${item.ja_word}`}
                      >
                        <Volume2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                    <p className="font-ja text-xl font-medium">
                      {item.ja_word}
                    </p>
                    <p className="font-ja text-xs text-muted">{item.ja_kana}</p>
                    <p className="text-[11px] text-muted">
                      On: {item.ja_onyomi || "—"}
                    </p>
                    <p className="text-xs font-medium pt-1">
                      {item.ja_meaning_vi}
                    </p>
                  </div>
                </div>

                {item.comparison_note_vi ? (
                  <p className="rounded-lg bg-surface-subtle/60 p-3 text-xs leading-relaxed text-muted">
                    {item.comparison_note_vi}
                  </p>
                ) : null}

                <div className="flex justify-end gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() =>
                      addFlashcardMutation.mutate({ item, lang: "zh" })
                    }
                  >
                    <Layers className="h-3.5 w-3.5" />
                    Thẻ Trung
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() =>
                      addFlashcardMutation.mutate({ item, lang: "ja" })
                    }
                  >
                    <Layers className="h-3.5 w-3.5" />
                    Thẻ Nhật
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
