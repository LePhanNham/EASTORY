"use client";

import { useMutation, useQuery } from "@tanstack/react-query";
import {
  ChevronLeft,
  ChevronRight,
  Layers,
  PenTool,
  Search,
  Volume2,
  X,
} from "lucide-react";
import { useEffect, useState } from "react";
import { FuriganaText } from "@/components/learning/furigana-text";
import { StrokeOrderViewer } from "@/components/learning/stroke-order-viewer";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { EmptyState, ErrorState, Skeleton } from "@/components/ui/state-blocks";
import { speakText } from "@/engines/audio/speech";
import { cn } from "@/lib/utils";
import { useAppStore } from "@/stores/app-store";
import type { GrammarPoint, KanjiEntry } from "@/types/domain";

export interface GrammarClusterItem {
  id: string;
  pattern: string;
  level_tag: string;
  formation_vi: string;
  meaning_vi: string;
  nuance_diff_vi: string;
  example_ja: string;
  example_furigana?: string | null;
  example_vi: string;
}

export interface GrammarKanjiPayload {
  grammar: GrammarPoint[];
  grammarTotal: number;
  kanji: KanjiEntry[];
  kanjiTotal: number;
  clusters?: GrammarClusterItem[];
}

const JA_LEVELS = [
  { id: "all", label: "Tất cả" },
  { id: "JLPT-N5-ref", label: "N5" },
  { id: "JLPT-N4-ref", label: "N4" },
  { id: "JLPT-N3-ref", label: "N3" },
  { id: "JLPT-N2-ref", label: "N2" },
];

