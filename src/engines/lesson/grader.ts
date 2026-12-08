import type { Exercise, LessonProgressStatus } from "@/types/domain";

export interface ExerciseGradeResult {
  exerciseId: string;
  isCorrect: boolean;
  xpEarned: number;
  knowledgeTags: string[];
  vocabularyId?: string | null;
  expectedDisplay: string;
}

export interface LessonGradeSummary {
  totalExercises: number;
  correctCount: number;
  score: number; // 0..100
  accuracy: number; // 0..100
  xpEarned: number;
  newProgressStatus: LessonProgressStatus;
  weakTags: string[];
  mistakeVocabularyIds: string[];
  results: ExerciseGradeResult[];
}

export function normalizeAnswerText(input: string): string {
  return input
    .normalize("NFC")
    .trim()
    .toLowerCase()
    .replace(/[.!?。！？、,，]+$/g, "")
    .replace(/\s+/g, " ");
}

export function gradeExercise(
  exercise: Exercise,
  rawAnswer: unknown
): ExerciseGradeResult {
  const accepted = [
    ...(exercise.correct_answer.values ?? []),
    ...(exercise.accepted_answers ?? []),
  ].map(normalizeAnswerText);

  let isCorrect = false;
  let expectedDisplay =
    exercise.correct_answer.values?.[0] ??
    exercise.accepted_answers?.[0] ??
    "";

  switch (exercise.exercise_type) {
    case "multiple_choice":
    case "true_false":
    case "listen_choose":
    case "conversation_choice": {
      const answerStr = typeof rawAnswer === "string" ? rawAnswer : "";
      const norm = normalizeAnswerText(answerStr);
      const correctOption = exercise.options.find((o) => o.is_correct);
      if (correctOption) {
        expectedDisplay = correctOption.label;
      }
      isCorrect =
        norm.length > 0 &&
        (accepted.includes(norm) ||
          exercise.options.some(
            (o) =>
              o.is_correct &&
              (normalizeAnswerText(o.value) === norm ||
                normalizeAnswerText(o.label) === norm)
          ));
      break;
    }

    case "fill_blank":
    case "translate_sentence": {
      const answerStr = typeof rawAnswer === "string" ? rawAnswer : "";
      const norm = normalizeAnswerText(answerStr);
      isCorrect = norm.length > 0 && accepted.includes(norm);
      break;
    }

    case "word_ordering": {
      const expectedTokens = exercise.correct_answer.ordered_tokens ?? [];
      expectedDisplay = expectedTokens.join(" ");
      const userTokens = Array.isArray(rawAnswer)
        ? rawAnswer.map((t) => String(t))
        : typeof rawAnswer === "string"
          ? rawAnswer.trim().split(/\s+/)
          : [];

      const exactTokenMatch =
        userTokens.length === expectedTokens.length &&
        expectedTokens.every(
          (tok, idx) =>
            normalizeAnswerText(tok) === normalizeAnswerText(userTokens[idx] ?? "")
        );

      const joinedUser = normalizeAnswerText(userTokens.join(" "));
      const joinedUserNoSpace = normalizeAnswerText(userTokens.join(""));
      const joinedExpected = normalizeAnswerText(expectedTokens.join(" "));
      const joinedExpectedNoSpace = normalizeAnswerText(expectedTokens.join(""));

      isCorrect =
        exactTokenMatch ||
        (joinedUser.length > 0 &&
          (joinedUser === joinedExpected ||
            joinedUserNoSpace === joinedExpectedNoSpace ||
            accepted.includes(joinedUser) ||
            accepted.includes(joinedUserNoSpace)));
      break;
    }

    case "match_pairs": {
      const expectedPairs = exercise.correct_answer.pairs ?? [];
      expectedDisplay = expectedPairs
        .map((p) => `${p.left} → ${p.right}`)
        .join("; ");

      if (Array.isArray(rawAnswer) && expectedPairs.length > 0) {
        const userPairs = rawAnswer as Array<{ left?: string; right?: string }>;
        isCorrect =
          userPairs.length === expectedPairs.length &&
          expectedPairs.every((exp) =>
            userPairs.some(
              (u) =>
                normalizeAnswerText(String(u.left ?? "")) ===
                  normalizeAnswerText(exp.left) &&
                normalizeAnswerText(String(u.right ?? "")) ===
                  normalizeAnswerText(exp.right)
            )
          );
      }
      break;
    }
  }

  return {
    exerciseId: exercise.id,
    isCorrect,
    xpEarned: isCorrect ? exercise.xp_reward : Math.max(2, Math.floor(exercise.xp_reward * 0.2)),
    knowledgeTags: exercise.knowledge_tags,
    vocabularyId: exercise.vocabulary_id,
    expectedDisplay,
  };
}

export function gradeLessonSubmission(
  exercises: Exercise[],
  answers: Array<{ exerciseId: string; answer: unknown }>,
  baseLessonXp: number
): LessonGradeSummary {
  const answerMap = new Map<string, unknown>();
  for (const item of answers) {
    answerMap.set(item.exerciseId, item.answer);
  }

  const results: ExerciseGradeResult[] = exercises.map((ex) =>
    gradeExercise(ex, answerMap.get(ex.id))
  );

  const total = exercises.length;
  const correctCount = results.filter((r) => r.isCorrect).length;
  const accuracy = total > 0 ? Math.round((correctCount / total) * 100) : 0;
  const score = accuracy;

  const exerciseXp = results.reduce((sum, r) => sum + r.xpEarned, 0);
  const completionBonus = accuracy >= 60 ? baseLessonXp : Math.round(baseLessonXp * 0.3);
  const xpEarned = exerciseXp + completionBonus;

  let newProgressStatus: LessonProgressStatus = "in_progress";
  if (accuracy >= 90) {
    newProgressStatus = "mastered";
  } else if (accuracy >= 60) {
    newProgressStatus = "completed";
  }

  const weakTagCounts = new Map<string, number>();
  const mistakeVocabularyIds = new Set<string>();

  for (const r of results) {
    if (!r.isCorrect) {
      for (const tag of r.knowledgeTags) {
        weakTagCounts.set(tag, (weakTagCounts.get(tag) ?? 0) + 1);
      }
      if (r.vocabularyId) {
        mistakeVocabularyIds.add(r.vocabularyId);
      }
    }
  }

  const weakTags = Array.from(weakTagCounts.entries())
    .sort((a, b) => b[1] - a[1])
    .map(([tag]) => tag);

  return {
    totalExercises: total,
    correctCount,
    score,
    accuracy,
    xpEarned,
    newProgressStatus,
    weakTags,
    mistakeVocabularyIds: Array.from(mistakeVocabularyIds),
    results,
  };
}
