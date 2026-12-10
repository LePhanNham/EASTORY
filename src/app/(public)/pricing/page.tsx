import { Check, Crown, Sparkles } from "lucide-react";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { getPgPool } from "@/lib/db/pool";
import { isPostgresConfigured } from "@/lib/env";

export const dynamic = "force-dynamic";

async function getLiveCatalogSnapshot() {
  if (!isPostgresConfigured()) {
    return {
      vocabTotal: 6173,
      grammarTotal: 405,
      kanjiTotal: 979,
      lessonTotal: 54,
      storyTotal: 8,
      topicCount: 10,
    };
  }
  const pool = getPgPool();
  const { rows } = await pool.query(`
    select
      (select count(*)::int from vocabulary) as vocab_total,
      (select count(*)::int from grammar_points) as grammar_total,
      (select count(*)::int from kanji_entries) as kanji_total,
      (select count(*)::int from lessons where status = 'published') as lesson_total,
      (select count(*)::int from story_chapters where status = 'published') as story_total,
      (select count(distinct topic_slug)::int from vocabulary) as topic_count
  `);
  return {
    vocabTotal: Number(rows[0]?.vocab_total ?? 0),
    grammarTotal: Number(rows[0]?.grammar_total ?? 0),
    kanjiTotal: Number(rows[0]?.kanji_total ?? 0),
    lessonTotal: Number(rows[0]?.lesson_total ?? 0),
    storyTotal: Number(rows[0]?.story_total ?? 0),
    topicCount: Number(rows[0]?.topic_count ?? 10),
  };
}

export default async function PricingPage() {
  const catalog = await getLiveCatalogSnapshot();

  return (
    <div className="mx-auto max-w-5xl space-y-10 px-4 py-12 sm:px-6">
      <div className="space-y-4 border-b border-border pb-8">
        <Badge variant="default">Lộ trình hội viên</Badge>
        <h1 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight">
          Xây nền tảng vững chắc trước, mở khóa chuyên sâu khi sẵn sàng
        </h1>
        <p className="max-w-2xl text-sm text-muted leading-relaxed">
          Toàn bộ dữ liệu trên Eastory vận hành trực tiếp trên kho{" "}
          <strong className="text-foreground">
            {catalog.vocabTotal.toLocaleString("vi-VN")} từ vựng
          </strong>{" "}
          chia theo {catalog.topicCount} chủ đề, {catalog.grammarTotal} mẫu ngữ pháp,{" "}
          {catalog.kanjiTotal} Kanji và {catalog.lessonTotal} bài học. Hiện tại chưa bật
          cổng thanh toán, mọi tài khoản mới đều sử dụng gói Free.
        </p>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 pt-2">
          <Card className="p-4">
            <p className="text-xs text-muted">Từ vựng ngữ cảnh</p>
            <p className="mt-1 text-xl font-semibold tabular-nums">
              {catalog.vocabTotal.toLocaleString("vi-VN")}
            </p>
          </Card>
          <Card className="p-4">
            <p className="text-xs text-muted">Ngữ pháp & Kanji</p>
            <p className="mt-1 text-xl font-semibold tabular-nums">
              {catalog.grammarTotal} / {catalog.kanjiTotal}
            </p>
          </Card>
          <Card className="p-4">
            <p className="text-xs text-muted">Bài học lộ trình</p>
            <p className="mt-1 text-xl font-semibold tabular-nums">
              {catalog.lessonTotal} bài
            </p>
          </Card>
          <Card className="p-4">
            <p className="text-xs text-muted">Chương Story Mode</p>
            <p className="mt-1 text-xl font-semibold tabular-nums">
              {catalog.storyTotal} chương
            </p>
          </Card>
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader className="space-y-2">
            <Badge variant="outline" className="w-fit">
              Gói Free đang kích hoạt
            </Badge>
            <CardTitle className="font-display text-2xl">0 đ / tháng</CardTitle>
            <p className="text-sm text-muted">
              Đầy đủ công cụ xây thói quen học tiếng Nhật và tiếng Trung mỗi ngày.
            </p>
          </CardHeader>
          <CardContent className="space-y-5">
            <ul className="space-y-2.5 text-sm">
              {[
                "Lộ trình cơ bản tiếng Trung & tiếng Nhật (Kana đến N5, HSK 1)",
                `Kho từ vựng ${catalog.topicCount} chủ đề kèm Pinyin, Furigana và Hán Việt`,
                "Smart Flashcards ngắt quãng không giới hạn số thẻ",
                "Không trừ tim hay khóa lượt khi trả lời sai",
                "Tổng quan dữ liệu học thật và bộ Ấn triện Hanko",
              ].map((item) => (
                <li key={item} className="flex items-start gap-2">
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-success" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
            <Link href="/register" className="block">
              <Button variant="outline" className="w-full">
                Bắt đầu học miễn phí
              </Button>
            </Link>
          </CardContent>
        </Card>

        <Card className="border-primary/40">
          <CardHeader className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <Badge variant="primary" className="w-fit">
                <Crown className="h-3 w-3" />
                Eastory Plus (Dự kiến)
              </Badge>
              <Badge variant="outline">1.190.000 đ / năm</Badge>
            </div>
            <CardTitle className="font-display text-2xl">
              149.000 đ / tháng
            </CardTitle>
            <p className="text-sm text-muted">
              Dành cho người tăng tốc lên N3–N2, giao tiếp công sở và luyện thi chuyên sâu.
            </p>
          </CardHeader>
          <CardContent className="space-y-5">
            <ul className="space-y-2.5 text-sm">
              {[
                "Toàn bộ quyền lợi và dữ liệu lưu trữ của gói Free",
                "Mở khóa trọn bộ giáo trình trung-cao cấp (N4, N3, N2 & HSK 2–3)",
                `Full Story Mode (${catalog.storyTotal}+ chương hội thoại phân nhánh)`,
                "Đề thi tổng hợp JLPT / HSK nâng cao và phân tích lỗi sai",
                "AI Companion luyện nhập vai, sửa ngữ khí giao tiếp",
              ].map((item) => (
                <li key={item} className="flex items-start gap-2">
                  <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
            <div className="space-y-2">
              <Button disabled className="w-full">
                Sắp mở đăng ký hội viên (Hiện dùng Free trọn tính năng)
              </Button>
              <p className="text-center text-xs text-muted">
                Chưa thu phí — tiến độ và thẻ ôn tập hiện tại được giữ nguyên
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
