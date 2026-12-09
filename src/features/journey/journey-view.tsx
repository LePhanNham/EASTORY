"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  AlertTriangle,
  Award,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Compass,
  Lock,
  MapPin,
  MessageSquareQuote,
  Play,
  RotateCcw,
  Unlock,
  Volume2,
} from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { FuriganaText } from "@/components/learning/furigana-text";
import { TonePinyinText } from "@/components/learning/tone-pinyin-text";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState, ErrorState, Skeleton } from "@/components/ui/state-blocks";
import { speakText } from "@/engines/audio/speech";
import { cn } from "@/lib/utils";
import { useAppStore } from "@/stores/app-store";
import type {
  JourneyCourseTree,
  JourneyUnitNode,
  LanguageCode,
  LessonProgressStatus,
} from "@/types/domain";

const STATUS_META: Record<
  LessonProgressStatus,
  { label: string; badge: "outline" | "primary" | "warning" | "success" }
> = {
  locked: { label: "Khóa", badge: "outline" },
  available: { label: "Sẵn sàng", badge: "primary" },
  in_progress: { label: "Đang học", badge: "warning" },
  completed: { label: "Hoàn thành", badge: "success" },
  mastered: { label: "Thành thạo", badge: "success" },
};

function stripFuriganaMarkup(text: string): string {
  return text.replace(/\{([^|{}]+)\|[^{}]+\}/g, "$1");
}

