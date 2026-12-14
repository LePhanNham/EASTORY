"use client";

import { useQuery } from "@tanstack/react-query";
import { ExternalLink, Volume2 } from "lucide-react";
import { useState } from "react";
import type { WritingRadicalItem } from "@/app/api/immersion/route";
import { KanaReferenceBoard } from "@/components/learning/kana-reference-board";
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

function extractPracticeChar(example: string): string {
  const chars = Array.from(example.trim());
  return chars.find((c) => /[\u4e00-\u9faf\u3040-\u309f\u30a0-\u30ff]/.test(c)) ?? chars[0] ?? "日";
}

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
  const [selectedRadicalGlyph, setSelectedRadicalGlyph] = useState<string>("亻");

  const { data: immersionData } = useQuery<{
    radicals: WritingRadicalItem[];
  }>({
    queryKey: ["immersion-radicals", activeLanguage],
    queryFn: async () => {
      const res = await fetch(`/api/immersion?language=${activeLanguage}`);
      if (!res.ok) throw new Error("Lỗi tải bộ thủ");
      return res.json();
    },
  });

  const activeGlyph =
    selectedChar.lang === activeLanguage
      ? selectedChar.glyph
      : activeLanguage === "ja"
        ? "日"
        : "好";

  const isJa = activeLanguage === "ja";
  const presets = PRESETS[activeLanguage];
  const radicals = immersionData?.radicals ?? [];
  const activeRadical =
    radicals.find((r) => r.glyph === selectedRadicalGlyph) ?? radicals[0];

  return (
    <div className="space-y-6">
      <div className="border-b border-border pb-5">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant={activeLanguage}>
            {isJa ? "Luyện viết Kana & Kanji" : "Luyện viết Chữ Hán"}
          </Badge>
          <Badge variant="outline">
            {isJa ? "Nguồn nét: KanjiVG" : "Nguồn nét: MakeMeAHanzi"}
          </Badge>
        </div>
        <h1 className="mt-2 font-display text-2xl sm:text-3xl font-semibold tracking-tight">
          Luyện viết theo thứ tự nét ({isJa ? "Kana & Kanji" : "Chữ Hán"})
        </h1>
        <p className="mt-1 text-sm text-muted max-w-2xl">
          Xem hoạt ảnh thứ tự từng nét, tra cứu quy tắc viết 12 bộ thủ phổ biến và đồ nét trực tiếp trên ô vuông.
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
                      "h-11 w-11 rounded-lg border text-xl font-medium transition-colors cursor-pointer",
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

      {/* Kana Interactive Chart for Japanese */}
      {activeLanguage === "ja" && (
        <KanaReferenceBoard
          defaultScript="hiragana"
          subtitle="Tổng hợp đầy đủ 214 chữ Kana (46 cơ bản, 25 biến âm, 36 âm ghép) — bấm vào từng chữ để nghe phát âm và luyện viết nét."
          onSelectChar={(kana) =>
            setSelectedChar({ lang: "ja", glyph: Array.from(kana)[0] ?? kana })
          }
        />
      )}

      {/* Crawled Wiktionary Radicals & Stroke Rules Visualizer */}
      {radicals.length > 0 ? (
        <section className="space-y-4 border-t border-border pt-6">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <div>
              <h2 className="font-display text-xl font-semibold">
                Bộ thủ cốt lõi & Quy tắc thứ tự nét
              </h2>
              <p className="text-xs text-muted">
                Tổng hợp từ Wiktionary cho cả chữ Hán giản thể và Kanji tiếng Nhật — bấm vào ví dụ để nạp lên bảng tập viết.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            {radicals.map((rad) => {
              const active = activeRadical?.glyph === rad.glyph;
              return (
                <button
                  key={rad.glyph}
                  type="button"
                  onClick={() => setSelectedRadicalGlyph(rad.glyph)}
                  className={cn(
                    "inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-sm transition-colors cursor-pointer",
                    active
                      ? "border-primary bg-primary text-white font-medium"
                      : "border-border bg-surface text-foreground hover:border-primary/40"
                  )}
                >
                  <span className="font-zh text-base">{rad.glyph}</span>
                  <span className="text-xs">{rad.name_vi.split(" (")[0]}</span>
                </button>
              );
            })}
          </div>

          {activeRadical ? (
            <Card>
              <CardContent className="p-5 grid gap-5 md:grid-cols-12 items-start">
                <div className="md:col-span-2 flex flex-col items-center justify-center rounded-xl border border-border bg-background p-4 text-center">
                  <span className="font-zh text-5xl font-semibold text-primary">
                    {activeRadical.glyph}
                  </span>
                  <a
                    href={activeRadical.source_url}
                    target="_blank"
                    rel="noreferrer"
                    className="mt-2 inline-flex items-center gap-1 text-xs text-muted hover:text-primary"
                  >
                    Wiktionary
                    <ExternalLink className="h-3 w-3" />
                  </a>
                </div>

                <div className="md:col-span-5 space-y-2.5 text-sm">
                  <h3 className="font-semibold text-foreground">
                    {activeRadical.name_vi}
                  </h3>
                  <p className="text-xs text-muted leading-relaxed">
                    <strong className="text-foreground">Nguồn gốc: </strong>
                    {activeRadical.origin_vi}
                  </p>
                  <p className="text-xs text-muted leading-relaxed">
                    <strong className="text-foreground">Quy tắc nét: </strong>
                    {activeRadical.stroke_order_rule_vi}
                  </p>
                </div>

                <div className="md:col-span-5 space-y-3">
                  <div>
                    <p className="text-xs font-medium text-muted mb-1.5">
                      Ví dụ tiếng Nhật (bấm để tập viết)
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {activeRadical.examples_ja.map((ex) => (
                        <button
                          key={ex}
                          type="button"
                          onClick={() =>
                            setSelectedChar({
                              lang: "ja",
                              glyph: extractPracticeChar(ex),
                            })
                          }
                          className="rounded-lg border border-border bg-surface-subtle/60 px-2.5 py-1 text-xs font-ja hover:border-primary cursor-pointer"
                        >
                          {ex}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div>
                    <p className="text-xs font-medium text-muted mb-1.5">
                      Ví dụ tiếng Trung (bấm để tập viết)
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {activeRadical.examples_zh.map((ex) => (
                        <button
                          key={ex}
                          type="button"
                          onClick={() =>
                            setSelectedChar({
                              lang: "zh",
                              glyph: extractPracticeChar(ex),
                            })
                          }
                          className="rounded-lg border border-border bg-surface-subtle/60 px-2.5 py-1 text-xs font-zh hover:border-primary cursor-pointer"
                        >
                          {ex}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          ) : null}
        </section>
      ) : null}
    </div>
  );
}
