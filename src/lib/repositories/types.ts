import type {
  AnalyticsEvent,
  Course,
  DailyGoalMinutes,
  Exercise,
  Flashcard,
  FsrsRating,
  GoalType,
  GrammarPoint,
  JourneyCourseTree,
  KanjiEntry,
  LanguageCode,
  LearningPreferences,
  Lesson,
  ProficiencyLevel,
  ReviewLog,
  Unit,
  UserLanguage,
  UserLessonProgress,
  UserProfile,
  UserStatistics,
  UserVocabularyState,
  VocabularyItem,
} from "@/types/domain";
import type { LessonGradeSummary } from "@/engines/lesson/grader";

export interface UserSessionContext {
  profile: UserProfile;
  userLanguages: UserLanguage[];
  preferences: LearningPreferences;
  statistics: Record<LanguageCode, UserStatistics>;
}

export interface DashboardTelemetry {
  plan: "free" | "premium_monthly" | "premium_yearly";
  skillBalance: Array<{
    key: "lessons" | "vocabulary" | "story" | "practice" | "nuance";
    label: string;
    score: number;
    detail: string;
  }>;
  memoryDistribution: {
    newCount: number;
    learningCount: number;
    reviewCount: number;
    relearningCount: number;
    totalCards: number;
    totalReviews: number;
    retentionRate: number;
  };
  topicCoverage: Array<{
    slug: string;
    label_vi: string;
    totalWords: number;
    savedWords: number;
  }>;
  catalogTotals: {
    vocabCount: number;
    grammarCount: number;
    kanjiCount: number;
    lessonCount: number;
    completedLessonsCount: number;
    storyCount: number;
    completedStoriesCount: number;
    topicCount: number;
  };
  activitySummary: {
    weeklyTotalMinutes: number;
    weeklyGoalMinutes: number;
    avgAccuracy: number;
    gamesPlayed: number;
    examsCompleted: number;
  };
}

export interface DashboardPayload {
  languageCode: LanguageCode;
  userLanguage: UserLanguage | null;
  stats: UserStatistics;
  learnedVocabCount: number;
  dueFlashcardsCount: number;
  weakTags: Array<{ tag: string; mistakes: number }>;
  recommendedVocab: VocabularyItem[];
  nextLesson: {
    courseTitle: string;
    unitTitle: string;
    lesson: Lesson;
    status: string;
  } | null;
  dailyChallenge: {
    id: string;
    title: string;
    description: string;
    completed: boolean;
    xpReward: number;
  };
  telemetry: DashboardTelemetry;
}

export interface LessonDetailPayload {
  course: Course;
  unit: Unit;
  lesson: Lesson;
  exercises: Exercise[];
  vocabulary: VocabularyItem[];
  grammar: GrammarPoint[];
  progress: UserLessonProgress;
}

export interface FlashcardListPayload {
  cards: Flashcard[];
  stats: {
    total: number;
    dueNow: number;
    mastered: number;
    totalReviews: number;
    retentionRate: number;
  };
}

export interface AdminAnalyticsPayload {
  totalUsers: number;
  totalCourses: number;
  totalLessons: number;
  totalVocabulary: number;
  totalExercises: number;
  totalLessonAttempts: number;
  averageAccuracy: number;
  recentEvents: AnalyticsEvent[];
}

export interface EastoryRepository {
  // Auth & User
  registerUser(input: {
    email: string;
    password: string;
    displayName: string;
  }): Promise<UserProfile>;
  authenticateUser(input: {
    email: string;
    password: string;
  }): Promise<UserProfile | null>;
  getUserContext(userId: string): Promise<UserSessionContext | null>;
  saveOnboarding(
    userId: string,
    input: {
      languageCode: LanguageCode;
      currentLevel: ProficiencyLevel;
      goalType: GoalType;
      dailyGoalMinutes: DailyGoalMinutes;
      placementScore?: number | null;
    }
  ): Promise<UserSessionContext>;
  updatePreferences(
    userId: string,
    patch: Partial<{
      active_language_code: LanguageCode;
      leaderboard_opt_in: boolean;
      theme: "light" | "dark";
      show_pinyin: boolean;
      show_furigana: boolean;
      show_romaji: boolean;
      script_variant: "simplified" | "traditional";
      sound_effects: boolean;
      auto_play_audio: boolean;
    }>
  ): Promise<UserSessionContext>;

