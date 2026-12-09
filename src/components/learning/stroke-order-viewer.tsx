"use client";

import { useQuery } from "@tanstack/react-query";
import { Eraser, Play, RotateCcw, SkipForward } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/state-blocks";
import type { LanguageCode } from "@/types/domain";

interface StrokePayload {
  glyph: string;
  languageCode: LanguageCode;
  strokeCount: number;
  paths: string[];
  medians: number[][][];
  viewBox: string;
  source: string;
}

export function StrokeOrderViewer({
  glyph,
  languageCode,
  showPracticeCanvas = true,
}: {
  glyph: string;
  languageCode: LanguageCode;
  showPracticeCanvas?: boolean;
}) {
  const [visibleStrokes, setVisibleStrokes] = useState<number>(999);
  const [isAnimating, setIsAnimating] = useState(false);

  // Freehand practice canvas state
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const drawingRef = useRef(false);
  const [userStrokesCount, setUserStrokesCount] = useState(0);

  const { data, isLoading, isError } = useQuery<StrokePayload>({
    queryKey: ["strokes", glyph, languageCode],
    enabled: Boolean(glyph),
    queryFn: async () => {
      const res = await fetch(
        `/api/strokes/${encodeURIComponent(glyph)}?lang=${languageCode}`
      );
      if (!res.ok) throw new Error("Không tìm thấy dữ liệu nét");
      return res.json();
    },
    staleTime: 1000 * 60 * 30,
  });

  useEffect(() => {
    if (!isAnimating || !data) return;
    if (visibleStrokes >= data.paths.length) {
      const doneTimer = setTimeout(() => setIsAnimating(false), 300);
      return () => clearTimeout(doneTimer);
    }
    const t = setTimeout(() => {
      setVisibleStrokes((v) => v + 1);
    }, 520);
    return () => clearTimeout(t);
  }, [isAnimating, visibleStrokes, data]);

  const clearCanvas = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    setUserStrokesCount(0);
  };

  const getPointerPos = (
    e: React.PointerEvent<HTMLCanvasElement>,
    canvas: HTMLCanvasElement
  ) => {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * canvas.width,
      y: ((e.clientY - rect.top) / rect.height) * canvas.height,
    };
  };

  const onPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    drawingRef.current = true;
    const pos = getPointerPos(e, canvas);
    ctx.beginPath();
    ctx.moveTo(pos.x, pos.y);
    ctx.lineWidth = 7;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.strokeStyle = languageCode === "ja" ? "#3F5E96" : "#C84B31";
    setUserStrokesCount((c) => c + 1);
  };

  const onPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawingRef.current) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const pos = getPointerPos(e, canvas);
    ctx.lineTo(pos.x, pos.y);
    ctx.stroke();
  };

  const onPointerUp = () => {
    drawingRef.current = false;
  };

  if (isLoading) {
    return <Skeleton className="h-48 w-full" />;
  }

  if (isError || !data) {
    return (
      <div className="rounded-xl border border-dashed border-border p-4 text-center text-xs text-muted">
        Chưa có dữ liệu thứ tự nét cho ký tự &ldquo;{glyph}&rdquo;.
      </div>
    );
  }

  const isHanziWriter = data.source === "hanzi-writer-data";
  const shownCount = Math.min(visibleStrokes, data.paths.length);

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Badge variant="outline">
            {data.strokeCount} nét ·{" "}
            {isHanziWriter ? "MakeMeAHanzi" : "KanjiVG"}
          </Badge>
        </div>
        <div className="flex items-center gap-1.5">
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => {
              setVisibleStrokes(0);
              setIsAnimating(true);
            }}
          >
            <Play className="h-3.5 w-3.5" />
            Phát thứ tự nét
          </Button>
          <Button
            type="button"
            size="sm"
            variant="ghost"
            onClick={() => {
              setIsAnimating(false);
              setVisibleStrokes((v) =>
                v >= data.paths.length ? 1 : v + 1
              );
            }}
            title="Xem từng nét"
          >
            <SkipForward className="h-3.5 w-3.5" />
          </Button>
          <Button
            type="button"
            size="sm"
            variant="ghost"
            onClick={() => {
              setIsAnimating(false);
              setVisibleStrokes(999);
            }}
            title="Hiện toàn bộ"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </Button>
        </div>
      </div>

      <div
        className={
          showPracticeCanvas ? "grid gap-4 sm:grid-cols-2" : "flex justify-center"
        }
      >
        {/* Animated SVG Box */}
        <div className="flex flex-col items-center gap-1.5">
          <div className="relative h-44 w-44 rounded-xl border border-border bg-surface p-2">
            {/* Traditional 4-quadrant dashed guide */}
            <svg
              viewBox="0 0 100 100"
              className="pointer-events-none absolute inset-0 h-full w-full opacity-35"
            >
              <line x1="50" y1="0" x2="50" y2="100" stroke="#999" strokeDasharray="3 3" strokeWidth="0.6" />
              <line x1="0" y1="50" x2="100" y2="50" stroke="#999" strokeDasharray="3 3" strokeWidth="0.6" />
            </svg>

            <svg viewBox={data.viewBox} className="relative h-full w-full">
              <g
                transform={
                  isHanziWriter ? "scale(1, -1) translate(0, -900)" : undefined
                }
              >
                {/* Faint watermark of all strokes */}
                {data.paths.map((d, idx) => (
                  <path
                    key={`bg-${idx}`}
                    d={d}
                    fill={isHanziWriter ? "var(--border)" : "none"}
                    stroke={isHanziWriter ? "none" : "var(--border)"}
                    strokeWidth={isHanziWriter ? 0 : 4}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                ))}
                {/* Active animated strokes */}
                {data.paths.slice(0, shownCount).map((d, idx) => {
                  const isLatest = idx === shownCount - 1 && isAnimating;
                  const color = isLatest
                    ? "#D94F45"
                    : languageCode === "ja"
                      ? "#3F5E96"
                      : "#202124";
                  return (
                    <path
                      key={`fg-${idx}`}
                      d={d}
                      fill={isHanziWriter ? color : "none"}
                      stroke={isHanziWriter ? "none" : color}
                      strokeWidth={isHanziWriter ? 0 : 4.2}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  );
                })}
              </g>
            </svg>
          </div>
          <span className="text-[11px] text-muted">
            Mẫu nét: {shownCount}/{data.paths.length}
          </span>
        </div>

        {/* Interactive Trace / Practice Canvas */}
        {showPracticeCanvas ? (
          <div className="flex flex-col items-center gap-1.5">
            <div className="relative h-44 w-44 overflow-hidden rounded-xl border border-border bg-surface">
              {/* Trace Guide Ghost */}
              <svg
                viewBox={data.viewBox}
                className="pointer-events-none absolute inset-0 h-full w-full p-2 opacity-20"
              >
                <g
                  transform={
                    isHanziWriter ? "scale(1, -1) translate(0, -900)" : undefined
                  }
                >
                  {data.paths.map((d, idx) => (
                    <path
                      key={`trace-${idx}`}
                      d={d}
                      fill={isHanziWriter ? "currentColor" : "none"}
                      stroke={isHanziWriter ? "none" : "currentColor"}
                      strokeWidth={isHanziWriter ? 0 : 4}
                      strokeLinecap="round"
                    />
                  ))}
                </g>
              </svg>

              <canvas
                ref={canvasRef}
                width={200}
                height={200}
                onPointerDown={onPointerDown}
                onPointerMove={onPointerMove}
                onPointerUp={onPointerUp}
                onPointerLeave={onPointerUp}
                className="relative z-10 h-full w-full touch-none cursor-crosshair"
              />
            </div>
            <div className="flex items-center gap-2 text-[11px] text-muted">
              <span>Đã vẽ: {userStrokesCount} nét</span>
              <button
                type="button"
                onClick={clearCanvas}
                className="inline-flex items-center gap-1 text-primary hover:underline cursor-pointer"
              >
                <Eraser className="h-3 w-3" />
                Xóa bảng
              </button>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}
