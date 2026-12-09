"use client";

import { useQuery } from "@tanstack/react-query";
import {
  CheckCircle2,
  Headphones,
  Mic,
  MicOff,
  RotateCw,
  Volume2,
  XCircle,
} from "lucide-react";
import { useState } from "react";
import { FuriganaText } from "@/components/learning/furigana-text";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/state-blocks";
import { speakText } from "@/engines/audio/speech";
import { normalizeAnswerText } from "@/engines/lesson/grader";
import { cn } from "@/lib/utils";
import { useAppStore } from "@/stores/app-store";

interface PracticeItem {
  id: string;
  term: string;
  reading_primary: string;
  reading_secondary?: string | null;
  meaning_vi: string;
  example_native?: string | null;
  example_reading?: string | null;
  example_vi?: string | null;
  level_tag: string;
}

export default function ListeningSpeakingPage() {
  const { activeLanguage, showFurigana } = useAppStore();
  const [mode, setMode] = useState<"listening" | "speaking">("listening");
  const [level, setLevel] = useState(
    activeLanguage === "ja" ? "JLPT-N5-ref" : "HSK1-ref"
  );
  const [idx, setIdx] = useState(0);
  const [dictationInput, setDictationInput] = useState("");
  const [checkedResult, setCheckedResult] = useState<boolean | null>(null);
  const [transcript, setTranscript] = useState<string>("");
  const [isListeningMic, setIsListeningMic] = useState(false);
  const [speechUnsupported, setSpeechUnsupported] = useState(false);

  const effectiveLevel =
    activeLanguage === "ja"
      ? level.startsWith("JLPT")
        ? level
        : "JLPT-N5-ref"
      : level.startsWith("HSK")
        ? level
        : "HSK1-ref";

  const { data, isLoading, refetch } = useQuery<{ items: PracticeItem[] }>({
    queryKey: ["listening-studio", activeLanguage, effectiveLevel],
    queryFn: async () => {
      const res = await fetch(
        `/api/practice-studio?language=${activeLanguage}&level=${effectiveLevel}`
      );
      if (!res.ok) throw new Error("Lỗi tải bài nghe");
      return res.json();
    },
  });

  const items = data?.items ?? [];
  const current = items[idx % Math.max(1, items.length)];
  const targetSpeech = current?.example_native || current?.term || "";

  const startSpeechRecognition = () => {
    if (typeof window === "undefined") return;
    const SpeechRec =
      (window as unknown as {
        SpeechRecognition?: new () => {
          lang: string;
          interimResults: boolean;
          onresult: (e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
          onerror: () => void;
          onend: () => void;
          start: () => void;
        };
        webkitSpeechRecognition?: new () => {
          lang: string;
          interimResults: boolean;
          onresult: (e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
          onerror: () => void;
          onend: () => void;
          start: () => void;
        };
      }).SpeechRecognition ||
      (window as unknown as {
        webkitSpeechRecognition?: new () => {
          lang: string;
          interimResults: boolean;
          onresult: (e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
          onerror: () => void;
          onend: () => void;
          start: () => void;
        };
      }).webkitSpeechRecognition;

    if (!SpeechRec) {
      setSpeechUnsupported(true);
      return;
    }

    const rec = new SpeechRec();
    rec.lang = activeLanguage === "ja" ? "ja-JP" : "zh-CN";
    rec.interimResults = false;
    setIsListeningMic(true);
    rec.onresult = (event) => {
      const spoken = event.results[0]?.[0]?.transcript ?? "";
      setTranscript(spoken);
    };
    rec.onerror = () => setIsListeningMic(false);
    rec.onend = () => setIsListeningMic(false);
    rec.start();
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
              Listening & Speaking Studio · {isJa ? "Tiếng Nhật" : "Tiếng Trung"}
            </Badge>
            <h1 className="mt-2 text-2xl font-semibold tracking-tight">
              Luyện Nghe chép chính tả & Nói Shadowing
            </h1>
            <p className="text-sm text-muted">
              Điều chỉnh tốc độ nghe chậm/nhanh, chép lại câu vừa nghe hoặc đọc
              theo để nhận diện giọng nói.
            </p>
          </div>
          <div className="flex gap-2">
            <Button
              size="sm"
              variant={mode === "listening" ? "default" : "outline"}
              onClick={() => setMode("listening")}
            >
              <Headphones className="h-4 w-4" />
              Luyện Nghe
            </Button>
            <Button
              size="sm"
              variant={mode === "speaking" ? "default" : "outline"}
              onClick={() => setMode("speaking")}
            >
              <Mic className="h-4 w-4" />
              Luyện Nói
            </Button>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap gap-1.5 border-t border-border pt-3">
          {levels.map((lvl) => (
            <Button
              key={lvl}
              size="sm"
              variant={effectiveLevel === lvl ? "default" : "outline"}
              onClick={() => {
                setLevel(lvl);
                setIdx(0);
                setCheckedResult(null);
                setDictationInput("");
              }}
            >
              {lvl.replace("JLPT-", "").replace("-ref", "")}
            </Button>
          ))}
        </div>
      </div>

      {isLoading || !current ? (
        <Skeleton className="h-72 w-full" />
      ) : (
        <Card className="mx-auto max-w-2xl">
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="text-base">
              Mẫu #{(idx % items.length) + 1} · {current.level_tag}
            </CardTitle>
            <Button
              size="sm"
              variant="ghost"
              onClick={() => {
                setIdx((i) => i + 1);
                setCheckedResult(null);
                setDictationInput("");
                setTranscript("");
              }}
            >
              <RotateCw className="h-4 w-4" />
              Câu khác
            </Button>
          </CardHeader>

          <CardContent className="space-y-5">
            {/* Audio Controls */}
            <div className="flex flex-wrap items-center justify-center gap-2 rounded-xl border border-border bg-surface-subtle/50 p-5">
              <Button
                variant="outline"
                size="sm"
                onClick={() => speakText(targetSpeech, activeLanguage, 0.7)}
              >
                <Volume2 className="h-4 w-4" />
                Nghe chậm (0.7x)
              </Button>
              <Button
                onClick={() => speakText(targetSpeech, activeLanguage, 0.95)}
              >
                <Volume2 className="h-4 w-4" />
                Nghe chuẩn (1.0x)
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => speakText(targetSpeech, activeLanguage, 1.15)}
              >
                Nhanh (1.15x)
              </Button>
            </div>

            {mode === "listening" ? (
              <div className="space-y-4">
                <p className="text-sm text-muted">
                  Nghe và nhập lại từ hoặc câu bạn vừa nghe (hoặc nhập phiên âm{" "}
                  {isJa ? "Kana/Romaji" : "Pinyin"}):
                </p>
                <div className="flex gap-2">
                  <Input
                    value={dictationInput}
                    onChange={(e) => setDictationInput(e.target.value)}
                    placeholder="Gõ câu vừa nghe..."
                  />
                  <Button
                    onClick={() => {
                      const norm = normalizeAnswerText(dictationInput);
                      const valid = [
                        targetSpeech,
                        current.term,
                        current.reading_primary,
                        current.reading_secondary ?? "",
                      ]
                        .filter(Boolean)
                        .map(normalizeAnswerText);
                      setCheckedResult(valid.includes(norm));
                    }}
                  >
                    Kiểm tra
                  </Button>
                </div>

                {checkedResult !== null ? (
                  <div
                    className={cn(
                      "rounded-xl border p-4 space-y-1.5 text-sm",
                      checkedResult
                        ? "border-success/40 bg-success-soft/60"
                        : "border-warning/40 bg-warning-soft/60"
                    )}
                  >
                    <div className="flex items-center gap-2 font-semibold">
                      {checkedResult ? (
                        <CheckCircle2 className="h-4 w-4 text-success" />
                      ) : (
                        <XCircle className="h-4 w-4 text-warning" />
                      )}
                      {checkedResult ? "Nghe chuẩn xác!" : "Đáp án chuẩn:"}
                    </div>
                    <p className="text-lg font-medium">
                      {isJa ? (
                        <FuriganaText
                          text={current.example_reading}
                          fallback={targetSpeech}
                          showFurigana={showFurigana}
                        />
                      ) : (
                        <span className="font-zh">{targetSpeech}</span>
                      )}
                    </p>
                    <p className="text-xs text-muted">
                      {current.example_vi || current.meaning_vi}
                    </p>
                  </div>
                ) : null}
              </div>
            ) : (
              <div className="space-y-4 text-center">
                <div className="rounded-xl border border-border p-4 space-y-1.5">
                  <p className="text-2xl font-semibold">
                    {isJa ? (
                      <FuriganaText
                        text={current.example_reading}
                        fallback={targetSpeech}
                        showFurigana={showFurigana}
                      />
                    ) : (
                      <span className="font-zh">{targetSpeech}</span>
                    )}
                  </p>
                  <p className="text-xs text-muted">
                    {current.reading_primary} · {current.example_vi || current.meaning_vi}
                  </p>
                </div>

                <Button
                  size="lg"
                  variant={isListeningMic ? "danger" : "default"}
                  onClick={startSpeechRecognition}
                  disabled={isListeningMic}
                >
                  {isListeningMic ? (
                    <>
                      <MicOff className="h-4 w-4" />
                      Đang lắng nghe...
                    </>
                  ) : (
                    <>
                      <Mic className="h-4 w-4" />
                      Đọc theo (Shadowing)
                    </>
                  )}
                </Button>

                {speechUnsupported ? (
                  <p className="text-xs text-muted">
                    Trình duyệt hiện tại không hỗ trợ Web Speech Recognition.
                    Bạn có thể bấm nghe và tự nhẩm theo (Shadowing).
                  </p>
                ) : transcript ? (
                  <div className="rounded-lg border border-border bg-surface-subtle p-3 text-sm">
                    <p className="text-xs text-muted">Hệ thống nghe được:</p>
                    <p className="font-medium mt-1">{transcript}</p>
                  </div>
                ) : null}
              </div>
            )}

            <div className="flex justify-end">
              <Button variant="ghost" size="sm" onClick={() => refetch()}>
                Tải bộ câu mới
              </Button>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
