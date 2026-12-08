import {
  ArrowRight,
  BookOpen,
  Compass,
  Layers,
  Sparkles,
  Volume2,
} from "lucide-react";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

export default function LandingPage() {
  return (
    <div>
      {/* Hero */}
      <section className="mx-auto max-w-6xl px-4 pb-16 pt-14 sm:px-6 lg:pt-20">
        <div className="grid items-center gap-10 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-7">
            <Badge variant="primary">
              <Sparkles className="h-3.5 w-3.5" />
              Eastory MVP · Tiếng Nhật & Tiếng Trung cho người Việt
            </Badge>
            <h1 className="text-3xl font-semibold tracking-tight sm:text-5xl leading-[1.15]">
              Học tiếng Trung & tiếng Nhật qua{" "}
              <span className="text-primary">câu chuyện</span>, không học vẹt.
            </h1>
            <p className="max-w-xl text-base leading-relaxed text-muted sm:text-lg">
              Eastory kết hợp lộ trình bài học có cấu trúc, thuật toán lặp lại
              ngắt quãng FSRS, đối chiếu Hán Việt và tình huống giao tiếp thực
              tế — giúp bạn duy trì thói quen mỗi ngày mà không bị giới hạn lượt
              học.
            </p>
            <div className="flex flex-wrap items-center gap-3">
              <Link href="/register">
                <Button size="lg">
                  Bắt đầu miễn phí
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
              <Link href="/courses">
                <Button variant="outline" size="lg">
                  Khám phá khóa học
                </Button>
              </Link>
            </div>
            <p className="text-xs text-muted">
              Đã có tài khoản?{" "}
              <Link href="/login" className="font-medium text-foreground underline">
                Đăng nhập ngay
              </Link>{" "}
              (hỗ trợ tài khoản demo trải nghiệm trực tiếp).
            </p>
          </div>

          {/* Language Preview Cards */}
          <div className="grid gap-4 sm:grid-cols-2 lg:col-span-5 lg:grid-cols-1">
            <Card className="border-ja/25 bg-surface">
              <CardContent className="p-5">
                <div className="flex items-center justify-between">
                  <Badge variant="ja">Tiếng Nhật · JLPT N5 (Tham khảo)</Badge>
                  <span className="font-ja text-xl font-semibold text-ja">
                    日本語
                  </span>
                </div>
                <p className="mt-3 font-ja text-2xl font-medium">
                  おはようございます
                </p>
                <p className="mt-1 text-sm text-muted">
                  ohayou gozaimasu · Chào buổi sáng (lịch sự)
                </p>
                <div className="mt-4 flex items-center justify-between border-t border-border pt-3 text-xs text-muted">
                  <span>Bật/tắt Furigana & Romaji linh hoạt</span>
                  <Volume2 className="h-4 w-4 text-ja" />
                </div>
              </CardContent>
            </Card>

            <Card className="border-zh/25 bg-surface">
              <CardContent className="p-5">
                <div className="flex items-center justify-between">
                  <Badge variant="zh">Tiếng Trung · HSK 1 (Demo)</Badge>
                  <span className="font-zh text-xl font-semibold text-zh">
                    中文
                  </span>
                </div>
                <p className="mt-3 font-zh text-2xl font-medium">
                  你好，我是越南人
                </p>
                <p className="mt-1 text-sm text-muted">
                  nǐ hǎo, wǒ shì Yuènán rén · Xin chào, tôi là người Việt Nam
                </p>
                <div className="mt-4 flex items-center justify-between border-t border-border pt-3 text-xs text-muted">
                  <span>Hán Việt · Bộ thủ · Bật/tắt Pinyin</span>
                  <Volume2 className="h-4 w-4 text-zh" />
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      {/* Core Pillars */}
      <section className="border-t border-border bg-surface py-16">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="mb-10 max-w-2xl space-y-2">
            <h2 className="text-2xl font-semibold tracking-tight">
              Kiến trúc học tập thực chất
            </h2>
            <p className="text-sm text-muted">
              Mỗi module được thiết kế đồng bộ dữ liệu, gắn kết từ bài học đến
              ôn tập trí nhớ dài hạn.
            </p>
          </div>

          <div className="grid gap-5 md:grid-cols-3">
            <Card>
              <CardContent className="space-y-3 p-6">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary-soft text-primary">
                  <Compass className="h-5 w-5" />
                </div>
                <h3 className="font-semibold">Learning Journey theo tình huống</h3>
                <p className="text-sm leading-relaxed text-muted">
                  Lộ trình theo cấu trúc Language → Course → Unit → Lesson. Tiến độ
                  tiếng Trung và tiếng Nhật được lưu độc lập trên cùng một tài
                  khoản.
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="space-y-3 p-6">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-success-soft text-success">
                  <Layers className="h-5 w-5" />
                </div>
                <h3 className="font-semibold">Smart Flashcard chuẩn FSRS</h3>
                <p className="text-sm leading-relaxed text-muted">
                  Từ trả lời sai trong bài học tự động được đưa vào hàng đợi ôn
                  tập FSRS với 4 mức đánh giá Again / Hard / Good / Easy.
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="space-y-3 p-6">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-ja-soft text-ja">
                  <BookOpen className="h-5 w-5" />
                </div>
                <h3 className="font-semibold">Thiết kế riêng cho người Việt</h3>
                <p className="text-sm leading-relaxed text-muted">
                  Hỗ trợ âm Hán Việt, bộ thủ, số nét, Onyomi/Kunyomi và giải thích
                  ngữ pháp tiếng Việt dễ hiểu, không dịch máy khô cứng.
                </p>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>
    </div>
  );
}