export function GrammarView({
  initialData,
  initialLanguage,
}: {
  initialData: GrammarKanjiPayload;
  initialLanguage: "ja" | "zh";
}) {
  const { activeLanguage, showFurigana } = useAppStore();
  const [rawTab, setTab] = useState<"clusters" | "grammar" | "kanji">("clusters");
  const tab = activeLanguage === "zh" ? "grammar" : rawTab;

  const [filterState, setFilterState] = useState<{
    lang: "ja" | "zh";
    level: string;
    page: number;
  }>({
    lang: initialLanguage,
    level: "all",
    page: 1,
  });

  const levelTag =
    filterState.lang === activeLanguage ? filterState.level : "all";
  const page = filterState.lang === activeLanguage ? filterState.page : 1;
  const setLevelTag = (level: string) =>
    setFilterState({ lang: activeLanguage, level, page: 1 });
  const setPage = (updater: number | ((p: number) => number)) =>
    setFilterState((prev) => {
      const currentPage = prev.lang === activeLanguage ? prev.page : 1;
      const currentLevel = prev.lang === activeLanguage ? prev.level : "all";
      const nextPage =
        typeof updater === "function" ? updater(currentPage) : updater;
      return { lang: activeLanguage, level: currentLevel, page: nextPage };
    });

  const [searchText, setSearchText] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [selectedKanji, setSelectedKanji] = useState<KanjiEntry | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    const t = setTimeout(() => {
      setDebouncedQuery(searchText);
    }, 300);
    return () => clearTimeout(t);
  }, [searchText]);

  const { data, isLoading, isError, refetch } = useQuery<GrammarKanjiPayload>({
    queryKey: ["grammar-kanji", activeLanguage, levelTag, debouncedQuery, page],
    queryFn: async () => {
      const params = new URLSearchParams({
        language: activeLanguage,
        page: String(page),
        limit: "24",
      });
      if (levelTag !== "all") params.set("level", levelTag);
      if (debouncedQuery) params.set("query", debouncedQuery);
      const res = await fetch(`/api/grammar?${params.toString()}`);
      if (!res.ok) throw new Error("Không thể tải ngữ pháp & Kanji");
      return res.json();
    },
    initialData:
      activeLanguage === initialLanguage &&
      levelTag === "all" &&
      !debouncedQuery &&
      page === 1
        ? initialData
        : undefined,
  });

  const addKanjiFlashcardMutation = useMutation({
    mutationFn: async (k: KanjiEntry) => {
      const res = await fetch("/api/flashcards", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          language_code: "ja",
          front_text: k.glyph,
          front_reading: [k.onyomi, k.kunyomi].filter(Boolean).join(" / "),
          back_meaning: `Hán Việt: ${k.han_viet || "-"} (${k.level})`,
          example_text: k.stroke_count ? `${k.stroke_count} nét` : null,
          deck_type: "level",
          deck_name: `Kanji ${k.level}`,
        }),
      });
      if (!res.ok) throw new Error("Không thể thêm thẻ");
      return res.json();
    },
    onSuccess: (_res, k) => {
      setToast(`Đã thêm Kanji '${k.glyph}' vào Smart Flashcards FSRS.`);
      setTimeout(() => setToast(null), 2500);
    },
  });

  const isJa = activeLanguage === "ja";
  const totalCount =
    tab === "clusters"
      ? (data?.clusters?.length ?? 0)
      : tab === "grammar"
        ? (data?.grammarTotal ?? 0)
        : (data?.kanjiTotal ?? 0);
  const totalPages = tab === "clusters" ? 1 : Math.max(1, Math.ceil(totalCount / 24));

  return (
    <div className="space-y-6">
      <div className="border-b border-border pb-5">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div className="space-y-1.5">
            <Badge variant={activeLanguage}>
              {isJa ? "Tiếng Nhật N5–N2 (Tham khảo)" : "Tiếng Trung"}
            </Badge>
            <h1 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight">
              {isJa ? "Ngữ pháp & Kanji (N5 → N2)" : "Ngữ pháp Tiếng Trung"}
            </h1>
            <p className="text-sm text-muted max-w-2xl">
              {isJa
                ? "405 mẫu ngữ pháp kèm ví dụ Furigana ruby và 979 chữ Kanji N5–N2 có thứ tự nét viết động."
                : "Tổng hợp mẫu câu ngữ pháp cốt lõi tiếng Trung."}
            </p>
          </div>

          {isJa ? (
            <div className="flex flex-wrap gap-2">
              <Button
                size="sm"
                variant={tab === "clusters" ? "default" : "outline"}
                onClick={() => {
                  setTab("clusters");
                  setPage(1);
                }}
              >
                Cụm dễ nhầm ({data?.clusters?.length ?? 16})
              </Button>
              <Button
                size="sm"
                variant={tab === "grammar" ? "default" : "outline"}
                onClick={() => {
                  setTab("grammar");
                  setPage(1);
                }}
              >
                Ngữ pháp ({data?.grammarTotal ?? 403})
              </Button>
              <Button
                size="sm"
                variant={tab === "kanji" ? "default" : "outline"}
                onClick={() => {
                  setTab("kanji");
                  setPage(1);
                }}
              >
                Kanji ({data?.kanjiTotal ?? 979})
              </Button>
            </div>
          ) : null}
        </div>
      </div>

      {/* Filters */}
      <div className="space-y-3">
        <div className="relative">
          <Search className="absolute left-3 top-3 h-4 w-4 text-muted" />
          <Input
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
            placeholder={
              tab === "grammar"
                ? "Tìm mẫu ngữ pháp (VD: 〜に際して, 〜ざるを得ない, 〜てみる)..."
                : "Tìm Kanji theo mặt chữ, âm Hán Việt, Onyomi hoặc Kunyomi..."
            }
            className="pl-9"
          />
        </div>

        {isJa ? (
          <div className="flex flex-wrap gap-1.5">
            {JA_LEVELS.map((lvl) => (
              <Button
                key={lvl.id}
                size="sm"
                variant={levelTag === lvl.id ? "default" : "outline"}
                onClick={() => setLevelTag(lvl.id)}
              >
                {lvl.label}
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
        <div className="grid gap-4 md:grid-cols-2">
          <Skeleton className="h-44" />
          <Skeleton className="h-44" />
        </div>
      ) : isError || !data ? (
        <ErrorState
          message="Không thể tải dữ liệu Ngữ pháp / Kanji."
          onRetry={() => refetch()}
        />
      ) : tab === "clusters" ? (
        (data.clusters ?? []).length === 0 ? (
          <EmptyState
            title="Không tìm thấy cụm ngữ pháp dễ nhầm"
            description="Thử từ khóa khác hoặc chuyển bộ lọc cấp độ."
          />
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {(data.clusters ?? []).map((gc) => (
              <Card key={gc.id} className="border-ja/25">
                <CardContent className="space-y-3 p-5">
                  <div className="flex items-start justify-between gap-2">
                    <p className="font-ja text-xl font-semibold text-ja">
                      {gc.pattern}
                    </p>
                    <Badge variant="ja">{gc.level_tag}</Badge>
                  </div>
                  <div className="rounded-md bg-ja-soft/60 px-2.5 py-1.5 text-xs font-medium text-ja">
                    Cách ghép: {gc.formation_vi}
                  </div>
                  <p className="text-sm font-semibold">{gc.meaning_vi}</p>
                  <p className="text-xs leading-relaxed text-muted">
                    {gc.nuance_diff_vi}
                  </p>
                  <div className="flex items-start justify-between gap-2 rounded-lg bg-surface-subtle/60 p-3 text-xs">
                    <div className="space-y-0.5">
                      <p className="font-medium">
                        <FuriganaText
                          text={gc.example_furigana}
                          fallback={gc.example_ja}
                          showFurigana={showFurigana}
                        />
                      </p>
                      <p className="text-muted">{gc.example_vi}</p>
                    </div>
                    <Button
                      size="icon"
                      variant="ghost"
                      className="h-7 w-7 shrink-0"
                      onClick={() => speakText(gc.example_ja, "ja")}
                      aria-label="Nghe ví dụ"
                    >
                      <Volume2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )
      ) : tab === "grammar" ? (
        data.grammar.length === 0 ? (
          <EmptyState
            title="Không tìm thấy mẫu ngữ pháp phù hợp"
            description="Thử từ khóa khác hoặc chuyển bộ lọc cấp độ."
          />
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {data.grammar.map((g) => (
              <Card key={g.id}>
                <CardContent className="space-y-3 p-5">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p
                        className={cn(
                          "text-xl font-semibold",
                          isJa ? "font-ja text-ja" : "font-zh text-zh"
                        )}
                      >
                        {g.pattern}
                      </p>
                      {g.reading ? (
                        <p className="text-xs text-muted">
                          {g.reading} {g.romaji ? `(${g.romaji})` : ""}
                        </p>
                      ) : null}
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      {g.register_tag ? (
                        <Badge variant="primary" className="text-[10px]">
                          {g.register_tag}
                        </Badge>
                      ) : null}
                      <Badge variant="outline">{g.level_tag}</Badge>
                    </div>
                  </div>

                  {g.formation ? (
                    <div className="rounded-md bg-ja-soft/60 px-2.5 py-1.5 text-xs font-medium text-ja">
                      Cấu trúc ghép: {g.formation}
                    </div>
                  ) : null}

                  <p className="text-sm font-medium">{g.title_vi}</p>
                  <p className="text-xs leading-relaxed text-muted">
                    {g.nuance_vi || g.explanation_vi}
                  </p>
                  {g.contrast_vi ? (
                    <div className="rounded-md bg-warning-soft/40 px-2.5 py-1.5 text-[11px] text-foreground">
                      🔍 Phân biệt: {g.contrast_vi}
                    </div>
                  ) : null}

                  {g.examples.length > 0 ? (
                    <div className="space-y-2 border-t border-border pt-3">
                      {g.examples.slice(0, 2).map((ex, i) => (
                        <div
                          key={i}
                          className="flex items-start justify-between gap-2 rounded-lg bg-surface-subtle/60 p-2.5 text-xs"
                        >
                          <div className="space-y-0.5">
                            <p className="font-medium">
                              {isJa ? (
                                <FuriganaText
                                  text={ex.reading}
                                  fallback={ex.native}
                                  showFurigana={showFurigana}
                                />
                              ) : (
                                <span className="font-zh">{ex.native}</span>
                              )}
                            </p>
                            <p className="text-muted">{ex.vi}</p>
                          </div>
                          <Button
                            size="icon"
                            variant="ghost"
                            className="h-7 w-7 shrink-0"
                            onClick={() => speakText(ex.native, activeLanguage)}
                            aria-label="Nghe ví dụ"
                          >
                            <Volume2 className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      ))}
                    </div>
                  ) : null}
                </CardContent>
              </Card>
            ))}
          </div>
        )
      ) : data.kanji.length === 0 ? (
        <EmptyState
          title="Không tìm thấy chữ Kanji phù hợp"
          description="Thử tìm theo Hán Việt (VD: sơn, thủy, học) hoặc đổi cấp độ."
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 md:grid-cols-3">
          {data.kanji.map((k) => (
            <Card key={k.glyph} className="hover:border-ja/40 transition-colors">
              <CardContent className="space-y-3 p-5">
                <div className="flex items-start justify-between">
                  <button
                    type="button"
                    onClick={() => setSelectedKanji(k)}
                    className="flex items-baseline gap-3 text-left cursor-pointer group"
                  >
                    <span className="font-ja text-4xl font-medium group-hover:text-ja">
                      {k.glyph}
                    </span>
                    <div>
                      <p className="text-sm font-semibold uppercase text-primary">
                        {k.han_viet || "—"}
                      </p>
                      <p className="text-xs text-muted">
                        {k.stroke_count ? `${k.stroke_count} nét` : ""}
                      </p>
                    </div>
                  </button>
                  <Badge variant="ja">{k.level}</Badge>
                </div>

                <div className="space-y-1 text-xs">
                  <p>
                    <span className="text-muted">Onyomi:</span>{" "}
                    <span className="font-ja">{k.onyomi || "—"}</span>
                  </p>
                  <p>
                    <span className="text-muted">Kunyomi:</span>{" "}
                    <span className="font-ja">{k.kunyomi || "—"}</span>
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => setSelectedKanji(k)}
                  >
                    <PenTool className="h-3.5 w-3.5" />
                    Nét viết
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => addKanjiFlashcardMutation.mutate(k)}
                  >
                    <Layers className="h-3.5 w-3.5" />
                    Flashcard
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {totalPages > 1 ? (
        <div className="flex items-center justify-between border-t border-border pt-4">
          <span className="text-xs text-muted">
            Trang {page} / {totalPages} ({totalCount.toLocaleString("vi-VN")} mục)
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
              disabled={page >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            >
              Sau
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      ) : null}

      {/* Kanji Stroke Order Modal */}
      {selectedKanji ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-[2px]"
          onClick={() => setSelectedKanji(null)}
        >
          <div
            className="w-full max-w-lg rounded-2xl border border-border bg-surface p-6 shadow-xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between">
              <div className="flex items-baseline gap-3">
                <span className="font-ja text-5xl font-medium">
                  {selectedKanji.glyph}
                </span>
                <div>
                  <Badge variant="ja">{selectedKanji.level}</Badge>
                  <p className="mt-1 text-base font-semibold uppercase text-primary">
                    Hán Việt: {selectedKanji.han_viet || "—"}
                  </p>
                  <p className="text-xs text-muted">
                    On: {selectedKanji.onyomi || "—"} · Kun:{" "}
                    {selectedKanji.kunyomi || "—"}
                  </p>
                </div>
              </div>
              <Button
                size="icon"
                variant="ghost"
                onClick={() => setSelectedKanji(null)}
                aria-label="Đóng"
              >
                <X className="h-5 w-5" />
              </Button>
            </div>

            <StrokeOrderViewer
              glyph={selectedKanji.glyph}
              languageCode="ja"
              showPracticeCanvas
            />
          </div>
        </div>
      ) : null}
    </div>
  );
}
