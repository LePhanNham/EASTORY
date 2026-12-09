"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  CheckCircle2,
  MapPin,
  RotateCcw,
  Sparkles,
  Stamp,
  Volume2,
} from "lucide-react";
import { useState } from "react";
import { FuriganaText } from "@/components/learning/furigana-text";
import { TonePinyinText } from "@/components/learning/tone-pinyin-text";
import { HankoStamp } from "@/components/signature/hanko-stamp";
import {
  type MoodState,
  VnSceneBackdrop,
} from "@/components/signature/vn-stage";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState, ErrorState, Skeleton } from "@/components/ui/state-blocks";
import { playFeedbackTone, speakText } from "@/engines/audio/speech";
import type { HankoSealItem } from "@/lib/signature/passport-service";
import { cn } from "@/lib/utils";
import { useAppStore } from "@/stores/app-store";

interface DialogueChoice {
  id: string;
  choice_text_native: string;
  choice_text_reading: string | null;
  choice_text_vi: string;
  next_node_id: string;
  is_optimal: boolean;
  feedback_vi: string;
}

interface DialogueNode {
  id: string;
  speaker_name: string;
  speaker_role: string;
  text_native: string;
  text_reading: string | null;
  text_vi: string;
  is_ending: boolean;
  next_node_id: string | null;
  choices: DialogueChoice[];
}

interface StoryChapter {
  id: string;
  chapter_number: number;
  title: string;
  setting_location: string;
  mission_objective: string;
  xp_reward: number;
  completed: boolean;
  nodes: DialogueNode[];
}

interface StoryItem {
  id: string;
  language_code: "ja" | "zh";
  title: string;
  synopsis: string;
  chapters: StoryChapter[];
}

