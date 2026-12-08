import { redirect } from "next/navigation";
import { FlashcardsView } from "@/features/flashcards/flashcards-view";
import { getSessionUserId } from "@/lib/auth/session";
import { getRepository } from "@/lib/repositories";

export const dynamic = "force-dynamic";

export default async function FlashcardsPage() {
  const userId = await getSessionUserId();
  if (!userId) redirect("/login");

  const repo = getRepository();
  const session = await repo.getUserContext(userId);
  if (!session) redirect("/login");

  const lang = session.profile.active_language_code;
  const initialData = await repo.getFlashcards(userId, {
    languageCode: lang,
    dueOnly: true,
  });

  return <FlashcardsView initialData={initialData} initialLanguage={lang} />;
}
