"use client";

import { useQuery } from "@tanstack/react-query";
import {
  Award,
  CheckCircle2,
  Lock,
  Play,
  RotateCcw,
  Sparkles,
} from "lucide-react";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { EmptyState, ErrorState, Skeleton } from "@/components/ui/state-blocks";
import { cn } from "@/lib/utils";
import { useAppStore } from "@/stores/app-store";
import type { JourneyCourseTree, LessonProgressStatus } from "@/types/domain";

const STATUS_META: Record<
  LessonProgressStatus,
  { label: string; badge: "outline" | "primary" | "warning" | "success" }
> = {
  locked: { label: "Chưa mở khóa", badge: "outline" },
  available: { label: "Sẵn sàng học", badge: "primary" },
  in_progress: { label: "Đang học", badge: "warning" },
  completed: { label: "Hoàn thành", badge: "success" },
  mastered: { label: "Thành thạo", badge: "success" },
};

export function JourneyView({
  initialCourses,
  initialLanguage,
}: {
  initialCourses: JourneyCourseTree[];
  initialLanguage: "ja" | "zh";
}) {
  const activeLanguage = useAppStore((s) => s.activeLanguage);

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

  if (isLoading && !data) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-24 w-full" />
        <Skeleton className="h-56 w-full" />
      </div>
    );
  }

  if (isError || !data) {
    return (
      <ErrorState
        message="Không thể tải bản đồ Learning Journey."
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

  return (
    <div className="space-y-8">
      {data.courses.map((course) => (
        <div key={course.id} className="space-y-6">
          <div className="rounded-xl border border-border bg-surface p-6">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant={course.language_code}>
                {course.language_code === "ja" ? "Tiếng Nhật" : "Tiếng Trung"}
              </Badge>
              <Badge variant="outline">{course.level_label}</Badge>
              {course.is_demo ? (
                <Badge variant="warning">Dữ liệu minh họa (Demo)</Badge>
              ) : null}
            </div>
            <h1 className="mt-2 text-2xl font-semibold tracking-tight">
              {course.title}
            </h1>
            <p className="mt-1 text-sm text-muted">{course.description}</p>
          </div>

          {/* Units Roadmap */}
          <div className="space-y-6">
            {course.units.map((unit, uIdx) => (
              <div key={unit.id} className="space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs font-medium uppercase tracking-wider text-muted">
                      Chặng {uIdx + 1} · ~{unit.estimated_minutes} phút
                    </p>
                    <h2 className="text-lg font-semibold">{unit.title}</h2>
                    <p className="text-sm text-muted">{unit.description}</p>
                  </div>
                </div>

                <div className="grid gap-3 md:grid-cols-2">
                  {unit.lessons.map((lesson, lIdx) => {
                    const status = lesson.progress.status;
                    const meta = STATUS_META[status];
                    const isLocked = status === "locked";
                    const isDone =
                      status === "completed" || status === "mastered";

                    return (
                      <Card
                        key={lesson.id}
                        className={cn(
                          "transition-colors",
                          isLocked ? "opacity-65 bg-surface-subtle/60" : "bg-surface",
                          status === "available" && "border-primary/40"
                        )}
                      >
                        <CardContent className="flex h-full flex-col justify-between gap-4 p-5">
                          <div className="space-y-2">
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-xs font-medium text-muted">
                                Bài {uIdx + 1}.{lIdx + 1} · +{lesson.xp_reward} XP
                              </span>
                              <Badge variant={meta.badge}>
                                {status === "mastered" ? (
                                  <Award className="h-3 w-3" />
                                ) : isDone ? (
                                  <CheckCircle2 className="h-3 w-3" />
                                ) : isLocked ? (
                                  <Lock className="h-3 w-3" />
                                ) : (
                                  <Sparkles className="h-3 w-3" />
                                )}
                                {meta.label}
                              </Badge>
                            </div>
                            <h3 className="font-semibold">{lesson.title}</h3>
                            <p className="text-sm text-muted">
                              {lesson.description}
                            </p>
                          </div>

                          <div className="flex items-center justify-between border-t border-border pt-3 text-xs text-muted">
                            <span>
                              {lesson.progress.best_score > 0
                                ? `Điểm cao nhất: ${lesson.progress.best_score}%`
                                : `${lesson.exercise_count} bài tập · ${lesson.estimated_minutes} phút`}
                            </span>

                            {isLocked ? (
                              <Button size="sm" variant="secondary" disabled>
                                <Lock className="h-3.5 w-3.5" />
                                Hoàn thành bài trước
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
                        </CardContent>
                      </Card>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
