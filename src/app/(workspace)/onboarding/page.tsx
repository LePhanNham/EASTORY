"use client";

import { ArrowRight, CheckCircle2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import type {
  DailyGoalMinutes,
  GoalType,
  LanguageCode,
  ProficiencyLevel,
} from "@/types/domain";

const PLACEMENT_QUESTIONS: Record<
  LanguageCode,
  Array<{
    id: string;
    question: string;
    options: Array<{ label: string; value: string; correct?: boolean }>;
  }>
> = {
  ja: [
    {
      id: "pj1",
      question: "'こんにちは' có nghĩa là gì?",
      options: [
        { label: "Xin chào (ban ngày)", value: "a", correct: true },
        { label: "Tạm biệt", value: "b" },
        { label: "Cảm ơn", value: "c" },
      ],
    },
    {
      id: "pj2",
      question: "Chữ Kanji '水' đọc là gì?",
      options: [
        { label: "やま (yama)", value: "a" },
        { label: "みず (mizu)", value: "b", correct: true },
        { label: "わたし (watashi)", value: "c" },
      ],
    },
  ],
  zh: [
    {
      id: "pz1",
      question: "'谢谢 (xièxie)' có nghĩa là gì?",
      options: [
        { label: "Xin lỗi", value: "a" },
        { label: "Cảm ơn", value: "b", correct: true },
        { label: "Tạm biệt", value: "c" },
      ],
    },
    {
      id: "pz2",
      question: "Chữ Hán '山' (shān) có nghĩa là gì?",
      options: [
        { label: "Sông", value: "a" },
        { label: "Nước", value: "b" },
        { label: "Núi", value: "c", correct: true },
      ],
    },
  ],
};

export default function OnboardingPage() {
  const router = useRouter();
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [languageCode, setLanguageCode] = useState<LanguageCode>("ja");
  const [currentLevel, setCurrentLevel] =
    useState<ProficiencyLevel>("beginner");
  const [goalType, setGoalType] = useState<GoalType>("communication");
  const [dailyGoalMinutes, setDailyGoalMinutes] =
    useState<DailyGoalMinutes>(10);
  const [takePlacement, setTakePlacement] = useState(false);
  const [placementAnswers, setPlacementAnswers] = useState<
    Record<string, string>
  >({});
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async () => {
    setSubmitting(true);
    setError(null);
    let placementScore: number | null = null;

    if (takePlacement) {
      const qs = PLACEMENT_QUESTIONS[languageCode];
      const correctCount = qs.filter((q) => {
        const chosen = placementAnswers[q.id];
        return q.options.some((o) => o.value === chosen && o.correct);
      }).length;
      placementScore = Math.round((correctCount / qs.length) * 100);
    }

    try {
      const res = await fetch("/api/onboarding", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          languageCode,
          currentLevel,
          goalType,
          dailyGoalMinutes,
          placementScore,
        }),
      });
      if (!res.ok) {
        const data = await res.json();
        setError(data.error?.message ?? "Không thể lưu thiết lập.");
        return;
      }
      router.push("/dashboard");
      router.refresh();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-2xl space-y-6 py-4">
      <div className="space-y-2">
        <Badge variant="primary">Bước {step} / 3</Badge>
        <h1 className="text-2xl font-semibold tracking-tight">
          Thiết lập lộ trình học cá nhân hóa
        </h1>
        <p className="text-sm text-muted">
          Bạn có thể học cả tiếng Nhật và tiếng Trung trên cùng tài khoản — tiến
          độ mỗi ngôn ngữ luôn được lưu độc lập.
        </p>
      </div>

      {step === 1 ? (
        <Card>
          <CardHeader>
            <CardTitle>1. Bạn muốn bắt đầu với ngôn ngữ nào?</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => setLanguageCode("ja")}
                className={cn(
                  "rounded-xl border p-5 text-left transition-colors cursor-pointer",
                  languageCode === "ja"
                    ? "border-ja bg-ja-soft/60"
                    : "border-border bg-surface hover:bg-surface-subtle"
                )}
              >
                <span className="font-ja text-2xl font-semibold text-ja">
                  日本語
                </span>
                <p className="mt-2 font-semibold">Tiếng Nhật</p>
                <p className="mt-1 text-xs text-muted">
                  Hiragana, Katakana, Kanji & giao tiếp (JLPT N5 tham khảo)
                </p>
              </button>

              <button
                type="button"
                onClick={() => setLanguageCode("zh")}
                className={cn(
                  "rounded-xl border p-5 text-left transition-colors cursor-pointer",
                  languageCode === "zh"
                    ? "border-zh bg-zh-soft/60"
                    : "border-border bg-surface hover:bg-surface-subtle"
                )}
              >
                <span className="font-zh text-2xl font-semibold text-zh">
                  中文
                </span>
                <p className="mt-2 font-semibold">Tiếng Trung</p>
                <p className="mt-1 text-xs text-muted">
                  Pinyin, thanh điệu, chữ Hán & hội thoại (HSK 1 demo)
                </p>
              </button>
            </div>

            <div className="flex justify-end">
              <Button onClick={() => setStep(2)}>
                Tiếp tục
                <ArrowRight className="h-4 w-4" />
              </Button>
            </div>
          </CardContent>
        </Card>
      ) : null}

      {step === 2 ? (
        <Card>
          <CardHeader>
            <CardTitle>2. Trình độ và mục tiêu của bạn</CardTitle>
          </CardHeader>
          <CardContent className="space-y-5">
            <div className="space-y-2">
              <p className="text-sm font-medium">Trình độ hiện tại</p>
              <div className="grid gap-2 sm:grid-cols-3">
                {[
                  { id: "beginner", label: "Mới bắt đầu" },
                  { id: "elementary", label: "Đã biết cơ bản" },
                  { id: "intermediate", label: "Trung cấp" },
                ].map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() =>
                      setCurrentLevel(item.id as ProficiencyLevel)
                    }
                    className={cn(
                      "rounded-lg border px-3 py-2.5 text-sm font-medium cursor-pointer",
                      currentLevel === item.id
                        ? "border-primary bg-primary-soft text-primary"
                        : "border-border bg-surface hover:bg-surface-subtle"
                    )}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <p className="text-sm font-medium">Mục tiêu chính</p>
              <div className="grid gap-2 sm:grid-cols-3">
                {[
                  { id: "communication", label: "Giao tiếp" },
                  { id: "travel", label: "Du lịch" },
                  { id: "work", label: "Công việc" },
                  { id: "study_abroad", label: "Du học" },
                  { id: "exam", label: "Luyện thi" },
                ].map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setGoalType(item.id as GoalType)}
                    className={cn(
                      "rounded-lg border px-3 py-2.5 text-sm font-medium cursor-pointer",
                      goalType === item.id
                        ? "border-primary bg-primary-soft text-primary"
                        : "border-border bg-surface hover:bg-surface-subtle"
                    )}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex justify-between">
              <Button variant="outline" onClick={() => setStep(1)}>
                Quay lại
              </Button>
              <Button onClick={() => setStep(3)}>
                Tiếp tục
                <ArrowRight className="h-4 w-4" />
              </Button>
            </div>
          </CardContent>
        </Card>
      ) : null}

      {step === 3 ? (
        <Card>
          <CardHeader>
            <CardTitle>3. Mục tiêu mỗi ngày & Kiểm tra đầu vào (tùy chọn)</CardTitle>
          </CardHeader>
          <CardContent className="space-y-5">
            <div className="space-y-2">
              <p className="text-sm font-medium">Thời gian học mỗi ngày</p>
              <div className="grid grid-cols-4 gap-2">
                {([5, 10, 15, 30] as DailyGoalMinutes[]).map((mins) => (
                  <button
                    key={mins}
                    type="button"
                    onClick={() => setDailyGoalMinutes(mins)}
                    className={cn(
                      "rounded-lg border py-2.5 text-sm font-medium cursor-pointer",
                      dailyGoalMinutes === mins
                        ? "border-primary bg-primary-soft text-primary"
                        : "border-border bg-surface hover:bg-surface-subtle"
                    )}
                  >
                    {mins} phút
                  </button>
                ))}
              </div>
            </div>

            <div className="rounded-xl border border-border bg-surface-subtle p-4 space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium">
                    Kiểm tra nhanh đầu vào (2 câu)
                  </p>
                  <p className="text-xs text-muted">
                    Tùy chọn: giúp ghi nhận điểm xuất phát của bạn.
                  </p>
                </div>
                <Button
                  type="button"
                  variant={takePlacement ? "secondary" : "outline"}
                  size="sm"
                  onClick={() => setTakePlacement((v) => !v)}
                >
                  {takePlacement ? "Bỏ qua bài test" : "Làm bài test nhanh"}
                </Button>
              </div>

              {takePlacement ? (
                <div className="space-y-4 pt-2 border-t border-border">
                  {PLACEMENT_QUESTIONS[languageCode].map((q) => (
                    <div key={q.id} className="space-y-2">
                      <p className="text-sm font-medium">{q.question}</p>
                      <div className="grid gap-1.5">
                        {q.options.map((opt) => (
                          <button
                            key={opt.value}
                            type="button"
                            onClick={() =>
                              setPlacementAnswers((prev) => ({
                                ...prev,
                                [q.id]: opt.value,
                              }))
                            }
                            className={cn(
                              "rounded-lg border px-3 py-2 text-left text-sm cursor-pointer",
                              placementAnswers[q.id] === opt.value
                                ? "border-primary bg-surface font-medium"
                                : "border-border bg-surface/60"
                            )}
                          >
                            {opt.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              ) : null}
            </div>

            {error ? (
              <p className="rounded-lg bg-danger-soft px-3 py-2 text-xs text-danger">
                {error}
              </p>
            ) : null}

            <div className="flex justify-between">
              <Button variant="outline" onClick={() => setStep(2)}>
                Quay lại
              </Button>
              <Button onClick={handleSubmit} disabled={submitting}>
                <CheckCircle2 className="h-4 w-4" />
                {submitting ? "Đang tạo lộ trình..." : "Hoàn tất & Vào học"}
              </Button>
            </div>
          </CardContent>
        </Card>
      ) : null}
    </div>
  );
}
