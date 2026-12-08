"use client";

import { useEffect, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useAppStore } from "@/stores/app-store";

export default function SettingsPage() {
  const {
    theme,
    showPinyin,
    showFurigana,
    showRomaji,
    soundEffects,
    setTheme,
    setDisplayPrefs,
  } = useAppStore();
  const [leaderboardOptIn, setLeaderboardOptIn] = useState(true);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/auth/me")
      .then((r) => r.json())
      .then((data) => {
        if (data?.profile) {
          setLeaderboardOptIn(Boolean(data.profile.leaderboard_opt_in));
        }
      })
      .catch(() => {});
  }, []);

  const updatePref = async (patch: Record<string, unknown>) => {
    setSavedNotice(null);
    const res = await fetch("/api/preferences", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(patch),
    });
    if (res.ok) {
      setSavedNotice("Đã lưu cài đặt học tập.");
      setTimeout(() => setSavedNotice(null), 2000);
    }
  };

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <Badge variant="default">Hồ sơ & Cài đặt</Badge>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight">
          Tùy chỉnh trải nghiệm học tập
        </h1>
      </div>

      {savedNotice ? (
        <div className="rounded-lg border border-success/40 bg-success-soft px-4 py-2 text-xs text-success">
          {savedNotice}
        </div>
      ) : null}

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Hiển thị chữ viết & Ngữ âm</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium">Hiển thị Pinyin (Tiếng Trung)</p>
              <p className="text-xs text-muted">
                Tắt để luyện đọc chữ Hán trực tiếp không phụ thuộc phiên âm.
              </p>
            </div>
            <Button
              size="sm"
              variant={showPinyin ? "default" : "outline"}
              onClick={() => {
                const next = !showPinyin;
                setDisplayPrefs({ showPinyin: next });
                updatePref({ show_pinyin: next });
              }}
            >
              {showPinyin ? "Đang bật" : "Đang tắt"}
            </Button>
          </div>

          <div className="flex items-center justify-between border-t border-border pt-4">
            <div>
              <p className="text-sm font-medium">Hiển thị Furigana (Tiếng Nhật)</p>
              <p className="text-xs text-muted">
                Hiển thị cách đọc Kana cho từ vựng tiếng Nhật.
              </p>
            </div>
            <Button
              size="sm"
              variant={showFurigana ? "default" : "outline"}
              onClick={() => {
                const next = !showFurigana;
                setDisplayPrefs({ showFurigana: next });
                updatePref({ show_furigana: next });
              }}
            >
              {showFurigana ? "Đang bật" : "Đang tắt"}
            </Button>
          </div>

          <div className="flex items-center justify-between border-t border-border pt-4">
            <div>
              <p className="text-sm font-medium">Hiển thị Romaji (Tiếng Nhật)</p>
              <p className="text-xs text-muted">
                Khuyến nghị tắt dần khi bạn đã thuộc bảng chữ cái Kana.
              </p>
            </div>
            <Button
              size="sm"
              variant={showRomaji ? "default" : "outline"}
              onClick={() => {
                const next = !showRomaji;
                setDisplayPrefs({ showRomaji: next });
                updatePref({ show_romaji: next });
              }}
            >
              {showRomaji ? "Đang bật" : "Đang tắt"}
            </Button>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Giao diện & Gamification</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium">Chế độ giao diện</p>
              <p className="text-xs text-muted">Light / Dark Mode chuẩn Eastory.</p>
            </div>
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                const next = theme === "light" ? "dark" : "light";
                setTheme(next);
                updatePref({ theme: next });
              }}
            >
              {theme === "dark" ? "Dark Mode" : "Light Mode"}
            </Button>
          </div>

          <div className="flex items-center justify-between border-t border-border pt-4">
            <div>
              <p className="text-sm font-medium">Âm thanh phản hồi bài học</p>
              <p className="text-xs text-muted">Web Audio chime khi đúng/sai.</p>
            </div>
            <Button
              size="sm"
              variant={soundEffects ? "default" : "outline"}
              onClick={() => {
                const next = !soundEffects;
                setDisplayPrefs({ soundEffects: next });
                updatePref({ sound_effects: next });
              }}
            >
              {soundEffects ? "Bật" : "Tắt"}
            </Button>
          </div>

          <div className="flex items-center justify-between border-t border-border pt-4">
            <div>
              <p className="text-sm font-medium">Tham gia bảng xếp hạng</p>
              <p className="text-xs text-muted">
                Bạn có thể tắt tính năng cạnh tranh bất cứ lúc nào để tập trung học.
              </p>
            </div>
            <Button
              size="sm"
              variant={leaderboardOptIn ? "default" : "outline"}
              onClick={() => {
                const next = !leaderboardOptIn;
                setLeaderboardOptIn(next);
                updatePref({ leaderboard_opt_in: next });
              }}
            >
              {leaderboardOptIn ? "Đang tham gia" : "Đã tắt"}
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
