export type LanguageCode = "ja" | "zh";

export type UserRole =
  | "super_admin"
  | "admin"
  | "content_editor"
  | "teacher"
  | "learner";

export type ContentStatus = "draft" | "published" | "archived";

export type LessonProgressStatus =
  | "locked"
  | "available"
  | "in_progress"
  | "completed"
  | "mastered";

export type ExerciseType =
  | "multiple_choice"
  | "true_false"
  | "match_pairs"
  | "fill_blank"
  | "word_ordering"
  | "listen_choose"
  | "translate_sentence"
  | "conversation_choice";

export type GoalType =
  | "communication"
  | "travel"
  | "work"
  | "study_abroad"
  | "exam";

export type ProficiencyLevel = "beginner" | "elementary" | "intermediate";

export type DailyGoalMinutes = 5 | 10 | 15 | 30;

export type FsrsRating = 1 | 2 | 3 | 4; // 1: Again, 2: Hard, 3: Good, 4: Easy

export interface Language {
  code: LanguageCode;
  name_vi: string;
  native_name: string;
  accent_color: string;
  is_active: boolean;
}

export interface UserProfile {
  id: string;
  email: string;
  display_name: string;
  role: UserRole;
  active_language_code: LanguageCode;
  leaderboard_opt_in: boolean;
  theme: "light" | "dark";
  plan: "free" | "premium_monthly" | "premium_yearly";
  created_at: string;
}

export interface UserLanguage {
  id: string;
  user_id: string;
  language_code: LanguageCode;
  current_level: ProficiencyLevel;
  goal_type: GoalType;
  daily_goal_minutes: DailyGoalMinutes;
  placement_score: number | null;
  onboarding_completed: boolean;
  started_at: string;
}

export interface LearningPreferences {
  user_id: string;
  show_pinyin: boolean;
  show_furigana: boolean;
  show_romaji: boolean;
  script_variant: "simplified" | "traditional";
  sound_effects: boolean;
  auto_play_audio: boolean;
}

export interface UserStatistics {
  user_id: string;
  language_code: LanguageCode;
  total_xp: number;
  level: number;
  current_streak: number;
  longest_streak: number;
  last_study_date: string | null;
  weekly_minutes: number[]; // [Mon..Sun]
  today_minutes: number;
}

export interface Course {
  id: string;
  language_code: LanguageCode;
  slug: string;
  title: string;
  description: string;
  level_label: string;
  curriculum_version: string;
  is_demo: boolean;
  status: ContentStatus;
  order_index: number;
}

export interface UnitDialogueLine {
  speaker: string;
  native: string;
  reading: string;
  vi: string;
  nuance_note_vi: string;
}

export interface UnitEpisodeMeta {
  unit_id: string;
  episode_number: number;
  location: string;
  characters: string[];
  story_hook_vi: string;
  scene_dialogue: UnitDialogueLine[];
  cultural_spotlight: {
    title_vi: string;
    insight_vi: string;
    etiquette_do: string;
    etiquette_dont: string;
  };
  vietnamese_trap: {
    trap_title_vi: string;
    wrong_example: string;
    right_example: string;
    why_vi: string;
  };
  thematic_keywords?: string[];
}

export interface Unit {
  id: string;
  course_id: string;
  title: string;
  description: string;
  theme_slug: string;
  order_index: number;
  estimated_minutes: number;
  episode_meta?: UnitEpisodeMeta | null;
  status: ContentStatus;
}

export interface Lesson {
  id: string;
  unit_id: string;
  title: string;
  description: string;
  lesson_type: "theory" | "practice" | "checkpoint" | "review";
  theory_markdown: string;
  xp_reward: number;
  estimated_minutes: number;
  order_index: number;
  is_premium: boolean;
  status: ContentStatus;
}

export interface VocabularyItem {
  id: string;
  language_code: LanguageCode;
  term: string;
  traditional_term?: string | null;
  reading_primary: string;
  reading_secondary?: string | null;
  meaning_vi: string;
  part_of_speech: string;
  level_tag: string;
  han_viet?: string | null;
  pitch?: number[];
  radical?: string | null;
  stroke_count?: number | null;
  onyomi?: string | null;
  kunyomi?: string | null;
  example_native?: string | null;
  example_reading?: string | null;
  example_vi?: string | null;
  topic_slug?: string | null;
  topic_label_vi?: string | null;
  is_demo: boolean;
}

