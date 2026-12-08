import { z } from "zod";

export const languageCodeSchema = z.enum(["ja", "zh"]);

export const registerSchema = z.object({
  email: z.string().email("Email không hợp lệ"),
  password: z.string().min(6, "Mật khẩu cần tối thiểu 6 ký tự"),
  displayName: z
    .string()
    .trim()
    .min(2, "Tên hiển thị cần tối thiểu 2 ký tự")
    .max(50, "Tên hiển thị tối đa 50 ký tự"),
});

export const loginSchema = z.object({
  email: z.string().email("Email không hợp lệ"),
  password: z.string().min(1, "Vui lòng nhập mật khẩu"),
});

export const forgotPasswordSchema = z.object({
  email: z.string().email("Email không hợp lệ"),
});

export const onboardingSchema = z.object({
  languageCode: languageCodeSchema,
  currentLevel: z.enum(["beginner", "elementary", "intermediate"]),
  goalType: z.enum(["communication", "travel", "work", "study_abroad", "exam"]),
  dailyGoalMinutes: z.union([
    z.literal(5),
    z.literal(10),
    z.literal(15),
    z.literal(30),
  ]),
  placementScore: z.number().int().min(0).max(100).nullable().optional(),
});

export const preferencesUpdateSchema = z.object({
  active_language_code: languageCodeSchema.optional(),
  leaderboard_opt_in: z.boolean().optional(),
  theme: z.enum(["light", "dark"]).optional(),
  show_pinyin: z.boolean().optional(),
  show_furigana: z.boolean().optional(),
  show_romaji: z.boolean().optional(),
  script_variant: z.enum(["simplified", "traditional"]).optional(),
  sound_effects: z.boolean().optional(),
  auto_play_audio: z.boolean().optional(),
});

export const submitLessonSchema = z.object({
  durationSeconds: z.number().int().min(1).max(7200),
  answers: z
    .array(
      z.object({
        exerciseId: z.string().min(1),
        answer: z.unknown(),
      })
    )
    .min(1, "Cần ít nhất một câu trả lời"),
});

export const createFlashcardSchema = z.object({
  language_code: languageCodeSchema,
  front_text: z.string().trim().min(1, "Mặt trước không được để trống"),
  front_reading: z.string().trim().optional().nullable(),
  back_meaning: z.string().trim().min(1, "Nghĩa tiếng Việt không được để trống"),
  example_text: z.string().trim().optional().nullable(),
  deck_type: z
    .enum(["personal", "lesson", "topic", "level", "mistakes"])
    .default("personal"),
  deck_name: z.string().trim().default("Cá nhân"),
  vocabulary_id: z.string().optional().nullable(),
});

export const reviewFlashcardSchema = z.object({
  rating: z.union([z.literal(1), z.literal(2), z.literal(3), z.literal(4)]),
});

export const importFlashcardsSchema = z.object({
  language_code: languageCodeSchema,
  deck_name: z.string().trim().default("Import"),
  items: z
    .array(
      z.object({
        front_text: z.string().trim().min(1),
        front_reading: z.string().trim().optional().nullable(),
        back_meaning: z.string().trim().min(1),
        example_text: z.string().trim().optional().nullable(),
      })
    )
    .min(1, "Danh sách import không được rỗng")
    .max(200, "Tối đa 200 thẻ mỗi lần import"),
});

export const adminCourseSchema = z.object({
  language_code: languageCodeSchema,
  slug: z.string().trim().min(2),
  title: z.string().trim().min(2),
  description: z.string().trim().min(2),
  level_label: z.string().trim().min(1),
  curriculum_version: z.string().trim().default("demo-v1"),
  is_demo: z.boolean().default(true),
  status: z.enum(["draft", "published", "archived"]).default("draft"),
  order_index: z.number().int().min(0).default(0),
});

export const adminUnitSchema = z.object({
  course_id: z.string().min(1),
  title: z.string().trim().min(2),
  description: z.string().trim().default(""),
  theme_slug: z.string().trim().default("general"),
  order_index: z.number().int().min(0).default(0),
  estimated_minutes: z.number().int().min(1).default(15),
  status: z.enum(["draft", "published", "archived"]).default("published"),
});

export const adminLessonSchema = z.object({
  unit_id: z.string().min(1),
  title: z.string().trim().min(2),
  description: z.string().trim().default(""),
  lesson_type: z
    .enum(["theory", "practice", "checkpoint", "review"])
    .default("practice"),
  theory_markdown: z.string().default(""),
  xp_reward: z.number().int().min(5).max(500).default(25),
  estimated_minutes: z.number().int().min(1).max(120).default(5),
  order_index: z.number().int().min(0).default(0),
  is_premium: z.boolean().default(false),
  status: z.enum(["draft", "published", "archived"]).default("published"),
});

export const adminVocabularySchema = z.object({
  language_code: languageCodeSchema,
  term: z.string().trim().min(1),
  traditional_term: z.string().trim().optional().nullable(),
  reading_primary: z.string().trim().min(1),
  reading_secondary: z.string().trim().optional().nullable(),
  meaning_vi: z.string().trim().min(1),
  part_of_speech: z.string().trim().default("noun"),
  level_tag: z.string().trim().default("demo"),
  radical: z.string().trim().optional().nullable(),
  stroke_count: z.number().int().min(1).max(64).optional().nullable(),
  onyomi: z.string().trim().optional().nullable(),
  kunyomi: z.string().trim().optional().nullable(),
  example_native: z.string().trim().optional().nullable(),
  example_reading: z.string().trim().optional().nullable(),
  example_vi: z.string().trim().optional().nullable(),
  is_demo: z.boolean().default(true),
});

export const adminExerciseSchema = z.object({
  lesson_id: z.string().min(1),
  exercise_type: z.enum([
    "multiple_choice",
    "true_false",
    "match_pairs",
    "fill_blank",
    "word_ordering",
    "listen_choose",
    "translate_sentence",
    "conversation_choice",
  ]),
  prompt: z.string().trim().min(2),
  prompt_native: z.string().trim().optional().nullable(),
  prompt_reading: z.string().trim().optional().nullable(),
  options: z
    .array(
      z.object({
        id: z.string().min(1),
        label: z.string().min(1),
        value: z.string().min(1),
        reading: z.string().optional().nullable(),
        match_pair_key: z.string().optional().nullable(),
        is_correct: z.boolean(),
      })
    )
    .default([]),
  correct_answer: z.object({
    values: z.array(z.string()).optional(),
    ordered_tokens: z.array(z.string()).optional(),
    pairs: z
      .array(z.object({ left: z.string(), right: z.string() }))
      .optional(),
  }),
  accepted_answers: z.array(z.string()).default([]),
  explanation: z.string().trim().default(""),
  hint: z.string().trim().optional().nullable(),
  difficulty: z.number().int().min(1).max(5).default(1),
  audio_text: z.string().trim().optional().nullable(),
  knowledge_tags: z.array(z.string()).default([]),
  vocabulary_id: z.string().optional().nullable(),
  xp_reward: z.number().int().min(1).max(100).default(10),
  order_index: z.number().int().min(0).default(0),
});
