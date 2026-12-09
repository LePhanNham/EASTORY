"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Bookmark,
  ChevronLeft,
  ChevronRight,
  Flag,
  Layers,
  PenTool,
  Search,
  Volume2,
} from "lucide-react";
import { useEffect, useState } from "react";
import { FuriganaText } from "@/components/learning/furigana-text";
import { PitchAccentChart } from "@/components/learning/pitch-accent-chart";
import {
  ToneLegend,
  TonePinyinText,
} from "@/components/learning/tone-pinyin-text";
import { WordDetailModal } from "@/components/learning/word-detail-modal";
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

export interface VocabularyPageData {
  items: VocabWithState[];
  total: number;
  page: number;
  totalPages: number;
  availableLevels: string[];
  availableTopics: Array<{ slug: string; label_vi: string; count: number }>;
}

export function VocabularyView({
  initialData,
  initialLanguage,
}: {
  initialData: VocabularyPageData;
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
  const [filterState, setFilterState] = useState<{
    lang: "ja" | "zh";
    level: string;
    topic: string;
    page: number;
  }>({
    lang: initialLanguage,
    level: "all",
    topic: "all",
    page: 1,
  });

  const levelFilter =
    filterState.lang === activeLanguage ? filterState.level : "all";
  const topicFilter =
    filterState.lang === activeLanguage ? filterState.topic : "all";
  const page = filterState.lang === activeLanguage ? filterState.page : 1;
  const setLevelFilter = (level: string) =>
    setFilterState((prev) => ({
      lang: activeLanguage,
      level,
      topic: prev.lang === activeLanguage ? prev.topic : "all",
      page: 1,
    }));
  const setTopicFilter = (topic: string) =>
    setFilterState((prev) => ({
      lang: activeLanguage,
      level: prev.lang === activeLanguage ? prev.level : "all",
      topic,
      page: 1,
    }));
  const setPage = (updater: number | ((p: number) => number)) =>
    setFilterState((prev) => {
      const currentPage = prev.lang === activeLanguage ? prev.page : 1;
      const currentLevel = prev.lang === activeLanguage ? prev.level : "all";
      const currentTopic = prev.lang === activeLanguage ? prev.topic : "all";
      const nextPage =
        typeof updater === "function" ? updater(currentPage) : updater;
      return {
        lang: activeLanguage,
        level: currentLevel,
        topic: currentTopic,
        page: nextPage,
      };
    });

  const [bookmarkedOnly, setBookmarkedOnly] = useState(false);
  const [selectedWord, setSelectedWord] = useState<VocabWithState | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    const t = setTimeout(() => {
      setDebouncedQuery(searchText);
    }, 300);
    return () => clearTimeout(t);
  }, [searchText]);

  const { data, isLoading, isError, refetch } = useQuery<VocabularyPageData>({
    queryKey: [
      "vocabulary",
      activeLanguage,
      debouncedQuery,
      levelFilter,
      topicFilter,
      bookmarkedOnly,
      page,
    ],
    queryFn: async () => {
      const params = new URLSearchParams({
        language: activeLanguage,
        page: String(page),
        limit: "24",
      });
      if (debouncedQuery) params.set("query", debouncedQuery);
      if (levelFilter !== "all") params.set("level", levelFilter);
      if (topicFilter !== "all") params.set("topic", topicFilter);
      if (bookmarkedOnly) params.set("bookmarked", "true");
      const res = await fetch(`/api/vocabulary?${params.toString()}`);
      if (!res.ok) throw new Error("Lỗi tải từ vựng");
      return res.json();
    },
    initialData:
      activeLanguage === initialLanguage &&
      !debouncedQuery &&
      levelFilter === "all" &&
      topicFilter === "all" &&
      !bookmarkedOnly &&
      page === 1
        ? initialData
        : undefined,
  });

  const topicDeckMutation = useMutation({
    mutationFn: async (topicSlug: string) => {
      const res = await fetch("/api/vocabulary/topic-deck", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          languageCode: activeLanguage,
          topicSlug,
          levelTag: levelFilter !== "all" ? levelFilter : undefined,
        }),
      });
      if (!res.ok) throw new Error("Không thể thêm bộ chủ đề");
      return res.json();
    },
    onSuccess: (res) => {
      setToast(
        res.addedCount > 0
          ? `Đã thêm ${res.addedCount} từ chủ đề "${res.topicLabel}" vào Smart Flashcards!`
          : `Các từ đầu của chủ đề này đã có sẵn trong Flashcards của bạn.`
      );
      setTimeout(() => setToast(null), 3500);
    },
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
      {/* Compact Editorial Header */}
      <div className="border-b-2 border-foreground pb-5">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant={activeLanguage}>
                {isJa
                  ? "Từ vựng Tiếng Nhật (N5–N2)"
                  : "Từ vựng Tiếng Trung (HSK 1–3)"}
              </Badge>
              <Badge variant="outline">
                {data ? `${data.total.toLocaleString("vi-VN")} mục` : "Đang tải"}
              </Badge>
            </div>
            <h1 className="font-display text-3xl font-semibold tracking-tight">
              Kho từ vựng & Ngữ âm trực quan
            </h1>
            <p className="text-sm text-muted">
              {isJa
                ? "Phân loại theo 10 chủ đề thực tế. Bấm vào từng từ để xem Pitch Accent, Hán Việt và thứ tự nét viết."
                : "Phân loại theo 10 chủ đề thực tế, hiển thị Pinyin tô màu thanh điệu và âm Hán Việt."}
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

        {!isJa ? (
          <div className="mt-4 border-t border-border pt-3">
            <ToneLegend />
          </div>
        ) : null}
      </div>

      {/* Topic Directory Index (Unifies fragmented words into practical themes) */}
      {data?.availableTopics && data.availableTopics.length > 0 ? (
        <div className="space-y-2.5">
          <div className="flex items-center justify-between">
            <p className="font-mono-tech text-[10px] uppercase tracking-widest text-muted">
              HỌC THEO CHỦ ĐỀ NGỮ CẢNH ({data.availableTopics.length} CHỦ ĐỀ)
            </p>
            {topicFilter !== "all" ? (
              <Button
                size="sm"
                variant="outline"
                onClick={() => topicDeckMutation.mutate(topicFilter)}
                disabled={topicDeckMutation.isPending}
              >
                <Layers className="h-3.5 w-3.5 text-primary" />
                {topicDeckMutation.isPending
                  ? "Đang thêm..."
                  : "Thêm 10 từ chủ đề này vào Flashcards"}
              </Button>
            ) : null}
          </div>

          <div className="border border-border bg-border grid gap-px grid-cols-2 sm:grid-cols-3 lg:grid-cols-6">
            <button
              type="button"
              onClick={() => setTopicFilter("all")}
              className={cn(
                "p-2.5 text-left transition-colors cursor-pointer flex items-center justify-between gap-2 text-xs",
                topicFilter === "all"
                  ? "bg-foreground text-surface font-semibold"
                  : "bg-surface text-foreground hover:bg-surface-subtle/60"
              )}
            >
              <span className="truncate">Tất cả chủ đề</span>
              <span className="font-mono-tech text-[10px] opacity-70">ALL</span>
            </button>
            {data.availableTopics.map((t) => {
              const active = topicFilter === t.slug;
              return (
                <button
                  key={t.slug}
                  type="button"
                  onClick={() => setTopicFilter(t.slug)}
                  className={cn(
                    "p-2.5 text-left transition-colors cursor-pointer flex items-center justify-between gap-2 text-xs",
                    active
                      ? "bg-foreground text-surface font-semibold"
                      : "bg-surface text-foreground hover:bg-surface-subtle/60"
                  )}
                >
                  <span className="truncate">{t.label_vi}</span>
                  <span className="font-mono-tech text-[10px] opacity-75 shrink-0">
                    {t.count}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      ) : null}

      {/* Filters & Level Pills */}
      <div className="space-y-3">
        <div className="flex flex-col gap-3 sm:flex-row">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-3 h-4 w-4 text-muted" />
            <Input
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              placeholder="Tìm theo từ, phiên âm, âm Hán Việt hoặc nghĩa..."
              className="pl-9"
            />
          </div>
          <Button
            variant={bookmarkedOnly ? "default" : "outline"}
            onClick={() => {
              setBookmarkedOnly((v) => !v);
              setPage(1);
            }}
          >
            <Bookmark className="h-4 w-4" />
            Đã lưu
          </Button>
        </div>

        {data?.availableLevels && data.availableLevels.length > 0 ? (
          <div className="flex flex-wrap gap-1.5">
            <Button
              size="sm"
              variant={levelFilter === "all" ? "default" : "outline"}
              onClick={() => setLevelFilter("all")}
            >
              Tất cả cấp độ
            </Button>
            {data.availableLevels.map((lvl) => (
              <Button
                key={lvl}
                size="sm"
                variant={levelFilter === lvl ? "default" : "outline"}
                onClick={() => setLevelFilter(lvl)}
              >
                {lvl}
              </Button>
            ))}
          </div>
        ) : null}
      </div>

      {toast ? (
        <div className="rounded-lg border border-success/40 bg-success-soft px-4 py-2 text-xs font-medium text-success">
          {toast}
        </div>
      ) : null}

      {isLoading && !data ? (
        <div className="grid gap-3 md:grid-cols-2">
          <Skeleton className="h-40" />
          <Skeleton className="h-40" />
        </div>
      ) : isError || !data ? (
        <ErrorState
          message="Không thể tải danh sách từ vựng."
          onRetry={() => refetch()}
        />
      ) : data.items.length === 0 ? (
        <EmptyState
          title="Không tìm thấy từ vựng phù hợp"
          description="Thử từ khóa khác hoặc bỏ bộ lọc cấp độ / 'Đã lưu'."
        />
      ) : (
        <>
          <div className="grid gap-4 md:grid-cols-2">
            {data.items.map((item) => {
              const bookmarked = Boolean(item.userState?.is_bookmarked);
              const difficult = Boolean(item.userState?.is_difficult);

              return (
                <Card
                  key={item.id}
                  className="transition-all hover:border-primary/40"
                >
                  <CardContent className="flex h-full flex-col justify-between gap-3 p-5">
                    <div className="space-y-3">
                      <div className="flex items-start justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => setSelectedWord(item)}
                          className="text-left group cursor-pointer"
                        >
                          <div className="flex items-baseline gap-2.5">
                            <span
                              className={cn(
                                "text-2xl font-semibold group-hover:text-primary transition-colors",
                                isJa ? "font-ja" : "font-zh"
                              )}
                            >
                              {item.term}
                            </span>
                            {!isJa &&
                            item.traditional_term &&
                            item.traditional_term !== item.term ? (
                              <span className="font-zh text-xs text-muted">
                                (Phồn: {item.traditional_term})
                              </span>
                            ) : null}
                          </div>

                          <div className="mt-1 flex flex-wrap items-center gap-x-2 text-xs text-muted">
                            {(isJa ? showFurigana : showPinyin) ? (
                              isJa ? (
                                <span className="font-medium text-foreground">
                                  {item.reading_primary}
                                </span>
                              ) : (
                                <TonePinyinText pinyin={item.reading_primary} />
                              )
                            ) : null}
                            {isJa && showRomaji && item.reading_secondary ? (
                              <span>({item.reading_secondary})</span>
                            ) : null}
                            {!isJa && item.reading_secondary ? (
                              <span>Hán Việt: {item.reading_secondary}</span>
                            ) : null}
                            {isJa && item.han_viet ? (
                              <span className="text-warning font-medium">
                                · HV: {item.han_viet}
                              </span>
                            ) : null}
                          </div>
                        </button>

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

                      <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                        {item.topic_label_vi ? (
                          <Badge variant="primary">{item.topic_label_vi}</Badge>
                        ) : null}
                        <Badge variant="outline">{item.level_tag}</Badge>
                        <Badge variant="outline">{item.part_of_speech}</Badge>
                        {isJa && item.pitch && item.pitch.length > 0 ? (
                          <PitchAccentChart
                            kana={item.reading_primary}
                            pitch={item.pitch}
                            compact
                          />
                        ) : null}
                      </div>

                      {item.example_native ? (
                        <div className="rounded-lg bg-surface-subtle/60 p-3 text-xs space-y-1">
                          <p className="font-medium">
                            {isJa ? (
                              <FuriganaText
                                text={item.example_reading}
                                fallback={item.example_native}
                                showFurigana={showFurigana}
                              />
                            ) : (
                              <span className="font-zh">{item.example_native}</span>
                            )}
                          </p>
                          {item.example_vi ? (
                            <p className="text-muted">{item.example_vi}</p>
                          ) : null}
                        </div>
                      ) : null}
                    </div>

                    <div className="flex flex-wrap justify-between gap-2 border-t border-border pt-3">
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => setSelectedWord(item)}
                      >
                        <PenTool className="h-3.5 w-3.5" />
                        Chi tiết & Nét viết
                      </Button>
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
                        Thêm Flashcard
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>

          {/* Pagination */}
          {data.totalPages > 1 ? (
            <div className="flex items-center justify-between border-t border-border pt-4">
              <span className="text-xs text-muted">
                Trang {data.page} / {data.totalPages} (
                {data.total.toLocaleString("vi-VN")} từ)
              </span>
              <div className="flex gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                >
                  <ChevronLeft className="h-4 w-4" />
                  Trước
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  disabled={page >= data.totalPages}
                  onClick={() =>
                    setPage((p) => Math.min(data.totalPages, p + 1))
                  }
                >
                  Sau
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            </div>
          ) : null}
        </>
      )}

      {selectedWord ? (
        <WordDetailModal
          item={selectedWord}
          onClose={() => setSelectedWord(null)}
          onAction={(action) => {
            actionMutation.mutate({ vocabId: selectedWord.id, action });
          }}
        />
      ) : null}
    </div>
  );
}
