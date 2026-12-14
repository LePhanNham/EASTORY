"use client";

import { motion } from "motion/react";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  HelpCircle,
  Layers,
  RotateCcw,
  Sparkles,
  Volume2,
  XCircle,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { FuriganaText } from "@/components/learning/furigana-text";
import { KanaReferenceBoard } from "@/components/learning/kana-reference-board";
import { PitchAccentChart } from "@/components/learning/pitch-accent-chart";
import { RichTheoryCard } from "@/components/learning/rich-theory-card";
import { TonePinyinText } from "@/components/learning/tone-pinyin-text";
import { WordDetailModal } from "@/components/learning/word-detail-modal";
import { playFeedbackTone, speakText } from "@/engines/audio/speech";
import { gradeExercise, type ExerciseGradeResult } from "@/engines/lesson/grader";
import type { LessonDetailPayload } from "@/lib/repositories/types";
import { cn } from "@/lib/utils";
import { useAppStore } from "@/stores/app-store";
import type { Exercise, VocabularyItem } from "@/types/domain";

type Stage = "intro" | "practice" | "summary";

export function LessonPlayer({
  detail,
  isPreview = false,
}: {
  detail: LessonDetailPayload;
  isPreview?: boolean;
}) {
  const {
    showPinyin,
    showFurigana,
    showRomaji,
    soundEffects,
    setDisplayPrefs,
  } = useAppStore();

  const lang = detail.course.language_code;
  const isJa = lang === "ja";

  const [stage, setStage] = useState<Stage>("intro");
  const [currentIndex, setCurrentIndex] = useState(0);
  const [startedAt] = useState(() => Date.now());
  const [answers, setAnswers] = useState<Record<string, unknown>>({});
  const [checkedMap, setCheckedMap] = useState<
    Record<string, ExerciseGradeResult>
  >({});
  const [showHint, setShowHint] = useState(false);
  const [inspectVocab, setInspectVocab] = useState<VocabularyItem | null>(null);

  // Word ordering & Match pairs temporary states
  const [selectedLeft, setSelectedLeft] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [serverSummary, setServerSummary] = useState<{
    score: number;
    accuracy: number;
    xpEarned: number;
    weakTags: string[];
    mistakeVocabularyIds: string[];
    unlockedLessonId: string | null;
  } | null>(null);

  const exercises = detail.exercises;
  const currentExercise: Exercise | undefined = exercises[currentIndex];
  const currentChecked = currentExercise
    ? checkedMap[currentExercise.id]
    : undefined;

  const shuffledRightMatchItems = useMemo(() => {
    if (!currentExercise || currentExercise.exercise_type !== "match_pairs") {
      return [];
    }
    const items = currentExercise.options
      .map((o) => o.match_pair_key ?? "")
      .filter(Boolean);
    return items.slice().sort((a, b) => a.localeCompare(b));
  }, [currentExercise]);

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

  const handleCheckCurrent = () => {
    if (!currentExercise) return;
    const ans = answers[currentExercise.id];
    const res = gradeExercise(currentExercise, ans);
    setCheckedMap((prev) => ({ ...prev, [currentExercise.id]: res }));
    playFeedbackTone(res.isCorrect ? "correct" : "wrong", soundEffects);
  };

  const handleNextOrFinish = async () => {
    setShowHint(false);
    setSelectedLeft(null);
    if (currentIndex + 1 < exercises.length) {
      setCurrentIndex((i) => i + 1);
      return;
    }

    // Submit entire lesson attempt to backend
    const durationSeconds = Math.max(
      5,
      Math.round((Date.now() - startedAt) / 1000)
    );
    const payloadAnswers = exercises.map((ex) => ({
      exerciseId: ex.id,
      answer: answers[ex.id] ?? null,
    }));

    if (isPreview) {
      const results = exercises.map((ex) =>
        gradeExercise(ex, answers[ex.id] ?? null)
      );
      const correctCount = results.filter((r) => r.isCorrect).length;
      const accuracy = Math.round((correctCount / exercises.length) * 100);
      setServerSummary({
        score: accuracy,
        accuracy,
        xpEarned: detail.lesson.xp_reward,
        weakTags: [],
        mistakeVocabularyIds: [],
        unlockedLessonId: null,
      });
      setStage("summary");
      return;
    }

    setSubmitting(true);
    setSubmitError(null);
    try {
      const res = await fetch(`/api/lessons/${detail.lesson.id}/submit`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          durationSeconds,
          answers: payloadAnswers,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setSubmitError(data.error?.message ?? "Không thể nộp bài học.");
        return;
      }
      playFeedbackTone("complete", soundEffects);
      setServerSummary({
        score: data.summary.score,
        accuracy: data.summary.accuracy,
        xpEarned: data.summary.xpEarned,
        weakTags: data.summary.weakTags,
        mistakeVocabularyIds: data.summary.mistakeVocabularyIds,
        unlockedLessonId: data.unlockedLessonId,
      });
      setStage("summary");
    } finally {
      setSubmitting(false);
    }
  };

  // Keyboard shortcuts for MCQs
  useEffect(() => {
    if (stage !== "practice" || !currentExercise) return;
    const handler = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement
      ) {
        return;
      }
      if (["1", "2", "3", "4"].includes(e.key) && !currentChecked) {
        const idx = Number(e.key) - 1;
        const opt = currentExercise.options[idx];
        if (opt && currentExercise.exercise_type !== "match_pairs") {
          setAnswers((prev) => ({ ...prev, [currentExercise.id]: opt.value }));
        }
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [stage, currentExercise, currentChecked]);

  if (exercises.length === 0) {
    return (
      <Card>
        <CardContent className="space-y-4 p-8 text-center">
          <p className="font-semibold">Bài học này chưa có câu hỏi nào.</p>
          <Link href="/journey">
            <Button variant="outline">Quay lại lộ trình</Button>
          </Link>
        </CardContent>
      </Card>
    );
  }

  // INTRO STAGE
  if (stage === "intro") {
    return (
      <div className="mx-auto max-w-3xl space-y-6">
        <div className="flex items-center justify-between">
          <Link href={isPreview ? "/admin" : "/journey"}>
            <Button variant="ghost" size="sm">
              <ArrowLeft className="h-4 w-4" />
              {isPreview ? "Quay lại Admin" : "Lộ trình"}
            </Button>
          </Link>
          <div className="flex items-center gap-2">
            {isPreview ? <Badge variant="warning">Chế độ Preview</Badge> : null}
            <Badge variant={lang}>
              {isJa ? "Tiếng Nhật" : "Tiếng Trung"}
            </Badge>
          </div>
        </div>

        <Card>
          <CardHeader>
            <p className="text-xs text-muted">
              {detail.course.title} · {detail.unit.title}
            </p>
            <CardTitle className="text-2xl">{detail.lesson.title}</CardTitle>
            <p className="text-sm text-muted">{detail.lesson.description}</p>
          </CardHeader>
          <CardContent className="space-y-5">
            {/* Language Display Toggles */}
            <div className="flex flex-wrap items-center gap-2 rounded-lg border border-border bg-surface-subtle p-3 text-xs">
              <span className="font-medium text-muted mr-1">Hiển thị:</span>
              {isJa ? (
                <>
                  <Button
                    type="button"
                    size="sm"
                    variant={showFurigana ? "default" : "outline"}
                    onClick={() => togglePref("show_furigana", !showFurigana)}
                  >
                    Furigana: {showFurigana ? "Bật" : "Tắt"}
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant={showRomaji ? "default" : "outline"}
                    onClick={() => togglePref("show_romaji", !showRomaji)}
                  >
                    Romaji: {showRomaji ? "Bật" : "Tắt"}
                  </Button>
                </>
              ) : (
                <Button
                  type="button"
                  size="sm"
                  variant={showPinyin ? "default" : "outline"}
                  onClick={() => togglePref("show_pinyin", !showPinyin)}
                >
                  Pinyin: {showPinyin ? "Bật" : "Tắt"}
                </Button>
              )}
            </div>

            {/* Story Scene & Cultural Hook (if unit has episode_meta) */}
            {detail.unit.episode_meta ? (
              <div className="rounded-xl border border-primary/25 bg-primary-soft/20 p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant={lang}>
                      Tập {detail.unit.episode_meta.episode_number}
                    </Badge>
                    <span className="text-xs font-semibold text-foreground">
                      {detail.unit.episode_meta.location}
                    </span>
                  </div>
                  <span className="text-[11px] text-muted">
                    {detail.unit.episode_meta.characters.join(" · ")}
                  </span>
                </div>
                <p className="text-xs leading-relaxed text-foreground/90">
                  {detail.unit.episode_meta.story_hook_vi}
                </p>
                {detail.unit.episode_meta.scene_dialogue[0] ? (
                  <div className="rounded-lg border border-border/80 bg-surface p-3 flex items-start justify-between gap-3">
                    <div className="space-y-1 text-xs">
                      <span className="font-semibold text-primary">
                        {detail.unit.episode_meta.scene_dialogue[0].speaker}:
                      </span>{" "}
                      <span className={cn("text-sm font-medium", isJa ? "font-ja" : "font-zh")}>
                        {isJa ? (
                          <FuriganaText
                            text={detail.unit.episode_meta.scene_dialogue[0].native}
                            showFurigana={showFurigana}
                          />
                        ) : (
                          detail.unit.episode_meta.scene_dialogue[0].native
                        )}
                      </span>
                      <p className="text-muted">
                        “{detail.unit.episode_meta.scene_dialogue[0].vi}”
                      </p>
                    </div>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      onClick={() =>
                        speakText(
                          detail.unit.episode_meta!.scene_dialogue[0].native.replace(
                            /\{([^|{}]+)\|[^{}]+\}/g,
                            "$1"
                          ),
                          lang
                        )
                      }
                      aria-label="Nghe câu thoại mở đầu"
                    >
                      <Volume2 className="h-4 w-4" />
                    </Button>
                  </div>
                ) : null}
                <div className="grid gap-2 sm:grid-cols-2 text-[11px]">
                  <div className="rounded-lg border border-border bg-surface p-2.5">
                    <p className="font-semibold text-foreground">
                      🏯{" "}
                      <FuriganaText
                        text={detail.unit.episode_meta.cultural_spotlight.title_vi}
                        showFurigana={showFurigana}
                        className="font-sans leading-snug"
                      />
                    </p>
                    <p className="mt-0.5 text-muted">
                      <FuriganaText
                        text={detail.unit.episode_meta.cultural_spotlight.etiquette_do}
                        showFurigana={showFurigana}
                        className="font-sans leading-snug"
                      />
                    </p>
                  </div>
                  <div className="rounded-lg border border-warning/30 bg-warning-soft/30 p-2.5">
                    <p className="font-semibold text-warning">
                      ⚠️{" "}
                      <FuriganaText
                        text={detail.unit.episode_meta.vietnamese_trap.trap_title_vi}
                        showFurigana={showFurigana}
                        className="font-sans leading-snug"
                      />
                    </p>
                    <p className="mt-0.5 text-foreground/90">
                      <FuriganaText
                        text={detail.unit.episode_meta.vietnamese_trap.why_vi}
                        showFurigana={showFurigana}
                        className="font-sans leading-snug"
                      />
                    </p>
                  </div>
                </div>
              </div>
            ) : null}

            {/* Theory Summary */}
            <div className="rounded-xl border border-border bg-surface-subtle/50 p-4">
              <RichTheoryCard
                markdown={detail.lesson.theory_markdown}
                languageCode={lang}
                showFurigana={showFurigana}
              />
            </div>

            {detail.lesson.id.startsWith("lesson-ja-kana") && (
              <div className="rounded-xl border border-border bg-surface-subtle/30 p-4">
                <KanaReferenceBoard
                  collapsible
                  defaultCollapsed={false}
                  defaultScript="both"
                  title="Bảng tra cứu chữ cái xuyên suốt bài Nhập môn"
                  subtitle="Đối chiếu Bảng mềm (Hiragana) & Bảng cứng (Katakana) ngay trong lúc học — bấm vào chữ để nghe."
                />
              </div>
            )}

            {/* Vocabulary Preview */}
            {detail.vocabulary.length > 0 ? (
              <div className="space-y-2">
                <p className="text-sm font-semibold">
                  Từ vựng trong bài ({detail.vocabulary.length}) · bấm để xem nét viết & ví dụ
                </p>
                <div className="grid gap-2.5 sm:grid-cols-2">
                  {detail.vocabulary.map((v) => (
                    <div
                      key={v.id}
                      onClick={() => setInspectVocab(v)}
                      className="flex items-start justify-between gap-2 rounded-lg border border-border bg-surface p-3 hover:border-primary/40 cursor-pointer transition-colors"
                    >
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <p
                            className={cn(
                              "text-lg font-medium",
                              isJa ? "font-ja" : "font-zh"
                            )}
                          >
                            {v.term}
                          </p>
                          {isJa && v.pitch && v.pitch.length > 0 ? (
                            <PitchAccentChart
                              kana={v.reading_primary}
                              pitch={v.pitch}
                              compact
                            />
                          ) : null}
                        </div>
                        <p className="text-xs text-muted">
                          {(isJa ? showFurigana : showPinyin) ? (
                            isJa ? (
                              v.reading_primary
                            ) : (
                              <TonePinyinText pinyin={v.reading_primary} />
                            )
                          ) : (
                            ""
                          )}
                          {isJa && showRomaji && v.reading_secondary
                            ? ` (${v.reading_secondary})`
                            : !isJa && v.reading_secondary
                              ? ` · Hán Việt: ${v.reading_secondary}`
                              : ""}
                          {isJa && v.han_viet ? ` · Hán Việt: ${v.han_viet}` : ""}
                        </p>
                        <p className="text-sm font-medium">
                          {v.meaning_vi}
                        </p>
                      </div>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        onClick={(e) => {
                          e.stopPropagation();
                          speakText(v.term, lang);
                        }}
                        aria-label={`Nghe phát âm ${v.term}`}
                      >
                        <Volume2 className="h-4 w-4" />
                      </Button>
                    </div>
                  ))}
                </div>
              </div>
            ) : null}

            {/* Grammar Points */}
            {detail.grammar.length > 0 ? (
              <div className="space-y-2">
                <p className="text-sm font-semibold">
                  Mẫu ngữ pháp liên quan ({detail.grammar.length})
                </p>
                <div className="space-y-2.5">
                  {detail.grammar.map((g) => (
                    <div
                      key={g.id}
                      className="rounded-lg border border-border bg-surface p-3.5 text-xs space-y-2"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span
                          className={cn(
                            "text-sm font-semibold",
                            isJa ? "font-ja text-ja" : "font-zh text-zh"
                          )}
                        >
                          {g.pattern}
                        </span>
                        <div className="flex items-center gap-1.5">
                          {g.register_tag ? (
                            <Badge variant="primary" className="text-[10px]">
                              {g.register_tag}
                            </Badge>
                          ) : null}
                          <Badge variant="outline">{g.level_tag}</Badge>
                        </div>
                      </div>
                      <p className="font-medium text-foreground">{g.title_vi}</p>
                      <p className="text-muted leading-relaxed">
                        {g.nuance_vi || g.explanation_vi}
                      </p>
                      {g.contrast_vi ? (
                        <p className="rounded bg-warning-soft/40 px-2.5 py-1.5 text-[11px] text-foreground">
                          🔍 Phân biệt: {g.contrast_vi}
                        </p>
                      ) : null}
                      {g.examples[0] ? (
                        <div className="rounded bg-surface-subtle/60 p-2.5 flex items-center justify-between gap-2">
                          <div>
                            <p className={cn("text-sm", isJa ? "font-ja" : "font-zh")}>
                              {isJa ? (
                                <FuriganaText
                                  text={g.examples[0].native}
                                  showFurigana={showFurigana}
                                />
                              ) : (
                                g.examples[0].native
                              )}
                            </p>
                            <p className="text-muted mt-0.5">{g.examples[0].vi}</p>
                          </div>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            onClick={() =>
                              speakText(
                                g.examples[0].native.replace(/\{([^|{}]+)\|[^{}]+\}/g, "$1"),
                                lang
                              )
                            }
                            aria-label="Nghe câu ví dụ ngữ pháp"
                          >
                            <Volume2 className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      ) : null}
                    </div>
                  ))}
                </div>
              </div>
            ) : null}

            {inspectVocab ? (
              <WordDetailModal
                item={inspectVocab}
                onClose={() => setInspectVocab(null)}
              />
            ) : null}

            <div className="flex items-center justify-between border-t border-border pt-4">
              <span className="text-xs text-muted">
                {exercises.length} câu hỏi · +{detail.lesson.xp_reward} XP thưởng
              </span>
              <Button size="lg" onClick={() => setStage("practice")}>
                Bắt đầu luyện tập
                <ArrowRight className="h-4 w-4" />
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  // SUMMARY STAGE
  if (stage === "summary" && serverSummary) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        className="mx-auto max-w-xl"
      >
        <Card>
          <CardContent className="space-y-6 p-8 text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-success-soft text-success">
              <Sparkles className="h-7 w-7" />
            </div>

            <div className="space-y-1">
              <Badge variant={serverSummary.accuracy >= 60 ? "success" : "warning"}>
                {serverSummary.accuracy >= 90
                  ? "Thành thạo bài học!"
                  : serverSummary.accuracy >= 60
                    ? "Hoàn thành bài học!"
                    : "Cần ôn thêm một chút"}
              </Badge>
              <h1 className="text-2xl font-semibold">
                {detail.lesson.title}
              </h1>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div className="rounded-lg border border-border bg-surface-subtle p-3">
                <p className="text-xs text-muted">Độ chính xác</p>
                <p className="mt-1 text-xl font-semibold">
                  {serverSummary.accuracy}%
                </p>
              </div>
              <div className="rounded-lg border border-border bg-surface-subtle p-3">
                <p className="text-xs text-muted">XP nhận được</p>
                <p className="mt-1 text-xl font-semibold text-primary">
                  +{serverSummary.xpEarned}
                </p>
              </div>
              <div className="rounded-lg border border-border bg-surface-subtle p-3">
                <p className="text-xs text-muted">Từ sai → FSRS</p>
                <p className="mt-1 text-xl font-semibold">
                  {serverSummary.mistakeVocabularyIds.length}
                </p>
              </div>
            </div>

            {serverSummary.weakTags.length > 0 ? (
              <div className="rounded-lg border border-warning/30 bg-warning-soft/50 p-3 text-left text-xs">
                <p className="font-medium">Điểm cần ôn tập thêm:</p>
                <p className="mt-1 text-muted">
                  {serverSummary.weakTags.join(", ")} — các từ sai đã được tự
                  động thêm vào Smart Flashcards để ôn theo lịch FSRS.
                </p>
              </div>
            ) : null}

            <div className="flex flex-wrap justify-center gap-3 pt-2">
              <Button
                variant="outline"
                onClick={() => {
                  setAnswers({});
                  setCheckedMap({});
                  setCurrentIndex(0);
                  setServerSummary(null);
                  setStage("practice");
                }}
              >
                <RotateCcw className="h-4 w-4" />
                Làm lại bài
              </Button>
              {serverSummary.mistakeVocabularyIds.length > 0 ? (
                <Link href="/flashcards">
                  <Button variant="secondary">
                    <Layers className="h-4 w-4" />
                    Ôn từ sai (FSRS)
                  </Button>
                </Link>
              ) : null}
              <Link href="/journey">
                <Button>
                  Về lộ trình học
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
            </div>
          </CardContent>
        </Card>
      </motion.div>
    );
  }

  // PRACTICE STAGE
  if (!currentExercise) return null;
  const progressPct = Math.round(((currentIndex + 1) / exercises.length) * 100);
  const currentAnswer = answers[currentExercise.id];

  const showReading = isJa ? showFurigana || showRomaji : showPinyin;

  const canCheck = (() => {
    if (currentChecked) return false;
    if (currentExercise.exercise_type === "match_pairs") {
      const pairs = (currentAnswer as Array<{ left: string; right: string }>) ?? [];
      return pairs.length === (currentExercise.correct_answer.pairs?.length ?? 0);
    }
    if (currentExercise.exercise_type === "word_ordering") {
      return Array.isArray(currentAnswer) && currentAnswer.length > 0;
    }
    return typeof currentAnswer === "string" && currentAnswer.trim().length > 0;
  })();

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      {/* Progress Header */}
      <div className="flex items-center gap-3">
        <Link href="/journey">
          <Button variant="ghost" size="icon" aria-label="Thoát bài học">
            <ArrowLeft className="h-4 w-4" />
          </Button>
        </Link>
        <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-surface-subtle">
          <div
            className="h-full rounded-full bg-primary transition-all duration-300"
            style={{ width: `${progressPct}%` }}
          />
        </div>
        <span className="text-xs font-medium text-muted">
          {currentIndex + 1}/{exercises.length}
        </span>
      </div>

      {/* Exercise Card */}
      <Card>
        <CardHeader className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              <Badge variant="outline">
                {currentExercise.exercise_type.replace("_", " ")}
              </Badge>
              {currentExercise.challenge_tag ? (
                <Badge variant="primary">{currentExercise.challenge_tag}</Badge>
              ) : null}
            </div>
            <div className="flex items-center gap-1.5">
              {currentExercise.audio_text ? (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => speakText(currentExercise.audio_text!, lang)}
                >
                  <Volume2 className="h-4 w-4" />
                  Nghe
                </Button>
              ) : null}
              {currentExercise.hint ? (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => setShowHint((v) => !v)}
                >
                  <HelpCircle className="h-4 w-4" />
                  Gợi ý
                </Button>
              ) : null}
            </div>
          </div>

          <CardTitle className="text-lg leading-snug">
            {currentExercise.prompt}
          </CardTitle>

          {currentExercise.prompt_native &&
          currentExercise.exercise_type !== "listen_choose" ? (
            <div className="rounded-lg border border-border bg-surface-subtle/60 px-4 py-3">
              <div
                className={cn(
                  "text-2xl font-medium",
                  isJa ? "font-ja" : "font-zh"
                )}
              >
                {isJa ? (
                  <FuriganaText
                    text={currentExercise.prompt_native}
                    showFurigana={showFurigana}
                  />
                ) : (
                  currentExercise.prompt_native
                )}
              </div>
              {showReading && currentExercise.prompt_reading ? (
                <div className="mt-1 text-sm text-muted">
                  {isJa ? (
                    currentExercise.prompt_reading
                  ) : (
                    <TonePinyinText pinyin={currentExercise.prompt_reading} />
                  )}
                </div>
              ) : null}
            </div>
          ) : null}

          {showHint && currentExercise.hint ? (
            <p className="rounded-lg bg-warning-soft px-3 py-2 text-xs text-foreground">
              Gợi ý: {currentExercise.hint}
            </p>
          ) : null}
        </CardHeader>

        <CardContent className="space-y-5">
          {/* MCQ / True-False / Listen-Choose / Conversation Choice */}
          {(currentExercise.exercise_type === "multiple_choice" ||
            currentExercise.exercise_type === "true_false" ||
            currentExercise.exercise_type === "listen_choose" ||
            currentExercise.exercise_type === "conversation_choice") && (
            <div className="grid gap-2.5">
              {currentExercise.options.map((opt, idx) => {
                const selected = currentAnswer === opt.value;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    disabled={Boolean(currentChecked)}
                    onClick={() =>
                      setAnswers((prev) => ({
                        ...prev,
                        [currentExercise.id]: opt.value,
                      }))
                    }
                    className={cn(
                      "flex items-center justify-between rounded-xl border px-4 py-3 text-left text-sm transition-colors cursor-pointer",
                      selected
                        ? "border-primary bg-primary-soft/60 font-medium"
                        : "border-border bg-surface hover:bg-surface-subtle",
                      currentChecked &&
                        opt.is_correct &&
                        "border-success bg-success-soft/70",
                      currentChecked &&
                        selected &&
                        !opt.is_correct &&
                        "border-danger bg-danger-soft/70"
                    )}
                  >
                    <span className="flex items-center gap-2.5">
                      <span className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded border border-border text-xs text-muted">
                        {idx + 1}
                      </span>
                      <FuriganaText
                        text={opt.label}
                        showFurigana={showFurigana}
                        className="font-sans leading-relaxed"
                      />
                    </span>
                  </button>
                );
              })}
            </div>
          )}

          {/* Fill Blank / Translate Sentence */}
          {(currentExercise.exercise_type === "fill_blank" ||
            currentExercise.exercise_type === "translate_sentence") && (
            <div className="space-y-2">
              <Input
                value={typeof currentAnswer === "string" ? currentAnswer : ""}
                disabled={Boolean(currentChecked)}
                onChange={(e) =>
                  setAnswers((prev) => ({
                    ...prev,
                    [currentExercise.id]: e.target.value,
                  }))
                }
                placeholder="Nhập câu trả lời của bạn..."
                aria-label="Câu trả lời"
              />
              <p className="text-xs text-muted">
                Hệ thống hỗ trợ nhiều cách diễn đạt tương đương hợp lệ.
              </p>
            </div>
          )}

          {/* Word Ordering */}
          {currentExercise.exercise_type === "word_ordering" && (
            <div className="space-y-4">
              <div className="min-h-14 rounded-xl border border-dashed border-border bg-surface-subtle/50 p-3 flex flex-wrap gap-2">
                {((currentAnswer as string[]) ?? []).length === 0 ? (
                  <span className="text-xs text-muted">
                    Nhấn các từ bên dưới theo đúng thứ tự...
                  </span>
                ) : (
                  ((currentAnswer as string[]) ?? []).map((tok, i) => (
                    <Button
                      key={`${tok}-${i}`}
                      type="button"
                      size="sm"
                      variant="secondary"
                      disabled={Boolean(currentChecked)}
                      onClick={() => {
                        const prev = (currentAnswer as string[]) ?? [];
                        setAnswers((a) => ({
                          ...a,
                          [currentExercise.id]: prev.filter((_, idx) => idx !== i),
                        }));
                      }}
                    >
                      {tok}
                    </Button>
                  ))
                )}
              </div>

              <div className="flex flex-wrap gap-2">
                {currentExercise.options.map((opt) => {
                  const chosenTokens = (currentAnswer as string[]) ?? [];
                  const usedCount = chosenTokens.filter(
                    (t) => t === opt.value
                  ).length;
                  const availableCount = currentExercise.options.filter(
                    (o) => o.value === opt.value
                  ).length;
                  const disabled =
                    Boolean(currentChecked) || usedCount >= availableCount;
                  return (
                    <Button
                      key={opt.id}
                      type="button"
                      size="sm"
                      variant="outline"
                      disabled={disabled}
                      onClick={() =>
                        setAnswers((prev) => ({
                          ...prev,
                          [currentExercise.id]: [
                            ...((prev[currentExercise.id] as string[]) ?? []),
                            opt.value,
                          ],
                        }))
                      }
                    >
                      {opt.label}
                    </Button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Match Pairs */}
          {currentExercise.exercise_type === "match_pairs" && (
            <div className="space-y-3">
              <p className="text-xs text-muted">
                Chọn 1 mục ở cột trái rồi chọn nghĩa tương ứng ở cột phải.
              </p>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-2">
                  {currentExercise.options.map((opt) => {
                    const pairs =
                      (currentAnswer as Array<{ left: string; right: string }>) ??
                      [];
                    const matched = pairs.some((p) => p.left === opt.value);
                    return (
                      <Button
                        key={opt.id}
                        type="button"
                        variant={
                          selectedLeft === opt.value
                            ? "default"
                            : matched
                              ? "success"
                              : "outline"
                        }
                        className="w-full justify-start"
                        disabled={Boolean(currentChecked)}
                        onClick={() => setSelectedLeft(opt.value)}
                      >
                        {opt.label}
                      </Button>
                    );
                  })}
                </div>
                <div className="space-y-2">
                  {shuffledRightMatchItems.map((rightVal) => {
                    const pairs =
                      (currentAnswer as Array<{ left: string; right: string }>) ??
                      [];
                    const matchedPair = pairs.find((p) => p.right === rightVal);
                    return (
                      <Button
                        key={rightVal}
                        type="button"
                        variant={matchedPair ? "success" : "outline"}
                        className="w-full justify-between"
                        disabled={Boolean(currentChecked) || !selectedLeft}
                        onClick={() => {
                          if (!selectedLeft) return;
                          const filtered = pairs.filter(
                            (p) =>
                              p.left !== selectedLeft && p.right !== rightVal
                          );
                          setAnswers((prev) => ({
                            ...prev,
                            [currentExercise.id]: [
                              ...filtered,
                              { left: selectedLeft, right: rightVal },
                            ],
                          }));
                          setSelectedLeft(null);
                        }}
                      >
                        <span>{rightVal}</span>
                        {matchedPair ? (
                          <span className="text-xs opacity-80">
                            ({matchedPair.left})
                          </span>
                        ) : null}
                      </Button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* Feedback Banner */}
          {currentChecked ? (
            <motion.div
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              className={cn(
                "rounded-xl border p-4 text-sm",
                currentChecked.isCorrect
                  ? "border-success/40 bg-success-soft/60"
                  : "border-danger/40 bg-danger-soft/60"
              )}
            >
              <div className="flex items-start gap-2.5">
                {currentChecked.isCorrect ? (
                  <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-success" />
                ) : (
                  <XCircle className="mt-0.5 h-5 w-5 shrink-0 text-danger" />
                )}
                <div className="space-y-1">
                  <p className="font-semibold">
                    {currentChecked.isCorrect
                      ? `Chính xác! +${currentChecked.xpEarned} XP`
                      : `Chưa chính xác · Đáp án tham khảo: ${currentChecked.expectedDisplay}`}
                  </p>
                  <p className="text-xs leading-relaxed text-foreground/90">
                    <FuriganaText
                      text={currentExercise.explanation}
                      showFurigana={showFurigana}
                      className="font-sans leading-relaxed"
                    />
                  </p>
                </div>
              </div>
            </motion.div>
          ) : null}

          {submitError ? (
            <p className="text-xs text-danger">{submitError}</p>
          ) : null}

          {/* Action Bar */}
          <div className="flex justify-end border-t border-border pt-4">
            {!currentChecked ? (
              <Button disabled={!canCheck} onClick={handleCheckCurrent}>
                Kiểm tra đáp án
              </Button>
            ) : (
              <Button onClick={handleNextOrFinish} disabled={submitting}>
                {submitting
                  ? "Đang lưu kết quả..."
                  : currentIndex + 1 < exercises.length
                    ? "Câu tiếp theo"
                    : "Hoàn thành bài học"}
                <ArrowRight className="h-4 w-4" />
              </Button>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