function UnitStoryColumn({
  unit,
  unitIndex,
  unitDone,
  languageCode,
  showFurigana,
}: {
  unit: JourneyUnitNode;
  unitIndex: number;
  unitDone: number;
  languageCode: LanguageCode;
  showFurigana: boolean;
}) {
  const meta = unit.episode_meta;
  const [tab, setTab] = useState<"dialogue" | "culture" | "trap">("dialogue");
  const [playingIdx, setPlayingIdx] = useState<number | null>(null);
  const isJa = languageCode === "ja";

  const playDialogueSequence = async () => {
    if (!meta) return;
    for (let i = 0; i < meta.scene_dialogue.length; i++) {
      setPlayingIdx(i);
      speakText(stripFuriganaMarkup(meta.scene_dialogue[i].native), languageCode);
      await new Promise((r) => setTimeout(r, 2300));
    }
    setPlayingIdx(null);
  };

  return (
    <div className="space-y-4">
      <div className="space-y-1">
        <div className="flex items-center justify-between font-mono-tech text-[11px] uppercase tracking-widest text-muted">
          <span>
            CHẶNG {String(unitIndex + 1).padStart(2, "0")} · ~{unit.estimated_minutes}P
          </span>
          <span className="text-foreground font-semibold">
            {unitDone}/{unit.lessons.length} bài
          </span>
        </div>
        <h2 className="font-display text-xl sm:text-2xl font-semibold text-foreground">
          {unit.title}
        </h2>
        <p className="text-xs text-muted leading-relaxed">{unit.description}</p>
      </div>

      {meta ? (
        <div className="border border-border bg-surface rounded-[2px] overflow-hidden">
          <div className="border-b border-border bg-background/60 px-4 py-2.5 flex items-center justify-between gap-2">
            <span className="font-mono-tech text-[10px] uppercase tracking-wider text-primary flex items-center gap-1.5 truncate">
              <MapPin className="h-3 w-3 shrink-0" />
              Tập {meta.episode_number} · {meta.location}
            </span>
            {tab === "dialogue" ? (
              <button
                type="button"
                onClick={playDialogueSequence}
                className="inline-flex items-center gap-1 text-[11px] font-medium text-primary hover:underline cursor-pointer shrink-0"
              >
                <Volume2 className="h-3.5 w-3.5" />
                Nghe đoạn
              </button>
            ) : null}
          </div>

          <div className="flex border-b border-border text-xs bg-surface-subtle/30">
            <button
              type="button"
              onClick={() => setTab("dialogue")}
              className={cn(
                "flex-1 inline-flex items-center justify-center gap-1.5 py-2 px-2 font-medium border-b-2 transition-colors cursor-pointer",
                tab === "dialogue"
                  ? "border-primary text-foreground bg-surface"
                  : "border-transparent text-muted hover:text-foreground"
              )}
            >
              <MessageSquareQuote className="h-3.5 w-3.5 text-primary" />
              Hội thoại nhập vai
            </button>
            <button
              type="button"
              onClick={() => setTab("culture")}
              className={cn(
                "flex-1 inline-flex items-center justify-center gap-1.5 py-2 px-2 font-medium border-b-2 transition-colors cursor-pointer",
                tab === "culture"
                  ? "border-primary text-foreground bg-surface"
                  : "border-transparent text-muted hover:text-foreground"
              )}
            >
              <Compass className="h-3.5 w-3.5 text-primary" />
              Góc văn hóa bản xứ
            </button>
            <button
              type="button"
              onClick={() => setTab("trap")}
              className={cn(
                "flex-1 inline-flex items-center justify-center gap-1.5 py-2 px-2 font-medium border-b-2 transition-colors cursor-pointer",
                tab === "trap"
                  ? "border-primary text-foreground bg-surface"
                  : "border-transparent text-muted hover:text-foreground"
              )}
            >
              <AlertTriangle className="h-3.5 w-3.5 text-warning" />
              Bẫy người Việt hay mắc
            </button>
          </div>

          <div className="p-4">
            {tab === "dialogue" ? (
              <div className="divide-y divide-border">
                {meta.scene_dialogue.map((line, i) => (
                  <div
                    key={i}
                    className={cn(
                      "py-2.5 first:pt-0 last:pb-0 flex items-start justify-between gap-2 transition-colors",
                      playingIdx === i && "bg-primary-soft/30 -mx-2 px-2"
                    )}
                  >
                    <div className="space-y-0.5 flex-1 min-w-0">
                      <div className="flex items-baseline gap-2 flex-wrap">
                        <span className="font-mono-tech text-[10px] font-semibold uppercase tracking-wider text-primary">
                          {line.speaker}:
                        </span>
                        <span
                          className={cn(
                            "text-sm font-medium text-foreground",
                            isJa ? "font-ja" : "font-zh"
                          )}
                        >
                          {isJa ? (
                            <FuriganaText
                              text={line.native}
                              showFurigana={showFurigana}
                            />
                          ) : (
                            line.native
                          )}
                        </span>
                      </div>
                      <p className="text-xs text-muted">
                        {isJa ? (
                          line.reading
                        ) : (
                          <TonePinyinText pinyin={line.reading} />
                        )}{" "}
                        · <span className="text-foreground/90">“{line.vi}”</span>
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setPlayingIdx(i);
                        speakText(
                          stripFuriganaMarkup(line.native),
                          languageCode
                        );
                      }}
                      className="p-1.5 text-muted hover:text-foreground cursor-pointer shrink-0"
                      aria-label={`Nghe câu của ${line.speaker}`}
                    >
                      <Volume2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            ) : null}

            {tab === "culture" ? (
              <div className="space-y-2.5 text-xs">
                <p className="font-semibold text-sm text-foreground">
                  <FuriganaText
                    text={meta.cultural_spotlight.title_vi}
                    showFurigana={showFurigana}
                    className="font-sans leading-snug"
                  />
                </p>
                <p className="text-muted leading-relaxed">
                  <FuriganaText
                    text={meta.cultural_spotlight.insight_vi}
                    showFurigana={showFurigana}
                    className="font-sans leading-relaxed"
                  />
                </p>
                <div className="space-y-1.5 border-t border-border pt-2">
                  <p>
                    <span className="font-semibold text-success">
                      Nên làm trong thực tế:{" "}
                    </span>
                    <FuriganaText
                      text={meta.cultural_spotlight.etiquette_do}
                      showFurigana={showFurigana}
                      className="font-sans"
                    />
                  </p>
                  <p>
                    <span className="font-semibold text-warning">
                      Tránh thất lễ:{" "}
                    </span>
                    <FuriganaText
                      text={meta.cultural_spotlight.etiquette_dont}
                      showFurigana={showFurigana}
                      className="font-sans"
                    />
                  </p>
                </div>
              </div>
            ) : null}

            {tab === "trap" ? (
              <div className="space-y-2 text-xs">
                <p className="font-semibold text-sm text-foreground">
                  <FuriganaText
                    text={meta.vietnamese_trap.trap_title_vi}
                    showFurigana={showFurigana}
                    className="font-sans leading-snug"
                  />
                </p>
                <div className="border-l-2 border-danger pl-3 py-0.5">
                  <p className="text-[11px] font-semibold text-danger">
                    Hay dịch word-by-word:
                  </p>
                  <p className={cn("text-sm", isJa ? "font-ja" : "font-zh")}>
                    {isJa ? (
                      <FuriganaText
                        text={meta.vietnamese_trap.wrong_example}
                        showFurigana={showFurigana}
                      />
                    ) : (
                      meta.vietnamese_trap.wrong_example
                    )}
                  </p>
                </div>
                <div className="border-l-2 border-success pl-3 py-0.5">
                  <p className="text-[11px] font-semibold text-success">
                    Bản xứ nói thật:
                  </p>
                  <p className={cn("text-sm font-medium", isJa ? "font-ja" : "font-zh")}>
                    {isJa ? (
                      <FuriganaText
                        text={meta.vietnamese_trap.right_example}
                        showFurigana={showFurigana}
                      />
                    ) : (
                      meta.vietnamese_trap.right_example
                    )}
                  </p>
                </div>
                <p className="text-muted leading-relaxed">
                  <FuriganaText
                    text={meta.vietnamese_trap.why_vi}
                    showFurigana={showFurigana}
                    className="font-sans leading-relaxed"
                  />
                </p>
              </div>
            ) : null}
          </div>
        </div>
      ) : null}
    </div>
  );
}

export function JourneyView({
  initialCourses,
  initialLanguage,
}: {
  initialCourses: JourneyCourseTree[];
  initialLanguage: LanguageCode;
}) {
  const queryClient = useQueryClient();
  const activeLanguage = useAppStore((s) => s.activeLanguage);
  const showFurigana = useAppStore((s) => s.showFurigana);
  const [selectedCourseId, setSelectedCourseId] = useState<string>(
    initialCourses.find((c) => c.id === "course-ja-1")?.id ??
      initialCourses[0]?.id ??
      ""
  );
  const [selectedUnitIndex, setSelectedUnitIndex] = useState<number>(0);
  const [expandedVocabLessonId, setExpandedVocabLessonId] = useState<string | null>(null);

  const { data, isLoading, isError, refetch } = useQuery<{
    courses: JourneyCourseTree[];
  }>({
    queryKey: ["journey", activeLanguage],
    queryFn: async () => {
      const res = await fetch(`/api/journey?language=${activeLanguage}`);
      if (!res.ok) throw new Error("Không thể tải lộ trình");
      return res.json();
    },
    initialData:
      activeLanguage === initialLanguage
        ? { courses: initialCourses }
        : undefined,
  });

  const unlockMutation = useMutation({
    mutationFn: async (courseId: string) => {
      const res = await fetch("/api/journey/unlock-course", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ courseId }),
      });
      if (!res.ok) throw new Error("Không thể mở khóa khóa học");
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["journey", activeLanguage] });
    },
  });

  if (isLoading && !data) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-14 w-full" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  if (isError || !data) {
    return (
      <ErrorState
        message="Không thể tải lộ trình học tập."
        onRetry={() => refetch()}
      />
    );
  }

  if (data.courses.length === 0) {
    return (
      <EmptyState
        title="Chưa có khóa học cho ngôn ngữ này"
        description="Khóa học đang được biên soạn hoặc chưa xuất bản trong Admin."
      />
    );
  }

  const activeCourse =
    data.courses.find((c) => c.id === selectedCourseId) ??
    data.courses.find((c) => c.id === "course-ja-1") ??
    data.courses[0];

  const allCourseLessons = activeCourse.units.flatMap((u) => u.lessons);
  const completedCount = allCourseLessons.filter(
    (l) => l.progress.status === "completed" || l.progress.status === "mastered"
  ).length;
  const coursePct =
    allCourseLessons.length > 0
      ? Math.round((completedCount / allCourseLessons.length) * 100)
      : 0;
  const allLocked =
    allCourseLessons.length > 0 &&
    allCourseLessons.every((l) => l.progress.status === "locked");

  const nextAvailableLesson = allCourseLessons.find(
    (l) => l.progress.status === "available" || l.progress.status === "in_progress"
  );

  const safeUnitIdx = Math.min(
    selectedUnitIndex,
    Math.max(0, activeCourse.units.length - 1)
  );
  const activeUnit = activeCourse.units[safeUnitIdx];
  const activeUnitDone = activeUnit
    ? activeUnit.lessons.filter(
        (l) =>
          l.progress.status === "completed" ||
          l.progress.status === "mastered"
      ).length
    : 0;

  return (
    <div className="space-y-6">
      {/* Compact Course Level Tabs */}
      <div className="flex items-center gap-1 overflow-x-auto border-b border-border pb-2">
        {data.courses.map((course) => {
          const lessons = course.units.flatMap((u) => u.lessons);
          const done = lessons.filter(
            (l) =>
              l.progress.status === "completed" ||
              l.progress.status === "mastered"
          ).length;
          const isSelected = course.id === activeCourse.id;

          return (
            <button
              key={course.id}
              type="button"
              onClick={() => {
                setSelectedCourseId(course.id);
                setSelectedUnitIndex(0);
              }}
              className={cn(
                "inline-flex items-center gap-2 rounded-[2px] px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer",
                isSelected
                  ? "bg-foreground text-surface"
                  : "text-muted hover:bg-surface-subtle hover:text-foreground"
              )}
            >
              <span>{course.level_label}</span>
              <span className="font-mono-tech text-[10px] opacity-70">
                {done}/{lessons.length}
              </span>
            </button>
          );
        })}
      </div>

      {/* Streamlined Masthead */}
      <div className="flex flex-col justify-between gap-4 border-b border-border pb-5 sm:flex-row sm:items-center">
        <div className="space-y-1 max-w-2xl">
          <div className="flex flex-wrap items-center gap-2 font-mono-tech text-[11px] text-muted">
            <span className="text-foreground font-semibold uppercase">
              {activeCourse.language_code === "ja" ? "Tiếng Nhật" : "Tiếng Trung"}
            </span>
            <span>·</span>
            <span>{activeCourse.level_label}</span>
            <span>·</span>
            <span className="text-success font-medium">{coursePct}% hoàn thành</span>
            {activeCourse.is_demo ? (
              <>
                <span>·</span>
                <span>Nội dung tham khảo</span>
              </>
            ) : null}
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight">
            {activeCourse.title}
          </h1>
        </div>

        <div className="shrink-0">
          {allLocked ? (
            <Button
              onClick={() => unlockMutation.mutate(activeCourse.id)}
              disabled={unlockMutation.isPending}
            >
              <Unlock className="h-4 w-4" />
              {unlockMutation.isPending
                ? "Đang mở khóa..."
                : "Bắt đầu từ khóa này"}
            </Button>
          ) : nextAvailableLesson ? (
            <Link href={`/lessons/${nextAvailableLesson.id}`}>
              <Button>
                <Play className="h-4 w-4" />
                Học tiếp ngay
              </Button>
            </Link>
          ) : null}
        </div>
      </div>

      {/* Unit Pill Stepper — keeps viewport focused on ONE unit at a time */}
      <div className="flex flex-wrap items-center gap-2">
        {activeCourse.units.map((unit, uIdx) => {
          const uDone = unit.lessons.filter(
            (l) =>
              l.progress.status === "completed" ||
              l.progress.status === "mastered"
          ).length;
          const isCurrent = uIdx === safeUnitIdx;
          return (
            <button
              key={unit.id}
              type="button"
              onClick={() => setSelectedUnitIndex(uIdx)}
              className={cn(
                "inline-flex items-center gap-2 rounded-[2px] border px-3 py-1.5 text-xs transition-colors cursor-pointer",
                isCurrent
                  ? "border-primary bg-primary-soft/50 text-foreground font-medium"
                  : "border-border bg-surface text-muted hover:text-foreground"
              )}
            >
              <span className="font-mono-tech text-[10px] text-primary">
                {String(uIdx + 1).padStart(2, "0")}
              </span>
              <span className="truncate max-w-[190px]">{unit.title}</span>
              <span className="font-mono-tech text-[10px] opacity-70">
                {uDone}/{unit.lessons.length}
              </span>
            </button>
          );
        })}
      </div>

      {/* Focused Single-Unit Two-Column Workspace */}
      {activeUnit ? (
        <section className="grid gap-6 lg:grid-cols-12 items-start">
          <div className="lg:col-span-5">
            <UnitStoryColumn
              unit={activeUnit}
              unitIndex={safeUnitIdx}
              unitDone={activeUnitDone}
              languageCode={activeCourse.language_code}
              showFurigana={showFurigana}
            />
          </div>

          <div className="lg:col-span-7 border border-border bg-surface divide-y divide-border rounded-[2px]">
            {activeUnit.lessons.map((lesson, lIdx) => {
              const status = lesson.progress.status;
              const meta = STATUS_META[status];
              const isLocked = status === "locked";
              const isDone = status === "completed" || status === "mastered";
              const showVocab = expandedVocabLessonId === lesson.id;
              const hasGrammar =
                lesson.grammar_preview && lesson.grammar_preview.length > 0;
              const hasVocab =
                lesson.vocab_preview && lesson.vocab_preview.length > 0;

              return (
                <div
                  key={lesson.id}
                  className={cn(
                    "p-4 transition-colors space-y-2.5",
                    isLocked
                      ? "bg-surface-subtle/40 opacity-75"
                      : "hover:bg-background/60",
                    status === "available" && "border-l-2 border-l-primary"
                  )}
                >
                  <div className="flex items-center justify-between gap-3">
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono-tech text-[11px] font-semibold text-muted">
                          {String(safeUnitIdx + 1).padStart(2, "0")}.{lIdx + 1}
                        </span>
                        <Badge variant={meta.badge}>
                          {status === "mastered" ? (
                            <Award className="h-3 w-3" />
                          ) : isDone ? (
                            <CheckCircle2 className="h-3 w-3" />
                          ) : null}
                          {meta.label}
                        </Badge>
                        <span className="font-mono-tech text-[11px] text-muted">
                          +{lesson.xp_reward} XP ·{" "}
                          {lesson.progress.best_score > 0
                            ? `${lesson.progress.best_score}%`
                            : `${lesson.estimated_minutes} phút`}
                        </span>
                      </div>

                      <h3 className="text-sm sm:text-base font-semibold text-foreground leading-snug">
                        {lesson.title}
                      </h3>

                      {hasGrammar ? (
                        <p className="text-xs text-muted truncate">
                          Ngữ pháp:{" "}
                          <span
                            className={cn(
                              "font-medium text-foreground",
                              activeCourse.language_code === "ja"
                                ? "font-ja"
                                : "font-zh"
                            )}
                          >
                            {lesson.grammar_preview!
                              .slice(0, 2)
                              .map((g) => g.pattern)
                              .join(" · ")}
                          </span>
                        </p>
                      ) : null}
                    </div>

                    <div className="shrink-0 flex items-center gap-2">
                      {hasVocab ? (
                        <button
                          type="button"
                          onClick={() =>
                            setExpandedVocabLessonId(showVocab ? null : lesson.id)
                          }
                          className="hidden sm:inline-flex items-center gap-1 text-[11px] text-muted hover:text-foreground px-2 py-1 border border-border rounded-[2px] cursor-pointer"
                        >
                          Từ ({lesson.vocab_preview!.length})
                          {showVocab ? (
                            <ChevronUp className="h-3 w-3" />
                          ) : (
                            <ChevronDown className="h-3 w-3" />
                          )}
                        </button>
                      ) : null}

                      {isLocked ? (
                        <Button size="sm" variant="secondary" disabled>
                          <Lock className="h-3.5 w-3.5" />
                          Khóa
                        </Button>
                      ) : (
                        <Link href={`/lessons/${lesson.id}`}>
                          <Button
                            size="sm"
                            variant={isDone ? "outline" : "default"}
                          >
                            {isDone ? (
                              <>
                                <RotateCcw className="h-3.5 w-3.5" />
                                Học lại
                              </>
                            ) : (
                              <>
                                <Play className="h-3.5 w-3.5" />
                                Bắt đầu
                              </>
                            )}
                          </Button>
                        </Link>
                      )}
                    </div>
                  </div>

                  {showVocab && hasVocab ? (
                    <div className="flex flex-wrap gap-1.5 border-t border-border/60 pt-2.5">
                      {lesson.vocab_preview!.map((vp, vi) => (
                        <button
                          key={vi}
                          type="button"
                          onClick={() =>
                            speakText(vp.term, activeCourse.language_code)
                          }
                          className="inline-flex items-center gap-1 border border-border bg-background px-2 py-0.5 rounded-[2px] text-[11px] hover:border-primary/60 cursor-pointer"
                        >
                          <Volume2 className="h-3 w-3 text-primary shrink-0" />
                          <span
                            className={cn(
                              "font-medium",
                              activeCourse.language_code === "ja"
                                ? "font-ja"
                                : "font-zh"
                            )}
                          >
                            {vp.term}
                          </span>
                          <span className="text-muted">({vp.meaning_vi})</span>
                        </button>
                      ))}
                    </div>
                  ) : null}
                </div>
              );
            })}
          </div>
        </section>
      ) : null}
    </div>
  );
}
