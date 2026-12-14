"use client";

import { Volume2 } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import kanaDataRaw from "@/data/kana-ja.json";
import { speakText } from "@/engines/audio/speech";
import { cn } from "@/lib/utils";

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

export function KanaReferenceBoard({
  title = "Bảng chữ cái Hiragana (Bảng mềm) & Katakana (Bảng cứng)",
  subtitle = "Bấm vào từng chữ để nghe phát âm chuẩn Nhật.",
  defaultScript = "both",
  collapsible = false,
  defaultCollapsed = false,
  onSelectChar,
}: {
  title?: string;
  subtitle?: string;
  defaultScript?: "hiragana" | "katakana" | "both";
  collapsible?: boolean;
  defaultCollapsed?: boolean;
  onSelectChar?: (kana: string, romaji: string) => void;
}) {
  const [kanaScript, setKanaScript] = useState<"hiragana" | "katakana" | "both">(defaultScript);
  const [kanaGroup, setKanaGroup] = useState<"gojuon" | "dakuten" | "yoon">("gojuon");
  const [collapsed, setCollapsed] = useState(defaultCollapsed);
  const [activeInfo, setActiveInfo] = useState<{ kana: string; romaji: string } | null>(null);

  const handlePick = (kana: string, romaji: string) => {
    speakText(kana, "ja");
    setActiveInfo({ kana, romaji });
    onSelectChar?.(kana, romaji);
  };

  return (
    <section className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-base sm:text-lg font-semibold tracking-tight">{title}</h2>
          <p className="text-xs text-muted">{subtitle}</p>
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          {activeInfo ? (
            <span className="inline-flex items-center gap-1 rounded-full border border-primary/30 bg-primary-soft/30 px-2.5 py-1 text-xs font-medium text-primary">
              <Volume2 className="h-3 w-3" />
              <span className="font-ja">{activeInfo.kana}</span> ({activeInfo.romaji})
            </span>
          ) : null}
          {collapsible ? (
            <Button
              size="sm"
              variant="outline"
              onClick={() => setCollapsed((v) => !v)}
            >
              {collapsed ? "Mở bảng chữ cái" : "Thu gọn bảng"}
            </Button>
          ) : null}
        </div>
      </div>

      {!collapsed && (
        <>
          <div className="flex flex-wrap items-center justify-between gap-2">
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

            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  { id: "gojuon", label: "46 chữ cơ bản" },
                  { id: "dakuten", label: "25 biến âm" },
                  { id: "yoon", label: "36 âm ghép" },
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
          </div>

          <Card>
            <CardContent className="p-3 sm:p-4 overflow-x-auto">
              {kanaGroup === "yoon" ? (
                <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                  {KANA_ITEMS.filter(
                    (k) =>
                      k.group === "yoon" &&
                      (kanaScript === "both" ? k.script === "hiragana" : k.script === kanaScript)
                  ).map((item) => {
                    const pairKata = KANA_ITEMS.find(
                      (x) =>
                        x.group === "yoon" &&
                        x.script === "katakana" &&
                        x.romaji === item.romaji
                    );
                    const display =
                      kanaScript === "both" && pairKata
                        ? `${item.kana} / ${pairKata.kana}`
                        : item.kana;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => handlePick(item.kana, item.romaji)}
                        className={cn(
                          "flex flex-col items-center justify-center rounded-lg border border-border bg-surface p-2 hover:border-primary/50 hover:bg-primary-soft/20 cursor-pointer transition-colors",
                          activeInfo?.romaji === item.romaji && "border-primary bg-primary-soft/25"
                        )}
                      >
                        <span className="font-ja text-base sm:text-lg font-semibold">
                          {display}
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
                      <th className="py-1.5 px-2 text-left">Hàng</th>
                      <th className="py-1.5 px-2">A (あ/ア)</th>
                      <th className="py-1.5 px-2">I (い/イ)</th>
                      <th className="py-1.5 px-2">U (う/ウ)</th>
                      <th className="py-1.5 px-2">E (え/エ)</th>
                      <th className="py-1.5 px-2">O (お/オ)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border/60">
                    {(kanaGroup === "gojuon" ? GOJUON_ROWS : DAKUTEN_ROWS).map((row) => (
                      <tr key={row.label}>
                        <td className="py-1.5 px-2 text-left text-xs font-semibold text-muted">
                          {row.label}
                        </td>
                        {row.cols.map((rom, cIdx) => {
                          if (!rom) {
                            return (
                              <td key={cIdx} className="py-1.5 px-2 text-muted/30">
                                —
                              </td>
                            );
                          }
                          const hira = KANA_ITEMS.find(
                            (k) =>
                              k.script === "hiragana" &&
                              k.group === kanaGroup &&
                              k.romaji === rom
                          );
                          const kata = KANA_ITEMS.find(
                            (k) =>
                              k.script === "katakana" &&
                              k.group === kanaGroup &&
                              k.romaji === rom
                          );
                          const primary = kanaScript === "katakana" ? kata : hira;
                          if (!primary) {
                            return (
                              <td key={cIdx} className="py-1.5 px-2 text-muted/30">
                                —
                              </td>
                            );
                          }
                          return (
                            <td key={cIdx} className="p-1">
                              <button
                                type="button"
                                onClick={() => handlePick(primary.kana, rom)}
                                className={cn(
                                  "w-full rounded-lg border border-border/70 bg-surface py-1.5 px-1 hover:border-primary/50 hover:bg-primary-soft/20 cursor-pointer transition-colors",
                                  activeInfo?.kana === primary.kana &&
                                    "border-primary bg-primary-soft/25"
                                )}
                              >
                                <div className="font-ja text-base sm:text-lg font-semibold leading-tight">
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
        </>
      )}
    </section>
  );
}
