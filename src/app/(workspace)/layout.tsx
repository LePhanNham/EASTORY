import { redirect } from "next/navigation";
import type { ReactNode } from "react";
import { WorkspaceShell } from "@/components/layout/workspace-shell";
import { getSessionUserId } from "@/lib/auth/session";
import { isSupabaseConfigured } from "@/lib/env";
import { getRepository } from "@/lib/repositories";

export const dynamic = "force-dynamic";

export default async function WorkspaceLayout({
  children,
}: {
  children: ReactNode;
}) {
  const userId = await getSessionUserId();
  if (!userId) {
    redirect("/login");
  }

  const repo = getRepository();
  const session = await repo.getUserContext(userId);
  if (!session) {
    redirect("/login");
  }

  return (
    <WorkspaceShell
      session={session}
      storageMode={isSupabaseConfigured() ? "supabase" : "local-dev"}
    >
      {children}
    </WorkspaceShell>
  );
}
