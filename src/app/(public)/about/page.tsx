import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

export default function AboutPage() {
  return (
    <div className="mx-auto max-w-4xl space-y-8 px-4 py-12 sm:px-6">
      <div className="space-y-3">
        <Badge variant="default">Giới thiệu sản phẩm</Badge>
        <h1 className="text-3xl font-semibold tracking-tight">
          Vì sao Eastory ra đời?
        </h1>
        <p className="text-base leading-relaxed text-muted">
          Người Việt có lợi thế lớn khi học tiếng Trung và tiếng Nhật nhờ vốn từ
          Hán Việt phong phú, nhưng thường nản lòng khi gặp chữ tượng hình và
          ứng dụng học tập rời rạc. Eastory kết hợp sự rõ ràng của Linear/Notion
          với nhịp học tích cực của game giáo dục.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Card>
          <CardContent className="space-y-2 p-6">
            <h2 className="font-semibold">Không giới hạn lượt học</h2>
            <p className="text-sm text-muted">
              Eastory không dùng cơ chế &ldquo;trái tim / hết mạng&rdquo; phạt người
              học khi làm sai. Sai là tín hiệu để hệ thống tự động thêm vào bộ ôn
              tập FSRS.
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="space-y-2 p-6">
            <h2 className="font-semibold">Minh bạch dữ liệu & lộ trình</h2>
            <p className="text-sm text-muted">
              Các bài học hiện tại là bộ dữ liệu minh họa (Demo) giúp bạn trải
              nghiệm đầy đủ luồng học, FSRS và quản trị nội dung trước khi mở rộng
              sang Phase 2–3 (Writing Studio, Mini Games, Story Mode).
            </p>
          </CardContent>
        </Card>
      </div>

      <div className="flex gap-3">
        <Link href="/register">
          <Button>Tạo tài khoản học thử</Button>
        </Link>
        <Link href="/courses">
          <Button variant="outline">Xem danh sách khóa học</Button>
        </Link>
      </div>
    </div>
  );
}
