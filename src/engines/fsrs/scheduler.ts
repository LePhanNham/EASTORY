import {
  createEmptyCard,
  fsrs,
  generatorParameters,
  Rating,
  State,
  type Card,
  type Grade,
} from "ts-fsrs";
import type { Flashcard, FsrsRating } from "@/types/domain";

const params = generatorParameters({
  enable_fuzz: false,
  enable_short_term: true,
});

const scheduler = fsrs(params);

function toTsFsrsGrade(rating: FsrsRating): Grade {
  switch (rating) {
    case 1:
      return Rating.Again;
    case 2:
      return Rating.Hard;
    case 3:
      return Rating.Good;
    case 4:
      return Rating.Easy;
  }
}

export function flashcardToFsrsCard(flashcard: Flashcard): Card {
  if (flashcard.reps === 0 && flashcard.state === 0) {
    return createEmptyCard(new Date(flashcard.due_at));
  }

  return {
    due: new Date(flashcard.due_at),
    stability: flashcard.stability,
    difficulty: flashcard.difficulty,
    elapsed_days: flashcard.elapsed_days,
    scheduled_days: flashcard.scheduled_days,
    reps: flashcard.reps,
    lapses: flashcard.lapses,
    learning_steps: 0,
    state: flashcard.state as State,
    last_review: flashcard.last_review_at
      ? new Date(flashcard.last_review_at)
      : undefined,
  };
}

export function scheduleFlashcardReview(
  flashcard: Flashcard,
  rating: FsrsRating,
  now: Date = new Date()
) {
  const card = flashcardToFsrsCard(flashcard);
  const grade = toTsFsrsGrade(rating);
  const outcome = scheduler.next(card, now, grade);
  const nextCard = outcome.card;

  return {
    updatedFields: {
      state: nextCard.state as 0 | 1 | 2 | 3,
      stability: Number(nextCard.stability.toFixed(4)),
      difficulty: Number(nextCard.difficulty.toFixed(4)),
      elapsed_days: outcome.log.elapsed_days,
      scheduled_days: nextCard.scheduled_days,
      reps: nextCard.reps,
      lapses: nextCard.lapses,
      due_at: nextCard.due.toISOString(),
      last_review_at: now.toISOString(),
    },
    log: {
      rating,
      state: outcome.log.state,
      scheduled_days: nextCard.scheduled_days,
      elapsed_days: outcome.log.elapsed_days,
      reviewed_at: now.toISOString(),
    },
  };
}

export function previewFlashcardIntervals(
  flashcard: Flashcard,
  now: Date = new Date()
): Record<FsrsRating, string> {
  const card = flashcardToFsrsCard(flashcard);
  const scheduling = scheduler.repeat(card, now);

  const formatDelta = (due: Date) => {
    const diffMs = Math.max(0, due.getTime() - now.getTime());
    const diffMinutes = Math.round(diffMs / 60000);
    if (diffMinutes < 60) {
      return `${Math.max(1, diffMinutes)} phút`;
    }
    const diffHours = Math.round(diffMinutes / 60);
    if (diffHours < 24) {
      return `${diffHours} giờ`;
    }
    const diffDays = Math.round(diffHours / 24);
    if (diffDays < 30) {
      return `${diffDays} ngày`;
    }
    const diffMonths = Math.round(diffDays / 30);
    return `${diffMonths} tháng`;
  };

  return {
    1: formatDelta(scheduling[Rating.Again].card.due),
    2: formatDelta(scheduling[Rating.Hard].card.due),
    3: formatDelta(scheduling[Rating.Good].card.due),
    4: formatDelta(scheduling[Rating.Easy].card.due),
  };
}
