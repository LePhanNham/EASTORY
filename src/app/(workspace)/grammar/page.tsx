import { redirect } from "next/navigation";
import { GrammarView } from "@/features/grammar/grammar-view";
import { getSessionUserId } from "@/lib/auth/session";
import { getPgPool } from "@/lib/db/pool";
import { isPostgresConfigured } from "@/lib/env";
import { getRepository } from "@/lib/repositories";

export const dynamic = "force-dynamic";

export default async function GrammarPage() {
  const userId = await getSessionUserId();
  if (!userId) redirect("/login");

  const repo = getRepository();
  const session = await repo.getUserContext(userId);
  if (!session) redirect("/login");

  const lang = session.profile.active_language_code;
  const initialData = await repo.getGrammarAndKanji({
    languageCode: lang,
    page: 1,
    limit: 24,
  });

  const clusters =
    lang === "ja" && isPostgresConfigured()
      ? (await getPgPool().query(`select * from grammar_clusters order by id asc`))
          .rows
      : [];

  return (
    <GrammarView
      initialData={{ ...initialData, clusters }}
      initialLanguage={lang}
    />
  );
}
