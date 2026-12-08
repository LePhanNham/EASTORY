import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { getRepository } from "@/lib/repositories";

export const dynamic = "force-dynamic";

export default async function PublicCoursesPage() {
  const repo = getRepository();
  const catalog = await repo.getPublicCatalog();

  return (
    <div className="mx-auto max-w-5xl space-y-8 px-4 py-12 sm:px-6">
      <div className="space-y-3">
        <Badge variant="warning">Nội dung minh họa (Demo Seed Data)</Badge>
        <h1 className="text-3xl font-semibold tracking-tight">
          Khám phá khóa học Eastory
        </h1>
        <p className="max-w-2xl text-sm leading-relaxed text-muted">
          Toàn bộ khóa học dưới đây được nạp từ cơ sở dữ liệu nội dung của
          Eastory. Các phân loại HSK / JLPT mang tính tham khảo cho lộ trình sơ
          cấp, không đại diện cho danh sách thi chính thức.
        </p>
      </div>

      <div className="grid gap-5 md:grid-cols-2">
        {catalog.courses.map((course) => (
          <Card key={course.id}>
            <CardHeader>
              <div className="mb-2 flex items-center justify-between gap-2">
                <Badge variant={course.language_code}>
                  {course.language_code === "ja" ? "Tiếng Nhật" : "Tiếng Trung"}
                </Badge>
                {course.is_demo ? <Badge variant="outline">Demo</Badge> : null}
              </div>
              <CardTitle className="text-xl">{course.title}</CardTitle>
              <p className="text-xs text-muted">{course.level_label}</p>
            </CardHeader>
            <CardContent className="space-y-4">
              <p className="text-sm leading-relaxed text-muted">
                {course.description}
              </p>
              <div className="flex items-center justify-between border-t border-border pt-4 text-xs text-muted">
                <span>
                  {catalog.lessonCounts[course.id] ?? 0} bài học khả dụng
                </span>
                <Link href="/register">
                  <Button size="sm">Học thử ngay</Button>
                </Link>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
