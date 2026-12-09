import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { LocalDevRepository } from "@/lib/repositories/local-repo";

describe("LocalDevRepository Integration", () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "eastory-test-"));
  const dbFile = path.join(tmpDir, "db.json");
  const prevEnv = process.env.EASTORY_LOCAL_DB_PATH;
  const repo = new LocalDevRepository();

  beforeAll(() => {
    process.env.EASTORY_LOCAL_DB_PATH = dbFile;
  });

  afterAll(() => {
    process.env.EASTORY_LOCAL_DB_PATH = prevEnv;
    fs.rmSync(tmpDir, { recursive: true, force: true });
  });

  it("registers user, keeps per-language stats independent, grades lesson, and auto-creates FSRS flashcard", async () => {
    const user = await repo.registerUser({
      email: "tester@eastory.vn",
      password: "Password123!",
      displayName: "Tester",
    });

    const ctxAfterJa = await repo.saveOnboarding(user.id, {
      languageCode: "ja",
      currentLevel: "beginner",
      goalType: "communication",
      dailyGoalMinutes: 10,
      placementScore: 50,
    });
    expect(ctxAfterJa.profile.active_language_code).toBe("ja");
    expect(ctxAfterJa.userLanguages).toHaveLength(1);

    // Submit Japanese lesson 1 with one wrong answer (ex-ja-1-2)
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
      120
    );

    expect(submitRes.summary.accuracy).toBe(75);
    expect(submitRes.unlockedLessonId).toBe("lesson-ja-2");
    expect(submitRes.updatedStats.total_xp).toBeGreaterThan(0);

    // Chinese statistics remain 0 independently
    const fullCtx = await repo.getUserContext(user.id);
    expect(fullCtx!.statistics.ja.total_xp).toBeGreaterThan(0);
    expect(fullCtx!.statistics.zh.total_xp).toBe(0);

    // Mistaken vocabulary item vocab-ja-3 was auto-added to FSRS flashcards
    const cards = await repo.getFlashcards(user.id, {
      languageCode: "ja",
      dueOnly: true,
    });
    expect(cards.cards.some((c) => c.vocabulary_id === "vocab-ja-3")).toBe(true);

    // Review flashcard with Good (3)
    const targetCard = cards.cards.find((c) => c.vocabulary_id === "vocab-ja-3")!;
    const reviewed = await repo.reviewFlashcard(user.id, targetCard.id, 3);
    expect(reviewed?.card.reps).toBe(1);
    expect(reviewed?.log.rating).toBe(3);

    // Full Kana -> N5 -> N4 -> N3 -> N2 journey + direct unlock of N2
    const jaCourses = await repo.getJourneyTree(user.id, "ja");
    expect(jaCourses.length).toBeGreaterThanOrEqual(5);
    expect(jaCourses.some((c) => c.id === "course-ja-4")).toBe(true);

    const unlockedN2LessonId = await repo.unlockCourse(user.id, "course-ja-4");
    expect(unlockedN2LessonId).toBeTruthy();

    const n2VocabPage = await repo.getVocabularyPage(user.id, {
      languageCode: "ja",
      levelTag: "JLPT-N2-ref",
      page: 1,
      limit: 20,
    });
    expect(n2VocabPage.total).toBeGreaterThan(1000);

    const n2Grammar = await repo.getGrammarAndKanji({
      languageCode: "ja",
      levelTag: "JLPT-N2-ref",
      page: 1,
      limit: 20,
    });
    expect(n2Grammar.grammarTotal).toBeGreaterThan(100);
    expect(n2Grammar.kanjiTotal).toBeGreaterThan(300);
  });
});
