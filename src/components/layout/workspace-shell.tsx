"use client";

import {
  BookOpen,
  ClipboardCheck,
  Compass,
  Gamepad2,
  Globe,
  GraduationCap,
  Headphones,
  Languages,
  Layers,
  LayoutDashboard,
  LogOut,
  Moon,
  PenTool,
  ScrollText,
  Settings,
  ShieldCheck,
  Sun,
} from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { isStaffRole } from "@/lib/auth/session-client";
import type { UserSessionContext } from "@/lib/repositories/types";
import {
  EDITORIAL_PALETTES,
  type EditorialPaletteId,
} from "@/lib/theme/palettes";
import { cn } from "@/lib/utils";
import { readStoredPalette, useAppStore } from "@/stores/app-store";
import type { LanguageCode } from "@/types/domain";
import { BrandLogo } from "./brand-logo";

const CORE_NAV = [
  { href: "/dashboard", label: "Tổng quan", icon: LayoutDashboard },
  { href: "/journey", label: "Lộ trình", icon: Compass },
  { href: "/vocabulary", label: "Từ vựng", icon: BookOpen },
  { href: "/grammar", label: "Ngữ pháp & Kanji", icon: GraduationCap },
  { href: "/writing", label: "Writing Studio", icon: PenTool },
  { href: "/listening", label: "Nghe & Nói", icon: Headphones },
  { href: "/story", label: "Story Mode", icon: ScrollText },
  { href: "/immersion", label: "Tình huống thực tế", icon: Globe },
  { href: "/games", label: "Mini Games", icon: Gamepad2 },
  { href: "/cross-language", label: "Trung ↔ Nhật", icon: Languages },
  { href: "/exam", label: "Luyện thi", icon: ClipboardCheck },
  { href: "/flashcards", label: "Flashcards", icon: Layers },
  { href: "/settings", label: "Cài đặt", icon: Settings },
];

