"use client";

import { useQuery } from "@tanstack/react-query";
import {
  ArrowRight,
  BookOpen,
  Compass,
  Crown,
  Flame,
  Gamepad2,
  GraduationCap,
  Layers,
  PenTool,
  Play,
  ScrollText,
  Stamp,
  Trophy,
} from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import {
  Area,
  AreaChart,
  PolarAngleAxis,
  PolarGrid,
  Radar,
  RadarChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  AnimatedNumber,
  HairlineProgress,
} from "@/components/motion/editorial-motion";
import { KanaReferenceBoard } from "@/components/learning/kana-reference-board";
import { HankoStamp } from "@/components/signature/hanko-stamp";
import { EastoryOrbitCanvas } from "@/components/three/eastory-orbit-canvas";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ErrorState, Skeleton } from "@/components/ui/state-blocks";
import type { DashboardPayload } from "@/lib/repositories/types";
import type { PassportPayload } from "@/lib/signature/passport-service";
import {
  EDITORIAL_PALETTES,
  getPaletteMeta,
  type EditorialPaletteId,
} from "@/lib/theme/palettes";
import { cn, computeLevelFromXp } from "@/lib/utils";
import { useAppStore } from "@/stores/app-store";

const WEEK_DAYS = ["T2", "T3", "T4", "T5", "T6", "T7", "CN"];

type ChartTab = "cadence" | "radar" | "topics";

