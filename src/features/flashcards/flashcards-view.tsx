"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Download,
  Flag,
  Layers,
  Plus,
  RotateCw,
  Upload,
  Volume2,
} from "lucide-react";
import { useMemo, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input, Textarea } from "@/components/ui/input";
import { EmptyState, ErrorState, Skeleton } from "@/components/ui/state-blocks";
import { speakText } from "@/engines/audio/speech";
import { previewFlashcardIntervals } from "@/engines/fsrs/scheduler";
import type { FlashcardListPayload } from "@/lib/repositories/types";
import { cn } from "@/lib/utils";
import { useAppStore } from "@/stores/app-store";
import type { FsrsRating } from "@/types/domain";

export function FlashcardsView({
  initialData,
  initialLanguage,
}: {
  initialData: FlashcardListPayload;
  initialLanguage: "ja" | "zh";
}) {
  const queryClient = useQueryClient();
  const activeLanguage = useAppStore((s) => s.activeLanguage);
  const [dueOnly, setDueOnly] = useState(true);
  const [deckType, setDeckType] = useState("all");
  const [flipped, setFlipped] = useState(false);
  const [showCreate, setShowCreate] = useState(false);
  const [showImport, setShowImport] = useState(false);

  // Create card state
  const [frontText, setFrontText] = useState("");
  const [frontReading, setFrontReading] = useState("");
  const [backMeaning, setBackMeaning] = useState("");
  const [exampleText, setExampleText] = useState("");

  // Import state
  const [importText, setImportText] = useState(
    "先生,せんせい,Giáo viên\n図書館,としょかん,Thư viện"
  );
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const { data, isLoading, isError, refetch } = useQuery<FlashcardListPayload>({
    queryKey: ["flashcards", activeLanguage, dueOnly, deckType],
    queryFn: async () => {
      const params = new URLSearchParams({
        language: activeLanguage,
        dueOnly: String(dueOnly),
        deckType,
      });
      const res = await fetch(`/api/flashcards?${params.toString()}`);
      if (!res.ok) throw new Error("Không thể tải flashcards");
      return res.json();
    },
    initialData:
      activeLanguage === initialLanguage && dueOnly && deckType === "all"
        ? initialData
        : undefined,
  });

  const reviewMutation = useMutation({
    mutationFn: async ({
      cardId,
      rating,
    }: {
      cardId: string;
      rating: FsrsRating;
    }) => {
      const res = await fetch(`/api/flashcards/${cardId}/review`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rating }),
      });
      if (!res.ok) throw new Error("Không thể lưu đánh giá");
      return res.json();
    },
    onSuccess: () => {
      setFlipped(false);
      queryClient.invalidateQueries({ queryKey: ["flashcards"] });
    },
  });

  const createMutation = useMutation({
    mutationFn: async () => {
      const res = await fetch("/api/flashcards", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          language_code: activeLanguage,
          front_text: frontText,
          front_reading: frontReading || null,
          back_meaning: backMeaning,
          example_text: exampleText || null,
          deck_type: "personal",
          deck_name: "Cá nhân",
        }),
      });
      const body = await res.json();
      if (!res.ok) throw new Error(body.error?.message ?? "Lỗi tạo thẻ");
      return body;
    },
    onSuccess: () => {
      setFrontText("");
      setFrontReading("");
      setBackMeaning("");
      setExampleText("");
      setShowCreate(false);
      setStatusMessage("Đã tạo thẻ flashcard mới.");
      queryClient.invalidateQueries({ queryKey: ["flashcards"] });
    },
  });

  const importMutation = useMutation({
    mutationFn: async () => {
      const lines = importText
        .split(/\r?\n/)
        .map((l) => l.trim())
        .filter(Boolean);
      const items = lines.map((line) => {
        const [front, reading, meaning, example] = line.split(",");
        return {
          front_text: (front ?? "").trim(),
          front_reading: reading?.trim() || null,
          back_meaning: (meaning ?? "").trim(),
          example_text: example?.trim() || null,
        };
      });

      const res = await fetch("/api/flashcards", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          language_code: activeLanguage,
          deck_name: "Bộ Import",
          items,
        }),
      });
      const body = await res.json();
      if (!res.ok) throw new Error(body.error?.message ?? "Lỗi import");
      return body;
    },
    onSuccess: (res) => {
      setShowImport(false);
      setStatusMessage(`Đã import ${res.importedCount} thẻ vào FSRS.`);
      queryClient.invalidateQueries({ queryKey: ["flashcards"] });
    },
  });

  const activeCard = data?.cards[0];
  const intervalPreview = useMemo(() => {
    if (!activeCard) return null;
    return previewFlashcardIntervals(activeCard);
  }, [activeCard]);

  const isJa = activeLanguage === "ja";

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <Badge variant={activeLanguage}>
            FSRS Spaced Repetition · {isJa ? "Tiếng Nhật" : "Tiếng Trung"}
          </Badge>
          <h1 className="mt-2 text-2xl font-semibold tracking-tight">
            Smart Flashcards
          </h1>
          <p className="text-sm text-muted">
            Hệ thống tính lịch ôn tập tối ưu dựa trên thuật toán FSRS. Từ sai
            trong bài học được tự động thêm vào đây.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              setShowCreate((v) => !v);
              setShowImport(false);
            }}
          >
            <Plus className="h-4 w-4" />
            Tạo thẻ
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              setShowImport((v) => !v);
              setShowCreate(false);
            }}
          >
            <Upload className="h-4 w-4" />
            Import CSV
          </Button>
          <a href={`/api/flashcards/export?language=${activeLanguage}&format=csv`}>
            <Button variant="outline" size="sm">
              <Download className="h-4 w-4" />
              Export CSV
            </Button>
          </a>
        </div>
      </div>

      {/* Retention Stats */}
      {data ? (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <Card>
            <CardContent className="p-4">
              <p className="text-xs text-muted">Tổng thẻ</p>
              <p className="mt-1 text-xl font-semibold">{data.stats.total}</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <p className="text-xs text-muted">Cần ôn ngay</p>
              <p className="mt-1 text-xl font-semibold text-primary">
                {data.stats.dueNow}
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <p className="text-xs text-muted">Lượt đã ôn</p>
              <p className="mt-1 text-xl font-semibold">
                {data.stats.totalReviews}
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <p className="text-xs text-muted">Tỷ lệ ghi nhớ</p>
              <p className="mt-1 text-xl font-semibold text-success">
                {data.stats.retentionRate}%
              </p>
            </CardContent>
          </Card>
        </div>
      ) : null}

      {statusMessage ? (
        <div className="rounded-lg border border-success/40 bg-success-soft px-4 py-2 text-xs font-medium text-success">
          {statusMessage}
        </div>
      ) : null}

      {/* Create Card Drawer */}
      {showCreate ? (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Thêm thẻ Flashcard mới</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-3 sm:grid-cols-2">
            <Input
              placeholder="Mặt trước (VD: 水 hoặc 你好)"
              value={frontText}
              onChange={(e) => setFrontText(e.target.value)}
            />
            <Input
              placeholder="Phiên âm (Kana / Pinyin)"
              value={frontReading}
              onChange={(e) => setFrontReading(e.target.value)}
            />
            <Input
              placeholder="Nghĩa tiếng Việt"
              value={backMeaning}
              onChange={(e) => setBackMeaning(e.target.value)}
            />
            <Input
              placeholder="Ví dụ (tùy chọn)"
              value={exampleText}
              onChange={(e) => setExampleText(e.target.value)}
            />
            <div className="sm:col-span-2 flex justify-end gap-2">
              <Button variant="ghost" onClick={() => setShowCreate(false)}>
                Hủy
              </Button>
              <Button
                disabled={!frontText || !backMeaning || createMutation.isPending}
                onClick={() => createMutation.mutate()}
              >
                Lưu thẻ
              </Button>
            </div>
          </CardContent>
        </Card>
      ) : null}

      {/* Import Drawer */}
      {showImport ? (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">
              Import hàng loạt (Định dạng: từ,phiên_âm,nghĩa_tiếng_Việt)
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <Textarea
              value={importText}
              onChange={(e) => setImportText(e.target.value)}
            />
            <div className="flex justify-end gap-2">
              <Button variant="ghost" onClick={() => setShowImport(false)}>
                Hủy
              </Button>
              <Button
                disabled={importMutation.isPending}
                onClick={() => importMutation.mutate()}
              >
                Import vào hàng đợi
              </Button>
            </div>
          </CardContent>
        </Card>
      ) : null}

      {/* Filter Bar */}
      <div className="flex flex-wrap items-center gap-2">
        <Button
          size="sm"
          variant={dueOnly ? "default" : "outline"}
          onClick={() => setDueOnly(true)}
        >
          Thẻ đến hạn ôn
        </Button>
        <Button
          size="sm"
          variant={!dueOnly ? "default" : "outline"}
          onClick={() => setDueOnly(false)}
        >
          Tất cả thẻ
        </Button>
        <select
          value={deckType}
          onChange={(e) => setDeckType(e.target.value)}
          className="h-8 rounded-lg border border-border bg-surface px-2.5 text-xs"
          aria-label="Lọc theo bộ thẻ"
        >
          <option value="all">Tất cả bộ thẻ</option>
          <option value="mistakes">Từ hay sai</option>
          <option value="lesson">Theo bài học</option>
          <option value="personal">Cá nhân</option>
        </select>
      </div>

      {/* Review Stage */}
      {isLoading && !data ? (
        <Skeleton className="h-72 w-full" />
      ) : isError || !data ? (
        <ErrorState
          message="Không thể tải hàng đợi Flashcard."
          onRetry={() => refetch()}
        />
      ) : !activeCard ? (
        <EmptyState
          icon={<Layers className="h-5 w-5" />}
          title="Không còn thẻ nào đến hạn ôn!"
          description="Tuyệt vời! Bạn đã hoàn thành các thẻ đến hạn cho ngôn ngữ này. Bạn có thể tạo thẻ mới hoặc xem tất cả thẻ."
          action={
            dueOnly ? (
              <Button variant="outline" onClick={() => setDueOnly(false)}>
                Xem tất cả thẻ
              </Button>
            ) : undefined
          }
        />
      ) : (
        <Card className="mx-auto max-w-xl">
          <CardContent className="space-y-6 p-8">
            <div className="flex items-center justify-between text-xs text-muted">
              <Badge variant="outline">{activeCard.deck_name}</Badge>
              <div className="flex items-center gap-2">
                <span>Còn {data.cards.length} thẻ</span>
                <Button
                  size="icon"
                  variant="ghost"
                  onClick={() =>
                    speakText(activeCard.front_text, activeLanguage)
                  }
                  aria-label="Phát âm thẻ"
                >
                  <Volume2 className="h-4 w-4" />
                </Button>
              </div>
            </div>

            <div
              onClick={() => setFlipped((f) => !f)}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === " " || e.key === "Enter") {
                  e.preventDefault();
                  setFlipped((f) => !f);
                }
              }}
              className="min-h-48 flex flex-col items-center justify-center rounded-xl border border-border bg-surface-subtle/50 p-6 text-center cursor-pointer select-none"
            >
              <p
                className={cn(
                  "text-4xl font-medium",
                  isJa ? "font-ja" : "font-zh"
                )}
              >
                {activeCard.front_text}
              </p>
              {activeCard.front_reading &&
              activeCard.front_reading !== activeCard.front_text ? (
                <p className="mt-2 text-sm text-muted">
                  {activeCard.front_reading}
                </p>
              ) : null}

              {flipped ? (
                <div className="mt-5 w-full border-t border-border pt-4 space-y-1.5">
                  <p className="text-xl font-semibold text-primary">
                    {activeCard.back_meaning}
                  </p>
                  {activeCard.example_text ? (
                    <p className="text-xs text-muted">
                      VD: {activeCard.example_text}
                    </p>
                  ) : null}
                </div>
              ) : (
                <p className="mt-6 inline-flex items-center gap-1.5 text-xs text-muted">
                  <RotateCw className="h-3.5 w-3.5" />
                  Nhấn vào thẻ để xem nghĩa
                </p>
              )}
            </div>

            {flipped && intervalPreview ? (
              <div className="grid grid-cols-4 gap-2">
                {(
                  [
                    { rating: 1 as FsrsRating, label: "Again", sub: "Quên", cls: "border-danger/40 text-danger" },
                    { rating: 2 as FsrsRating, label: "Hard", sub: "Khó", cls: "border-warning/40 text-warning" },
                    { rating: 3 as FsrsRating, label: "Good", sub: "Tốt", cls: "border-success/40 text-success" },
                    { rating: 4 as FsrsRating, label: "Easy", sub: "Dễ", cls: "border-primary/40 text-primary" },
                  ] as const
                ).map((btn) => (
                  <button
                    key={btn.rating}
                    type="button"
                    disabled={reviewMutation.isPending}
                    onClick={() =>
                      reviewMutation.mutate({
                        cardId: activeCard.id,
                        rating: btn.rating,
                      })
                    }
                    className={cn(
                      "rounded-lg border bg-surface px-2 py-2.5 text-center transition-colors hover:bg-surface-subtle cursor-pointer",
                      btn.cls
                    )}
                  >
                    <p className="text-xs font-semibold">{btn.label}</p>
                    <p className="text-[11px] text-muted">
                      {intervalPreview[btn.rating]}
                    </p>
                  </button>
                ))}
              </div>
            ) : (
              <div className="flex items-center justify-between">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={async () => {
                    await fetch(`/api/flashcards/${activeCard.id}/difficult`, {
                      method: "POST",
                    });
                    refetch();
                  }}
                >
                  <Flag
                    className={cn(
                      "h-4 w-4",
                      activeCard.is_difficult && "fill-warning text-warning"
                    )}
                  />
                  {activeCard.is_difficult ? "Đã đánh dấu khó" : "Đánh dấu từ khó"}
                </Button>
                <Button onClick={() => setFlipped(true)}>Lật thẻ</Button>
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
