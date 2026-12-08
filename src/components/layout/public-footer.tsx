import Link from "next/link";
import { BrandLogo } from "./brand-logo";

export function PublicFooter() {
  return (
    <footer className="border-t border-border bg-surface py-10">
      <div className="mx-auto flex max-w-6xl flex-col justify-between gap-6 px-4 sm:flex-row sm:items-center sm:px-6">
        <div className="space-y-2">
          <BrandLogo />
          <p className="max-w-md text-xs text-muted">
            Eastory — Nền tảng học tiếng Trung & tiếng Nhật cho người Việt qua lộ
            trình tương tác, FSRS và câu chuyện. Dữ liệu hiện tại là bộ minh họa
            (Demo).
          </p>
        </div>

        <div className="flex flex-wrap gap-5 text-sm text-muted">
          <Link href="/about" className="hover:text-foreground">
            Giới thiệu
          </Link>
          <Link href="/courses" className="hover:text-foreground">
            Khóa học
          </Link>
          <Link href="/pricing" className="hover:text-foreground">
            Bảng giá
          </Link>
          <Link href="/login" className="hover:text-foreground">
            Đăng nhập
          </Link>
        </div>
      </div>
    </footer>
  );
}
