"use client";

import { useQuery } from "@tanstack/react-query";
import {
  ArrowRight,
  ArrowUpRight,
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
  EditorialReveal,
  HairlineProgress,
} from "@/components/motion/editorial-motion";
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
      title: isJa ? "Lộ trình Kana → N2" : "Lộ trình HSK 1–3",
      stat: `${t.catalogTotals.completedLessonsCount}/${t.catalogTotals.lessonCount} bài học`,
      icon: Compass,
    },
    {
      href: "/vocabulary",
      title: "Từ vựng theo chủ đề",
      stat: `${t.catalogTotals.vocabCount.toLocaleString("vi-VN")} từ · ${t.catalogTotals.topicCount} chủ đề`,
      icon: BookOpen,
    },
    {
      href: "/story",
      title: "Story Mode",
      stat: `${t.catalogTotals.completedStoriesCount}/${t.catalogTotals.storyCount} chương`,
      icon: ScrollText,
    },
    {
      href: "/grammar",
      title: isJa ? "Ngữ pháp & Kanji" : "Ngữ pháp & Đối chiếu",
      stat: isJa
        ? `${t.catalogTotals.grammarCount} mẫu · ${t.catalogTotals.kanjiCount} Kanji`
        : `${t.catalogTotals.grammarCount} mẫu`,
      icon: GraduationCap,
    },
    {
      href: "/writing",
      title: "Viết & Nghe nói",
      stat: "Thứ tự nét · Shadowing",
      icon: PenTool,
    },
    {
      href: "/games",
      title: "Mini Games & Thi",
      stat: `${t.activitySummary.gamesPlayed} game · ${t.activitySummary.examsCompleted} đề`,
      icon: Gamepad2,
    },
  ];

  return (
    <div className="space-y-8">
      {/* Compact Header Row */}
      <EditorialReveal>
        <div className="flex flex-col justify-between gap-4 border-b border-border pb-4 sm:flex-row sm:items-end">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2 font-mono-tech text-[11px] text-muted">
              <span className="font-semibold text-foreground uppercase">
                {isJa ? "Tiếng Nhật" : "Tiếng Trung"}
              </span>
              <span>·</span>
              <Link href="/pricing" className="inline-flex items-center gap-1 hover:text-primary">
                <Crown className="h-3 w-3 text-primary" />
                {t.plan === "free" ? "Gói Free" : "Eastory Plus"}
              </Link>
              {!d.userLanguage?.onboarding_completed ? (
                <>
                  <span>·</span>
                  <Link href="/onboarding" className="text-warning hover:underline">
                    Hoàn tất mục tiêu
                  </Link>
                </>
              ) : null}
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight">
              <span
                className={
                  isJa
                    ? "font-mincho font-normal text-ja mr-2"
                    : "font-zh font-normal text-zh mr-2"
                }
              >
                {isJa ? "こんにちは、" : "你好，"}
              </span>
              {displayName}!
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Compact 4-Theme Selector */}
            <div
              className="flex items-center gap-1 border border-border bg-surface px-1.5 py-1 rounded-[2px]"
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
                    title={`${p.labelVi} (${p.kanji})`}
                    className={cn(
                      "flex items-center gap-1 rounded-[2px] px-1.5 py-0.5 text-[11px] font-medium transition-colors cursor-pointer",
                      active
                        ? "bg-foreground text-surface"
                        : "text-muted hover:text-foreground"
                    )}
                  >
                    <span
                      className="h-2 w-2 rounded-full border border-black/15"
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
      </EditorialReveal>

      {/* Main Clean 2-Column Focal Workspace */}
      <EditorialReveal delay={0.06}>
        <section className="grid gap-6 lg:grid-cols-12 items-start">
          {/* Left 7 Cols: Key Metrics + Single Tabbed Chart */}
          <div className="space-y-5 lg:col-span-7">
            {/* Airy 3-Metric Row */}
            <div className="grid grid-cols-3 border border-border bg-surface divide-x divide-border rounded-[2px]">
              <div className="p-3.5">
                <p className="flex items-center gap-1 font-mono-tech text-[10px] uppercase tracking-wider text-muted">
                  <Flame className="h-3 w-3 text-warning" />
                  Chuỗi
                </p>
                <p className="mt-1 text-xl font-semibold">
                  <AnimatedNumber value={d.stats.current_streak} />{" "}
                  <span className="text-xs font-normal text-muted">ngày</span>
                </p>
              </div>
              <div className="p-3.5">
                <p className="flex items-center gap-1 font-mono-tech text-[10px] uppercase tracking-wider text-muted">
                  <Trophy className="h-3 w-3 text-primary" />
                  Lv.{levelInfo.level}
                </p>
                <p className="mt-1 text-xl font-semibold">
                  <AnimatedNumber value={d.stats.total_xp} />{" "}
                  <span className="text-xs font-normal text-muted">XP</span>
                </p>
              </div>
              <div className="p-3.5">
                <p className="flex items-center gap-1 font-mono-tech text-[10px] uppercase tracking-wider text-muted">
                  <Layers className="h-3 w-3 text-success" />
                  FSRS
                </p>
                <p className="mt-1 text-xl font-semibold">
                  <AnimatedNumber value={d.dueFlashcardsCount} />{" "}
                  <span className="text-xs font-normal text-muted">cần ôn</span>
                </p>
              </div>
            </div>

            {/* Today's Goal Hairline */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between font-mono-tech text-[11px] text-muted">
                <span>
                  MỤC TIÊU HÔM NAY · {d.stats.today_minutes}/{dailyGoal} PHÚT
                </span>
                <span>{dailyGoalPct}%</span>
              </div>
              <HairlineProgress percent={dailyGoalPct} />
            </div>

            {/* Tabbed Real-Data Visualization Card (1 chart visible at a time) */}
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
                        "rounded-[2px] px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer",
                        chartTab === "cadence"
                          ? "bg-foreground text-surface"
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
                        "rounded-[2px] px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer",
                        chartTab === "radar"
                          ? "bg-foreground text-surface"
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
                        "rounded-[2px] px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer",
                        chartTab === "topics"
                          ? "bg-foreground text-surface"
                          : "text-muted hover:text-foreground"
                      )}
                    >
                      Phủ sóng Chủ đề & FSRS
                    </button>
                  </div>

                  <span className="font-mono-tech text-[11px] text-muted">
                    {chartTab === "cadence"
                      ? `${t.activitySummary.weeklyTotalMinutes}/${t.activitySummary.weeklyGoalMinutes} phút`
                      : chartTab === "radar"
                        ? `TB ${t.activitySummary.avgAccuracy}% chính xác`
                        : `Nhớ ${t.memoryDistribution.retentionRate}%`}
                  </span>
                </div>
              </CardHeader>

              <CardContent className="h-56 pt-2">
                {chartTab === "cadence" ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={weeklyChartData}>
                      <defs>
                        <linearGradient id="eastoryMinutesGrad" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor={accentStroke} stopOpacity={0.32} />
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
                          borderRadius: 2,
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
                        fillOpacity={0.26}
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
                          borderRadius: 2,
                          fontSize: 12,
                        }}
                      />
                    </RadarChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="space-y-4">
                    <div className="space-y-1.5">
                      <div className="flex h-2 w-full overflow-hidden rounded-[2px] bg-surface-subtle">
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
                      <div className="flex flex-wrap justify-between gap-2 font-mono-tech text-[10px] text-muted">
                        {memorySegments.map((seg) => (
                          <span key={seg.label}>
                            {seg.label}: <strong className="text-foreground">{seg.count}</strong>
                          </span>
                        ))}
                      </div>
                    </div>

                    <div className="space-y-2 border-t border-border pt-2.5">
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
                              <span className="font-mono-tech text-[11px] text-muted shrink-0">
                                {topic.savedWords}/{topic.totalWords} từ
                              </span>
                            </div>
                            <div className="mt-1 h-1 w-full bg-surface-subtle overflow-hidden">
                              <div
                                className="h-full bg-primary transition-all"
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

          {/* Right 5 Cols: Three.js 3D Knowledge Sphere + Next Lesson Strip */}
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
              <div className="flex items-center justify-between gap-3 rounded-[2px] border border-border bg-surface p-3.5">
                <div className="min-w-0">
                  <p className="font-mono-tech text-[10px] uppercase tracking-wider text-muted">
                    ĐỀ XUẤT TIẾP THEO
                  </p>
                  <p className="truncate text-sm font-semibold">
                    {d.nextLesson.lesson.title}
                  </p>
                </div>
                <Link href={`/lessons/${d.nextLesson.lesson.id}`} className="shrink-0">
                  <Button size="sm" variant="outline">
                    Vào bài <ArrowRight className="h-3.5 w-3.5" />
                  </Button>
                </Link>
              </div>
            ) : null}
          </div>
        </section>
      </EditorialReveal>

      {/* Secondary Band 1: Clean 6-Studio Directory */}
      <EditorialReveal delay={0.12}>
        <section className="grid gap-px border border-border bg-border sm:grid-cols-2 lg:grid-cols-3">
          {learningModes.map((mod) => {
            const Icon = mod.icon;
            return (
              <Link
                key={mod.href}
                href={mod.href}
                className="group flex items-center justify-between gap-3 bg-surface p-3.5 transition-colors hover:bg-foreground hover:text-surface"
              >
                <div className="min-w-0">
                  <p className="font-display text-base font-semibold leading-snug">
                    {mod.title}
                  </p>
                  <p className="font-mono-tech text-[11px] opacity-70 truncate">
                    {mod.stat}
                  </p>
                </div>
                <Icon className="h-4 w-4 shrink-0 opacity-65 transition-transform group-hover:scale-110" />
              </Link>
            );
          })}
        </section>
      </EditorialReveal>

      {/* Secondary Band 2: Compact Hanko Seals + Membership Path */}
      <EditorialReveal delay={0.16}>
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
            <CardContent className="space-y-2.5">
              {seals.length > 0 ? (
                <>
                  <div className="grid grid-cols-6 gap-1.5 border border-border bg-background p-2">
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
                    <p className="text-xs text-muted">
                      <strong className="text-foreground">
                        [{activeSeal.kanji_seal}] {activeSeal.title_vi}:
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

          <Card className="lg:col-span-6 border-primary/30 flex flex-col justify-between">
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between gap-2">
                <CardTitle className="text-sm">
                  {t.plan === "free"
                    ? "Tài khoản Free · Định hướng Hội viên"
                    : "Hội viên Eastory Plus"}
                </CardTitle>
                <Link href="/pricing">
                  <Button size="sm" variant="outline">
                    Bảng giá <ArrowUpRight className="h-3.5 w-3.5" />
                  </Button>
                </Link>
              </div>
            </CardHeader>
            <CardContent className="space-y-3 text-xs text-muted">
              <p>
                Hiện đang dùng đầy đủ lộ trình nền tảng, {t.catalogTotals.topicCount} chủ đề từ vựng & FSRS không giới hạn. Định hướng Eastory Plus sẽ mở rộng N3–N2, full Story & AI nhập vai.
              </p>
              {d.weakTags.length > 0 ? (
                <div className="flex flex-wrap items-center gap-1.5 border-t border-border pt-2.5">
                  <span className="font-mono-tech text-[10px] uppercase">Cần ôn:</span>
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
      </EditorialReveal>
    </div>
  );
}