export interface GrammarPoint {
  id: string;
  language_code: LanguageCode;
  pattern: string;
  reading?: string;
  romaji?: string;
  formation?: string;
  title_vi: string;
  explanation_vi: string;
  notes_en?: string;
  register_tag?: string | null;
  nuance_vi?: string | null;
  contrast_vi?: string | null;
  level_tag: string;
  tags?: string[];
  examples: Array<{
    native: string;
    reading: string;
    vi: string;
  }>;
}

export interface KanjiEntry {
  glyph: string;
  level: string;
  level_tag: string;
  han_viet: string;
  onyomi: string;
  kunyomi: string;
  stroke_count: number | null;
  meaning_vi?: string;
  examples?: Array<{
    word: string;
    reading: string;
    meaning_vi: string;
  }>;
}

export interface ExerciseOption {
  id: string;
  label: string;
  value: string;
  reading?: string | null;
  match_pair_key?: string | null;
  is_correct: boolean;
}

export interface Exercise {
  id: string;
  lesson_id: string;
  exercise_type: ExerciseType;
  prompt: string;
  prompt_native?: string | null;
  prompt_reading?: string | null;
  options: ExerciseOption[];
  correct_answer: {
    values?: string[];
    ordered_tokens?: string[];
    pairs?: Array<{ left: string; right: string }>;
  };
  accepted_answers: string[];
  explanation: string;
  hint?: string | null;
  difficulty: number;
  audio_text?: string | null;
  knowledge_tags: string[];
  vocabulary_id?: string | null;
  challenge_tag?: string | null;
  xp_reward: number;
  order_index: number;
}

export interface UserLessonProgress {
  lesson_id: string;
  status: LessonProgressStatus;
  best_score: number;
  attempts_count: number;
  completed_at: string | null;
}

export interface Flashcard {
  id: string;
  user_id: string;
  vocabulary_id?: string | null;
  language_code: LanguageCode;
  deck_type: "personal" | "lesson" | "topic" | "level" | "mistakes";
  deck_name: string;
  front_text: string;
  front_reading?: string | null;
  back_meaning: string;
  example_text?: string | null;
  is_difficult: boolean;
  source: "lesson_mistake" | "vocabulary" | "manual" | "import";
  // FSRS state
  state: 0 | 1 | 2 | 3;
  stability: number;
  difficulty: number;
  elapsed_days: number;
  scheduled_days: number;
  reps: number;
  lapses: number;
  due_at: string;
  last_review_at: string | null;
}

export interface ReviewLog {
  id: string;
  flashcard_id: string;
  user_id: string;
  rating: FsrsRating;
  state: number;
  scheduled_days: number;
  elapsed_days: number;
  reviewed_at: string;
}

export interface UserVocabularyState {
  vocabulary_id: string;
  is_bookmarked: boolean;
  is_difficult: boolean;
  mistake_count: number;
  notes?: string | null;
}

export interface LessonAttempt {
  id: string;
  user_id: string;
  lesson_id: string;
  score: number;
  accuracy: number;
  xp_earned: number;
  duration_seconds: number;
  completed_at: string;
}

export interface ExerciseAttempt {
  id: string;
  lesson_attempt_id: string;
  user_id: string;
  exercise_id: string;
  is_correct: boolean;
  knowledge_tags: string[];
  created_at: string;
}

export interface AnalyticsEvent {
  id: string;
  user_id: string | null;
  language_code?: LanguageCode | null;
  event_name: string;
  properties: Record<string, unknown>;
  created_at: string;
}

export interface JourneyLessonNode extends Lesson {
  progress: UserLessonProgress;
  exercise_count: number;
  grammar_preview?: Array<{
    pattern: string;
    title_vi: string;
    register_tag?: string | null;
  }>;
  vocab_preview?: Array<{
    term: string;
    reading: string;
    meaning_vi: string;
    han_viet?: string | null;
  }>;
}

export interface JourneyUnitNode extends Unit {
  lessons: JourneyLessonNode[];
}

export interface JourneyCourseTree extends Course {
  units: JourneyUnitNode[];
}
