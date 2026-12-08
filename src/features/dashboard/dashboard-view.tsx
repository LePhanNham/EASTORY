"use client";

import { useQuery } from "@tanstack/react-query";
import {
  ArrowRight,
  BookOpen,
  Compass,
  Flame,
  Layers,
  Play,
  Sparkles,
  Target,
  Trophy,
} from "lucide-react";
import Link from "next/link";
import {
  Bar,
  BarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ErrorState, Skeleton } from "@/components/ui/state-blocks";
import type { DashboardPayload } from "@/lib/repositories/types";
import { computeLevelFromXp } from "@/lib/utils";
import { useAppStore } from "@/stores/app-store";

const WEEK_DAYS = ["T2", "T3", "T4", "T5", "T6", "T7", "CN"];

export function DashboardView({
  displayName,
  initialDashboard,
}: {
  displayName: string;
  initialDashboard: DashboardPayload;
}) {
  const activeLanguage = useAppStore((s) => s.activeLanguage);

  const { data, isLoading, isError, refetch } = useQuery<{
    dashboard: DashboardPayload;
  }>({
    queryKey: ["dashboard", activeLanguage],
    queryFn: async () => {
      const res = await fetch(`/api/dashboard?language=${activeLanguage}`);
      if (!res.ok) throw new Error("Không thể tải dữ liệu Dashboard");
      return res.json();
    },
    initialData:
      activeLanguage === initialDashboard.languageCode
        ? { dashboard: initialDashboard }
        : undefined,
  });

  if (isLoading && !data) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-24 w-full" />
        <div className="grid gap-6 lg:grid-cols-12">
          <Skeleton className="h-80 lg:col-span-8" />
          <Skeleton className="h-80 lg:col-span-4" />
        </div>
      </div>
    );
  }

  if (isError || !data) {
    return (
      <ErrorState
        message="Không thể tải thông tin tổng quan học tập."
        onRetry={() => refetch()}
      />
    );
  }

  const d = data.dashboard;
  const isJa = d.languageCode === "ja";
  const greetingNative = isJa ? "こんにちは" : "你好";
  const levelInfo = computeLevelFromXp(d.stats.total_xp);
  const dailyGoal = d.userLanguage?.daily_goal_minutes ?? 10;
  const dailyGoalPercent = Math.min(
    100,
    Math.round((d.stats.today_minutes / dailyGoal) * 100)
  );

  const chartData = WEEK_DAYS.map((day, idx) => ({
    day,
    minutes: d.stats.weekly_minutes[idx] ?? 0,
  }));

  return (
    <div className="space-y-6">
      {/* Greeting Header */}
      <div className="flex flex-col justify-between gap-4 rounded-xl border border-border bg-surface p-6 sm:flex-row sm:items-center">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <Badge variant={d.languageCode}>
              {isJa ? "Tiếng Nhật · JLPT N5 (Tham khảo)" : "Tiếng Trung · HSK 1 (Demo)"}
            </Badge>
            {!d.userLanguage?.onboarding_completed ? (
              <Link href="/onboarding">
                <Badge variant="warning">Hoàn tất mục tiêu học</Badge>
              </Link>
            ) : null}
          </div>
          <h1 className="text-2xl font-semibold tracking-tight">
            <span className={isJa ? "font-ja text-ja mr-2" : "font-zh text-zh mr-2"}>
              {greetingNative},
            </span>
            {displayName}!
          </h1>
          <p className="text-sm text-muted">
            Mục tiêu hôm nay: {d.stats.today_minutes} / {dailyGoal} phút học tập.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {d.nextLesson ? (
            <Link href={`/lessons/${d.nextLesson.lesson.id}`}>
              <Button>
                <Play className="h-4 w-4" />
                Học tiếp ngay
              </Button>
            </Link>
          ) : null}
          <Link href="/flashcards">
            <Button variant="outline">
              <Layers className="h-4 w-4" />
              Ôn {d.dueFlashcardsCount} thẻ FSRS
            </Button>
          </Link>
        </div>
      </div>

      {/* Main 2-column Desktop Layout */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Main Column */}
        <div className="space-y-6 lg:col-span-8">
          {/* Active Lesson Card */}
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <div>
                <p className="text-xs font-medium uppercase tracking-wider text-muted">
                  Bài học đề xuất tiếp theo
                </p>
                <CardTitle className="mt-1 text-lg">
                  {d.nextLesson
                    ? d.nextLesson.lesson.title
                    : "Chưa có bài học khả dụng"}
                </CardTitle>
              </div>
              <Badge variant="primary">
                +{d.nextLesson?.lesson.xp_reward ?? 0} XP
              </Badge>
            </CardHeader>
            <CardContent className="space-y-4">
              {d.nextLesson ? (
                <>
                  <p className="text-sm text-muted">
                    {d.nextLesson.courseTitle} · {d.nextLesson.unitTitle}
                  </p>
                  <p className="text-sm">{d.nextLesson.lesson.description}</p>
                  <div className="flex items-center justify-between pt-1">
                    <span className="text-xs text-muted">
                      Ước tính {d.nextLesson.lesson.estimated_minutes} phút
                    </span>
                    <Link href={`/lessons/${d.nextLesson.lesson.id}`}>
                      <Button size="sm">
                        Bắt đầu bài học
                        <ArrowRight className="h-4 w-4" />
                      </Button>
                    </Link>
                  </div>
                </>
              ) : (
                <p className="text-sm text-muted">
                  Hãy vào trang Lộ trình hoặc Admin để xuất bản bài học mới.
                </p>
              )}
            </CardContent>
          </Card>

          {/* Weekly Study Chart */}
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle>Thời gian học trong tuần (phút)</CardTitle>
                <p className="text-xs text-muted">
                  Theo dõi nhịp học tập độc lập cho{" "}
                  {isJa ? "Tiếng Nhật" : "Tiếng Trung"}
                </p>
              </div>
              <Badge variant="outline">Tuần hiện tại</Badge>
            </CardHeader>
            <CardContent className="h-56">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData}>
                  <XAxis
                    dataKey="day"
                    stroke="#777777"
                    fontSize={12}
                    tickLine={false}
                    axisLine={false}
                  />
                  <YAxis
                    stroke="#777777"
                    fontSize={12}
                    tickLine={false}
                    axisLine={false}
                    width={28}
                  />
                  <Tooltip
                    cursor={{ fill: "rgba(0,0,0,0.04)" }}
                    contentStyle={{
                      borderRadius: 10,
                      borderColor: "#E6E3DC",
                      fontSize: 12,
                    }}
                  />
                  <Bar
                    dataKey="minutes"
                    name="Phút"
                    fill={isJa ? "#3F5E96" : "#C84B31"}
                    radius={[6, 6, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          {/* Weakness & Recommendations */}
          <Card>
            <CardHeader>
              <CardTitle>Gợi ý ôn tập từ lỗi sai</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {d.weakTags.length === 0 && d.recommendedVocab.length === 0 ? (
                <p className="text-sm text-muted">
                  Chưa ghi nhận lỗi sai gần đây. Hoàn thành bài học để hệ thống
                  phân tích điểm yếu theo chủ điểm kiến thức.
                </p>
              ) : (
                <div className="space-y-3">
                  {d.weakTags.length > 0 ? (
                    <div className="flex flex-wrap gap-2">
                      {d.weakTags.map((wt) => (
                        <Badge key={wt.tag} variant="warning">
                          Chủ điểm cần ôn: {wt.tag} ({wt.mistakes} lỗi)
                        </Badge>
                      ))}
                    </div>
                  ) : null}
                  {d.recommendedVocab.length > 0 ? (
                    <div className="grid gap-2 sm:grid-cols-2">
                      {d.recommendedVocab.map((v) => (
                        <div
                          key={v.id}
                          className="flex items-center justify-between rounded-lg border border-border p-3"
                        >
                          <div>
                            <p
                              className={
                                isJa
                                  ? "font-ja font-semibold"
                                  : "font-zh font-semibold"
                              }
                            >
                              {v.term}
                            </p>
                            <p className="text-xs text-muted">
                              {v.reading_primary} · {v.meaning_vi}
                            </p>
                          </div>
                          <Link href="/flashcards">
                            <Button variant="ghost" size="sm">
                              Ôn ngay
                            </Button>
                          </Link>
                        </div>
                      ))}
                    </div>
                  ) : null}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Right Rail: Stats, Streak, Daily Goal, Quick Access */}
        <div className="space-y-5 lg:col-span-4">
          {/* Streak & XP */}
          <Card>
            <CardContent className="space-y-4 p-5">
              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-lg border border-border bg-surface-subtle p-3">
                  <div className="flex items-center gap-1.5 text-xs text-muted">
                    <Flame className="h-4 w-4 text-warning" />
                    Daily Streak
                  </div>
                  <p className="mt-1 text-2xl font-semibold">
                    {d.stats.current_streak} ngày
                  </p>
                </div>
                <div className="rounded-lg border border-border bg-surface-subtle p-3">
                  <div className="flex items-center gap-1.5 text-xs text-muted">
                    <Trophy className="h-4 w-4 text-primary" />
                    Level {levelInfo.level}
                  </div>
                  <p className="mt-1 text-2xl font-semibold">
                    {d.stats.total_xp} XP
                  </p>
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="flex justify-between text-xs text-muted">
                  <span>Tiến độ lên Level {levelInfo.level + 1}</span>
                  <span>
                    {levelInfo.currentLevelXp}/{levelInfo.nextLevelXp} XP
                  </span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-surface-subtle">
                  <div
                    className="h-full rounded-full bg-primary transition-all"
                    style={{ width: `${levelInfo.progressPercent}%` }}
                  />
                </div>
              </div>

              <div className="space-y-1.5 pt-1">
                <div className="flex justify-between text-xs text-muted">
                  <span className="flex items-center gap-1">
                    <Target className="h-3.5 w-3.5 text-success" />
                    Mục tiêu hôm nay
                  </span>
                  <span>{dailyGoalPercent}%</span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-surface-subtle">
                  <div
                    className="h-full rounded-full bg-success transition-all"
                    style={{ width: `${dailyGoalPercent}%` }}
                  />
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Vocab & Flashcard Summary */}
          <Card>
            <CardContent className="grid grid-cols-2 gap-3 p-5">
              <div>
                <p className="text-xs text-muted">Từ đang theo dõi</p>
                <p className="mt-1 text-xl font-semibold">
                  {d.learnedVocabCount}
                </p>
              </div>
              <div>
                <p className="text-xs text-muted">Thẻ cần ôn (FSRS)</p>
                <p className="mt-1 text-xl font-semibold text-primary">
                  {d.dueFlashcardsCount}
                </p>
              </div>
            </CardContent>
          </Card>

          {/* Daily Challenge */}
          <Card>
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between">
                <CardTitle className="flex items-center gap-1.5 text-sm">
                  <Sparkles className="h-4 w-4 text-warning" />
                  Daily Challenge
                </CardTitle>
                <Badge
                  variant={d.dailyChallenge.completed ? "success" : "outline"}
                >
                  {d.dailyChallenge.completed
                    ? "Đã hoàn thành"
                    : `+${d.dailyChallenge.xpReward} XP`}
                </Badge>
              </div>
            </CardHeader>
            <CardContent className="space-y-2">
              <p className="text-sm font-medium">{d.dailyChallenge.title}</p>
              <p className="text-xs text-muted">
                {d.dailyChallenge.description}
              </p>
            </CardContent>
          </Card>

          {/* Quick Actions */}
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm">Truy cập nhanh</CardTitle>
            </CardHeader>
            <CardContent className="grid gap-2">
              <Link href="/journey">
                <Button variant="outline" className="w-full justify-start" size="sm">
                  <Compass className="h-4 w-4" />
                  Bản đồ Learning Journey
                </Button>
              </Link>
              <Link href="/vocabulary">
                <Button variant="outline" className="w-full justify-start" size="sm">
                  <BookOpen className="h-4 w-4" />
                  Kho từ vựng & Ngữ âm
                </Button>
              </Link>
              <Link href="/flashcards">
                <Button variant="outline" className="w-full justify-start" size="sm">
                  <Layers className="h-4 w-4" />
                  Ôn tập Smart Flashcards
                </Button>
              </Link>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
