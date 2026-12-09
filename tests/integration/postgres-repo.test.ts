import { afterAll, describe, expect, it } from "vitest";
import { getPgPool } from "@/lib/db/pool";
import { PostgresRepository } from "@/lib/repositories/postgres-repo";

const hasPg = Boolean(process.env.DATABASE_URL);

describe.skipIf(!hasPg)("PostgresRepository Real DB Integration", () => {
  const repo = new PostgresRepository();
  const testEmail = `pg-test-${Date.now()}@eastory.vn`;
  let createdUserId: string | null = null;

  afterAll(async () => {
    if (createdUserId) {
      await getPgPool().query(`delete from profiles where id = $1`, [
        createdUserId,
      ]);
    }
    await getPgPool().end();
  });

  it("registers user in Postgres, persists onboarding, submits lesson, and schedules FSRS flashcard", async () => {
    const user = await repo.registerUser({
      email: testEmail,
      password: "Password123!",
      displayName: "PG Tester",
    });
    createdUserId = user.id;

    const ctx = await repo.saveOnboarding(user.id, {
      languageCode: "ja",
      currentLevel: "beginner",
      goalType: "communication",
      dailyGoalMinutes: 10,
      placementScore: 100,
    });
    expect(ctx.profile.active_language_code).toBe("ja");

    const submitRes = await repo.submitLesson(
      user.id,
      "lesson-ja-1",
      [
        { exerciseId: "ex-ja-1-1", answer: "ohayou" },
        { exerciseId: "ex-ja-1-2", answer: "sorry" },
        {
          exerciseId: "ex-ja-1-3",
          answer: [
            { left: "こんにちは", right: "Xin chào" },
            { left: "水", right: "Nước" },
            { left: "私", right: "Tôi" },
          ],
        },
        { exerciseId: "ex-ja-1-4", answer: "true" },
      ],
      90
    );

    expect(submitRes.summary.accuracy).toBe(75);
    expect(submitRes.unlockedLessonId).toBe("lesson-ja-2");
    expect(submitRes.updatedStats.total_xp).toBeGreaterThan(0);

    const cards = await repo.getFlashcards(user.id, {
      languageCode: "ja",
      dueOnly: true,
    });
    expect(cards.cards.some((c) => c.vocabulary_id === "vocab-ja-3")).toBe(true);

    const n2Vocab = await repo.getVocabularyPage(user.id, {
      languageCode: "ja",
      levelTag: "JLPT-N2-ref",
      page: 1,
      limit: 20,
    });
    expect(n2Vocab.total).toBe(1826);
  });
});
