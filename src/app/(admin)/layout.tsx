import Link from "next/link";
import { redirect } from "next/navigation";
import type { ReactNode } from "react";
import { BrandLogo } from "@/components/layout/brand-logo";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { getSessionUserId, isStaffRole } from "@/lib/auth/session";
import { getRepository } from "@/lib/repositories";

export const dynamic = "force-dynamic";

export default async function AdminLayout({
  children,
}: {
  children: ReactNode;
}) {
  const userId = await getSessionUserId();
  if (!userId) redirect("/login");

  const repo = getRepository();
  const session = await repo.getUserContext(userId);
  if (!session) redirect("/login");

  if (!isStaffRole(session.profile.role)) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background p-4">
        <Card className="max-w-md">
          <CardContent className="space-y-4 p-6 text-center">
            <Badge variant="primary">403 · Forbidden</Badge>
            <h1 className="text-xl font-semibold">Không có quyền truy cập</h1>
            <p className="text-sm text-muted">
              Tài khoản của bạn ({session.profile.role}) không thuộc nhóm quản
              trị viên hoặc biên tập viên nội dung.
            </p>
            <Link href="/dashboard">
              <Button>Quay lại Workspace học tập</Button>
            </Link>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="sticky top-0 z-30 border-b border-border bg-surface">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <BrandLogo href="/admin" />
            <Badge variant="primary">Admin Workspace</Badge>
          </div>

          <div className="flex items-center gap-3">
            <span className="hidden text-xs text-muted sm:inline">
              {session.profile.display_name} ({session.profile.role})
            </span>
            <Link href="/dashboard">
              <Button variant="outline" size="sm">
                Về Workspace học tập
              </Button>
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6">{children}</main>
    </div>
  );
}
