import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { getAIProviderStatus } from "@/engines/ai/provider";

export const dynamic = "force-dynamic";

const MODULE_DESCRIPTIONS: Record<
  string,
  { phase: string; title: string; summary: string }
> = {
  writing: {
    phase: "Phase 2",
    title: "Writing Studio (Hanzi Writer & KanjiVG)",
    summary:
      "Luyện viết Hiragana, Katakana, Kanji và Hán tự theo thứ tự nét, chế độ Trace/Practice/Challenge với phản hồi hướng nét luyện tập.",
  },
  games: {
    phase: "Phase 2",
    title: "Mini Games Framework",
    summary:
      "Character Match, Word Drop, Tone Challenge và Vocabulary Boss Battle sử dụng chung kho dữ liệu từ vựng của bài học.",
  },
  story: {
    phase: "Phase 3",
    title: "Story Mode — Interactive Visual Novel",
    summary:
      "Nhập vai sinh viên/du khách vừa đến Tokyo hoặc Bắc Kinh với 8 chương Nhật Bản và 7 chương Trung Quốc phân nhánh data-driven.",
  },
  ai: {
    phase: "Phase 3",
    title: "AI Companion",
    summary:
      "Hội thoại tiếng Trung/Nhật, giải thích tiếng Việt và phân tích lỗi ngữ pháp qua AI Provider abstraction an toàn ở server.",
  },
};

export default async function RoadmapPreviewPage({
  searchParams,
}: {
  searchParams: Promise<{ module?: string }>;
}) {
  const { module } = await searchParams;
  const info = MODULE_DESCRIPTIONS[module ?? "story"] ?? MODULE_DESCRIPTIONS.story;
  const aiStatus = getAIProviderStatus();

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <Card>
        <CardHeader>
          <Badge variant="warning" className="w-fit">
            {info.phase} · Đang trong lộ trình phát triển
          </Badge>
          <CardTitle className="mt-2 text-2xl">{info.title}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-sm leading-relaxed text-muted">{info.summary}</p>
          {module === "ai" ? (
            <div className="rounded-lg border border-border bg-surface-subtle p-4 text-xs">
              <p className="font-semibold">Trạng thái AI Provider hiện tại:</p>
              <p className="mt-1 text-muted">{aiStatus.messageVi}</p>
            </div>
          ) : null}
          <div className="flex gap-2">
            <Link href="/dashboard">
              <Button>Quay lại Dashboard</Button>
            </Link>
            <Link href="/journey">
              <Button variant="outline">Học lộ trình Phase 1</Button>
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
