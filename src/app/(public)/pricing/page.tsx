import { Check } from "lucide-react";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default function PricingPage() {
  return (
    <div className="mx-auto max-w-5xl space-y-10 px-4 py-12 sm:px-6">
      <div className="space-y-3 text-center">
        <Badge variant="default">Mô hình Freemium</Badge>
        <h1 className="text-3xl font-semibold tracking-tight">
          Học tập không bị cản trở bởi giới hạn lượt
        </h1>
        <p className="mx-auto max-w-xl text-sm text-muted">
          Gói Free đã mở sẵn bài học cơ bản và Flashcard FSRS. Gói Premium chuẩn
          bị cho Story Mode nâng cao, AI Companion và luyện thi chuyên sâu
          (chưa bật thanh toán trong bản MVP).
        </p>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader>
            <Badge variant="outline" className="w-fit">
              Free
            </Badge>
            <CardTitle className="mt-2 text-2xl">0 đ / tháng</CardTitle>
            <p className="text-sm text-muted">
              Đầy đủ nền tảng xây dựng thói quen học mỗi ngày.
            </p>
          </CardHeader>
          <CardContent className="space-y-4">
            <ul className="space-y-2.5 text-sm">
              {[
                "Bài học cơ bản tiếng Trung & tiếng Nhật",
                "Smart Flashcards FSRS không giới hạn số thẻ",
                "Từ điển từ vựng kèm Pinyin / Furigana / Hán Việt",
                "Không giới hạn lượt làm bài khi trả lời sai",
              ].map((item) => (
                <li key={item} className="flex items-start gap-2">
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-success" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
            <Link href="/register" className="block">
              <Button variant="outline" className="w-full">
                Bắt đầu miễn phí
              </Button>
            </Link>
          </CardContent>
        </Card>

        <Card className="border-primary/40">
          <CardHeader>
            <Badge variant="primary" className="w-fit">
              Eastory Plus (Dự kiến Phase 3–4)
            </Badge>
            <CardTitle className="mt-2 text-2xl">149.000 đ / tháng</CardTitle>
            <p className="text-sm text-muted">
              Dành cho người muốn tăng tốc giao tiếp, Story Mode và luyện thi.
            </p>
          </CardHeader>
          <CardContent className="space-y-4">
            <ul className="space-y-2.5 text-sm">
              {[
                "Toàn bộ quyền lợi gói Free",
                "AI Companion hạn mức cao hơn (Roleplay & sửa ngữ pháp)",
                "Story Mode đầy đủ các chương Nhật Bản & Trung Quốc",
                "Exam Center nâng cao & phân tích điểm yếu chuyên sâu",
              ].map((item) => (
                <li key={item} className="flex items-start gap-2">
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
            <Button disabled className="w-full">
              Sắp mở đăng ký (MVP dùng gói Free)
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