  // Learning
  getDashboardData(
    userId: string,
    languageCode: LanguageCode
  ): Promise<DashboardPayload>;
  getJourneyTree(
    userId: string,
    languageCode: LanguageCode,
    includeDrafts?: boolean
  ): Promise<JourneyCourseTree[]>;
  getLessonDetail(
    userId: string,
    lessonId: string,
    includeDrafts?: boolean
  ): Promise<LessonDetailPayload | null>;
  submitLesson(
    userId: string,
    lessonId: string,
    answers: Array<{ exerciseId: string; answer: unknown }>,
    durationSeconds: number
  ): Promise<{
    summary: LessonGradeSummary;
    updatedStats: UserStatistics;
    unlockedLessonId: string | null;
  }>;

  // Vocabulary & Flashcards
  getVocabularyList(
    userId: string,
    filters: {
      languageCode: LanguageCode;
      query?: string;
      levelTag?: string;
      bookmarkedOnly?: boolean;
      page?: number;
      limit?: number;
    }
  ): Promise<Array<VocabularyItem & { userState: UserVocabularyState | null }>>;
  getVocabularyPage(
    userId: string,
    filters: {
      languageCode: LanguageCode;
      query?: string;
      levelTag?: string;
      topicSlug?: string;
      bookmarkedOnly?: boolean;
      page?: number;
      limit?: number;
    }
  ): Promise<{
    items: Array<VocabularyItem & { userState: UserVocabularyState | null }>;
    total: number;
    page: number;
    totalPages: number;
    availableLevels: string[];
    availableTopics: Array<{ slug: string; label_vi: string; count: number }>;
  }>;
  getGrammarAndKanji(filters: {
    languageCode: LanguageCode;
    levelTag?: string;
    query?: string;
    page?: number;
    limit?: number;
  }): Promise<{
    grammar: GrammarPoint[];
    grammarTotal: number;
    kanji: KanjiEntry[];
    kanjiTotal: number;
  }>;
  unlockCourse(userId: string, courseId: string): Promise<string | null>;
  toggleVocabularyState(
    userId: string,
    vocabularyId: string,
    action: "bookmark" | "difficult" | "add_flashcard"
  ): Promise<{ userState: UserVocabularyState; createdFlashcard?: Flashcard }>;
  getFlashcards(
    userId: string,
    filters: {
      languageCode: LanguageCode;
      dueOnly?: boolean;
      deckType?: string;
      query?: string;
    }
  ): Promise<FlashcardListPayload>;
  createFlashcard(
    userId: string,
    input: {
      language_code: LanguageCode;
      front_text: string;
      front_reading?: string | null;
      back_meaning: string;
      example_text?: string | null;
      deck_type: Flashcard["deck_type"];
      deck_name: string;
      vocabulary_id?: string | null;
    }
  ): Promise<Flashcard>;
  importFlashcards(
    userId: string,
    input: {
      language_code: LanguageCode;
      deck_name: string;
      items: Array<{
        front_text: string;
        front_reading?: string | null;
        back_meaning: string;
        example_text?: string | null;
      }>;
    }
  ): Promise<Flashcard[]>;
  toggleFlashcardDifficult(userId: string, cardId: string): Promise<Flashcard | null>;
  reviewFlashcard(
    userId: string,
    cardId: string,
    rating: FsrsRating
  ): Promise<{ card: Flashcard; log: ReviewLog } | null>;

  // Public Catalog
  getPublicCatalog(): Promise<{
    courses: Course[];
    lessonCounts: Record<string, number>;
    vocabCounts: Record<string, number>;
  }>;

  // Admin
  listAdminCourses(): Promise<Array<Course & { units: Array<Unit & { lessons: Lesson[] }> }>>;
  createCourse(input: Omit<Course, "id">): Promise<Course>;
  updateCourse(id: string, patch: Partial<Course>): Promise<Course | null>;
  deleteCourse(id: string): Promise<boolean>;
  createUnit(input: Omit<Unit, "id">): Promise<Unit>;
  updateUnit(id: string, patch: Partial<Unit>): Promise<Unit | null>;
  createLesson(input: Omit<Lesson, "id">): Promise<Lesson>;
  updateLesson(id: string, patch: Partial<Lesson>): Promise<Lesson | null>;
  createVocabulary(input: Omit<VocabularyItem, "id">): Promise<VocabularyItem>;
  importVocabularyBatch(
    items: Array<Omit<VocabularyItem, "id">>
  ): Promise<VocabularyItem[]>;
  listExercisesByLesson(lessonId: string): Promise<Exercise[]>;
  createExercise(input: Omit<Exercise, "id">): Promise<Exercise>;
  getAdminAnalytics(): Promise<AdminAnalyticsPayload>;
}
