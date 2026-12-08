import { redirect } from "next/navigation";
import { JourneyView } from "@/features/journey/journey-view";
import { getSessionUserId } from "@/lib/auth/session";
import { getRepository } from "@/lib/repositories";

export const dynamic = "force-dynamic";

export default async function JourneyPage() {
  const userId = await getSessionUserId();
  if (!userId) redirect("/login");

  const repo = getRepository();
  const session = await repo.getUserContext(userId);
  if (!session) redirect("/login");

  const lang = session.profile.active_language_code;
  const initialCourses = await repo.getJourneyTree(userId, lang);

  return <JourneyView initialCourses={initialCourses} initialLanguage={lang} />;
}
