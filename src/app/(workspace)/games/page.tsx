"use client";

import { useMutation, useQuery } from "@tanstack/react-query";
import {
  Gamepad2,
  Headphones,
  RotateCcw,
  Search,
  Sparkles,
  Timer,
  Trophy,
  Volume2,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/state-blocks";
import { playFeedbackTone, speakText } from "@/engines/audio/speech";
import { cn } from "@/lib/utils";
import { useAppStore } from "@/stores/app-store";

interface PracticeVocab {
  id: string;
  term: string;
  reading_primary: string;
  meaning_vi: string;
  han_viet?: string | null;
  level_tag: string;
}

type GameSlug =
  | "character_match"
  | "word_drop"
  | "listening_rush"
  | "kanji_detective";

const GAME_CARDS: Array<{
  slug: GameSlug;
  title: string;
  desc: string;
  icon: typeof Gamepad2;
}> = [
  {
    slug: "character_match",
    title: "Ghép Chữ Siêu Tốc",
    desc: "Ghép cặp mặt chữ Nhật/Trung với nghĩa tiếng Việt theo thời gian thực.",
    icon: Gamepad2,
  },
  {
    slug: "word_drop",
    title: "Hứng Từ Rơi (Word Drop)",
    desc: "Chọn đúng nghĩa tiếng Việt trước khi thẻ từ rơi xuống đáy màn hình.",
    icon: Timer,
  },
  {
    slug: "listening_rush",
    title: "Listening Rush",
    desc: "Nghe phát âm bản ngữ và phản xạ chọn từ đúng nhanh nhất.",
    icon: Headphones,
  },
  {
    slug: "kanji_detective",
    title: "Thám Tử Hán Tự / Kanji",
    desc: "Dựa vào âm Hán Việt và cách đọc để tìm đúng chữ Hán / Kanji.",
    icon: Search,
  },
];

export default function MiniGamesPage() {
  const { activeLanguage, soundEffects } = useAppStore();
  const [levelTag, setLevelTag] = useState(
    activeLanguage === "ja" ? "JLPT-N5-ref" : "HSK1-ref"
  );
  const [activeGame, setActiveGame] = useState<GameSlug | null>(null);

  // Shared game round state
  const [roundIdx, setRoundIdx] = useState(0);
  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [lives, setLives] = useState(3);
  const [timeLeft, setTimeLeft] = useState(45);
  const [dropProgress, setDropProgress] = useState(0);
  const [finished, setFinished] = useState(false);
  const [savedXp, setSavedXp] = useState<number | null>(null);

  // Character Match state
  const [selectedLeft, setSelectedLeft] = useState<string | null>(null);
  const [matchedIds, setMatchedIds] = useState<string[]>([]);

  const effectiveLevel =
    activeLanguage === "ja"
      ? levelTag.startsWith("JLPT")
        ? levelTag
        : "JLPT-N5-ref"
      : levelTag.startsWith("HSK")
        ? levelTag
        : "HSK1-ref";

  const { data, isLoading, refetch } = useQuery<{ items: PracticeVocab[] }>({
    queryKey: ["game-pool", activeLanguage, effectiveLevel],
    queryFn: async () => {
      const res = await fetch(
        `/api/practice-studio?language=${activeLanguage}&level=${effectiveLevel}`
      );
      if (!res.ok) throw new Error("Không thể tải từ vựng mini game");
      return res.json();
    },
  });

  const saveScoreMutation = useMutation({
    mutationFn: async (payload: {
      gameSlug: GameSlug;
      score: number;
      accuracy: number;
    }) => {
      const res = await fetch("/api/games/complete", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          languageCode: activeLanguage,
          ...payload,
        }),
      });
      if (!res.ok) throw new Error("Lỗi lưu điểm");
      return res.json();
    },
    onSuccess: (res) => {
      setSavedXp(res.xpEarned);
    },
  });

  const items = useMemo(() => data?.items ?? [], [data]);
  const totalRounds = Math.min(6, items.length);
  const currentItem = items[roundIdx];

  const roundOptions = useMemo(() => {
    if (!currentItem || items.length === 0) return [];
    const distractors = items
      .filter((i) => i.id !== currentItem.id)
      .slice(0, 3);
    return [currentItem, ...distractors].sort((a, b) =>
      a.id.localeCompare(b.id)
    );
  }, [currentItem, items]);

  const matchPairs = useMemo(() => items.slice(0, 5), [items]);
  const matchRightShuffled = useMemo(
    () => matchPairs.slice().sort((a, b) => a.meaning_vi.localeCompare(b.meaning_vi)),
    [matchPairs]
  );

  // Countdown timer for active games
  useEffect(() => {
    if (!activeGame || finished) return;
    const t = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          setFinished(true);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(t);
  }, [activeGame, finished]);

  // Word Drop animation tick
  useEffect(() => {
    if (activeGame !== "word_drop" || finished || !currentItem) return;
    const t = setInterval(() => {
      setDropProgress((prev) => {
        if (prev >= 100) {
          playFeedbackTone("wrong", soundEffects);
          setCombo(0);
          setLives((lv) => {
            if (lv <= 1) {
              setFinished(true);
              return 0;
            }
            return lv - 1;
          });
          setRoundIdx((r) => {
            if (r + 1 >= totalRounds) {
              setFinished(true);
              return r;
            }
            return r + 1;
          });
          return 0;
        }
        return prev + 4;
      });
    }, 220);
    return () => clearInterval(t);
  }, [activeGame, finished, currentItem, totalRounds, soundEffects]);

  // Auto-save XP when finished
  useEffect(() => {
    if (finished && activeGame && savedXp === null && !saveScoreMutation.isPending) {
      const denom =
        activeGame === "character_match" ? matchPairs.length : totalRounds;
      const accuracy = denom > 0 ? Math.min(100, Math.round((correctCount / denom) * 100)) : 100;
      saveScoreMutation.mutate({ gameSlug: activeGame, score, accuracy });
    }
  }, [finished, activeGame, savedXp, correctCount, totalRounds, matchPairs.length, score, saveScoreMutation]);

  const startGame = (slug: GameSlug) => {
    setActiveGame(slug);
    setRoundIdx(0);
    setScore(0);
    setCombo(0);
    setCorrectCount(0);
    setLives(3);
    setTimeLeft(45);
    setDropProgress(0);
    setFinished(false);
    setSavedXp(null);
    setSelectedLeft(null);
    setMatchedIds([]);
    if (slug === "listening_rush" && items[0]) {
      speakText(items[0].term, activeLanguage);
    }
  };

  const handleOptionPick = (chosenId: string) => {
    if (!currentItem || finished) return;
    const isOk = chosenId === currentItem.id;
    playFeedbackTone(isOk ? "correct" : "wrong", soundEffects);

    if (isOk) {
      const nextCombo = combo + 1;
      setCombo(nextCombo);
      setCorrectCount((c) => c + 1);
      setScore((s) => s + 20 + nextCombo * 5);
    } else {
      setCombo(0);
      setLives((lv) => {
        if (lv <= 1) {
          setFinished(true);
          return 0;
        }
        return lv - 1;
      });
    }

    setDropProgress(0);
    if (roundIdx + 1 >= totalRounds) {
      setFinished(true);
    } else {
      const nextIdx = roundIdx + 1;
      setRoundIdx(nextIdx);
      if (activeGame === "listening_rush" && items[nextIdx]) {
        speakText(items[nextIdx].term, activeLanguage);
      }
    }
  };

  const isJa = activeLanguage === "ja";
  const levels = isJa
    ? ["JLPT-N5-ref", "JLPT-N4-ref", "JLPT-N3-ref", "JLPT-N2-ref"]
    : ["HSK1-ref", "HSK2-ref", "HSK3-ref"];

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-border bg-surface p-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <Badge variant={activeLanguage}>
              Mini Games Arcade · {isJa ? "Tiếng Nhật" : "Tiếng Trung"}
            </Badge>
            <h1 className="mt-2 text-2xl font-semibold tracking-tight">
              Học qua Mini Games tương tác
            </h1>
            <p className="text-sm text-muted">
              Dùng trực tiếp kho từ vựng & Kanji theo cấp độ trong PostgreSQL,
              tích điểm XP và luyện phản xạ nhanh.
            </p>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {levels.map((lvl) => (
              <Button
                key={lvl}
                size="sm"
                variant={effectiveLevel === lvl ? "default" : "outline"}
                onClick={() => {
                  setLevelTag(lvl);
                  setActiveGame(null);
                }}
              >
                {lvl.replace("JLPT-", "").replace("-ref", "")}
              </Button>
            ))}
          </div>
        </div>
      </div>

      {isLoading ? (
        <Skeleton className="h-64 w-full" />
      ) : !activeGame ? (
        <div className="grid gap-4 md:grid-cols-2">
          {GAME_CARDS.map((g) => {
            const Icon = g.icon;
            return (
              <Card key={g.slug} className="hover:border-primary/40 transition-colors">
                <CardHeader>
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary-soft text-primary">
                      <Icon className="h-5 w-5" />
                    </div>
                    <CardTitle>{g.title}</CardTitle>
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  <p className="text-sm text-muted">{g.desc}</p>
                  <Button
                    className="w-full"
                    disabled={items.length < 4}
                    onClick={() => startGame(g.slug)}
                  >
                    Chơi ngay ({effectiveLevel})
                  </Button>
                </CardContent>
              </Card>
            );
          })}
        </div>
      ) : finished ? (
        <Card className="mx-auto max-w-lg">
          <CardContent className="space-y-5 p-8 text-center">
            <Trophy className="mx-auto h-10 w-10 text-warning" />
            <h2 className="text-2xl font-semibold">Kết thúc màn chơi!</h2>
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-lg border border-border bg-surface-subtle p-3">
                <p className="text-xs text-muted">Điểm số</p>
                <p className="text-2xl font-semibold">{score}</p>
              </div>
              <div className="rounded-lg border border-border bg-surface-subtle p-3">
                <p className="text-xs text-muted">XP nhận được</p>
                <p className="text-2xl font-semibold text-primary">
                  +{savedXp ?? "..."}
                </p>
              </div>
            </div>
            <div className="flex justify-center gap-3">
              <Button
                variant="outline"
                onClick={() => {
                  refetch();
                  startGame(activeGame);
                }}
              >
                <RotateCcw className="h-4 w-4" />
                Chơi ván mới
              </Button>
              <Button onClick={() => setActiveGame(null)}>
                Chọn game khác
              </Button>
            </div>
          </CardContent>
        </Card>
      ) : (
        <Card className="mx-auto max-w-2xl">
          <CardHeader className="flex flex-row items-center justify-between border-b border-border pb-3">
            <div className="flex items-center gap-2">
              <Badge variant="primary">Điểm: {score}</Badge>
              <Badge variant="warning">Combo x{combo}</Badge>
              {activeGame !== "character_match" ? (
                <Badge variant="outline">Mạng: {"♥".repeat(lives)}</Badge>
              ) : null}
            </div>
            <div className="flex items-center gap-2">
              <Badge variant="outline">
                <Timer className="h-3.5 w-3.5" />
                {timeLeft}s
              </Badge>
              <Button
                size="sm"
                variant="ghost"
                onClick={() => setActiveGame(null)}
              >
                Thoát
              </Button>
            </div>
          </CardHeader>

          <CardContent className="space-y-5 p-6">
            {/* CHARACTER MATCH */}
            {activeGame === "character_match" ? (
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  {matchPairs.map((p) => {
                    const done = matchedIds.includes(p.id);
                    return (
                      <Button
                        key={p.id}
                        variant={
                          done
                            ? "success"
                            : selectedLeft === p.id
                              ? "default"
                              : "outline"
                        }
                        disabled={done}
                        className={cn(
                          "w-full justify-between text-base",
                          isJa ? "font-ja" : "font-zh"
                        )}
                        onClick={() => {
                          setSelectedLeft(p.id);
                          speakText(p.term, activeLanguage);
                        }}
                      >
                        <span>{p.term}</span>
                        <span className="text-xs opacity-75">
                          {p.reading_primary}
                        </span>
                      </Button>
                    );
                  })}
                </div>
                <div className="space-y-2">
                  {matchRightShuffled.map((p) => {
                    const done = matchedIds.includes(p.id);
                    return (
                      <Button
                        key={`r-${p.id}`}
                        variant={done ? "success" : "outline"}
                        disabled={done || !selectedLeft}
                        className="w-full justify-start text-left"
                        onClick={() => {
                          if (!selectedLeft) return;
                          if (selectedLeft === p.id) {
                            playFeedbackTone("correct", soundEffects);
                            const nextMatched = [...matchedIds, p.id];
                            setMatchedIds(nextMatched);
                            setCorrectCount((c) => c + 1);
                            setCombo((c) => c + 1);
                            setScore((s) => s + 25);
                            setSelectedLeft(null);
                            if (nextMatched.length >= matchPairs.length) {
                              setFinished(true);
                            }
                          } else {
                            playFeedbackTone("wrong", soundEffects);
                            setCombo(0);
                            setSelectedLeft(null);
                          }
                        }}
                      >
                        <span className="truncate">{p.meaning_vi}</span>
                      </Button>
                    );
                  })}
                </div>
              </div>
            ) : currentItem ? (
              /* WORD DROP / LISTENING RUSH / KANJI DETECTIVE */
              <div className="space-y-5">
                {activeGame === "word_drop" ? (
                  <div className="relative h-44 overflow-hidden rounded-xl border border-border bg-surface-subtle/50 p-4">
                    <div
                      className="absolute left-1/2 -translate-x-1/2 rounded-xl border border-primary bg-surface px-5 py-2.5 text-center shadow-sm transition-all duration-200"
                      style={{ top: `${Math.min(72, dropProgress * 0.72)}%` }}
                    >
                      <p
                        className={cn(
                          "text-2xl font-semibold",
                          isJa ? "font-ja" : "font-zh"
                        )}
                      >
                        {currentItem.term}
                      </p>
                      <p className="text-xs text-muted">
                        {currentItem.reading_primary}
                      </p>
                    </div>
                  </div>
                ) : activeGame === "listening_rush" ? (
                  <div className="rounded-xl border border-border bg-surface-subtle/50 p-6 text-center space-y-3">
                    <p className="text-xs text-muted">
                      Câu {roundIdx + 1}/{totalRounds} · Nghe và chọn từ đúng:
                    </p>
                    <Button
                      size="lg"
                      onClick={() => speakText(currentItem.term, activeLanguage)}
                    >
                      <Volume2 className="h-5 w-5" />
                      Phát lại âm thanh
                    </Button>
                  </div>
                ) : (
                  <div className="rounded-xl border border-border bg-surface-subtle/50 p-6 text-center space-y-2">
                    <Badge variant="warning">
                      <Sparkles className="h-3 w-3" />
                      Manh mối Thám tử
                    </Badge>
                    <p className="text-lg font-semibold">
                      Nghĩa: &ldquo;{currentItem.meaning_vi}&rdquo;
                    </p>
                    <p className="text-sm text-muted">
                      Cách đọc: {currentItem.reading_primary}
                      {currentItem.han_viet
                        ? ` · Hán Việt: ${currentItem.han_viet}`
                        : ""}
                    </p>
                  </div>
                )}

                <div className="grid gap-2.5 sm:grid-cols-2">
                  {roundOptions.map((opt) => (
                    <Button
                      key={opt.id}
                      variant="outline"
                      className="h-auto min-h-12 justify-start p-3 text-left whitespace-normal"
                      onClick={() => handleOptionPick(opt.id)}
                    >
                      {activeGame === "kanji_detective" ? (
                        <span
                          className={cn(
                            "text-xl font-semibold",
                            isJa ? "font-ja" : "font-zh"
                          )}
                        >
                          {opt.term}
                        </span>
                      ) : activeGame === "listening_rush" ? (
                        <span>
                          <strong className={isJa ? "font-ja mr-2" : "font-zh mr-2"}>
                            {opt.term}
                          </strong>
                          <span className="text-muted">{opt.meaning_vi}</span>
                        </span>
                      ) : (
                        <span>{opt.meaning_vi}</span>
                      )}
                    </Button>
                  ))}
                </div>
              </div>
            ) : null}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