export function DashboardView({
  displayName,
  initialDashboard,
}: {
  displayName: string;
  initialDashboard: DashboardPayload;
}) {
  const { activeLanguage, theme, palette, setPalette } = useAppStore();
  const [selectedSealId, setSelectedSealId] = useState<string | null>(null);
  const [selectedSkillKey, setSelectedSkillKey] = useState<string>("lessons");
  const [chartTab, setChartTab] = useState<ChartTab>("cadence");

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

  const { data: passportData } = useQuery<{ passport: PassportPayload }>({
    queryKey: ["passport", activeLanguage],
    queryFn: async () => {
      const res = await fetch(`/api/passport?language=${activeLanguage}`);
      if (!res.ok) throw new Error("Không thể tải ấn triện");
      return res.json();
    },
  });

  const handlePaletteSelect = async (nextPalette: EditorialPaletteId) => {
    const meta = getPaletteMeta(nextPalette);
    setPalette(nextPalette);
    if (meta.polarity !== theme) {
      await fetch("/api/preferences", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ theme: meta.polarity }),
      });
    }
  };

  if (isLoading && !data) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-20 w-full" />
        <div className="grid gap-6 lg:grid-cols-12">
          <Skeleton className="h-96 lg:col-span-7" />
          <Skeleton className="h-96 lg:col-span-5" />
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
  const t = d.telemetry;
  const isJa = d.languageCode === "ja";
  const levelInfo = computeLevelFromXp(d.stats.total_xp);
  const dailyGoal = d.userLanguage?.daily_goal_minutes ?? 10;
  const dailyGoalPct = Math.min(
    100,
    Math.round((d.stats.today_minutes / Math.max(1, dailyGoal)) * 100)
  );
  const paletteMeta = getPaletteMeta(palette);
  const accentStroke = paletteMeta.swatchAccent;

  const seals = passportData?.passport.seals ?? [];
  const activeSeal =
    seals.find((s) => s.id === selectedSealId) ??
    seals.find((s) => s.unlocked) ??
    seals[0];

  const weeklyChartData = WEEK_DAYS.map((day, idx) => ({
    day,
    minutes: d.stats.weekly_minutes[idx] ?? 0,
  }));

  const radarData = t.skillBalance.map((item) => ({
    subject: item.label,
    score: Math.max(6, item.score),
    realScore: item.score,
    detail: item.detail,
  }));

  const memoryTotal = Math.max(1, t.memoryDistribution.totalCards);
  const memorySegments = [
    {
      label: "Mới",
      count: t.memoryDistribution.newCount,
      colorClass: "bg-muted/40",
    },
    {
      label: "Đang học",
      count: t.memoryDistribution.learningCount,
      colorClass: "bg-warning",
    },
    {
      label: "Ôn định kỳ",
      count: t.memoryDistribution.reviewCount,
      colorClass: "bg-success",
    },
    {
      label: "Củng cố",
      count: t.memoryDistribution.relearningCount,
      colorClass: "bg-primary",
    },
  ];

  const learningModes = [
    {
      href: "/journey",
      title: isJa ? "Lộ trình Kana đến N2" : "Lộ trình HSK 1–3",
      stat: `${t.catalogTotals.completedLessonsCount}/${t.catalogTotals.lessonCount} bài học`,
      icon: Compass,
    },
    {
      href: "/vocabulary",
      title: "Từ vựng theo chủ đề",
      stat: `${t.catalogTotals.vocabCount.toLocaleString("vi-VN")} từ trong ${t.catalogTotals.topicCount} chủ đề`,
      icon: BookOpen,
    },
    {
      href: "/story",
      title: "Story Mode",
      stat: `${t.catalogTotals.completedStoriesCount}/${t.catalogTotals.storyCount} chương hội thoại`,
      icon: ScrollText,
    },
    {
      href: "/grammar",
      title: isJa ? "Ngữ pháp & Kanji" : "Ngữ pháp & Đối chiếu",
      stat: isJa
        ? `${t.catalogTotals.grammarCount} mẫu ngữ pháp, ${t.catalogTotals.kanjiCount} Kanji`
        : `${t.catalogTotals.grammarCount} mẫu ngữ pháp`,
      icon: GraduationCap,
    },
    {
      href: "/writing",
      title: "Viết & Nghe nói",
      stat: "Thứ tự nét viết và luyện nghe",
      icon: PenTool,
    },
    {
      href: "/games",
      title: "Mini Games & Luyện thi",
      stat: `${t.activitySummary.gamesPlayed} lượt chơi, ${t.activitySummary.examsCompleted} đề thi`,
      icon: Gamepad2,
    },
  ];

  return (
    <div className="space-y-8">
      {/* Clean Top Greeting & Action Bar */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant={d.languageCode}>
              {isJa ? "Tiếng Nhật" : "Tiếng Trung"}
            </Badge>
            <Link href="/pricing">
              <Badge variant="outline" className="hover:border-primary/40">
                <Crown className="h-3 w-3 text-primary" />
                {t.plan === "free" ? "Gói Free" : "Eastory Plus"}
              </Badge>
            </Link>
            {!d.userLanguage?.onboarding_completed ? (
              <Link href="/onboarding">
                <Badge variant="warning">Hoàn tất mục tiêu học</Badge>
              </Link>
            ) : null}
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-foreground">
            Chào bạn, {displayName}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div
            className="flex items-center gap-1 rounded-lg border border-border bg-surface p-1"
            role="group"
            aria-label="Đổi chủ đề màu sắc"
          >
            {EDITORIAL_PALETTES.map((p) => {
              const active = palette === p.id;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => handlePaletteSelect(p.id)}
                  title={p.labelVi}
                  className={cn(
                    "flex items-center gap-1.5 rounded-md px-2 py-1 text-xs font-medium transition-colors cursor-pointer",
                    active
                      ? "bg-surface-subtle text-foreground"
                      : "text-muted hover:text-foreground"
                  )}
                >
                  <span
                    className="h-2.5 w-2.5 rounded-full border border-black/15"
                    style={{ backgroundColor: p.swatchAccent }}
                  />
                  <span className="hidden md:inline">{p.labelVi}</span>
                </button>
              );
            })}
          </div>

          {d.nextLesson ? (
            <Link href={`/lessons/${d.nextLesson.lesson.id}`}>
              <Button size="sm">
                <Play className="h-3.5 w-3.5" />
                Học tiếp ngay
              </Button>
            </Link>
          ) : null}
        </div>
      </div>

      {/* Main Focal Workspace */}
      <section className="grid gap-6 lg:grid-cols-12 items-start">
        {/* Left 7 Cols: Progress Summary + Tabbed Chart */}
        <div className="space-y-5 lg:col-span-7">
          <div className="grid grid-cols-3 gap-3">
            <Card className="p-4">
              <p className="flex items-center gap-1.5 text-xs text-muted">
                <Flame className="h-3.5 w-3.5 text-warning" />
                Chuỗi ngày
              </p>
              <p className="mt-1.5 text-2xl font-semibold">
                <AnimatedNumber value={d.stats.current_streak} />{" "}
                <span className="text-xs font-normal text-muted">ngày</span>
              </p>
            </Card>
            <Card className="p-4">
              <p className="flex items-center gap-1.5 text-xs text-muted">
                <Trophy className="h-3.5 w-3.5 text-primary" />
                Cấp {levelInfo.level}
              </p>
              <p className="mt-1.5 text-2xl font-semibold">
                <AnimatedNumber value={d.stats.total_xp} />{" "}
                <span className="text-xs font-normal text-muted">XP</span>
              </p>
            </Card>
            <Card className="p-4">
              <p className="flex items-center gap-1.5 text-xs text-muted">
                <Layers className="h-3.5 w-3.5 text-success" />
                Thẻ cần ôn
              </p>
              <p className="mt-1.5 text-2xl font-semibold">
                <AnimatedNumber value={d.dueFlashcardsCount} />{" "}
                <span className="text-xs font-normal text-muted">thẻ</span>
              </p>
            </Card>
          </div>

          <div className="space-y-1.5 px-1">
            <div className="flex items-center justify-between text-xs text-muted">
              <span>
                Mục tiêu hôm nay: {d.stats.today_minutes}/{dailyGoal} phút
              </span>
              <span className="tabular-nums font-medium text-foreground">
                {dailyGoalPct}%
              </span>
            </div>
            <HairlineProgress percent={dailyGoalPct} className="rounded-full" />
          </div>

          {/* Interactive Real-Data Visualization Card */}
          <Card>
            <CardHeader className="pb-2">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
                <div className="flex flex-wrap gap-1" role="tablist">
                  <button
                    type="button"
                    role="tab"
                    aria-selected={chartTab === "cadence"}
                    onClick={() => setChartTab("cadence")}
                    className={cn(
                      "rounded-lg px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer",
                      chartTab === "cadence"
                        ? "bg-primary-soft text-primary"
                        : "text-muted hover:text-foreground"
                    )}
                  >
                    Nhịp học 7 ngày
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={chartTab === "radar"}
                    onClick={() => setChartTab("radar")}
                    className={cn(
                      "rounded-lg px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer",
                      chartTab === "radar"
                        ? "bg-primary-soft text-primary"
                        : "text-muted hover:text-foreground"
                    )}
                  >
                    Cân bằng 5 kỹ năng
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={chartTab === "topics"}
                    onClick={() => setChartTab("topics")}
                    className={cn(
                      "rounded-lg px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer",
                      chartTab === "topics"
                        ? "bg-primary-soft text-primary"
                        : "text-muted hover:text-foreground"
                    )}
                  >
                    Phủ sóng Chủ đề & FSRS
                  </button>
                </div>

                <span className="text-xs text-muted tabular-nums">
                  {chartTab === "cadence"
                    ? `${t.activitySummary.weeklyTotalMinutes}/${t.activitySummary.weeklyGoalMinutes} phút`
                    : chartTab === "radar"
                      ? `Chính xác TB ${t.activitySummary.avgAccuracy}%`
                      : `Ghi nhớ ${t.memoryDistribution.retentionRate}%`}
                </span>
              </div>
            </CardHeader>

            <CardContent className="h-56 pt-2">
              {chartTab === "cadence" ? (
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={weeklyChartData}>
                    <defs>
                      <linearGradient id="eastoryMinutesGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor={accentStroke} stopOpacity={0.28} />
                        <stop offset="95%" stopColor={accentStroke} stopOpacity={0.02} />
                      </linearGradient>
                    </defs>
                    <XAxis
                      dataKey="day"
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
                      width={26}
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "var(--surface)",
                        borderColor: "var(--border)",
                        borderRadius: 8,
                        fontSize: 12,
                      }}
                    />
                    <ReferenceLine
                      y={dailyGoal}
                      stroke="var(--muted)"
                      strokeDasharray="3 3"
                    />
                    <Area
                      type="monotone"
                      dataKey="minutes"
                      name="Phút học"
                      stroke={accentStroke}
                      strokeWidth={2}
                      fill="url(#eastoryMinutesGrad)"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              ) : chartTab === "radar" ? (
                <ResponsiveContainer width="100%" height="100%">
                  <RadarChart data={radarData} outerRadius="70%">
                    <PolarGrid stroke="var(--border)" />
                    <PolarAngleAxis
                      dataKey="subject"
                      tick={{ fill: "var(--text-secondary)", fontSize: 11 }}
                    />
                    <Radar
                      name="Điểm thực tế"
                      dataKey="score"
                      stroke={accentStroke}
                      fill={accentStroke}
                      fillOpacity={0.22}
                      strokeWidth={2}
                    />
                    <Tooltip
                      formatter={(_val, _name, props) => [
                        `${props.payload.realScore}% (${props.payload.detail})`,
                        props.payload.subject,
                      ]}
                      contentStyle={{
                        backgroundColor: "var(--surface)",
                        borderColor: "var(--border)",
                        borderRadius: 8,
                        fontSize: 12,
                      }}
                    />
                  </RadarChart>
                </ResponsiveContainer>
              ) : (
                <div className="space-y-4">
                  <div className="space-y-1.5">
                    <div className="flex h-2 w-full overflow-hidden rounded-full bg-surface-subtle">
                      {memorySegments.map((seg) => {
                        const pct = (seg.count / memoryTotal) * 100;
                        if (pct <= 0) return null;
                        return (
                          <div
                            key={seg.label}
                            className={seg.colorClass}
                            style={{ width: `${pct}%` }}
                            title={`${seg.label}: ${seg.count} thẻ`}
                          />
                        );
                      })}
                    </div>
                    <div className="flex flex-wrap justify-between gap-2 text-xs text-muted tabular-nums">
                      {memorySegments.map((seg) => (
                        <span key={seg.label}>
                          {seg.label}: <strong className="text-foreground">{seg.count}</strong>
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-2.5 border-t border-border pt-3">
                    {t.topicCoverage.slice(0, 4).map((topic) => {
                      const pct = Math.min(
                        100,
                        Math.round(
                          (topic.savedWords / Math.max(1, topic.totalWords)) * 100
                        )
                      );
                      return (
                        <Link
                          key={topic.slug}
                          href={`/vocabulary?topic=${topic.slug}`}
                          className="block group"
                        >
                          <div className="flex items-center justify-between text-xs">
                            <span className="truncate font-medium group-hover:text-primary transition-colors">
                              {topic.label_vi}
                            </span>
                            <span className="text-muted tabular-nums shrink-0">
                              {topic.savedWords}/{topic.totalWords} từ
                            </span>
                          </div>
                          <div className="mt-1 h-1.5 w-full rounded-full bg-surface-subtle overflow-hidden">
                            <div
                              className="h-full rounded-full bg-primary transition-all"
                              style={{
                                width: `${Math.max(topic.savedWords > 0 ? 4 : 0, pct)}%`,
                              }}
                            />
                          </div>
                        </Link>
                      );
                    })}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Right 5 Cols: Three.js 3D Knowledge Sphere + Next Lesson */}
        <div className="space-y-4 lg:col-span-5">
          <EastoryOrbitCanvas
            skills={t.skillBalance}
            languageCode={d.languageCode}
            palette={palette}
            retentionRate={t.memoryDistribution.retentionRate}
            selectedKey={selectedSkillKey}
            onSelectSkill={setSelectedSkillKey}
          />

          {d.nextLesson ? (
            <Card className="p-4 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-xs text-muted">Đề xuất tiếp theo</p>
                <p className="truncate text-sm font-semibold text-foreground">
                  {d.nextLesson.lesson.title}
                </p>
              </div>
              <Link href={`/lessons/${d.nextLesson.lesson.id}`} className="shrink-0">
                <Button size="sm" variant="outline">
                  Vào bài
                  <ArrowRight className="h-3.5 w-3.5" />
                </Button>
              </Link>
            </Card>
          ) : null}
        </div>
      </section>

      {/* Studio Shortcuts Grid */}
      <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {learningModes.map((mod) => {
          const Icon = mod.icon;
          return (
            <Link
              key={mod.href}
              href={mod.href}
              className="group flex items-center justify-between gap-3 rounded-xl border border-border bg-surface p-4 transition-colors hover:border-primary/40"
            >
              <div className="min-w-0">
                <p className="text-sm font-semibold text-foreground group-hover:text-primary transition-colors">
                  {mod.title}
                </p>
                <p className="mt-0.5 text-xs text-muted truncate tabular-nums">
                  {mod.stat}
                </p>
              </div>
              <Icon className="h-4 w-4 shrink-0 text-muted group-hover:text-primary transition-colors" />
            </Link>
          );
        })}
      </section>

      {/* Hanko Seals & Membership */}
      <section className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-6">
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <CardTitle className="flex items-center gap-1.5 text-sm">
                <Stamp className="h-4 w-4 text-primary" />
                Ấn triện Hanko
              </CardTitle>
              <Badge variant="outline">
                {passportData?.passport.unlockedCount ?? 0}/{seals.length}
              </Badge>
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            {seals.length > 0 ? (
              <>
                <div className="grid grid-cols-6 gap-2 rounded-lg bg-background p-2.5 border border-border">
                  {seals.map((seal, idx) => (
                    <HankoStamp
                      key={seal.id}
                      kanji={seal.kanji_seal}
                      title={seal.title_vi}
                      inkColor={seal.ink_color}
                      unlocked={seal.unlocked}
                      size="sm"
                      tilt={idx % 2 === 0 ? -3 : 3}
                      selected={activeSeal?.id === seal.id}
                      onClick={() => setSelectedSealId(seal.id)}
                    />
                  ))}
                </div>
                {activeSeal ? (
                  <p className="text-xs text-muted leading-relaxed">
                    <strong className="text-foreground">
                      {activeSeal.title_vi}:
                    </strong>{" "}
                    {activeSeal.unlocked
                      ? activeSeal.lore_vi
                      : activeSeal.subtitle_vi}
                  </p>
                ) : null}
              </>
            ) : (
              <p className="text-xs text-muted">
                Hoàn thành bài học hoặc Story Mode để đóng dấu ấn triện đầu tiên.
              </p>
            )}
          </CardContent>
        </Card>

        <Card className="lg:col-span-6 flex flex-col justify-between">
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between gap-2">
              <CardTitle className="text-sm">
                {t.plan === "free"
                  ? "Tài khoản Free và định hướng Hội viên"
                  : "Hội viên Eastory Plus"}
              </CardTitle>
              <Link href="/pricing">
                <Button size="sm" variant="outline">
                  Xem bảng giá
                </Button>
              </Link>
            </div>
          </CardHeader>
          <CardContent className="space-y-3 text-xs text-muted leading-relaxed">
            <p>
              Bạn đang sử dụng miễn phí giáo trình nền tảng, kho từ vựng {t.catalogTotals.topicCount} chủ đề và ôn thẻ ngắt quãng không giới hạn. Gói Eastory Plus dự kiến bổ sung toàn bộ Story Mode, đề luyện N3–N2 và luyện phản xạ ngữ khí.
            </p>
            {d.weakTags.length > 0 ? (
              <div className="flex flex-wrap items-center gap-1.5 border-t border-border pt-2.5">
                <span className="text-xs text-muted">Cần ôn thêm:</span>
                {d.weakTags.slice(0, 3).map((wt) => (
                  <Badge key={wt.tag} variant="warning">
                    {wt.tag} ({wt.mistakes})
                  </Badge>
                ))}
              </div>
            ) : null}
          </CardContent>
        </Card>
      </section>
      {/* Full Kana Reference Board for Japanese Learners */}
      {activeLanguage === "ja" && (
        <KanaReferenceBoard
          collapsible
          defaultCollapsed={false}
          defaultScript="both"
          subtitle="Tra cứu nhanh toàn bộ 214 chữ Bảng mềm (Hiragana) & Bảng cứng (Katakana) — bấm để nghe phát âm."
        />
      )}
    </div>
  );
}
