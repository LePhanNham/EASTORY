"use client";

import { useMutation, useQuery } from "@tanstack/react-query";
import {
  BookOpen,
  ExternalLink,
  Layers,
  MapPin,
  Sparkles,
  Volume2,
} from "lucide-react";
import { useState } from "react";
import {
  Bar,
  BarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { CulturalSituationItem } from "@/app/api/immersion/route";
import { TonePinyinText } from "@/components/learning/tone-pinyin-text";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState, ErrorState, Skeleton } from "@/components/ui/state-blocks";
import { speakText } from "@/engines/audio/speech";
import { getPaletteMeta } from "@/lib/theme/palettes";
import { cn } from "@/lib/utils";
import { useAppStore } from "@/stores/app-store";

interface ImmersionPayload {
  languageCode: "ja" | "zh";
  situations: CulturalSituationItem[];
  topicBreakdown: Array<{ topic: string; count: number }>;
}

export default function ImmersionLibraryPage() {
  const { activeLanguage, palette } = useAppStore();
  const [selectedTopic, setSelectedTopic] = useState<string>("all");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [savedToast, setSavedToast] = useState<string | null>(null);

  const { data, isLoading, isError, refetch } = useQuery<ImmersionPayload>({
    queryKey: ["immersion", activeLanguage],
    queryFn: async () => {
      const res = await fetch(`/api/immersion?language=${activeLanguage}`);
      if (!res.ok) throw new Error("Không thể tải thư viện tình huống");
      return res.json();
    },
  });

  const saveCardMutation = useMutation({
    mutationFn: async (item: CulturalSituationItem) => {
      const res = await fetch("/api/flashcards", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          language_code: item.language_code,
          front_text: item.key_phrase,
          front_reading: item.key_reading,
          back_meaning: item.key_meaning_vi,
          example_text: `${item.setting_vi} — ${item.grammar_note_vi}`,
          deck_type: "topic",
          deck_name: item.topic_category,
        }),
      });
      if (!res.ok) throw new Error("Không thể lưu thẻ Flashcard");
      return res.json();
    },
    onSuccess: (_res, item) => {
      setSavedToast(`Đã lưu "${item.key_phrase}" vào Smart Flashcards.`);
      setTimeout(() => setSavedToast(null), 3000);
    },
  });

  if (isLoading && !data) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-24 w-full" />
        <div className="grid gap-6 lg:grid-cols-12">
          <Skeleton className="h-80 lg:col-span-5" />
          <Skeleton className="h-80 lg:col-span-7" />
        </div>
      </div>
    );
  }

  if (isError || !data) {
    return (
      <ErrorState
        message="Không thể tải dữ liệu tình huống thực tế."
        onRetry={() => refetch()}
      />
    );
  }

  const isJa = data.languageCode === "ja";
  const accentColor = getPaletteMeta(palette).swatchAccent;
  const filtered =
    selectedTopic === "all"
      ? data.situations
      : data.situations.filter((s) => s.topic_category === selectedTopic);

  const activeItem =
    filtered.find((s) => s.id === selectedId) ?? filtered[0] ?? null;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="border-b border-border pb-5">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant={data.languageCode}>
            {isJa ? "Tiếng Nhật — NHK World Tiếng Việt" : "Tiếng Trung — AllSet Learning"}
          </Badge>
          <Badge variant="outline">
            {data.situations.length} tình huống thực tế
          </Badge>
        </div>
        <h1 className="mt-2 font-display text-2xl sm:text-3xl font-semibold tracking-tight">
          Thư viện Tình huống & Ngữ cảnh Thực tế
        </h1>
        <p className="mt-1 text-sm text-muted max-w-2xl">
          Dữ liệu tổng hợp từ {isJa ? "chương trình Cùng nhau học tiếng Nhật (NHK World)" : "AllSet Learning Chinese Grammar Wiki"} kèm giải thích ngữ pháp, mẹo văn hóa và liên kết tới bài gốc.
        </p>
      </div>

      {/* Topic Filter & Chart Row */}
      <div className="grid gap-6 lg:grid-cols-12 items-start">
        <Card className="lg:col-span-5">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm">
              Phân bố tình huống theo chủ đề
            </CardTitle>
          </CardHeader>
          <CardContent className="h-44 pt-1">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.topicBreakdown}>
                <XAxis
                  dataKey="topic"
                  stroke="currentColor"
                  className="text-muted"
                  fontSize={11}
                  tickLine={false}
                  axisLine={false}
                />
                <YAxis
                  stroke="currentColor"
                  className="text-muted"
                  fontSize={11}
                  tickLine={false}
                  axisLine={false}
                  width={22}
                  allowDecimals={false}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "var(--surface)",
                    borderColor: "var(--border)",
                    borderRadius: 8,
                    fontSize: 12,
                  }}
                />
                <Bar
                  dataKey="count"
                  name="Số tình huống"
                  fill={accentColor}
                  radius={[6, 6, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <div className="lg:col-span-7 space-y-3">
          <p className="text-xs font-medium text-muted">
            Lọc nhanh theo chủ đề
          </p>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setSelectedTopic("all")}
              className={cn(
                "rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors cursor-pointer",
                selectedTopic === "all"
                  ? "border-primary bg-primary text-white"
                  : "border-border bg-surface text-muted hover:text-foreground"
              )}
            >
              Tất cả ({data.situations.length})
            </button>
            {data.topicBreakdown.map((t) => {
              const active = selectedTopic === t.topic;
              return (
                <button
                  key={t.topic}
                  type="button"
                  onClick={() => setSelectedTopic(t.topic)}
                  className={cn(
                    "rounded-full border px-3.5 py-1.5 text-xs transition-colors cursor-pointer",
                    active
                      ? "border-primary bg-primary text-white font-medium"
                      : "border-border bg-surface text-foreground hover:border-primary/40"
                  )}
                >
                  {t.topic} ({t.count})
                </button>
              );
            })}
          </div>
          {savedToast ? (
            <div className="rounded-lg border border-success/40 bg-success-soft px-4 py-2 text-xs font-medium text-success">
              {savedToast}
            </div>
          ) : null}
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          title="Chưa có tình huống phù hợp"
          description="Thử chọn chủ đề khác để xem đầy đủ danh sách."
        />
      ) : (
        <div className="grid gap-6 lg:grid-cols-12 items-start">
          {/* Left Scroll List */}
          <div className="lg:col-span-5 rounded-xl border border-border bg-surface divide-y divide-border overflow-hidden max-h-[560px] overflow-y-auto">
            {filtered.map((item) => {
              const active = activeItem?.id === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSelectedId(item.id)}
                  className={cn(
                    "w-full p-4 text-left transition-colors cursor-pointer space-y-1",
                    active
                      ? "bg-primary-soft/50"
                      : "hover:bg-surface-subtle/60"
                  )}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-medium text-primary">
                      {isJa ? `Bài ${item.seq_number}` : item.level_tag} —{" "}
                      {item.topic_category}
                    </span>
                    <span className="text-xs text-muted truncate max-w-[150px]">
                      {item.setting_vi}
                    </span>
                  </div>
                  <p className="text-sm font-semibold text-foreground">
                    {item.title_vi}
                  </p>
                  <p
                    className={cn(
                      "text-xs text-muted truncate",
                      isJa ? "font-ja" : "font-zh"
                    )}
                  >
                    {item.key_phrase}
                  </p>
                </button>
              );
            })}
          </div>

          {/* Right Situation Spotlight Stage */}
          {activeItem ? (
            <Card className="lg:col-span-7">
              <CardHeader className="space-y-3 border-b border-border pb-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs text-muted">
                    <MapPin className="h-3.5 w-3.5 text-primary" />
                    <span>{activeItem.setting_vi}</span>
                  </div>
                  <a
                    href={activeItem.source_url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
                  >
                    Nguồn: {activeItem.source_name}
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                </div>

                <CardTitle className="font-display text-xl sm:text-2xl">
                  {activeItem.title_vi}
                </CardTitle>
              </CardHeader>

              <CardContent className="space-y-5 pt-5">
                {/* Key Sentence Box */}
                <div className="rounded-xl bg-background border border-border p-4 space-y-2">
                  <div className="flex items-start justify-between gap-3">
                    <p
                      className={cn(
                        "text-xl sm:text-2xl font-semibold text-foreground",
                        isJa ? "font-ja" : "font-zh"
                      )}
                    >
                      {activeItem.key_phrase}
                    </p>
                    <Button
                      size="icon"
                      variant="outline"
                      onClick={() =>
                        speakText(activeItem.key_phrase, activeItem.language_code)
                      }
                      aria-label="Nghe câu mẫu"
                    >
                      <Volume2 className="h-4 w-4" />
                    </Button>
                  </div>
                  <p className="text-sm text-muted">
                    {isJa ? (
                      activeItem.key_reading
                    ) : (
                      <TonePinyinText pinyin={activeItem.key_reading} />
                    )}
                  </p>
                  <p className="text-sm font-medium text-foreground">
                    {activeItem.key_meaning_vi}
                  </p>
                </div>

                {/* Grammar & Cultural Tip */}
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="rounded-xl border border-border p-4 space-y-1.5">
                    <p className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
                      <BookOpen className="h-3.5 w-3.5 text-primary" />
                      Trọng tâm ngữ pháp
                    </p>
                    <p className="text-xs text-muted leading-relaxed">
                      {activeItem.grammar_note_vi}
                    </p>
                  </div>
                  <div className="rounded-xl border border-border p-4 space-y-1.5">
                    <p className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
                      <Sparkles className="h-3.5 w-3.5 text-warning" />
                      {isJa ? "Tìm hiểu văn hóa Nhật" : "Lưu ý thanh điệu thực tế"}
                    </p>
                    <p className="text-xs text-muted leading-relaxed">
                      {activeItem.tip_vi}
                    </p>
                  </div>
                </div>

                {/* Focused Vocabulary */}
                <div className="space-y-2">
                  <p className="text-xs font-medium text-muted">
                    Từ khóa xuất hiện trong tình huống
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {activeItem.vocab_focus.map((v, i) => (
                      <button
                        key={i}
                        type="button"
                        onClick={() =>
                          speakText(v.term, activeItem.language_code)
                        }
                        className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-surface-subtle/60 px-3 py-1.5 text-xs hover:border-primary/40 cursor-pointer"
                      >
                        <Volume2 className="h-3 w-3 text-primary" />
                        <span
                          className={cn(
                            "font-semibold",
                            isJa ? "font-ja" : "font-zh"
                          )}
                        >
                          {v.term}
                        </span>
                        <span className="text-muted">
                          ({v.reading}) — {v.meaning_vi}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex justify-end border-t border-border pt-4">
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={saveCardMutation.isPending}
                    onClick={() => saveCardMutation.mutate(activeItem)}
                  >
                    <Layers className="h-3.5 w-3.5 text-primary" />
                    {saveCardMutation.isPending
                      ? "Đang lưu..."
                      : "Lưu mẫu câu vào Flashcards"}
                  </Button>
                </div>
              </CardContent>
            </Card>
          ) : null}
        </div>
      )}
    </div>
  );
}
