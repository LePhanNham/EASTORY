"use client";

import { Volume2 } from "lucide-react";
import { useState } from "react";
import { StrokeOrderViewer } from "@/components/learning/stroke-order-viewer";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { speakText } from "@/engines/audio/speech";
import { cn } from "@/lib/utils";
import { useAppStore } from "@/stores/app-store";

const PRESETS = {
  ja: [
    { group: "Hiragana cơ bản", chars: ["あ", "い", "う", "か", "さ", "た", "な", "は", "ま", "ら"] },
    { group: "Kanji N5", chars: ["日", "本", "語", "水", "山", "学", "生", "私", "食", "行"] },
    { group: "Kanji N4–N2", chars: ["駅", "漢", "新", "聞", "経", "済", "際", "伴", "努", "議"] },
  ],
  zh: [
    { group: "Bộ thủ & Chữ cơ bản", chars: ["你", "好", "我", "是", "人", "山", "水", "茶", "学", "习"] },
    { group: "HSK 1–3 thông dụng", chars: ["谢", "再", "见", "越", "南", "奶", "车", "电", "影", "爱"] },
  ],
};

export default function WritingStudioPage() {
  const activeLanguage = useAppStore((s) => s.activeLanguage);
  const [customInput, setCustomInput] = useState("");
  const [selectedChar, setSelectedChar] = useState<{
    lang: "ja" | "zh";
    glyph: string;
  }>({
    lang: "ja",
    glyph: "日",
  });

  const activeGlyph =
    selectedChar.lang === activeLanguage
      ? selectedChar.glyph
      : activeLanguage === "ja"
        ? "日"
        : "好";

  const isJa = activeLanguage === "ja";
  const presets = PRESETS[activeLanguage];

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-border bg-surface p-6">
        <Badge variant={activeLanguage}>
          {isJa ? "Writing Studio · KanjiVG" : "Writing Studio · MakeMeAHanzi"}
        </Badge>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight">
          Luyện viết theo thứ tự nét ({isJa ? "Kana & Kanji" : "Chữ Hán"})
        </h1>
        <p className="mt-1 text-sm text-muted">
          Xem hoạt ảnh thứ tự từng nét chuẩn và luyện đồ nét trực tiếp trên bảng
          ô vuông (phản hồi luyện tập trực quan).
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left: Character Picker */}
        <div className="space-y-4 lg:col-span-5">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Nhập ký tự bất kỳ</CardTitle>
            </CardHeader>
            <CardContent className="flex gap-2">
              <Input
                value={customInput}
                onChange={(e) => setCustomInput(e.target.value)}
                placeholder={isJa ? "VD: 桜, 夢, あ..." : "VD: 龍, 夢, 茶..."}
              />
              <Button
                onClick={() => {
                  const ch = Array.from(customInput.trim())[0];
                  if (ch) setSelectedChar({ lang: activeLanguage, glyph: ch });
                }}
              >
                Luyện viết
              </Button>
            </CardContent>
          </Card>

          {presets.map((p) => (
            <Card key={p.group}>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm">{p.group}</CardTitle>
              </CardHeader>
              <CardContent className="flex flex-wrap gap-2">
                {p.chars.map((ch) => (
                  <button
                    key={ch}
                    type="button"
                    onClick={() =>
                      setSelectedChar({ lang: activeLanguage, glyph: ch })
                    }
                    className={cn(
                      "h-11 w-11 rounded-xl border text-xl font-medium transition-colors cursor-pointer",
                      isJa ? "font-ja" : "font-zh",
                      activeGlyph === ch
                        ? "border-primary bg-primary-soft text-primary"
                        : "border-border bg-surface hover:bg-surface-subtle"
                    )}
                  >
                    {ch}
                  </button>
                ))}
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Right: Stroke Order & Practice Canvas */}
        <Card className="h-fit lg:col-span-7">
          <CardHeader className="flex flex-row items-center justify-between">
            <div className="flex items-center gap-3">
              <span
                className={cn(
                  "text-4xl font-semibold",
                  isJa ? "font-ja" : "font-zh"
                )}
              >
                {activeGlyph}
              </span>
              <div>
                <CardTitle className="text-base">
                  Bảng hướng dẫn & Tập viết
                </CardTitle>
                <p className="text-xs text-muted">
                  Chế độ Trace (có nét mờ hướng dẫn)
                </p>
              </div>
            </div>
            <Button
              size="sm"
              variant="outline"
              onClick={() => speakText(activeGlyph, activeLanguage)}
            >
              <Volume2 className="h-4 w-4" />
              Nghe âm
            </Button>
          </CardHeader>
          <CardContent>
            <StrokeOrderViewer
              glyph={activeGlyph}
              languageCode={activeLanguage}
              showPracticeCanvas
            />
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
