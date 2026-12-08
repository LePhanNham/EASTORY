"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Bookmark, Flag, Layers, Search, Volume2 } from "lucide-react";
import { useEffect, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { EmptyState, ErrorState, Skeleton } from "@/components/ui/state-blocks";
import { speakText } from "@/engines/audio/speech";
import { cn } from "@/lib/utils";
import { useAppStore } from "@/stores/app-store";
import type { UserVocabularyState, VocabularyItem } from "@/types/domain";

type VocabWithState = VocabularyItem & { userState: UserVocabularyState | null };

export function VocabularyView({
  initialItems,
  initialLanguage,
}: {
  initialItems: VocabWithState[];
  initialLanguage: "ja" | "zh";
}) {
  const queryClient = useQueryClient();
  const {
    activeLanguage,
    showPinyin,
    showFurigana,
    showRomaji,
    setDisplayPrefs,
  } = useAppStore();

  const [searchText, setSearchText] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [bookmarkedOnly, setBookmarkedOnly] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    const t = setTimeout(() => setDebouncedQuery(searchText), 300);
    return () => clearTimeout(t);
  }, [searchText]);

  const { data, isLoading, isError, refetch } = useQuery<{
    items: VocabWithState[];
  }>({
    queryKey: ["vocabulary", activeLanguage, debouncedQuery, bookmarkedOnly],
    queryFn: async () => {
      const params = new URLSearchParams({ language: activeLanguage });
      if (debouncedQuery) params.set("query", debouncedQuery);
      if (bookmarkedOnly) params.set("bookmarked", "true");
      const res = await fetch(`/api/vocabulary?${params.toString()}`);
      if (!res.ok) throw new Error("Lỗi tải từ vựng");
      return res.json();
    },
    initialData:
      activeLanguage === initialLanguage && !debouncedQuery && !bookmarkedOnly
        ? { items: initialItems }
        : undefined,
  });

  const actionMutation = useMutation({
    mutationFn: async ({
      vocabId,
      action,
    }: {
      vocabId: string;
      action: "bookmark" | "difficult" | "add_flashcard";
    }) => {
      const res = await fetch(`/api/vocabulary/${vocabId}/bookmark`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
      });
      if (!res.ok) throw new Error("Thao tác thất bại");
      return res.json();
    },
    onSuccess: (_res, vars) => {
      queryClient.invalidateQueries({ queryKey: ["vocabulary"] });
      if (vars.action === "add_flashcard") {
        setToast("Đã thêm từ vào bộ Smart Flashcards FSRS.");
        setTimeout(() => setToast(null), 2500);
      }
    },
  });

  const togglePref = async (
    key: "show_pinyin" | "show_furigana" | "show_romaji",
    nextVal: boolean
  ) => {
    setDisplayPrefs({
      showPinyin: key === "show_pinyin" ? nextVal : undefined,
      showFurigana: key === "show_furigana" ? nextVal : undefined,
      showRomaji: key === "show_romaji" ? nextVal : undefined,
    });
    await fetch("/api/preferences", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ [key]: nextVal }),
    });
  };

  const isJa = activeLanguage === "ja";

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <div className="flex items-center gap-2">
            <Badge variant={activeLanguage}>
              {isJa ? "Từ vựng Tiếng Nhật" : "Từ vựng Tiếng Trung"}
            </Badge>
            <Badge variant="outline">
              {isJa ? "JLPT N5 (Tham khảo)" : "HSK 1 (Demo)"}
            </Badge>
          </div>
          <h1 className="mt-2 text-2xl font-semibold tracking-tight">
            Kho từ vựng & Ngữ âm
          </h1>
          <p className="text-sm text-muted">
            {isJa
              ? "Danh sách từ vựng minh họa mang tính tham khảo cho trình độ sơ cấp, không phải danh sách thi JLPT chính thức."
              : "Bao gồm Hán tự, Pinyin, âm Hán Việt, bộ thủ và ví dụ câu giao tiếp."}
          </p>
        </div>

        {/* Display Toggles */}
        <div className="flex flex-wrap gap-2">
          {isJa ? (
            <>
              <Button
                size="sm"
                variant={showFurigana ? "default" : "outline"}
                onClick={() => togglePref("show_furigana", !showFurigana)}
              >
                Furigana: {showFurigana ? "Bật" : "Tắt"}
              </Button>
              <Button
                size="sm"
                variant={showRomaji ? "default" : "outline"}
                onClick={() => togglePref("show_romaji", !showRomaji)}
              >
                Romaji: {showRomaji ? "Bật" : "Tắt"}
              </Button>
            </>
          ) : (
            <Button
              size="sm"
              variant={showPinyin ? "default" : "outline"}
              onClick={() => togglePref("show_pinyin", !showPinyin)}
            >
              Pinyin: {showPinyin ? "Bật" : "Tắt"}
            </Button>
          )}
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-3 h-4 w-4 text-muted" />
          <Input
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
            placeholder="Tìm theo từ, phiên âm hoặc nghĩa tiếng Việt..."
            className="pl-9"
          />
        </div>
        <Button
          variant={bookmarkedOnly ? "default" : "outline"}
          onClick={() => setBookmarkedOnly((v) => !v)}
        >
          <Bookmark className="h-4 w-4" />
          Đã lưu
        </Button>
      </div>

      {toast ? (
        <div className="rounded-lg border border-success/40 bg-success-soft px-4 py-2 text-xs font-medium text-success">
          {toast}
        </div>
      ) : null}

      {isLoading && !data ? (
        <div className="grid gap-3 md:grid-cols-2">
          <Skeleton className="h-36" />
          <Skeleton className="h-36" />
        </div>
      ) : isError || !data ? (
        <ErrorState
          message="Không thể tải danh sách từ vựng."
          onRetry={() => refetch()}
        />
      ) : data.items.length === 0 ? (
        <EmptyState
          title="Không tìm thấy từ vựng phù hợp"
          description="Thử từ khóa khác hoặc bỏ bộ lọc 'Đã lưu'."
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {data.items.map((item) => {
            const bookmarked = Boolean(item.userState?.is_bookmarked);
            const difficult = Boolean(item.userState?.is_difficult);

            return (
              <Card key={item.id}>
                <CardContent className="space-y-3 p-5">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex items-baseline gap-2.5">
                        <span
                          className={cn(
                            "text-2xl font-medium",
                            isJa ? "font-ja" : "font-zh"
                          )}
                        >
                          {item.term}
                        </span>
                        {!isJa &&
                        item.traditional_term &&
                        item.traditional_term !== item.term ? (
                          <span className="font-zh text-sm text-muted">
                            (Phồn: {item.traditional_term})
                          </span>
                        ) : null}
                      </div>

                      <div className="mt-1 flex flex-wrap gap-x-2 text-xs text-muted">
                        {(isJa ? showFurigana : showPinyin) ? (
                          <span className="font-medium text-foreground">
                            {item.reading_primary}
                          </span>
                        ) : null}
                        {isJa && showRomaji && item.reading_secondary ? (
                          <span>({item.reading_secondary})</span>
                        ) : null}
                        {!isJa && item.reading_secondary ? (
                          <span>Hán Việt: {item.reading_secondary}</span>
                        ) : null}
                      </div>
                    </div>

                    <div className="flex items-center gap-1">
                      <Button
                        size="icon"
                        variant="ghost"
                        onClick={() => speakText(item.term, activeLanguage)}
                        aria-label={`Phát âm ${item.term}`}
                      >
                        <Volume2 className="h-4 w-4" />
                      </Button>
                      <Button
                        size="icon"
                        variant="ghost"
                        onClick={() =>
                          actionMutation.mutate({
                            vocabId: item.id,
                            action: "bookmark",
                          })
                        }
                        aria-label="Lưu từ"
                      >
                        <Bookmark
                          className={cn(
                            "h-4 w-4",
                            bookmarked && "fill-primary text-primary"
                          )}
                        />
                      </Button>
                      <Button
                        size="icon"
                        variant="ghost"
                        onClick={() =>
                          actionMutation.mutate({
                            vocabId: item.id,
                            action: "difficult",
                          })
                        }
                        aria-label="Đánh dấu từ khó"
                      >
                        <Flag
                          className={cn(
                            "h-4 w-4",
                            difficult && "fill-warning text-warning"
                          )}
                        />
                      </Button>
                    </div>
                  </div>

                  <p className="text-base font-medium">{item.meaning_vi}</p>

                  <div className="flex flex-wrap gap-1.5 text-[11px] text-muted">
                    <Badge variant="outline">{item.part_of_speech}</Badge>
                    {item.radical ? (
                      <Badge variant="outline">Bộ: {item.radical}</Badge>
                    ) : null}
                    {item.stroke_count ? (
                      <Badge variant="outline">{item.stroke_count} nét</Badge>
                    ) : null}
                    {item.onyomi ? (
                      <Badge variant="outline">On: {item.onyomi}</Badge>
                    ) : null}
                    {item.kunyomi ? (
                      <Badge variant="outline">Kun: {item.kunyomi}</Badge>
                    ) : null}
                  </div>

                  {item.example_native ? (
                    <div className="rounded-lg bg-surface-subtle/60 p-3 text-xs space-y-0.5">
                      <p className={isJa ? "font-ja font-medium" : "font-zh font-medium"}>
                        {item.example_native}
                      </p>
                      {(isJa ? showFurigana : showPinyin) && item.example_reading ? (
                        <p className="text-muted">{item.example_reading}</p>
                      ) : null}
                      {item.example_vi ? <p>{item.example_vi}</p> : null}
                    </div>
                  ) : null}

                  <div className="flex justify-end pt-1">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() =>
                        actionMutation.mutate({
                          vocabId: item.id,
                          action: "add_flashcard",
                        })
                      }
                    >
                      <Layers className="h-3.5 w-3.5" />
                      Thêm vào Flashcard
                    </Button>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
