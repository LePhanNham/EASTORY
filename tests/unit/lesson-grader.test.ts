import { describe, expect, it } from "vitest";
import { gradeExercise, gradeLessonSubmission } from "@/engines/lesson/grader";
import { SEED_EXERCISES } from "@/lib/seed/demo-data";

describe("Lesson Engine Grader", () => {
  it("grades multiple_choice and listen_choose accurately", () => {
    const mcq = SEED_EXERCISES.find((e) => e.id === "ex-ja-1-1")!;
    expect(gradeExercise(mcq, "ohayou").isCorrect).toBe(true);
    expect(gradeExercise(mcq, "konbanwa").isCorrect).toBe(false);
  });

  it("supports multiple valid answers for translate_sentence and fill_blank", () => {
    const fill = SEED_EXERCISES.find((e) => e.id === "ex-ja-2-2")!;
    expect(gradeExercise(fill, "は").isCorrect).toBe(true);
    expect(gradeExercise(fill, "WA").isCorrect).toBe(true);
    expect(gradeExercise(fill, "が").isCorrect).toBe(false);

    const translate = SEED_EXERCISES.find((e) => e.id === "ex-zh-2-3")!;
    expect(gradeExercise(translate, "Tôi là người Việt Nam!").isCorrect).toBe(true);
    expect(gradeExercise(translate, "mình là người việt nam").isCorrect).toBe(true);
    expect(gradeExercise(translate, "Tôi là sinh viên").isCorrect).toBe(false);
  });

  it("grades word_ordering and match_pairs accurately", () => {
    const ordering = SEED_EXERCISES.find((e) => e.id === "ex-ja-2-1")!;
    expect(gradeExercise(ordering, ["私", "は", "学生", "です"]).isCorrect).toBe(true);
    expect(gradeExercise(ordering, ["学生", "は", "私", "です"]).isCorrect).toBe(false);

    const pairs = SEED_EXERCISES.find((e) => e.id === "ex-ja-1-3")!;
    expect(
      gradeExercise(pairs, [
        { left: "こんにちは", right: "Xin chào" },
        { left: "水", right: "Nước" },
        { left: "私", right: "Tôi" },
      ]).isCorrect
    ).toBe(true);
  });

  it("computes lesson accuracy, mastered status, weak tags, and mistake vocab IDs", () => {
    const lesson1 = SEED_EXERCISES.filter((e) => e.lesson_id === "lesson-ja-1");
    const summary = gradeLessonSubmission(
      lesson1,
      [
        { exerciseId: "ex-ja-1-1", answer: "ohayou" },
        { exerciseId: "ex-ja-1-2", answer: "sorry" }, // wrong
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
      30
    );

    expect(summary.totalExercises).toBe(4);
    expect(summary.correctCount).toBe(3);
    expect(summary.accuracy).toBe(75);
    expect(summary.newProgressStatus).toBe("completed");
    expect(summary.weakTags).toContain("listening");
    expect(summary.mistakeVocabularyIds).toContain("vocab-ja-3");
    expect(summary.xpEarned).toBeGreaterThan(30);
  });
});