export function WorkspaceShell({
  session,
  storageMode,
  children,
}: {
  session: UserSessionContext;
  storageMode: "supabase" | "postgres" | "local-dev";
  children: ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const {
    activeLanguage,
    theme,
    palette,
    setActiveLanguage,
    setPalette,
    setDisplayPrefs,
  } = useAppStore();
  const [switchingLang, setSwitchingLang] = useState(false);

  useEffect(() => {
    setActiveLanguage(session.profile.active_language_code);
    setPalette(readStoredPalette(session.profile.theme));
    setDisplayPrefs({
      showPinyin: session.preferences.show_pinyin,
      showFurigana: session.preferences.show_furigana,
      showRomaji: session.preferences.show_romaji,
      soundEffects: session.preferences.sound_effects,
    });
  }, [session, setActiveLanguage, setPalette, setDisplayPrefs]);

  const handleLanguageSwitch = async (lang: LanguageCode) => {
    if (lang === activeLanguage || switchingLang) return;
    setSwitchingLang(true);
    try {
      const res = await fetch("/api/preferences", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ active_language_code: lang }),
      });
      if (res.ok) {
        setActiveLanguage(lang);
        router.refresh();
      }
    } finally {
      setSwitchingLang(false);
    }
  };

  const handleThemeToggle = async () => {
    const nextTheme = theme === "light" ? "dark" : "light";
    const nextPalette: EditorialPaletteId = nextTheme === "dark" ? "sumi" : "studio";
    setPalette(nextPalette);
    await fetch("/api/preferences", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ theme: nextTheme }),
    });
  };

  const handlePaletteSelect = async (nextPalette: EditorialPaletteId) => {
    const meta = EDITORIAL_PALETTES.find((p) => p.id === nextPalette);
    setPalette(nextPalette);
    if (meta && meta.polarity !== theme) {
      await fetch("/api/preferences", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ theme: meta.polarity }),
      });
    }
  };

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  };

  const showAdminLink = isStaffRole(session.profile.role);

  return (
    <div className="min-h-screen bg-background text-foreground">
      {/* Desktop Left Sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-border bg-surface lg:flex">
        <div className="flex h-16 items-center justify-between border-b border-border px-5">
          <BrandLogo href="/dashboard" />
          <button
            type="button"
            onClick={handleThemeToggle}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border text-muted hover:text-foreground cursor-pointer"
            aria-label="Đổi giao diện sáng hoặc tối"
          >
            {theme === "dark" ? (
              <Sun className="h-4 w-4" />
            ) : (
              <Moon className="h-4 w-4" />
            )}
          </button>
        </div>

        {/* Language Switcher */}
        <div className="border-b border-border p-4 space-y-3">
          <div className="grid grid-cols-2 rounded-lg bg-surface-subtle p-1">
            <button
              type="button"
              disabled={switchingLang}
              onClick={() => handleLanguageSwitch("ja")}
              className={cn(
                "rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors cursor-pointer",
                activeLanguage === "ja"
                  ? "bg-surface text-foreground shadow-xs"
                  : "text-muted hover:text-foreground"
              )}
            >
              <span className="font-ja mr-1">日本</span> Nhật
            </button>
            <button
              type="button"
              disabled={switchingLang}
              onClick={() => handleLanguageSwitch("zh")}
              className={cn(
                "rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors cursor-pointer",
                activeLanguage === "zh"
                  ? "bg-surface text-foreground shadow-xs"
                  : "text-muted hover:text-foreground"
              )}
            >
              <span className="font-zh mr-1">中文</span> Trung
            </button>
          </div>
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs text-muted">Bảng màu</span>
            <div className="flex items-center gap-1.5" role="group" aria-label="Chọn bảng màu giao diện">
              {EDITORIAL_PALETTES.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => handlePaletteSelect(p.id)}
                  title={p.labelVi}
                  aria-label={`Giao diện ${p.labelVi}`}
                  className={cn(
                    "h-5 w-5 rounded-full border transition-transform cursor-pointer flex items-center justify-center",
                    palette === p.id
                      ? "border-foreground scale-110 ring-1 ring-foreground"
                      : "border-border opacity-75 hover:opacity-100"
                  )}
                  style={{ backgroundColor: p.swatchBg }}
                >
                  <span
                    className="h-2 w-2 rounded-full"
                    style={{ backgroundColor: p.swatchAccent }}
                  />
                </button>
              ))}
            </div>
          </div>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto p-3">
          {CORE_NAV.map((item) => {
            const Icon = item.icon;
            const active =
              pathname === item.href || pathname.startsWith(`${item.href}/`);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm transition-colors",
                  active
                    ? "bg-primary-soft/60 text-primary font-medium"
                    : "text-muted hover:bg-surface-subtle hover:text-foreground"
                )}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{item.label}</span>
              </Link>
            );
          })}

          {showAdminLink ? (
            <Link
              href="/admin"
              className={cn(
                "mt-2 flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                pathname.startsWith("/admin")
                  ? "bg-primary-soft text-primary"
                  : "text-muted hover:bg-surface-subtle hover:text-foreground"
              )}
            >
              <ShieldCheck className="h-4 w-4" />
              Quản trị nội dung
            </Link>
          ) : null}
        </nav>

        <div className="border-t border-border p-4 space-y-3">
          {storageMode === "postgres" ? (
            <Badge variant="success" className="w-full justify-center">
              PostgreSQL 16 (Live DB)
            </Badge>
          ) : storageMode === "local-dev" ? (
            <Badge variant="warning" className="w-full justify-center">
              Local Dev Mode (JSON)
            </Badge>
          ) : null}
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <p className="truncate text-sm font-medium">
                {session.profile.display_name}
              </p>
              <p className="truncate text-xs text-muted">
                {session.profile.email}
              </p>
            </div>
            <Button
              variant="ghost"
              size="icon"
              onClick={handleLogout}
              title="Đăng xuất"
              aria-label="Đăng xuất"
            >
              <LogOut className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </aside>

      {/* Mobile Top Bar */}
      <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-border bg-surface px-4 lg:hidden">
        <BrandLogo href="/dashboard" />
        <div className="flex items-center gap-2">
          <div className="flex rounded-lg bg-surface-subtle p-0.5 text-xs">
            <button
              type="button"
              onClick={() => handleLanguageSwitch("ja")}
              className={cn(
                "rounded-md px-2 py-1 font-medium",
                activeLanguage === "ja" ? "bg-surface text-ja" : "text-muted"
              )}
            >
              Nhật
            </button>
            <button
              type="button"
              onClick={() => handleLanguageSwitch("zh")}
              className={cn(
                "rounded-md px-2 py-1 font-medium",
                activeLanguage === "zh" ? "bg-surface text-zh" : "text-muted"
              )}
            >
              Trung
            </button>
          </div>
          <button
            type="button"
            onClick={handleThemeToggle}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border text-muted"
            aria-label="Đổi giao diện"
          >
            {theme === "dark" ? (
              <Sun className="h-4 w-4" />
            ) : (
              <Moon className="h-4 w-4" />
            )}
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="pb-20 lg:pb-8 lg:pl-64">
        <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:px-8">
          {children}
        </div>
      </main>

      {/* Mobile Bottom Navigation */}
      <nav className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t border-border bg-surface lg:hidden">
        {CORE_NAV.filter((i) =>
          ["/dashboard", "/journey", "/vocabulary", "/story", "/flashcards"].includes(
            i.href
          )
        ).map((item) => {
          const Icon = item.icon;
          const active =
            pathname === item.href || pathname.startsWith(`${item.href}/`);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex flex-col items-center justify-center gap-1 py-2 text-[11px] font-medium",
                active ? "text-primary" : "text-muted"
              )}
            >
              <Icon className="h-4 w-4" />
              <span className="truncate">{item.label}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
