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
      <div className="space-y-4 border-b-2 border-foreground pb-8">
        <Badge variant="default">Lộ trình Gói Hội viên · Freemium minh bạch</Badge>
        <h1 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight">
          Xây nền tảng vững chắc trước, mở khóa chuyên sâu khi sẵn sàng
        </h1>
        <p className="max-w-2xl text-sm text-muted leading-relaxed">
          Toàn bộ dữ liệu trên Eastory đang vận hành thực tế trên PostgreSQL với{" "}
          <strong className="text-foreground">
            {catalog.vocabTotal.toLocaleString("vi-VN")} từ vựng
          </strong>{" "}
          chia theo {catalog.topicCount} chủ đề, {catalog.grammarTotal} mẫu ngữ pháp,{" "}
          {catalog.kanjiTotal} Kanji và {catalog.lessonTotal} bài học. Hiện tại chưa bật
          cổng thanh toán — mọi tài khoản mới đều trải nghiệm trọn vẹn trên gói Free.
        </p>

        <div className="grid grid-cols-2 gap-px border border-border bg-border sm:grid-cols-4">
          <div className="bg-surface p-3.5">
            <p className="font-mono-tech text-[10px] uppercase tracking-wider text-muted">
              TỪ VỰNG NGỮ CẢNH
            </p>
            <p className="mt-1 font-mono-tech text-xl font-semibold">
              {catalog.vocabTotal.toLocaleString("vi-VN")}
            </p>
          </div>
          <div className="bg-surface p-3.5">
            <p className="font-mono-tech text-[10px] uppercase tracking-wider text-muted">
              NGỮ PHÁP & KANJI
            </p>
            <p className="mt-1 font-mono-tech text-xl font-semibold">
              {catalog.grammarTotal} · {catalog.kanjiTotal}
            </p>
          </div>
          <div className="bg-surface p-3.5">
            <p className="font-mono-tech text-[10px] uppercase tracking-wider text-muted">
              BÀI HỌC LỘ TRÌNH
            </p>
            <p className="mt-1 font-mono-tech text-xl font-semibold">
              {catalog.lessonTotal} bài
            </p>
          </div>
          <div className="bg-surface p-3.5">
            <p className="font-mono-tech text-[10px] uppercase tracking-wider text-muted">
              STORY CHAPTERS
            </p>
            <p className="mt-1 font-mono-tech text-xl font-semibold">
              {catalog.storyTotal} chương
            </p>
          </div>
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader className="space-y-2">
            <Badge variant="outline" className="w-fit">
              Free · Đang kích hoạt
            </Badge>
            <CardTitle className="font-display text-2xl">0 đ / tháng</CardTitle>
            <p className="text-sm text-muted">
              Đầy đủ công cụ xây thói quen học tiếng Nhật & tiếng Trung mỗi ngày.
            </p>
          </CardHeader>
          <CardContent className="space-y-5">
            <ul className="space-y-2.5 text-sm">
              {[
                "Lộ trình cơ bản tiếng Trung & tiếng Nhật (Kana → N5, HSK 1)",
                `Kho từ vựng ${catalog.topicCount} chủ đề kèm Pinyin / Furigana / Hán Việt`,
                "Smart Flashcards FSRS không giới hạn số thẻ & lịch ôn",
                "Không trừ tim hay khóa lượt khi trả lời sai",
                "Dashboard trực quan hóa dữ liệu thật & Ấn triện Hanko",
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

        <Card className="border-primary/50">
          <CardHeader className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <Badge variant="primary" className="w-fit">
                <Crown className="mr-1 h-3 w-3" />
                Eastory Plus (Dự kiến mở bán)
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
                `Full Story Mode (${catalog.storyTotal}+ chương hội thoại phân nhánh & sắc thái)`,
                "Đề thi tổng hợp JLPT / HSK nâng cao & thống kê điểm yếu sâu",
                "AI Companion luyện nhập vai, sửa ngữ khí (Keigo / khẩu ngữ)",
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
              <p className="text-center font-mono-tech text-[11px] text-muted">
                Chưa thu phí — tiến độ và thẻ FSRS hiện tại được bảo toàn 100%
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