export default function StoryModePage() {
  const queryClient = useQueryClient();
  const { activeLanguage, showFurigana, showPinyin, soundEffects } = useAppStore();
  const [activeChapterId, setActiveChapterId] = useState<string | null>(null);
  const [currentNodeId, setCurrentNodeId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{
    text: string;
    optimal: boolean;
  } | null>(null);
  const [earnedXp, setEarnedXp] = useState<number | null>(null);
  const [unlockedSeal, setUnlockedSeal] = useState<HankoSealItem | null>(null);

  // Live RPG Encounter States
  const [affinity, setAffinity] = useState(55);
  const [keigoAccuracy, setKeigoAccuracy] = useState(100);
  const [combo, setCombo] = useState(0);
  const [bestCombo, setBestCombo] = useState(0);
  const [mood, setMood] = useState<MoodState>("neutral");
  const [choicesTaken, setChoicesTaken] = useState(0);

  const { data, isLoading, isError, refetch } = useQuery<{
    stories: StoryItem[];
  }>({
    queryKey: ["stories", activeLanguage],
    queryFn: async () => {
      const res = await fetch(`/api/stories?language=${activeLanguage}`);
      if (!res.ok) throw new Error("Không thể tải Story Mode");
      return res.json();
    },
  });

  const completeMutation = useMutation({
    mutationFn: async (chapterId: string) => {
      const res = await fetch("/api/stories/complete", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          chapterId,
          reputationDelta: Math.max(8, Math.round((affinity - 40) / 3)),
          toneDelta: keigoAccuracy >= 80 ? 12 : 6,
          culturalDelta: 12,
          combo: bestCombo,
        }),
      });
      if (!res.ok) throw new Error("Không thể lưu tiến độ chương");
      return res.json();
    },
    onSuccess: (res) => {
      playFeedbackTone("complete", soundEffects);
      setEarnedXp(res.xpEarned ?? 50);
      setUnlockedSeal(res.newlyUnlockedSeal ?? null);
      queryClient.invalidateQueries({ queryKey: ["stories", activeLanguage] });
      queryClient.invalidateQueries({ queryKey: ["passport", activeLanguage] });
    },
  });

  if (isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-28 w-full" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  if (isError || !data) {
    return (
      <ErrorState
        message="Không thể tải dữ liệu Story Mode."
        onRetry={() => refetch()}
      />
    );
  }

  const story = data.stories[0];
  if (!story) {
    return (
      <EmptyState
        title="Chưa có câu chuyện cho ngôn ngữ này"
        description="Vui lòng kết nối PostgreSQL hoặc chạy seed để trải nghiệm Story Mode."
      />
    );
  }

  const allChapters = data.stories.flatMap((s) => s.chapters);
  const activeChapter = allChapters.find((c) => c.id === activeChapterId);
  const currentNode =
    activeChapter?.nodes.find((n) => n.id === currentNodeId) ??
    activeChapter?.nodes[0];

  const isJa = activeLanguage === "ja";

  const resetChapterSession = (chapter: StoryChapter) => {
    setActiveChapterId(chapter.id);
    setCurrentNodeId(chapter.nodes[0]?.id ?? null);
    setFeedback(null);
    setEarnedXp(null);
    setUnlockedSeal(null);
    setAffinity(55);
    setKeigoAccuracy(100);
    setCombo(0);
    setBestCombo(0);
    setMood("neutral");
    setChoicesTaken(0);
  };

  if (activeChapter && currentNode) {
    return (
      <div className="mx-auto max-w-4xl space-y-4">
        {/* Top Navigation Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              setActiveChapterId(null);
              setCurrentNodeId(null);
              setFeedback(null);
              setEarnedXp(null);
              setUnlockedSeal(null);
            }}
          >
            ← Danh sách chương
          </Button>

          <Badge variant={activeLanguage}>
            <MapPin className="h-3 w-3" />
            {activeChapter.setting_location}
          </Badge>
        </div>

        {/* Visual Novel RPG Card */}
        <Card className="overflow-hidden border-2 border-primary/20 shadow-md">
          {/* Illustrated Backdrop & Dual Character Portraits */}
          <VnSceneBackdrop
            location={activeChapter.setting_location}
            languageCode={activeLanguage}
            speakerName={currentNode.speaker_name}
            speakerRole={currentNode.speaker_role}
            mood={mood}
          />

          <div className="flex flex-wrap items-center justify-between gap-2 border-y border-border bg-surface-subtle/60 px-5 py-2.5 text-xs">
            <div>
              <span className="font-semibold text-foreground">{activeChapter.title}</span>
              <span className="text-muted"> · Mục tiêu: {activeChapter.mission_objective}</span>
            </div>
            <Badge variant={activeLanguage}>
              <MapPin className="h-3 w-3" />
              {activeChapter.setting_location}
            </Badge>
          </div>

          <CardContent className="space-y-5 p-6">
            {/* VN Dialogue Box */}
            <div className="rounded-2xl border-2 border-border bg-surface p-5 shadow-xs space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Badge
                    variant={
                      currentNode.speaker_role === "player" ? "primary" : "default"
                    }
                  >
                    {currentNode.speaker_name}
                  </Badge>
                  <span className="text-[11px] text-muted">
                    {currentNode.speaker_role === "player"
                      ? "Nhân vật của bạn"
                      : "Nhân vật bản xứ"}
                  </span>
                </div>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() =>
                    speakText(
                      currentNode.text_native.replace(/\{([^|{}]+)\|[^{}]+\}/g, "$1"),
                      activeLanguage
                    )
                  }
                >
                  <Volume2 className="h-4 w-4 text-primary" />
                  Nghe thoại
                </Button>
              </div>

              <p className="text-2xl font-medium leading-relaxed">
                {isJa ? (
                  <FuriganaText
                    text={currentNode.text_native}
                    showFurigana={showFurigana}
                  />
                ) : (
                  <span className="font-zh">{currentNode.text_native}</span>
                )}
              </p>

              {(isJa ? showFurigana : showPinyin) && currentNode.text_reading ? (
                <p className="text-xs text-muted">
                  {isJa ? (
                    currentNode.text_reading
                  ) : (
                    <TonePinyinText pinyin={currentNode.text_reading} />
                  )}
                </p>
              ) : null}

              <p className="border-t border-border pt-2.5 text-sm text-foreground">
                “{currentNode.text_vi}”
              </p>
            </div>

            {feedback ? (
              <div
                className={cn(
                  "rounded-xl border p-3.5 text-xs flex items-start gap-2.5",
                  feedback.optimal
                    ? "border-success/40 bg-success-soft/60 text-foreground"
                    : "border-warning/40 bg-warning-soft/60 text-foreground"
                )}
              >
                <Sparkles
                  className={cn(
                    "h-4 w-4 shrink-0 mt-0.5",
                    feedback.optimal ? "text-success" : "text-warning"
                  )}
                />
                <div className="space-y-0.5">
                  <p className="font-semibold">
                    {feedback.optimal
                      ? "Phản hồi tự nhiên · Đúng ngữ khí!"
                      : "Lưu ý sắc thái giao tiếp"}
                  </p>
                  <p>{feedback.text}</p>
                </div>
              </div>
            ) : null}

            {/* Branching Tactical Dialogue Choices */}
            {currentNode.choices.length > 0 ? (
              <div className="space-y-2.5">
                <p className="text-xs font-medium uppercase tracking-wider text-muted">
                  Chọn câu trả lời của bạn:
                </p>
                {currentNode.choices.map((ch, cIdx) => (
                  <button
                    key={ch.id}
                    type="button"
                    onClick={() => {
                      playFeedbackTone(
                        ch.is_optimal ? "correct" : "wrong",
                        soundEffects
                      );
                      setFeedback({
                        text: ch.feedback_vi,
                        optimal: ch.is_optimal,
                      });
                      const nextTaken = choicesTaken + 1;
                      setChoicesTaken(nextTaken);

                      if (ch.is_optimal) {
                        const nextCombo = combo + 1;
                        setCombo(nextCombo);
                        setBestCombo((b) => Math.max(b, nextCombo));
                        setAffinity((a) => Math.min(100, a + 15));
                        setMood("happy");
                      } else {
                        setCombo(0);
                        setAffinity((a) => Math.max(10, a - 8));
                        setKeigoAccuracy((k) =>
                          Math.max(40, Math.round((k * (nextTaken - 1) + 50) / nextTaken))
                        );
                        setMood("concerned");
                      }

                      setCurrentNodeId(ch.next_node_id);
                    }}
                    className="w-full rounded-xl border border-border bg-surface p-4 text-left transition-all hover:border-primary/60 hover:bg-primary-soft/20 cursor-pointer space-y-1.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <p
                        className={cn(
                          "text-base font-medium",
                          isJa ? "font-ja" : "font-zh"
                        )}
                      >
                        <span className="mr-2 inline-flex h-5 w-5 items-center justify-center rounded border border-border text-[11px] font-sans text-muted">
                          {cIdx + 1}
                        </span>
                        {ch.choice_text_native}
                      </p>
                    </div>
                    {ch.choice_text_reading ? (
                      <p className="pl-7 text-xs text-muted">
                        {isJa ? (
                          ch.choice_text_reading
                        ) : (
                          <TonePinyinText pinyin={ch.choice_text_reading} />
                        )}
                      </p>
                    ) : null}
                    <p className="pl-7 text-sm text-muted">{ch.choice_text_vi}</p>
                  </button>
                ))}
              </div>
            ) : currentNode.next_node_id ? (
              <div className="flex justify-end">
                <Button
                  size="lg"
                  onClick={() => {
                    setFeedback(null);
                    setMood("neutral");
                    setCurrentNodeId(currentNode.next_node_id);
                  }}
                >
                  Tiếp tục câu chuyện →
                </Button>
              </div>
            ) : (
              <div className="rounded-2xl border-2 border-success/40 bg-success-soft/40 p-6 text-center space-y-4">
                {unlockedSeal ? (
                  <div className="flex flex-col items-center space-y-2">
                    <p className="text-xs font-semibold uppercase tracking-wider text-primary flex items-center gap-1.5">
                      <Stamp className="h-4 w-4" />
                      Đóng dấu Ấn triện Hanko mới vào Hộ chiếu!
                    </p>
                    <HankoStamp
                      kanji={unlockedSeal.kanji_seal}
                      title={unlockedSeal.title_vi}
                      district={unlockedSeal.district_name}
                      inkColor={unlockedSeal.ink_color}
                      unlocked
                      animateStamp
                      size="lg"
                    />
                    <p className="max-w-md text-xs text-muted">
                      {unlockedSeal.lore_vi}
                    </p>
                  </div>
                ) : (
                  <Sparkles className="mx-auto h-8 w-8 text-success" />
                )}

                <div className="space-y-1">
                  <p className="text-lg font-semibold">
                    Hoàn thành {activeChapter.title}!
                  </p>
                  <p className="text-xs text-muted">
                    Tình huống đã hoàn tất · Dữ liệu tiến độ được lưu vào PostgreSQL.
                  </p>
                </div>

                {earnedXp !== null ? (
                  <p className="text-sm text-primary font-semibold">
                    +{earnedXp} XP & điểm Uy tín đã lưu vào PostgreSQL!
                  </p>
                ) : (
                  <Button
                    size="lg"
                    onClick={() => completeMutation.mutate(activeChapter.id)}
                    disabled={completeMutation.isPending}
                  >
                    <Stamp className="h-4 w-4" />
                    Nhận +{activeChapter.xp_reward} XP & Đóng dấu Hanko
                  </Button>
                )}

                <div className="flex justify-center gap-2 pt-1">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => resetChapterSession(activeChapter)}
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    Chơi lại chương
                  </Button>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="border-y-2 border-foreground bg-surface p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-2">
          <Badge variant={activeLanguage}>
            STORY MODE · HỘI THOẠI TÌNH HUỐNG
          </Badge>
          <h1 className="font-display text-3xl font-semibold tracking-tight">
            {story.title}
          </h1>
          <p className="text-sm text-muted max-w-2xl">{story.synopsis}</p>
        </div>
        <div className="border border-border bg-background px-4 py-3 text-xs space-y-1 shrink-0">
          <p className="font-mono-tech text-[10px] uppercase tracking-wider text-foreground flex items-center gap-1.5">
            <Stamp className="h-3.5 w-3.5 text-primary" />
            PHẦN THƯỞNG ẤN TRIỆN HANKO
          </p>
          <p className="text-muted">
            Chọn đúng ngữ khí để giữ Thiện cảm cao & mở dấu triện đỏ.
          </p>
        </div>
      </div>

      <div className="grid gap-5 md:grid-cols-2">
        {allChapters.map((chap, cIdx) => (
          <Card
            key={chap.id}
            className="overflow-hidden hover:border-foreground/50 transition-colors flex flex-col justify-between"
          >
            <div>
              <div className="relative bg-foreground text-surface px-5 py-4 flex flex-col justify-between gap-3 border-b border-border overflow-hidden">
                <span
                  aria-hidden="true"
                  className="pointer-events-none select-none absolute -right-2 -bottom-4 font-mincho text-7xl text-white/10"
                >
                  {isJa ? "章" : "回"}
                </span>
                <div className="relative flex items-center justify-between gap-2">
                  <span className="font-mono-tech text-[10px] uppercase tracking-widest opacity-80 flex items-center gap-1.5">
                    <MapPin className="h-3 w-3 text-primary" />
                    {chap.setting_location}
                  </span>
                  {chap.completed ? (
                    <Badge variant="success">
                      <CheckCircle2 className="h-3 w-3" />
                      Đã đóng dấu
                    </Badge>
                  ) : (
                    <Badge variant="primary">+{chap.xp_reward} XP · 印</Badge>
                  )}
                </div>
                <div className="relative flex items-baseline gap-2">
                  <span className="font-mono-tech text-xs text-primary">
                    {String(cIdx + 1).padStart(2, "0")}.
                  </span>
                  <p className="font-display text-xl font-semibold line-clamp-1">
                    {chap.title}
                  </p>
                </div>
              </div>
              <CardHeader className="pb-2 pt-4">
                <CardTitle className="font-mono-tech text-[10px] uppercase tracking-widest text-muted font-normal">
                  MỤC TIÊU NHẬP VAI
                </CardTitle>
              </CardHeader>
            </div>

            <CardContent className="space-y-4">
              <p className="text-sm text-foreground">{chap.mission_objective}</p>
              <Button
                className="w-full"
                variant={chap.completed ? "outline" : "default"}
                onClick={() => resetChapterSession(chap)}
              >
                {chap.completed ? "Chơi lại chương" : "Vào tình huống ngay"}
              </Button>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
