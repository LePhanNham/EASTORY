"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  BarChart3,
  BookOpen,
  Eye,
  FolderTree,
  Plus,
  Upload,
} from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input, Textarea } from "@/components/ui/input";
import { ErrorState, Skeleton } from "@/components/ui/state-blocks";
import type { AdminAnalyticsPayload } from "@/lib/repositories/types";
import type { Course, Exercise, LanguageCode, Lesson, Unit } from "@/types/domain";

type AdminCourseTree = Course & {
  units: Array<Unit & { lessons: Lesson[] }>;
};

export function AdminConsole({
  initialCourses,
  initialAnalytics,
}: {
  initialCourses: AdminCourseTree[];
  initialAnalytics: AdminAnalyticsPayload;
}) {
  const queryClient = useQueryClient();
  const [tab, setTab] = useState<"curriculum" | "vocabulary" | "exercises" | "analytics">("curriculum");
  const [notice, setNotice] = useState<string | null>(null);

  // Course creation state
  const [courseLang, setCourseLang] = useState<LanguageCode>("ja");
  const [courseTitle, setCourseTitle] = useState("");
  const [courseSlug, setCourseSlug] = useState("");
  const [courseLevel, setCourseLevel] = useState("Sơ cấp · Demo");
  const [courseDesc, setCourseDesc] = useState("");

  // Unit & Lesson creation state
  const [selectedCourseId, setSelectedCourseId] = useState(
    initialCourses[0]?.id ?? ""
  );
  const [unitTitle, setUnitTitle] = useState("");
  const [selectedUnitId, setSelectedUnitId] = useState(
    initialCourses[0]?.units[0]?.id ?? ""
  );
  const [lessonTitle, setLessonTitle] = useState("");

  // Vocabulary import state
  const [vocabLang, setVocabLang] = useState<LanguageCode>("ja");
  const [vocabCsv, setVocabCsv] = useState(
    "本,ほん,hon,Quyển sách,Danh từ,JLPT-N5-ref"
  );

  // Exercise creation state
  const [selectedLessonId, setSelectedLessonId] = useState(
    initialCourses[0]?.units[0]?.lessons[0]?.id ?? ""
  );
  const [exPrompt, setExPrompt] = useState("");
  const [exOptA, setExOptA] = useState("");
  const [exOptB, setExOptB] = useState("");
  const [exExplanation, setExExplanation] = useState("");

  const coursesQuery = useQuery<{ courses: AdminCourseTree[] }>({
    queryKey: ["admin-courses"],
    queryFn: async () => {
      const res = await fetch("/api/admin/courses");
      if (!res.ok) throw new Error("Không thể tải khóa học");
      return res.json();
    },
    initialData: { courses: initialCourses },
  });

  const analyticsQuery = useQuery<AdminAnalyticsPayload>({
    queryKey: ["admin-analytics"],
    queryFn: async () => {
      const res = await fetch("/api/admin/analytics");
      if (!res.ok) throw new Error("Không thể tải analytics");
      return res.json();
    },
    initialData: initialAnalytics,
  });

  const exercisesQuery = useQuery<{ exercises: Exercise[] }>({
    queryKey: ["admin-exercises", selectedLessonId],
    enabled: Boolean(selectedLessonId) && tab === "exercises",
    queryFn: async () => {
      const res = await fetch(
        `/api/admin/exercises?lessonId=${selectedLessonId}`
      );
      if (!res.ok) throw new Error("Không thể tải câu hỏi");
      return res.json();
    },
  });

  const showToast = (msg: string) => {
    setNotice(msg);
    setTimeout(() => setNotice(null), 3000);
  };

  const createCourseMutation = useMutation({
    mutationFn: async () => {
      const res = await fetch("/api/admin/courses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          language_code: courseLang,
          title: courseTitle,
          slug:
            courseSlug ||
            `${courseLang}-${Date.now()}`,
          level_label: courseLevel,
          description: courseDesc || "Khóa học tạo từ Admin Workspace.",
          status: "draft",
          is_demo: true,
        }),
      });
      const body = await res.json();
      if (!res.ok) throw new Error(body.error?.message ?? "Lỗi tạo khóa học");
      return body;
    },
    onSuccess: () => {
      setCourseTitle("");
      setCourseSlug("");
      setCourseDesc("");
      queryClient.invalidateQueries({ queryKey: ["admin-courses"] });
      queryClient.invalidateQueries({ queryKey: ["admin-analytics"] });
      showToast("Đã tạo khóa học mới ở trạng thái Draft.");
    },
  });

  const toggleCourseStatusMutation = useMutation({
    mutationFn: async ({
      id,
      status,
    }: {
      id: string;
      status: "draft" | "published";
    }) => {
      const res = await fetch(`/api/admin/courses/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      if (!res.ok) throw new Error("Cập nhật thất bại");
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-courses"] });
      showToast("Đã cập nhật trạng thái xuất bản khóa học.");
    },
  });

  const createUnitMutation = useMutation({
    mutationFn: async () => {
      const res = await fetch("/api/admin/units", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          course_id: selectedCourseId,
          title: unitTitle,
          status: "published",
        }),
      });
      if (!res.ok) throw new Error("Lỗi tạo Unit");
      return res.json();
    },
    onSuccess: () => {
      setUnitTitle("");
      queryClient.invalidateQueries({ queryKey: ["admin-courses"] });
      showToast("Đã thêm Unit mới.");
    },
  });

  const createLessonMutation = useMutation({
    mutationFn: async () => {
      const res = await fetch("/api/admin/lessons", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          unit_id: selectedUnitId,
          title: lessonTitle,
          description: "Bài học mới từ Admin",
          theory_markdown: "### Nội dung bài học\nĐang cập nhật.",
          status: "draft",
        }),
      });
      if (!res.ok) throw new Error("Lỗi tạo Lesson");
      return res.json();
    },
    onSuccess: () => {
      setLessonTitle("");
      queryClient.invalidateQueries({ queryKey: ["admin-courses"] });
      queryClient.invalidateQueries({ queryKey: ["admin-analytics"] });
      showToast("Đã tạo bài học mới (Draft).");
    },
  });

  const toggleLessonStatusMutation = useMutation({
    mutationFn: async ({
      id,
      status,
    }: {
      id: string;
      status: "draft" | "published";
    }) => {
      const res = await fetch(`/api/admin/lessons/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      if (!res.ok) throw new Error("Lỗi cập nhật bài học");
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-courses"] });
      showToast("Đã cập nhật trạng thái bài học.");
    },
  });

  const importVocabMutation = useMutation({
    mutationFn: async () => {
      const items = vocabCsv
        .split(/\r?\n/)
        .map((l) => l.trim())
        .filter(Boolean)
        .map((line) => {
          const [term, reading1, reading2, meaning, pos, level] = line.split(",");
          return {
            language_code: vocabLang,
            term: (term ?? "").trim(),
            reading_primary: (reading1 ?? "").trim(),
            reading_secondary: reading2?.trim() || null,
            meaning_vi: (meaning ?? "").trim(),
            part_of_speech: pos?.trim() || "noun",
            level_tag: level?.trim() || "demo",
            is_demo: true,
          };
        });

      const res = await fetch("/api/admin/vocabulary", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ items }),
      });
      const body = await res.json();
      if (!res.ok) throw new Error(body.error?.message ?? "Import thất bại");
      return body;
    },
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ["admin-analytics"] });
      showToast(`Đã import ${res.importedCount} từ vựng vào hệ thống.`);
    },
  });

  const createExerciseMutation = useMutation({
    mutationFn: async () => {
      const res = await fetch("/api/admin/exercises", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          lesson_id: selectedLessonId,
          exercise_type: "multiple_choice",
          prompt: exPrompt,
          options: [
            { id: "opt-a", label: exOptA, value: "opt_a", is_correct: true },
            { id: "opt-b", label: exOptB, value: "opt_b", is_correct: false },
          ],
          correct_answer: { values: ["opt_a"] },
          accepted_answers: [],
          explanation: exExplanation || "Đáp án đúng là lựa chọn A.",
          knowledge_tags: ["admin_created"],
          xp_reward: 10,
          order_index: (exercisesQuery.data?.exercises.length ?? 0) + 1,
        }),
      });
      const body = await res.json();
      if (!res.ok) throw new Error(body.error?.message ?? "Lỗi tạo câu hỏi");
      return body;
    },
    onSuccess: () => {
      setExPrompt("");
      setExOptA("");
      setExOptB("");
      setExExplanation("");
      queryClient.invalidateQueries({
        queryKey: ["admin-exercises", selectedLessonId],
      });
      queryClient.invalidateQueries({ queryKey: ["admin-analytics"] });
      showToast("Đã thêm câu hỏi mới vào bài học.");
    },
  });

  const courses = coursesQuery.data?.courses ?? [];
  const allUnits = courses.flatMap((c) => c.units);
  const allLessons = allUnits.flatMap((u) => u.lessons);

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">
            Quản trị nội dung & Hệ thống
          </h1>
          <p className="text-sm text-muted">
            Quản lý khóa học, Unit, Lesson (Draft/Published + Preview), Từ vựng
            và Ngân hàng câu hỏi. Mọi thay đổi đều lưu vào backend có kiểm tra
            RBAC.
          </p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-border pb-3">
        {[
          { id: "curriculum", label: "Khóa học & Bài học", icon: FolderTree },
          { id: "vocabulary", label: "Từ vựng & Import", icon: BookOpen },
          { id: "exercises", label: "Ngân hàng câu hỏi", icon: Plus },
          { id: "analytics", label: "Analytics", icon: BarChart3 },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <Button
              key={item.id}
              size="sm"
              variant={tab === item.id ? "default" : "outline"}
              onClick={() => setTab(item.id as typeof tab)}
            >
              <Icon className="h-4 w-4" />
              {item.label}
            </Button>
          );
        })}
      </div>

      {notice ? (
        <div className="rounded-lg border border-success/40 bg-success-soft px-4 py-2 text-xs font-medium text-success">
          {notice}
        </div>
      ) : null}

      {/* TAB 1: CURRICULUM */}
      {tab === "curriculum" ? (
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-7">
            {courses.map((course) => (
              <Card key={course.id}>
                <CardHeader className="flex flex-row items-start justify-between gap-2 pb-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <Badge variant={course.language_code}>
                        {course.language_code.toUpperCase()}
                      </Badge>
                      <Badge
                        variant={
                          course.status === "published" ? "success" : "warning"
                        }
                      >
                        {course.status}
                      </Badge>
                    </div>
                    <CardTitle className="mt-2">{course.title}</CardTitle>
                  </div>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() =>
                      toggleCourseStatusMutation.mutate({
                        id: course.id,
                        status:
                          course.status === "published" ? "draft" : "published",
                      })
                    }
                  >
                    {course.status === "published" ? "Chuyển Draft" : "Publish"}
                  </Button>
                </CardHeader>
                <CardContent className="space-y-3">
                  {course.units.map((unit) => (
                    <div
                      key={unit.id}
                      className="rounded-lg border border-border bg-surface-subtle/40 p-3 space-y-2"
                    >
                      <p className="text-sm font-semibold">{unit.title}</p>
                      <div className="space-y-1.5">
                        {unit.lessons.map((lesson) => (
                          <div
                            key={lesson.id}
                            className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-border bg-surface px-3 py-2 text-xs"
                          >
                            <div className="flex items-center gap-2">
                              <span className="font-medium">{lesson.title}</span>
                              <Badge
                                variant={
                                  lesson.status === "published"
                                    ? "success"
                                    : "warning"
                                }
                              >
                                {lesson.status}
                              </Badge>
                            </div>
                            <div className="flex items-center gap-1.5">
                              <Link href={`/lessons/${lesson.id}?preview=true`}>
                                <Button size="sm" variant="ghost">
                                  <Eye className="h-3.5 w-3.5" />
                                  Preview
                                </Button>
                              </Link>
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() =>
                                  toggleLessonStatusMutation.mutate({
                                    id: lesson.id,
                                    status:
                                      lesson.status === "published"
                                        ? "draft"
                                        : "published",
                                  })
                                }
                              >
                                {lesson.status === "published"
                                  ? "Ẩn (Draft)"
                                  : "Publish"}
                              </Button>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </CardContent>
              </Card>
            ))}
          </div>

          <div className="space-y-4 lg:col-span-5">
            {/* Create Course */}
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Tạo Khóa học mới</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <select
                  value={courseLang}
                  onChange={(e) => setCourseLang(e.target.value as LanguageCode)}
                  className="h-10 w-full rounded-lg border border-border bg-surface px-3 text-sm"
                >
                  <option value="ja">Tiếng Nhật (ja)</option>
                  <option value="zh">Tiếng Trung (zh)</option>
                </select>
                <Input
                  placeholder="Tên khóa học"
                  value={courseTitle}
                  onChange={(e) => setCourseTitle(e.target.value)}
                />
                <Input
                  placeholder="Slug (tùy chọn)"
                  value={courseSlug}
                  onChange={(e) => setCourseSlug(e.target.value)}
                />
                <Input
                  placeholder="Cấp độ (VD: JLPT N5 tham khảo)"
                  value={courseLevel}
                  onChange={(e) => setCourseLevel(e.target.value)}
                />
                <Textarea
                  placeholder="Mô tả khóa học"
                  value={courseDesc}
                  onChange={(e) => setCourseDesc(e.target.value)}
                />
                <Button
                  className="w-full"
                  disabled={!courseTitle || createCourseMutation.isPending}
                  onClick={() => createCourseMutation.mutate()}
                >
                  Tạo Course (Draft)
                </Button>
              </CardContent>
            </Card>

            {/* Create Unit */}
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Thêm Unit mới</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <select
                  value={selectedCourseId}
                  onChange={(e) => setSelectedCourseId(e.target.value)}
                  className="h-10 w-full rounded-lg border border-border bg-surface px-3 text-sm"
                >
                  {courses.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.title}
                    </option>
                  ))}
                </select>
                <Input
                  placeholder="Tên Unit (VD: Unit 3: Hỏi đường)"
                  value={unitTitle}
                  onChange={(e) => setUnitTitle(e.target.value)}
                />
                <Button
                  variant="outline"
                  className="w-full"
                  disabled={!unitTitle || !selectedCourseId}
                  onClick={() => createUnitMutation.mutate()}
                >
                  Thêm Unit
                </Button>
              </CardContent>
            </Card>

            {/* Create Lesson */}
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Thêm Bài học (Lesson)</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <select
                  value={selectedUnitId}
                  onChange={(e) => setSelectedUnitId(e.target.value)}
                  className="h-10 w-full rounded-lg border border-border bg-surface px-3 text-sm"
                >
                  {allUnits.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.title}
                    </option>
                  ))}
                </select>
                <Input
                  placeholder="Tên bài học mới"
                  value={lessonTitle}
                  onChange={(e) => setLessonTitle(e.target.value)}
                />
                <Button
                  variant="outline"
                  className="w-full"
                  disabled={!lessonTitle || !selectedUnitId}
                  onClick={() => createLessonMutation.mutate()}
                >
                  Tạo Lesson (Draft)
                </Button>
              </CardContent>
            </Card>
          </div>
        </div>
      ) : null}

      {/* TAB 2: VOCABULARY IMPORT */}
      {tab === "vocabulary" ? (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">
              Import Từ vựng hàng loạt (CSV)
            </CardTitle>
            <p className="text-xs text-muted">
              Định dạng mỗi dòng: term,reading_primary,reading_secondary,meaning_vi,part_of_speech,level_tag
            </p>
          </CardHeader>
          <CardContent className="space-y-4">
            <select
              value={vocabLang}
              onChange={(e) => setVocabLang(e.target.value as LanguageCode)}
              className="h-10 w-56 rounded-lg border border-border bg-surface px-3 text-sm"
            >
              <option value="ja">Tiếng Nhật (ja)</option>
              <option value="zh">Tiếng Trung (zh)</option>
            </select>
            <Textarea
              value={vocabCsv}
              onChange={(e) => setVocabCsv(e.target.value)}
              rows={5}
            />
            <Button
              onClick={() => importVocabMutation.mutate()}
              disabled={importVocabMutation.isPending}
            >
              <Upload className="h-4 w-4" />
              Import Từ vựng
            </Button>
          </CardContent>
        </Card>
      ) : null}

      {/* TAB 3: EXERCISES */}
      {tab === "exercises" ? (
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-7">
            <select
              value={selectedLessonId}
              onChange={(e) => setSelectedLessonId(e.target.value)}
              className="h-10 w-full rounded-lg border border-border bg-surface px-3 text-sm"
            >
              {allLessons.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.title}
                </option>
              ))}
            </select>

            {exercisesQuery.isLoading ? (
              <Skeleton className="h-40 w-full" />
            ) : exercisesQuery.isError ? (
              <ErrorState
                message="Không tải được câu hỏi."
                onRetry={() => exercisesQuery.refetch()}
              />
            ) : (
              <div className="space-y-2.5">
                {(exercisesQuery.data?.exercises ?? []).map((ex, i) => (
                  <Card key={ex.id}>
                    <CardContent className="p-4 text-sm">
                      <div className="flex items-center justify-between">
                        <Badge variant="outline">{ex.exercise_type}</Badge>
                        <span className="text-xs text-muted">
                          Câu #{i + 1} · +{ex.xp_reward} XP
                        </span>
                      </div>
                      <p className="mt-2 font-medium">{ex.prompt}</p>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </div>

          <Card className="h-fit lg:col-span-5">
            <CardHeader>
              <CardTitle className="text-base">
                Thêm câu hỏi trắc nghiệm nhanh
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <Input
                placeholder="Nội dung câu hỏi"
                value={exPrompt}
                onChange={(e) => setExPrompt(e.target.value)}
              />
              <Input
                placeholder="Đáp án đúng (Lựa chọn A)"
                value={exOptA}
                onChange={(e) => setExOptA(e.target.value)}
              />
              <Input
                placeholder="Đáp án nhiễu (Lựa chọn B)"
                value={exOptB}
                onChange={(e) => setExOptB(e.target.value)}
              />
              <Input
                placeholder="Giải thích sau khi trả lời"
                value={exExplanation}
                onChange={(e) => setExExplanation(e.target.value)}
              />
              <Button
                className="w-full"
                disabled={
                  !exPrompt ||
                  !exOptA ||
                  !exOptB ||
                  createExerciseMutation.isPending
                }
                onClick={() => createExerciseMutation.mutate()}
              >
                Thêm câu hỏi vào bài học
              </Button>
            </CardContent>
          </Card>
        </div>
      ) : null}

      {/* TAB 4: ANALYTICS */}
      {tab === "analytics" && analyticsQuery.data ? (
        <div className="space-y-6">
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
            {[
              { label: "Người dùng", val: analyticsQuery.data.totalUsers },
              { label: "Khóa học", val: analyticsQuery.data.totalCourses },
              { label: "Bài học", val: analyticsQuery.data.totalLessons },
              { label: "Từ vựng", val: analyticsQuery.data.totalVocabulary },
              { label: "Câu hỏi", val: analyticsQuery.data.totalExercises },
              {
                label: "Độ chính xác TB",
                val: `${analyticsQuery.data.averageAccuracy}%`,
              },
            ].map((stat) => (
              <Card key={stat.label}>
                <CardContent className="p-4">
                  <p className="text-xs text-muted">{stat.label}</p>
                  <p className="mt-1 text-2xl font-semibold">{stat.val}</p>
                </CardContent>
              </Card>
            ))}
          </div>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">
                Analytics Events gần đây
              </CardTitle>
            </CardHeader>
            <CardContent>
              {analyticsQuery.data.recentEvents.length === 0 ? (
                <p className="text-sm text-muted">
                  Chưa có sự kiện học tập nào được ghi nhận.
                </p>
              ) : (
                <div className="space-y-2 text-xs">
                  {analyticsQuery.data.recentEvents.map((ev) => (
                    <div
                      key={ev.id}
                      className="flex items-center justify-between rounded-lg border border-border px-3 py-2"
                    >
                      <span className="font-medium">{ev.event_name}</span>
                      <span className="text-muted">
                        {ev.language_code ?? "-"} ·{" "}
                        {new Date(ev.created_at).toLocaleString("vi-VN")}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      ) : null}
    </div>
  );
}
