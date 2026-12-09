import { redirect } from "next/navigation";
import { VocabularyView } from "@/features/vocabulary/vocabulary-view";
import { getSessionUserId } from "@/lib/auth/session";
import { getRepository } from "@/lib/repositories";

export const dynamic = "force-dynamic";

export default async function VocabularyPage() {
  const userId = await getSessionUserId();
  if (!userId) redirect("/login");

  const repo = getRepository();
  const session = await repo.getUserContext(userId);
  if (!session) redirect("/login");

  const lang = session.profile.active_language_code;
  const initialData = await repo.getVocabularyPage(userId, {
    languageCode: lang,
    page: 1,
    limit: 24,
  });

  return <VocabularyView initialData={initialData} initialLanguage={lang} />;
}
