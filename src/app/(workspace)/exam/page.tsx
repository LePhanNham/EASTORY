"use client";

import { useMutation, useQuery } from "@tanstack/react-query";
import {
  Award,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  RotateCcw,
  XCircle,
} from "lucide-react";
import { useEffect, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/state-blocks";
import { cn } from "@/lib/utils";
import { useAppStore } from "@/stores/app-store";

interface ExamQuestion {
  id: string;
  skill: "vocabulary" | "grammar";
  prompt: string;
  nativeText: string;
  reading?: string | null;
  options: Array<{ id: string; label: string; isCorrect: boolean }>;
  explanation: string;
  tag: string;
}

interface ExamHistoryItem {
  id: string;
  level_tag: string;
  mode: string;
  score: number;
  accuracy: number;
  total_questions: number;
  duration_seconds: number;
  completed_at: string;
}

export default function ExamCenterPage() {
  const activeLanguage = useAppStore((s) => s.activeLanguage);
  const [level, setLevel] = useState(
    activeLanguage === "ja" ? "JLPT-N5-ref" : "HSK1-ref"
  );
  const [mode, setMode] = useState<"practice" | "timed_mock">("timed_mock");
  const [selectedPaper, setSelectedPaper] = useState<string>("paper-1");
  const [started, setStarted] = useState(false);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [submitted, setSubmitted] = useState(false);
  const [timeLeft, setTimeLeft] = useState(300);
  const [startTs, setStartTs] = useState(0);
  const [earnedXp, setEarnedXp] = useState<number | null>(null);

  const effectiveLevel =
    activeLanguage === "ja"
      ? level.startsWith("JLPT")
        ? level
        : "JLPT-N5-ref"
      : level.startsWith("HSK")
        ? level
        : "HSK1-ref";

  const { data, isLoading, refetch } = useQuery<{
    papers?: Array<{ id: string; title: string; questionCount: number }>;
    activePaper?: string | null;
    questions: ExamQuestion[];
    history: ExamHistoryItem[];
  }>({
    queryKey: ["exam-center", activeLanguage, effectiveLevel, selectedPaper],
    queryFn: async () => {
      const res = await fetch(
        `/api/exam?language=${activeLanguage}&level=${effectiveLevel}&paper=${encodeURIComponent(selectedPaper)}`
      );
      if (!res.ok) throw new Error("Không tải được đề luyện thi");
      return res.json();
    },
  });

  const submitMutation = useMutation({
    mutationFn: async (payload: {
      score: number;
      totalQuestions: number;
      accuracy: number;
      durationSeconds: number;
      weakTags: string[];
    }) => {
      const res = await fetch("/api/exam", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          languageCode: activeLanguage,
          levelTag: effectiveLevel,
          mode,
          ...payload,
        }),
      });
      if (!res.ok) throw new Error("Không thể lưu kết quả thi");
      return res.json();
    },
    onSuccess: (res) => {
      setEarnedXp(res.xpEarned);
      refetch();
    },
  });

  useEffect(() => {
    if (!started || submitted || mode !== "timed_mock") return;
    const t = setInterval(() => {
      setTimeLeft((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => clearInterval(t);
  }, [started, submitted, mode]);

  const questions = data?.questions ?? [];

  const handleFinish = () => {
    const correctCount = questions.filter((q) => {
      const picked = answers[q.id];
      return q.options.some((o) => o.id === picked && o.isCorrect);
    }).length;
    const accuracy =
      questions.length > 0
        ? Math.round((correctCount / questions.length) * 100)
        : 0;
    const weakTags = Array.from(
      new Set(
        questions
          .filter((q) => {
            const picked = answers[q.id];
            return !q.options.some((o) => o.id === picked && o.isCorrect);
          })
          .map((q) => q.tag)
      )
    );
    const durationSeconds = Math.max(
      5,
      Math.round((Date.now() - startTs) / 1000)
    );
    setSubmitted(true);
    submitMutation.mutate({
      score: accuracy,
      totalQuestions: questions.length,
      accuracy,
      durationSeconds,
      weakTags,
    });
  };

  const isJa = activeLanguage === "ja";
  const levels = isJa
    ? ["JLPT-N5-ref", "JLPT-N4-ref", "JLPT-N3-ref", "JLPT-N2-ref"]
    : ["HSK1-ref", "HSK2-ref", "HSK3-ref"];

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-border bg-surface p-6 space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant={activeLanguage}>
            Exam Center · {isJa ? "Khung JLPT N5–N2" : "Khung HSK 1–3"}
          </Badge>
          <Badge variant="warning">Đề luyện tập tham khảo (Không phải đề thi chính thức)</Badge>
        </div>
        <h1 className="text-2xl font-semibold tracking-tight">
          Trung tâm Luyện thi & Kiểm tra năng lực
        </h1>
        <p className="text-sm text-muted">
          Tự động sinh đề kiểm tra Từ vựng & Ngữ pháp từ ngân hàng dữ liệu
          PostgreSQL, bấm giờ thi thử và lưu lịch sử điểm số để phân tích điểm
          yếu.
        </p>
      </div>

      {!started ? (
        <div className="grid gap-6 lg:grid-cols-12">
          <Card className="lg:col-span-7">
            <CardHeader>
              <CardTitle>Cấu hình bài thi thử</CardTitle>
            </CardHeader>
            <CardContent className="space-y-5">
              <div className="space-y-2">
                <p className="text-sm font-medium">Chọn cấp độ</p>
                <div className="flex flex-wrap gap-2">
                  {levels.map((lvl) => (
                    <Button
                      key={lvl}
                      size="sm"
                      variant={effectiveLevel === lvl ? "default" : "outline"}
                      onClick={() => {
                        setLevel(lvl);
                        setSelectedPaper("paper-1");
                      }}
                    >
                      {lvl.replace("JLPT-", "").replace("-ref", "")}
                    </Button>
                  ))}
                </div>
              </div>

              {(data?.papers?.length ?? 0) > 0 && (
                <div className="space-y-2">
                  <p className="text-sm font-medium">
                    Chọn bộ đề chuẩn cấu trúc JLPT (Mondai 1–4)
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {data?.papers?.map((p) => (
                      <Button
                        key={p.id}
                        size="sm"
                        variant={
                          (data?.activePaper ?? selectedPaper) === p.id
                            ? "default"
                            : "outline"
                        }
                        onClick={() => setSelectedPaper(p.id)}
                      >
                        {p.title.replace(/^Đề chuẩn JLPT N\d — /, "")} ({p.questionCount} câu)
                      </Button>
                    ))}
                    <Button
                      size="sm"
                      variant={selectedPaper === "random" ? "default" : "outline"}
                      onClick={() => setSelectedPaper("random")}
                    >
                      Ngẫu nhiên 20 câu
                    </Button>
                  </div>
                </div>
              )}

              <div className="space-y-2">
                <p className="text-sm font-medium">Chế độ làm bài</p>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setMode("timed_mock")}
                    className={cn(
                      "rounded-xl border p-3.5 text-left cursor-pointer",
                      mode === "timed_mock"
                        ? "border-primary bg-primary-soft/50"
                        : "border-border"
                    )}
                  >
                    <p className="text-sm font-semibold">Thi thử bấm giờ</p>
                    <p className="text-xs text-muted">5 phút · Giả lập áp lực phòng thi</p>
                  </button>
                  <button
                    type="button"
                    onClick={() => setMode("practice")}
                    className={cn(
                      "rounded-xl border p-3.5 text-left cursor-pointer",
                      mode === "practice"
                        ? "border-primary bg-primary-soft/50"
                        : "border-border"
                    )}
                  >
                    <p className="text-sm font-semibold">Luyện tập tự do</p>
                    <p className="text-xs text-muted">Không giới hạn thời gian</p>
                  </button>
                </div>
              </div>

              {isLoading ? (
                <Skeleton className="h-10 w-full" />
              ) : (
                <Button
                  size="lg"
                  className="w-full"
                  disabled={questions.length === 0}
                  onClick={() => {
                    setAnswers({});
                    setSubmitted(false);
                    setEarnedXp(null);
                    setTimeLeft(Math.max(300, questions.length * 45));
                    setStartTs(Date.now());
                    setStarted(true);
                  }}
                >
                  <ClipboardCheck className="h-4 w-4" />
                  Bắt đầu bài thi ({questions.length} câu · {effectiveLevel})
                </Button>
              )}
            </CardContent>
          </Card>

          <Card className="lg:col-span-5">
            <CardHeader>
              <CardTitle className="text-base">Lịch sử thi gần đây</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2.5">
              {(data?.history ?? []).length === 0 ? (
                <p className="text-sm text-muted">
                  Bạn chưa có lượt thi thử nào cho ngôn ngữ này.
                </p>
              ) : (
                data!.history.map((h) => (
                  <div
                    key={h.id}
                    className="flex items-center justify-between rounded-lg border border-border p-3 text-xs"
                  >
                    <div>
                      <p className="font-semibold">
                        {h.level_tag} ({h.mode === "timed_mock" ? "Thi thử" : "Luyện tập"})
                      </p>
                      <p className="text-muted">
                        {new Date(h.completed_at).toLocaleString("vi-VN")}
                      </p>
                    </div>
                    <Badge variant={h.accuracy >= 70 ? "success" : "warning"}>
                      {h.accuracy}% ({h.total_questions} câu)
                    </Badge>
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </div>
      ) : (
        <div className="mx-auto max-w-3xl space-y-5">
          <div className="sticky top-16 z-20 flex items-center justify-between rounded-xl border border-border bg-surface p-4 shadow-xs">
            <div className="flex items-center gap-2">
              <Badge variant={activeLanguage}>{effectiveLevel}</Badge>
              <span className="text-xs text-muted">
                Đã chọn {Object.keys(answers).length}/{questions.length} câu
              </span>
            </div>
            <div className="flex items-center gap-2">
              {mode === "timed_mock" ? (
                <Badge variant="outline">
                  <Clock className="h-3.5 w-3.5" />
                  {Math.floor(timeLeft / 60)}:
                  {String(timeLeft % 60).padStart(2, "0")}
                </Badge>
              ) : null}
              {!submitted ? (
                <Button size="sm" onClick={handleFinish}>
                  Nộp bài thi
                </Button>
              ) : (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    setStarted(false);
                    refetch();
                  }}
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Đề khác
                </Button>
              )}
            </div>
          </div>

          {submitted ? (
            <Card className="border-success/40 bg-success-soft/30">
              <CardContent className="flex items-center justify-between p-5">
                <div className="flex items-center gap-3">
                  <Award className="h-8 w-8 text-success" />
                  <div>
                    <p className="font-semibold">
                      Kết quả:{" "}
                      {
                        questions.filter((q) =>
                          q.options.some(
                            (o) => o.id === answers[q.id] && o.isCorrect
                          )
                        ).length
                      }
                      /{questions.length} câu đúng
                    </p>
                    <p className="text-xs text-muted">
                      Đã lưu lịch sử vào PostgreSQL · +{earnedXp ?? 0} XP
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          ) : null}

          <div className="space-y-4">
            {questions.map((q, i) => {
              const picked = answers[q.id];
              return (
                <Card key={q.id}>
                  <CardContent className="space-y-3 p-5">
                    <div className="flex items-center justify-between text-xs text-muted">
                      <span>
                        Câu {i + 1} ·{" "}
                        {q.skill === "vocabulary" ? "Từ vựng" : "Ngữ pháp"}
                      </span>
                      <Badge variant="outline">{q.tag}</Badge>
                    </div>
                    <p className="text-sm font-medium">{q.prompt}</p>
                    <div className="rounded-lg bg-surface-subtle/60 px-3 py-2">
                      <p
                        className={cn(
                          "text-xl font-semibold",
                          isJa ? "font-ja" : "font-zh"
                        )}
                      >
                        {q.nativeText}
                      </p>
                      {q.reading ? (
                        <p className="text-xs text-muted">{q.reading}</p>
                      ) : null}
                    </div>
                    <div className="grid gap-2 sm:grid-cols-2">
                      {q.options.map((opt) => {
                        const isPicked = picked === opt.id;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            disabled={submitted}
                            onClick={() =>
                              setAnswers((prev) => ({
                                ...prev,
                                [q.id]: opt.id,
                              }))
                            }
                            className={cn(
                              "flex items-center justify-between rounded-lg border px-3 py-2.5 text-left text-xs cursor-pointer",
                              isPicked
                                ? "border-primary bg-primary-soft/60 font-medium"
                                : "border-border bg-surface hover:bg-surface-subtle",
                              submitted &&
                                opt.isCorrect &&
                                "border-success bg-success-soft/70",
                              submitted &&
                                isPicked &&
                                !opt.isCorrect &&
                                "border-danger bg-danger-soft/70"
                            )}
                          >
                            <span>{opt.label}</span>
                            {submitted && opt.isCorrect ? (
                              <CheckCircle2 className="h-4 w-4 text-success shrink-0" />
                            ) : submitted && isPicked && !opt.isCorrect ? (
                              <XCircle className="h-4 w-4 text-danger shrink-0" />
                            ) : null}
                          </button>
                        );
                      })}
                    </div>
                    {submitted ? (
                      <p className="text-xs text-muted border-t border-border pt-2">
                        {q.explanation}
                      </p>
                    ) : null}
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
