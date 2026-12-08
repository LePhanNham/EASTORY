import { describe, expect, it } from "vitest";
import {
  previewFlashcardIntervals,
  scheduleFlashcardReview,
} from "@/engines/fsrs/scheduler";
import type { Flashcard } from "@/types/domain";

const sampleCard: Flashcard = {
  id: "fc-test-1",
  user_id: "u1",
  vocabulary_id: "vocab-ja-1",
  language_code: "ja",
  deck_type: "personal",
  deck_name: "Test",
  front_text: "水",
  front_reading: "みず",
  back_meaning: "Nước",
  example_text: null,
  is_difficult: false,
  source: "manual",
  state: 0,
  stability: 0,
  difficulty: 0,
  elapsed_days: 0,
  scheduled_days: 0,
  reps: 0,
  lapses: 0,
  due_at: new Date("2026-12-08T10:00:00.000Z").toISOString(),
  last_review_at: null,
};

describe("FSRS Flashcard Scheduler", () => {
  it("schedules next due_at further for Easy than Again", () => {
    const now = new Date("2026-12-08T10:00:00.000Z");
    const again = scheduleFlashcardReview(sampleCard, 1, now);
    const easy = scheduleFlashcardReview(sampleCard, 4, now);

    expect(again.updatedFields.reps).toBe(1);
    expect(easy.updatedFields.reps).toBe(1);
    expect(new Date(easy.updatedFields.due_at).getTime()).toBeGreaterThan(
      new Date(again.updatedFields.due_at).getTime()
    );
  });

  it("produces readable Vietnamese interval previews for all 4 ratings", () => {
    const now = new Date("2026-12-08T10:00:00.000Z");
    const previews = previewFlashcardIntervals(sampleCard, now);
    expect(previews[1]).toBeTruthy();
    expect(previews[2]).toBeTruthy();
    expect(previews[3]).toBeTruthy();
    expect(previews[4]).toBeTruthy();
  });
});
