"use client";

import { useQuery } from "@tanstack/react-query";
import { ExternalLink, Volume2 } from "lucide-react";
import { useState } from "react";
import type { WritingRadicalItem } from "@/app/api/immersion/route";
import { StrokeOrderViewer } from "@/components/learning/stroke-order-viewer";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { speakText } from "@/engines/audio/speech";
import kanaDataRaw from "@/data/kana-ja.json";
import { cn } from "@/lib/utils";
import { useAppStore } from "@/stores/app-store";

interface KanaItem {
  id: string;
  kana: string;
  script: "hiragana" | "katakana";
  group: "gojuon" | "dakuten" | "yoon";
  romaji: string;
}

const KANA_ITEMS = kanaDataRaw as KanaItem[];

const GOJUON_ROWS: Array<{ label: string; cols: Array<string | null> }> = [
  { label: "∅", cols: ["a", "i", "u", "e", "o"] },
  { label: "K", cols: ["ka", "ki", "ku", "ke", "ko"] },
  { label: "S", cols: ["sa", "shi", "su", "se", "so"] },
  { label: "T", cols: ["ta", "chi", "tsu", "te", "to"] },
  { label: "N", cols: ["na", "ni", "nu", "ne", "no"] },
  { label: "H", cols: ["ha", "hi", "fu", "he", "ho"] },
  { label: "M", cols: ["ma", "mi", "mu", "me", "mo"] },
  { label: "Y", cols: ["ya", null, "yu", null, "yo"] },
  { label: "R", cols: ["ra", "ri", "ru", "re", "ro"] },
  { label: "W/N", cols: ["wa", null, "n", null, "wo"] },
];

const DAKUTEN_ROWS: Array<{ label: string; cols: Array<string | null> }> = [
  { label: "G", cols: ["ga", "gi", "gu", "ge", "go"] },
  { label: "Z", cols: ["za", "ji", "zu", "ze", "zo"] },
  { label: "D", cols: ["da", "dji", "dzu", "de", "do"] },
  { label: "B", cols: ["ba", "bi", "bu", "be", "bo"] },
  { label: "P", cols: ["pa", "pi", "pu", "pe", "po"] },
];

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
  const [kanaScript, setKanaScript] = useState<"hiragana" | "katakana" | "both">("hiragana");
  const [kanaGroup, setKanaGroup] = useState<"gojuon" | "dakuten" | "yoon">("gojuon");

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
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold tracking-tight">
                Bảng chữ cái Hiragana (Bảng mềm) & Katakana (Bảng cứng)
              </h2>
              <p className="text-xs text-muted">
                Tổng hợp đầy đủ 214 chữ Kana (46 cơ bản, 25 biến âm, 36 âm ghép) — bấm vào từng chữ để nghe phát âm và luyện viết nét.
              </p>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  { id: "hiragana", label: "Bảng mềm (Hiragana)" },
                  { id: "katakana", label: "Bảng cứng (Katakana)" },
                  { id: "both", label: "Đối chiếu song song" },
                ] as const
              ).map((t) => (
                <Button
                  key={t.id}
                  size="sm"
                  variant={kanaScript === t.id ? "default" : "outline"}
                  onClick={() => setKanaScript(t.id)}
                >
                  {t.label}
                </Button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {(
              [
                { id: "gojuon", label: "46 chữ cơ bản (Gojūon)" },
                { id: "dakuten", label: "Biến âm (Dakuten / Handakuten)" },
                { id: "yoon", label: "Âm ghép (Yōon)" },
              ] as const
            ).map((g) => (
              <Button
                key={g.id}
                size="sm"
                variant={kanaGroup === g.id ? "secondary" : "outline"}
                onClick={() => setKanaGroup(g.id)}
              >
                {g.label}
              </Button>
            ))}
          </div>

          <Card>
            <CardContent className="p-4 overflow-x-auto">
              {kanaGroup === "yoon" ? (
                <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                  {KANA_ITEMS.filter(
                    (k) =>
                      k.group === "yoon" &&
                      (kanaScript === "both" ? k.script === "hiragana" : k.script === kanaScript)
                  ).map((item) => {
                    const pairKata = KANA_ITEMS.find(
                      (x) => x.group === "yoon" && x.script === "katakana" && x.romaji === item.romaji
                    );
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          speakText(item.kana, "ja");
                          setSelectedChar({ lang: "ja", glyph: item.kana[0] });
                        }}
                        className="flex flex-col items-center justify-center rounded-lg border border-border bg-surface p-2.5 hover:border-primary/50 hover:bg-primary-soft/20 cursor-pointer transition-colors"
                      >
                        <span className="font-ja text-lg font-semibold">
                          {kanaScript === "both" && pairKata
                            ? `${item.kana} / ${pairKata.kana}`
                            : item.kana}
                        </span>
                        <span className="text-[11px] text-muted">{item.romaji}</span>
                      </button>
                    );
                  })}
                </div>
              ) : (
                <table className="w-full border-collapse text-center text-sm">
                  <thead>
                    <tr className="border-b border-border text-xs text-muted">
                      <th className="py-2 px-2 text-left">Hàng</th>
                      <th className="py-2 px-2">A (あ/ア)</th>
                      <th className="py-2 px-2">I (い/イ)</th>
                      <th className="py-2 px-2">U (う/ウ)</th>
                      <th className="py-2 px-2">E (え/エ)</th>
                      <th className="py-2 px-2">O (お/オ)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border/60">
                    {(kanaGroup === "gojuon" ? GOJUON_ROWS : DAKUTEN_ROWS).map((row) => (
                      <tr key={row.label}>
                        <td className="py-2 px-2 text-left text-xs font-semibold text-muted">
                          {row.label}
                        </td>
                        {row.cols.map((rom, cIdx) => {
                          if (!rom) {
                            return <td key={cIdx} className="py-2 px-2 text-muted/30">—</td>;
                          }
                          const hira = KANA_ITEMS.find(
                            (k) => k.script === "hiragana" && k.group === kanaGroup && k.romaji === rom
                          );
                          const kata = KANA_ITEMS.find(
                            (k) => k.script === "katakana" && k.group === kanaGroup && k.romaji === rom
                          );
                          const primary =
                            kanaScript === "katakana" ? kata : hira;
                          if (!primary) {
                            return <td key={cIdx} className="py-2 px-2 text-muted/30">—</td>;
                          }
                          return (
                            <td key={cIdx} className="p-1">
                              <button
                                type="button"
                                onClick={() => {
                                  speakText(primary.kana, "ja");
                                  setSelectedChar({ lang: "ja", glyph: primary.kana });
                                }}
                                className="w-full rounded-lg border border-border/70 bg-surface py-2 px-1.5 hover:border-primary/50 hover:bg-primary-soft/20 cursor-pointer transition-colors"
                              >
                                <div className="font-ja text-lg font-semibold leading-tight">
                                  {kanaScript === "both" && hira && kata
                                    ? `${hira.kana} / ${kata.kana}`
                                    : primary.kana}
                                </div>
                                <div className="text-[11px] text-muted">{rom}</div>
                              </button>
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </CardContent>
          </Card>
        </section>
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
