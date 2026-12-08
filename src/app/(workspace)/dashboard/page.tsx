import { redirect } from "next/navigation";
import { DashboardView } from "@/features/dashboard/dashboard-view";
import { getSessionUserId } from "@/lib/auth/session";
import { getRepository } from "@/lib/repositories";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const userId = await getSessionUserId();
  if (!userId) redirect("/login");

  const repo = getRepository();
  const session = await repo.getUserContext(userId);
  if (!session) redirect("/login");

  const initialDashboard = await repo.getDashboardData(
    userId,
    session.profile.active_language_code
  );

  return (
    <DashboardView
      displayName={session.profile.display_name}
      initialDashboard={initialDashboard}
    />
  );
}
