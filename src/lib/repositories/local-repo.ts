import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { scheduleFlashcardReview } from "@/engines/fsrs/scheduler";
import { gradeLessonSubmission } from "@/engines/lesson/grader";
import { hashPassword, verifyPassword } from "@/lib/auth/session";
import { getStaticCatalog } from "@/lib/seed/catalog-loader";
import { computeLevelFromXp, todayIsoDate } from "@/lib/utils";
import type {
  AnalyticsEvent,
  Course,
  DailyGoalMinutes,
  Exercise,
  ExerciseAttempt,
  Flashcard,
  FsrsRating,
  GoalType,
  GrammarPoint,
  JourneyCourseTree,
  KanjiEntry,
  LanguageCode,
  LearningPreferences,
  Lesson,
  LessonAttempt,
  LessonProgressStatus,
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
import type {
  AdminAnalyticsPayload,
  DashboardPayload,
  EastoryRepository,
  FlashcardListPayload,
  LessonDetailPayload,
  UserSessionContext,
} from "./types";

interface StoredUserRecord extends UserProfile {
  password_hash: string;
}

interface LocalDbState {
  users: StoredUserRecord[];
  userLanguages: UserLanguage[];
  preferences: LearningPreferences[];
  statistics: UserStatistics[];
  customCourses: Course[];
  customUnits: Unit[];
  customLessons: Lesson[];
  customVocabulary: VocabularyItem[];
  customExercises: Exercise[];
  courseOverrides: Record<string, Partial<Course>>;
  unitOverrides: Record<string, Partial<Unit>>;
  lessonOverrides: Record<string, Partial<Lesson>>;
  deletedCourseIds: string[];
  userProgress: Array<UserLessonProgress & { user_id: string }>;
  lessonAttempts: LessonAttempt[];
  exerciseAttempts: ExerciseAttempt[];
  userVocabulary: Array<UserVocabularyState & { user_id: string }>;
  flashcards: Flashcard[];
  reviewLogs: ReviewLog[];
  analyticsEvents: AnalyticsEvent[];
}

function getDbPath(): string {
  if (process.env.EASTORY_LOCAL_DB_PATH) {
    return process.env.EASTORY_LOCAL_DB_PATH;
  }
  return path.join(process.cwd(), ".eastory-dev", "db.json");
}

function createInitialDbState(): LocalDbState {
  const now = new Date().toISOString();
  const demoLearnerId = "user-demo-learner";
  const demoAdminId = "user-demo-admin";

  const makeStats = (
    userId: string,
    lang: LanguageCode,
    xp = 0,
    streak = 0
  ): UserStatistics => ({
    user_id: userId,
    language_code: lang,
    total_xp: xp,
    level: computeLevelFromXp(xp).level,
    current_streak: streak,
    longest_streak: streak,
    last_study_date: streak > 0 ? todayIsoDate() : null,
    weekly_minutes: [10, 15, 0, 20, 10, 5, 0],
    today_minutes: streak > 0 ? 5 : 0,
  });

  const starterFlashcards: Flashcard[] = [
    {
      id: "fc-demo-ja-1",
      user_id: demoLearnerId,
      vocabulary_id: "vocab-ja-1",
      language_code: "ja",
      deck_type: "lesson",
      deck_name: "Chào hỏi cơ bản",
      front_text: "こんにちは",
      front_reading: "konnichiwa",
      back_meaning: "Xin chào (ban ngày)",
      example_text: "先生、こんにちは。",
      is_difficult: false,
      source: "vocabulary",
      state: 0,
      stability: 0,
      difficulty: 0,
      elapsed_days: 0,
      scheduled_days: 0,
      reps: 0,
      lapses: 0,
      due_at: now,
      last_review_at: null,
    },
    {
      id: "fc-demo-zh-1",
      user_id: demoLearnerId,
      vocabulary_id: "vocab-zh-1",
      language_code: "zh",
      deck_type: "lesson",
      deck_name: "Chào hỏi cơ bản",
      front_text: "你好",
      front_reading: "nǐ hǎo",
      back_meaning: "Xin chào",
      example_text: "你好！很高兴认识你。",
      is_difficult: false,
      source: "vocabulary",
      state: 0,
      stability: 0,
      difficulty: 0,
      elapsed_days: 0,
      scheduled_days: 0,
      reps: 0,
      lapses: 0,
      due_at: now,
      last_review_at: null,
    },
  ];

  return {
    users: [
      {
        id: demoLearnerId,
        email: "hocvien@eastory.vn",
        display_name: "Minh Anh (Demo)",
        role: "learner",
        active_language_code: "ja",
        leaderboard_opt_in: true,
        theme: "light",
        plan: "free",
        created_at: now,
        password_hash: hashPassword("Eastory123!"),
      },
      {
        id: demoAdminId,
        email: "admin@eastory.vn",
        display_name: "Quản trị Eastory",
        role: "super_admin",
        active_language_code: "ja",
        leaderboard_opt_in: true,
        theme: "light",
        plan: "premium_yearly",
        created_at: now,
        password_hash: hashPassword("Admin123!"),
      },
    ],
    userLanguages: [
      {
        id: "ul-demo-ja",
        user_id: demoLearnerId,
        language_code: "ja",
        current_level: "beginner",
        goal_type: "communication",
        daily_goal_minutes: 10,
        placement_score: null,
        onboarding_completed: true,
        started_at: now,
      },
      {
        id: "ul-demo-admin-ja",
        user_id: demoAdminId,
        language_code: "ja",
        current_level: "intermediate",
        goal_type: "work",
        daily_goal_minutes: 15,
        placement_score: 85,
        onboarding_completed: true,
        started_at: now,
      },
    ],
    preferences: [
      {
        user_id: demoLearnerId,
        show_pinyin: true,
        show_furigana: true,
        show_romaji: true,
        script_variant: "simplified",
        sound_effects: true,
        auto_play_audio: false,
      },
      {
        user_id: demoAdminId,
        show_pinyin: true,
        show_furigana: true,
        show_romaji: true,
        script_variant: "simplified",
        sound_effects: true,
        auto_play_audio: false,
      },
    ],
    statistics: [
      makeStats(demoLearnerId, "ja", 45, 2),
      makeStats(demoLearnerId, "zh", 0, 0),
      makeStats(demoAdminId, "ja", 220, 5),
      makeStats(demoAdminId, "zh", 120, 3),
    ],
    customCourses: [],
    customUnits: [],
    customLessons: [],
    customVocabulary: [],
    customExercises: [],
    courseOverrides: {},
    unitOverrides: {},
    lessonOverrides: {},
    deletedCourseIds: [],
    userProgress: [
      {
        user_id: demoLearnerId,
        lesson_id: "lesson-ja-1",
        status: "available",
        best_score: 0,
        attempts_count: 0,
        completed_at: null,
      },
      {
        user_id: demoLearnerId,
        lesson_id: "lesson-zh-1",
        status: "available",
        best_score: 0,
        attempts_count: 0,
        completed_at: null,
      },
    ],
    lessonAttempts: [],
    exerciseAttempts: [],
    userVocabulary: [],
    flashcards: starterFlashcards,
    reviewLogs: [],
    analyticsEvents: [],
  };
}

function readDb(): LocalDbState {
  const dbPath = getDbPath();
  if (!fs.existsSync(/*turbopackIgnore: true*/ dbPath)) {
    const initial = createInitialDbState();
    writeDb(initial);
    return initial;
  }
  const raw = fs.readFileSync(/*turbopackIgnore: true*/ dbPath, "utf8");
  const parsed = JSON.parse(raw) as Partial<LocalDbState>;

  // Backwards-compatible migration for older db.json files
  return {
    users: parsed.users ?? [],
    userLanguages: parsed.userLanguages ?? [],
    preferences: parsed.preferences ?? [],
    statistics: parsed.statistics ?? [],
    customCourses: parsed.customCourses ?? [],
    customUnits: parsed.customUnits ?? [],
    customLessons: parsed.customLessons ?? [],
    customVocabulary: parsed.customVocabulary ?? [],
    customExercises: parsed.customExercises ?? [],
    courseOverrides: parsed.courseOverrides ?? {},
    unitOverrides: parsed.unitOverrides ?? {},
    lessonOverrides: parsed.lessonOverrides ?? {},
    deletedCourseIds: parsed.deletedCourseIds ?? [],
    userProgress: parsed.userProgress ?? [],
    lessonAttempts: parsed.lessonAttempts ?? [],
    exerciseAttempts: parsed.exerciseAttempts ?? [],
    userVocabulary: parsed.userVocabulary ?? [],
    flashcards: parsed.flashcards ?? [],
    reviewLogs: parsed.reviewLogs ?? [],
    analyticsEvents: parsed.analyticsEvents ?? [],
  };
}

function writeDb(state: LocalDbState) {
  const dbPath = getDbPath();
  fs.mkdirSync(path.dirname(dbPath), { recursive: true });
  const tmpPath = `${dbPath}.${process.pid}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(state, null, 2), "utf8");
  fs.renameSync(tmpPath, dbPath);
}

function getMergedCatalog(db: LocalDbState) {
  const base = getStaticCatalog();
  const deletedSet = new Set(db.deletedCourseIds);

  const courses = [...base.courses, ...db.customCourses]
    .filter((c) => !deletedSet.has(c.id))
    .map((c) => ({ ...c, ...(db.courseOverrides[c.id] ?? {}) }));

  const units = [...base.units, ...db.customUnits].map((u) => ({
    ...u,
    ...(db.unitOverrides[u.id] ?? {}),
  }));

  const lessons = [...base.lessons, ...db.customLessons].map((l) => ({
    ...l,
    ...(db.lessonOverrides[l.id] ?? {}),
  }));

  const vocabulary = [...base.vocabulary, ...db.customVocabulary];
  const exercises = [...base.exercises, ...db.customExercises];

  return {
    courses,
    units,
    lessons,
    vocabulary,
    grammar: base.grammar,
    kanji: base.kanji,
    exercises,
    lessonVocabIds: base.lessonVocabIds,
    lessonGrammarIds: base.lessonGrammarIds,
  };
}

function stripPassword(user: StoredUserRecord): UserProfile {
  const { password_hash: _ignored, ...profile } = user;
  void _ignored;
  return profile;
}

function ensureStatsForLanguage(
  db: LocalDbState,
  userId: string,
  languageCode: LanguageCode
): UserStatistics {
  let stats = db.statistics.find(
    (s) => s.user_id === userId && s.language_code === languageCode
  );
  if (!stats) {
    stats = {
      user_id: userId,
      language_code: languageCode,
      total_xp: 0,
      level: 1,
      current_streak: 0,
      longest_streak: 0,
      last_study_date: null,
      weekly_minutes: [0, 0, 0, 0, 0, 0, 0],
      today_minutes: 0,
    };
    db.statistics.push(stats);
  }
  return stats;
}

function recordEvent(
  db: LocalDbState,
  userId: string | null,
  eventName: string,
  languageCode?: LanguageCode | null,
  properties: Record<string, unknown> = {}
) {
  db.analyticsEvents.unshift({
    id: crypto.randomUUID(),
    user_id: userId,
    language_code: languageCode ?? null,
    event_name: eventName,
    properties,
    created_at: new Date().toISOString(),
  });
  if (db.analyticsEvents.length > 500) {
    db.analyticsEvents = db.analyticsEvents.slice(0, 500);
  }
}

export class LocalDevRepository implements EastoryRepository {
  async registerUser(input: {
    email: string;
    password: string;
    displayName: string;
  }): Promise<UserProfile> {
    const db = readDb();
    const emailNorm = input.email.trim().toLowerCase();
    if (db.users.some((u) => u.email.toLowerCase() === emailNorm)) {
      throw new Error("EMAIL_EXISTS");
    }

    const now = new Date().toISOString();
    const newUser: StoredUserRecord = {
      id: `user-${crypto.randomUUID()}`,
      email: emailNorm,
      display_name: input.displayName.trim(),
      role: "learner",
      active_language_code: "ja",
      leaderboard_opt_in: true,
      theme: "light",
      plan: "free",
      created_at: now,
      password_hash: hashPassword(input.password),
    };

    db.users.push(newUser);
    db.preferences.push({
      user_id: newUser.id,
      show_pinyin: true,
      show_furigana: true,
      show_romaji: true,
      script_variant: "simplified",
      sound_effects: true,
      auto_play_audio: false,
    });
    ensureStatsForLanguage(db, newUser.id, "ja");
    ensureStatsForLanguage(db, newUser.id, "zh");
    writeDb(db);
    return stripPassword(newUser);
  }

  async authenticateUser(input: {
    email: string;
    password: string;
  }): Promise<UserProfile | null> {
    const db = readDb();
    const emailNorm = input.email.trim().toLowerCase();
    const found = db.users.find((u) => u.email.toLowerCase() === emailNorm);
    if (!found) return null;
    if (!verifyPassword(input.password, found.password_hash)) return null;
    return stripPassword(found);
  }

  async getUserContext(userId: string): Promise<UserSessionContext | null> {
    const db = readDb();
    const user = db.users.find((u) => u.id === userId);
    if (!user) return null;

    const preferences =
      db.preferences.find((p) => p.user_id === userId) ?? {
        user_id: userId,
        show_pinyin: true,
        show_furigana: true,
        show_romaji: true,
        script_variant: "simplified",
        sound_effects: true,
        auto_play_audio: false,
      };

    const jaStats = ensureStatsForLanguage(db, userId, "ja");
    const zhStats = ensureStatsForLanguage(db, userId, "zh");

    return {
      profile: stripPassword(user),
      userLanguages: db.userLanguages.filter((ul) => ul.user_id === userId),
      preferences,
      statistics: {
        ja: jaStats,
        zh: zhStats,
      },
    };
  }

  async saveOnboarding(
    userId: string,
    input: {
      languageCode: LanguageCode;
      currentLevel: ProficiencyLevel;
      goalType: GoalType;
      dailyGoalMinutes: DailyGoalMinutes;
      placementScore?: number | null;
    }
  ): Promise<UserSessionContext> {
    const db = readDb();
    const user = db.users.find((u) => u.id === userId);
    if (!user) throw new Error("USER_NOT_FOUND");

    user.active_language_code = input.languageCode;
    const existingIdx = db.userLanguages.findIndex(
      (ul) => ul.user_id === userId && ul.language_code === input.languageCode
    );
    const now = new Date().toISOString();
    const record: UserLanguage = {
      id:
        existingIdx >= 0
          ? db.userLanguages[existingIdx].id
          : `ul-${crypto.randomUUID()}`,
      user_id: userId,
      language_code: input.languageCode,
      current_level: input.currentLevel,
      goal_type: input.goalType,
      daily_goal_minutes: input.dailyGoalMinutes,
      placement_score: input.placementScore ?? null,
      onboarding_completed: true,
      started_at:
        existingIdx >= 0 ? db.userLanguages[existingIdx].started_at : now,
    };

    if (existingIdx >= 0) {
      db.userLanguages[existingIdx] = record;
    } else {
      db.userLanguages.push(record);
    }

    ensureStatsForLanguage(db, userId, input.languageCode);
    recordEvent(db, userId, "onboarding_completed", input.languageCode, {
      level: input.currentLevel,
      goal: input.goalType,
      dailyMinutes: input.dailyGoalMinutes,
    });

    writeDb(db);
    return (await this.getUserContext(userId))!;
  }

  async updatePreferences(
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
  ): Promise<UserSessionContext> {
    const db = readDb();
    const user = db.users.find((u) => u.id === userId);
    if (!user) throw new Error("USER_NOT_FOUND");

    if (patch.active_language_code) {
      user.active_language_code = patch.active_language_code;
      ensureStatsForLanguage(db, userId, patch.active_language_code);
    }
    if (typeof patch.leaderboard_opt_in === "boolean") {
      user.leaderboard_opt_in = patch.leaderboard_opt_in;
    }
    if (patch.theme) {
      user.theme = patch.theme;
    }

    let prefs = db.preferences.find((p) => p.user_id === userId);
    if (!prefs) {
      prefs = {
        user_id: userId,
        show_pinyin: true,
        show_furigana: true,
        show_romaji: true,
        script_variant: "simplified",
        sound_effects: true,
        auto_play_audio: false,
      };
      db.preferences.push(prefs);
    }

    if (typeof patch.show_pinyin === "boolean")
      prefs.show_pinyin = patch.show_pinyin;
    if (typeof patch.show_furigana === "boolean")
      prefs.show_furigana = patch.show_furigana;
    if (typeof patch.show_romaji === "boolean")
      prefs.show_romaji = patch.show_romaji;
    if (patch.script_variant) prefs.script_variant = patch.script_variant;
    if (typeof patch.sound_effects === "boolean")
      prefs.sound_effects = patch.sound_effects;
    if (typeof patch.auto_play_audio === "boolean")
      prefs.auto_play_audio = patch.auto_play_audio;

    writeDb(db);
    return (await this.getUserContext(userId))!;
  }

  async getJourneyTree(
    userId: string,
    languageCode: LanguageCode,
    includeDrafts = false
  ): Promise<JourneyCourseTree[]> {
    const db = readDb();
    const catalog = getMergedCatalog(db);

    const courses = catalog.courses
      .filter(
        (c) =>
          c.language_code === languageCode &&
          (includeDrafts || c.status === "published")
      )
      .sort((a, b) => a.order_index - b.order_index);

    const exerciseCounts = new Map<string, number>();
    for (const ex of catalog.exercises) {
      exerciseCounts.set(ex.lesson_id, (exerciseCounts.get(ex.lesson_id) ?? 0) + 1);
    }

    const progressMap = new Map<string, UserLessonProgress>();
    for (const p of db.userProgress) {
      if (p.user_id === userId) {
        progressMap.set(p.lesson_id, p);
      }
    }

    return courses.map((course) => {
      const units = catalog.units
        .filter(
          (u) =>
            u.course_id === course.id &&
            (includeDrafts || u.status === "published")
        )
        .sort((a, b) => a.order_index - b.order_index);

      // Starter courses (Kana, N5, HSK1) start unlocked at Lesson 1; higher courses unlock when previous lesson/course done or explicitly unlocked
      const isStarterCourse =
        course.order_index <= 1;
      let previousCompleted = isStarterCourse;

      const unitNodes = units.map((unit) => {
        const lessons = catalog.lessons
          .filter(
            (l) =>
              l.unit_id === unit.id &&
              (includeDrafts || l.status === "published")
          )
          .sort((a, b) => a.order_index - b.order_index);

        const lessonNodes = lessons.map((lesson) => {
          const stored = progressMap.get(lesson.id);
          let status: LessonProgressStatus = stored?.status ?? "locked";
          if (!stored) {
            status = previousCompleted ? "available" : "locked";
          } else if (status === "locked" && previousCompleted) {
            status = "available";
          }

          const isDone = status === "completed" || status === "mastered";
          previousCompleted = isDone;

          return {
            ...lesson,
            exercise_count: exerciseCounts.get(lesson.id) ?? 0,
            grammar_preview: (catalog.lessonGrammarIds.get(lesson.id) ?? [])
              .map((gid) => catalog.grammar.find((g) => g.id === gid))
              .filter((g): g is NonNullable<typeof g> => Boolean(g))
              .slice(0, 3)
              .map((g) => ({
                pattern: g.pattern,
                title_vi: g.title_vi,
                register_tag: g.register_tag ?? null,
              })),
            vocab_preview: (catalog.lessonVocabIds.get(lesson.id) ?? [])
              .map((vid) => catalog.vocabulary.find((v) => v.id === vid))
              .filter((v): v is NonNullable<typeof v> => Boolean(v))
              .slice(0, 4)
              .map((v) => ({
                term: v.term,
                reading: v.reading_primary,
                meaning_vi: v.meaning_vi,
                han_viet: v.han_viet ?? null,
              })),
            progress: {
              lesson_id: lesson.id,
              status,
              best_score: stored?.best_score ?? 0,
              attempts_count: stored?.attempts_count ?? 0,
              completed_at: stored?.completed_at ?? null,
            },
          };
        });

        return {
          ...unit,
          lessons: lessonNodes,
        };
      });

      return {
        ...course,
        units: unitNodes,
      };
    });
  }

  async unlockCourse(userId: string, courseId: string): Promise<string | null> {
    const db = readDb();
    const catalog = getMergedCatalog(db);
    const units = catalog.units
      .filter((u) => u.course_id === courseId && u.status === "published")
      .sort((a, b) => a.order_index - b.order_index);
    const firstUnit = units[0];
    if (!firstUnit) return null;

    const firstLesson = catalog.lessons
      .filter((l) => l.unit_id === firstUnit.id && l.status === "published")
      .sort((a, b) => a.order_index - b.order_index)[0];
    if (!firstLesson) return null;

    const existing = db.userProgress.find(
      (p) => p.user_id === userId && p.lesson_id === firstLesson.id
    );
    if (!existing) {
      db.userProgress.push({
        user_id: userId,
        lesson_id: firstLesson.id,
        status: "available",
        best_score: 0,
        attempts_count: 0,
        completed_at: null,
      });
    } else if (existing.status === "locked") {
      existing.status = "available";
    }

    writeDb(db);
    return firstLesson.id;
  }

  async getDashboardData(
    userId: string,
    languageCode: LanguageCode
  ): Promise<DashboardPayload> {
    const db = readDb();
    const catalog = getMergedCatalog(db);
    const stats = ensureStatsForLanguage(db, userId, languageCode);
    const userLanguage =
      db.userLanguages.find(
        (ul) => ul.user_id === userId && ul.language_code === languageCode
      ) ?? null;

    const tree = await this.getJourneyTree(userId, languageCode);
    let nextLesson: DashboardPayload["nextLesson"] = null;
    for (const course of tree) {
      // Prefer N5/HSK1 or first in-progress/available lesson
      if (course.id === "course-ja-0") continue;
      for (const unit of course.units) {
        for (const lesson of unit.lessons) {
          if (
            lesson.progress.status === "in_progress" ||
            lesson.progress.status === "available"
          ) {
            nextLesson = {
              courseTitle: course.title,
              unitTitle: unit.title,
              lesson,
              status: lesson.progress.status,
            };
            break;
          }
        }
        if (nextLesson) break;
      }
      if (nextLesson) break;
    }

    if (!nextLesson && tree[0]?.units[0]?.lessons[0]) {
      nextLesson = {
        courseTitle: tree[0].title,
        unitTitle: tree[0].units[0].title,
        lesson: tree[0].units[0].lessons[0],
        status: tree[0].units[0].lessons[0].progress.status,
      };
    }

    const nowMs = Date.now();
    const langFlashcards = db.flashcards.filter(
      (f) => f.user_id === userId && f.language_code === languageCode
    );
    const dueFlashcardsCount = langFlashcards.filter(
      (f) => new Date(f.due_at).getTime() <= nowMs
    ).length;

    const langVocab = catalog.vocabulary.filter(
      (v) => v.language_code === languageCode
    );
    const langVocabMap = new Map(langVocab.map((v) => [v.id, v]));

    const userVocabStates = db.userVocabulary.filter(
      (uv) => uv.user_id === userId && langVocabMap.has(uv.vocabulary_id)
    );
    const learnedVocabCount =
      langFlashcards.length +
      userVocabStates.filter((uv) => uv.is_bookmarked).length;

    const langExerciseIds = new Set(
      catalog.exercises
        .filter((e) => {
          const lesson = catalog.lessons.find((l) => l.id === e.lesson_id);
          const unit = lesson
            ? catalog.units.find((u) => u.id === lesson.unit_id)
            : null;
          const course = unit
            ? catalog.courses.find((c) => c.id === unit.course_id)
            : null;
          return course?.language_code === languageCode;
        })
        .map((e) => e.id)
    );

    const tagMistakes = new Map<string, number>();
    for (const attempt of db.exerciseAttempts) {
      if (
        attempt.user_id === userId &&
        !attempt.is_correct &&
        langExerciseIds.has(attempt.exercise_id)
      ) {
        for (const tag of attempt.knowledge_tags) {
          tagMistakes.set(tag, (tagMistakes.get(tag) ?? 0) + 1);
        }
      }
    }

    const weakTags = Array.from(tagMistakes.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 4)
      .map(([tag, mistakes]) => ({ tag, mistakes }));

    const recommendedVocab = userVocabStates
      .filter((uv) => uv.mistake_count > 0 || uv.is_difficult)
      .sort((a, b) => b.mistake_count - a.mistake_count)
      .map((uv) => langVocabMap.get(uv.vocabulary_id))
      .filter((v): v is VocabularyItem => Boolean(v))
      .slice(0, 4);

    const today = todayIsoDate();
    const completedLessonToday = db.lessonAttempts.some(
      (la) =>
        la.user_id === userId &&
        la.completed_at.startsWith(today) &&
        la.accuracy >= 60
    );

    const userRecord = db.users.find((u) => u.id === userId);
    const allTreeLessons = tree.flatMap((c) => c.units.flatMap((u) => u.lessons));
    const lessonCount = allTreeLessons.length;
    const completedLessonsCount = allTreeLessons.filter(
      (l) => l.progress.status === "completed" || l.progress.status === "mastered"
    ).length;

    const cardIds = new Set(langFlashcards.map((f) => f.id));
    const langReviews = db.reviewLogs.filter(
      (r) => r.user_id === userId && cardIds.has(r.flashcard_id)
    );
    const totalReviews = langReviews.length;
    const passedReviews = langReviews.filter((r) => r.rating >= 3).length;
    const retentionRate =
      totalReviews > 0 ? Math.round((passedReviews / totalReviews) * 100) : 0;

    const savedVocabIds = new Set<string>();
    for (const f of langFlashcards) {
      if (f.vocabulary_id) savedVocabIds.add(f.vocabulary_id);
    }
    for (const uv of userVocabStates) {
      if (uv.is_bookmarked || uv.is_difficult) savedVocabIds.add(uv.vocabulary_id);
    }

    const topicGroups = new Map<
      string,
      { label_vi: string; totalWords: number; savedWords: number }
    >();
    for (const v of langVocab) {
      const slug = v.topic_slug ?? "communication_actions";
      const label = v.topic_label_vi ?? "Giao tiếp & Hành động";
      const entry = topicGroups.get(slug) ?? {
        label_vi: label,
        totalWords: 0,
        savedWords: 0,
      };
      entry.totalWords += 1;
      if (savedVocabIds.has(v.id)) entry.savedWords += 1;
      topicGroups.set(slug, entry);
    }
    const topicCoverage = Array.from(topicGroups.entries())
      .map(([slug, val]) => ({ slug, ...val }))
      .sort((a, b) => b.savedWords - a.savedWords || b.totalWords - a.totalWords)
      .slice(0, 6);

    const langLessonIds = new Set(allTreeLessons.map((l) => l.id));
    const langLessonAttempts = db.lessonAttempts.filter(
      (la) => la.user_id === userId && langLessonIds.has(la.lesson_id)
    );
    const avgAccuracy =
      langLessonAttempts.length > 0
        ? Math.round(
            langLessonAttempts.reduce((sum, a) => sum + a.accuracy, 0) /
              langLessonAttempts.length
          )
        : 0;

    const weeklyTotalMinutes = stats.weekly_minutes.reduce(
      (sum, m) => sum + (Number(m) || 0),
      0
    );
    const dailyGoal = userLanguage?.daily_goal_minutes ?? 10;

    const lessonScore =
      lessonCount > 0 ? Math.round((completedLessonsCount / lessonCount) * 100) : 0;
    const vocabScore =
      totalReviews > 0
        ? Math.round(retentionRate * 0.65 + Math.min(100, learnedVocabCount * 4) * 0.35)
        : Math.min(100, learnedVocabCount * 5);

    return {
      languageCode,
      userLanguage,
      stats,
      learnedVocabCount,
      dueFlashcardsCount,
      weakTags,
      recommendedVocab,
      nextLesson,
      dailyChallenge: {
        id: `daily-${today}`,
        title: "Hoàn thành 1 bài học với độ chính xác ≥ 80%",
        description:
          "Giữ nhịp học mỗi ngày và củng cố kiến thức bằng bài tập thực hành.",
        completed: completedLessonToday,
        xpReward: 25,
      },
      telemetry: {
        plan: userRecord?.plan ?? "free",
        skillBalance: [
          {
            key: "lessons",
            label: "Bài học",
            score: lessonScore,
            detail: `${completedLessonsCount}/${lessonCount} bài hoàn thành`,
          },
          {
            key: "vocabulary",
            label: "Từ vựng",
            score: vocabScore,
            detail: `${learnedVocabCount} từ · ${retentionRate}% nhớ`,
          },
          {
            key: "story",
            label: "Story",
            score: 0,
            detail: "Chưa mở chương nào",
          },
          {
            key: "practice",
            label: "Phản xạ",
            score: avgAccuracy,
            detail: `${avgAccuracy}% chính xác`,
          },
          {
            key: "nuance",
            label: "Ngữ khí",
            score: 28,
            detail: "Ngữ khí 30% · Văn hóa 25%",
          },
        ],
        memoryDistribution: {
          newCount: langFlashcards.filter((f) => f.state === 0).length,
          learningCount: langFlashcards.filter((f) => f.state === 1).length,
          reviewCount: langFlashcards.filter((f) => f.state === 2).length,
          relearningCount: langFlashcards.filter((f) => f.state === 3).length,
          totalCards: langFlashcards.length,
          totalReviews,
          retentionRate,
        },
        topicCoverage,
        catalogTotals: {
          vocabCount: langVocab.length,
          grammarCount: catalog.grammar.filter(
            (g) => g.language_code === languageCode
          ).length,
          kanjiCount: languageCode === "ja" ? catalog.kanji.length : 0,
          lessonCount,
          completedLessonsCount,
          storyCount: 0,
          completedStoriesCount: 0,
          topicCount: topicGroups.size,
        },
        activitySummary: {
          weeklyTotalMinutes,
          weeklyGoalMinutes: dailyGoal * 7,
          avgAccuracy,
          gamesPlayed: 0,
          examsCompleted: 0,
        },
      },
    };
  }

  async getLessonDetail(
    userId: string,
    lessonId: string,
    includeDrafts = false
  ): Promise<LessonDetailPayload | null> {
    const db = readDb();
    const catalog = getMergedCatalog(db);

    const lesson = catalog.lessons.find((l) => l.id === lessonId);
    if (!lesson) return null;
    if (!includeDrafts && lesson.status !== "published") return null;

    const unit = catalog.units.find((u) => u.id === lesson.unit_id);
    if (!unit) return null;
    const course = catalog.courses.find((c) => c.id === unit.course_id);
    if (!course) return null;

    const exercises = catalog.exercises
      .filter((e) => e.lesson_id === lesson.id)
      .sort((a, b) => a.order_index - b.order_index);

    const vocabIdSet = new Set<string>(
      catalog.lessonVocabIds.get(lesson.id) ?? []
    );
    for (const ex of exercises) {
      if (ex.vocabulary_id) vocabIdSet.add(ex.vocabulary_id);
    }

    const vocabulary = catalog.vocabulary.filter((v) => vocabIdSet.has(v.id));

    const linkedGrammarIds = new Set(
      catalog.lessonGrammarIds.get(lesson.id) ?? []
    );
    const grammar = catalog.grammar.filter(
      (g) =>
        linkedGrammarIds.has(g.id) ||
        (linkedGrammarIds.size === 0 && g.language_code === course.language_code)
    ).slice(0, 5);

    const stored = db.userProgress.find(
      (p) => p.user_id === userId && p.lesson_id === lesson.id
    );

    recordEvent(db, userId, "lesson_started", course.language_code, {
      lessonId: lesson.id,
    });
    writeDb(db);

    return {
      course,
      unit,
      lesson,
      exercises,
      vocabulary,
      grammar,
      progress: {
        lesson_id: lesson.id,
        status: stored?.status ?? "available",
        best_score: stored?.best_score ?? 0,
        attempts_count: stored?.attempts_count ?? 0,
        completed_at: stored?.completed_at ?? null,
      },
    };
  }

  async submitLesson(
    userId: string,
    lessonId: string,
    answers: Array<{ exerciseId: string; answer: unknown }>,
    durationSeconds: number
  ) {
    const db = readDb();
    const catalog = getMergedCatalog(db);

    const lesson = catalog.lessons.find((l) => l.id === lessonId);
    if (!lesson) throw new Error("LESSON_NOT_FOUND");
    const unit = catalog.units.find((u) => u.id === lesson.unit_id);
    const course = unit
      ? catalog.courses.find((c) => c.id === unit.course_id)
      : null;
    if (!course) throw new Error("COURSE_NOT_FOUND");

    const exercises = catalog.exercises
      .filter((e) => e.lesson_id === lessonId)
      .sort((a, b) => a.order_index - b.order_index);

    const summary = gradeLessonSubmission(exercises, answers, lesson.xp_reward);
    const now = new Date().toISOString();
    const attemptId = `la-${crypto.randomUUID()}`;

    db.lessonAttempts.push({
      id: attemptId,
      user_id: userId,
      lesson_id: lessonId,
      score: summary.score,
      accuracy: summary.accuracy,
      xp_earned: summary.xpEarned,
      duration_seconds: durationSeconds,
      completed_at: now,
    });

    for (const r of summary.results) {
      db.exerciseAttempts.push({
        id: `ea-${crypto.randomUUID()}`,
        lesson_attempt_id: attemptId,
        user_id: userId,
        exercise_id: r.exerciseId,
        is_correct: r.isCorrect,
        knowledge_tags: r.knowledgeTags,
        created_at: now,
      });

      recordEvent(
        db,
        userId,
        r.isCorrect ? "exercise_answered" : "exercise_failed",
        course.language_code,
        { exerciseId: r.exerciseId, isCorrect: r.isCorrect }
      );
    }

    // Auto-add mistaken vocabulary to FSRS flashcards
    for (const vocabId of summary.mistakeVocabularyIds) {
      const vocab = catalog.vocabulary.find((v) => v.id === vocabId);
      if (!vocab) continue;

      let uv = db.userVocabulary.find(
        (item) => item.user_id === userId && item.vocabulary_id === vocabId
      );
      if (!uv) {
        uv = {
          user_id: userId,
          vocabulary_id: vocabId,
          is_bookmarked: false,
          is_difficult: true,
          mistake_count: 1,
          notes: null,
        };
        db.userVocabulary.push(uv);
      } else {
        uv.mistake_count += 1;
        uv.is_difficult = true;
      }

      const existingCard = db.flashcards.find(
        (fc) => fc.user_id === userId && fc.vocabulary_id === vocabId
      );
      if (!existingCard) {
        db.flashcards.push({
          id: `fc-${crypto.randomUUID()}`,
          user_id: userId,
          vocabulary_id: vocabId,
          language_code: vocab.language_code,
          deck_type: "mistakes",
          deck_name: "Từ hay sai",
          front_text: vocab.term,
          front_reading: vocab.reading_primary,
          back_meaning: vocab.meaning_vi,
          example_text: vocab.example_native ?? null,
          is_difficult: true,
          source: "lesson_mistake",
          state: 0,
          stability: 0,
          difficulty: 0,
          elapsed_days: 0,
          scheduled_days: 0,
          reps: 0,
          lapses: 0,
          due_at: now,
          last_review_at: null,
        });
      }
    }

    let progress = db.userProgress.find(
      (p) => p.user_id === userId && p.lesson_id === lessonId
    );
    const rankOrder: Record<LessonProgressStatus, number> = {
      locked: 0,
      available: 1,
      in_progress: 2,
      completed: 3,
      mastered: 4,
    };

    if (!progress) {
      progress = {
        user_id: userId,
        lesson_id: lessonId,
        status: summary.newProgressStatus,
        best_score: summary.score,
        attempts_count: 1,
        completed_at:
          summary.newProgressStatus === "completed" ||
          summary.newProgressStatus === "mastered"
            ? now
            : null,
      };
      db.userProgress.push(progress);
    } else {
      progress.attempts_count += 1;
      progress.best_score = Math.max(progress.best_score, summary.score);
      if (rankOrder[summary.newProgressStatus] >= rankOrder[progress.status]) {
        progress.status = summary.newProgressStatus;
      }
      if (
        (summary.newProgressStatus === "completed" ||
          summary.newProgressStatus === "mastered") &&
        !progress.completed_at
      ) {
        progress.completed_at = now;
      }
    }

    // Unlock next lesson in course when passed
    let unlockedLessonId: string | null = null;
    if (
      summary.newProgressStatus === "completed" ||
      summary.newProgressStatus === "mastered"
    ) {
      const courseUnits = catalog.units
        .filter((u) => u.course_id === course.id && u.status === "published")
        .sort((a, b) => a.order_index - b.order_index);
      const orderedLessons = courseUnits.flatMap((u) =>
        catalog.lessons
          .filter((l) => l.unit_id === u.id && l.status === "published")
          .sort((a, b) => a.order_index - b.order_index)
      );
      const idx = orderedLessons.findIndex((l) => l.id === lessonId);
      if (idx >= 0 && idx + 1 < orderedLessons.length) {
        const nextLesson = orderedLessons[idx + 1];
        const nextProgress = db.userProgress.find(
          (p) => p.user_id === userId && p.lesson_id === nextLesson.id
        );
        if (!nextProgress) {
          db.userProgress.push({
            user_id: userId,
            lesson_id: nextLesson.id,
            status: "available",
            best_score: 0,
            attempts_count: 0,
            completed_at: null,
          });
          unlockedLessonId = nextLesson.id;
        } else if (nextProgress.status === "locked") {
          nextProgress.status = "available";
          unlockedLessonId = nextLesson.id;
        }
      }
    }

    const stats = ensureStatsForLanguage(db, userId, course.language_code);
    stats.total_xp += summary.xpEarned;
    stats.level = computeLevelFromXp(stats.total_xp).level;

    const today = todayIsoDate();
    if (stats.last_study_date !== today) {
      const yesterday = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
      stats.current_streak =
        stats.last_study_date === yesterday ? stats.current_streak + 1 : 1;
      stats.longest_streak = Math.max(stats.longest_streak, stats.current_streak);
      stats.last_study_date = today;
      stats.today_minutes = 0;
      recordEvent(db, userId, "streak_updated", course.language_code, {
        streak: stats.current_streak,
      });
    }

    const minutesAdded = Math.max(1, Math.round(durationSeconds / 60));
    stats.today_minutes += minutesAdded;
    const dayIdx = (new Date().getDay() + 6) % 7;
    stats.weekly_minutes[dayIdx] = (stats.weekly_minutes[dayIdx] ?? 0) + minutesAdded;

    recordEvent(db, userId, "lesson_completed", course.language_code, {
      lessonId,
      accuracy: summary.accuracy,
      xpEarned: summary.xpEarned,
    });

    writeDb(db);
    return {
      summary,
      updatedStats: stats,
      unlockedLessonId,
    };
  }

  async getVocabularyPage(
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
  ) {
    const db = readDb();
    const catalog = getMergedCatalog(db);
    const q = filters.query?.trim().toLowerCase() ?? "";
    const page = Math.max(1, filters.page ?? 1);
    const limit = Math.min(100, Math.max(1, filters.limit ?? 24));

    const userStateMap = new Map<string, UserVocabularyState>();
    for (const uv of db.userVocabulary) {
      if (uv.user_id === userId) {
        userStateMap.set(uv.vocabulary_id, uv);
      }
    }

    const langVocab = catalog.vocabulary.filter(
      (v) => v.language_code === filters.languageCode
    );

    const availableLevels = Array.from(new Set(langVocab.map((v) => v.level_tag)));
    const topicCountMap = new Map<string, { slug: string; label_vi: string; count: number }>();
    for (const v of langVocab) {
      const slug = v.topic_slug || "communication_actions";
      const label = v.topic_label_vi || "Giao tiếp & Hành động";
      const prev = topicCountMap.get(slug);
      if (prev) prev.count += 1;
      else topicCountMap.set(slug, { slug, label_vi: label, count: 1 });
    }
    const availableTopics = Array.from(topicCountMap.values()).sort(
      (a, b) => b.count - a.count
    );

    const filtered = langVocab
      .filter((v) =>
        filters.levelTag && filters.levelTag !== "all"
          ? v.level_tag === filters.levelTag
          : true
      )
      .filter((v) =>
        filters.topicSlug && filters.topicSlug !== "all"
          ? (v.topic_slug || "communication_actions") === filters.topicSlug
          : true
      )
      .filter((v) => {
        if (!q) return true;
        return (
          v.term.toLowerCase().includes(q) ||
          v.reading_primary.toLowerCase().includes(q) ||
          (v.reading_secondary?.toLowerCase().includes(q) ?? false) ||
          (v.han_viet?.toLowerCase().includes(q) ?? false) ||
          v.meaning_vi.toLowerCase().includes(q)
        );
      })
      .filter((v) =>
        filters.bookmarkedOnly ? Boolean(userStateMap.get(v.id)?.is_bookmarked) : true
      );

    const total = filtered.length;
    const totalPages = Math.max(1, Math.ceil(total / limit));
    const slice = filtered.slice((page - 1) * limit, page * limit).map((v) => {
      const uv = userStateMap.get(v.id) ?? null;
      return {
        ...v,
        userState: uv
          ? {
              vocabulary_id: uv.vocabulary_id,
              is_bookmarked: uv.is_bookmarked,
              is_difficult: uv.is_difficult,
              mistake_count: uv.mistake_count,
              notes: uv.notes,
            }
          : null,
      };
    });

    return {
      items: slice,
      total,
      page,
      totalPages,
      availableLevels,
      availableTopics,
    };
  }

  async getVocabularyList(
    userId: string,
    filters: {
      languageCode: LanguageCode;
      query?: string;
      levelTag?: string;
      bookmarkedOnly?: boolean;
      page?: number;
      limit?: number;
    }
  ) {
    const res = await this.getVocabularyPage(userId, {
      ...filters,
      limit: filters.limit ?? 30,
    });
    return res.items;
  }

  async getGrammarAndKanji(filters: {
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
  }> {
    const catalog = getStaticCatalog();
    const q = filters.query?.trim().toLowerCase() ?? "";
    const page = Math.max(1, filters.page ?? 1);
    const limit = Math.min(60, Math.max(1, filters.limit ?? 24));

    const filteredGrammar = catalog.grammar
      .filter((g) => g.language_code === filters.languageCode)
      .filter((g) =>
        filters.levelTag && filters.levelTag !== "all"
          ? g.level_tag === filters.levelTag
          : true
      )
      .filter((g) => {
        if (!q) return true;
        return (
          g.pattern.toLowerCase().includes(q) ||
          g.title_vi.toLowerCase().includes(q) ||
          (g.reading?.toLowerCase().includes(q) ?? false) ||
          (g.romaji?.toLowerCase().includes(q) ?? false)
        );
      });

    const filteredKanji =
      filters.languageCode === "ja"
        ? catalog.kanji
            .filter((k) =>
              filters.levelTag && filters.levelTag !== "all"
                ? k.level_tag === filters.levelTag
                : true
            )
            .filter((k) => {
              if (!q) return true;
              return (
                k.glyph.includes(q) ||
                k.han_viet.toLowerCase().includes(q) ||
                k.onyomi.toLowerCase().includes(q) ||
                k.kunyomi.toLowerCase().includes(q)
              );
            })
        : [];

    return {
      grammar: filteredGrammar.slice((page - 1) * limit, page * limit),
      grammarTotal: filteredGrammar.length,
      kanji: filteredKanji.slice((page - 1) * limit, page * limit),
      kanjiTotal: filteredKanji.length,
    };
  }

  async toggleVocabularyState(
    userId: string,
    vocabularyId: string,
    action: "bookmark" | "difficult" | "add_flashcard"
  ) {
    const db = readDb();
    const catalog = getMergedCatalog(db);
    const vocab = catalog.vocabulary.find((v) => v.id === vocabularyId);
    if (!vocab) throw new Error("VOCAB_NOT_FOUND");

    let uv = db.userVocabulary.find(
      (item) => item.user_id === userId && item.vocabulary_id === vocabularyId
    );
    if (!uv) {
      uv = {
        user_id: userId,
        vocabulary_id: vocabularyId,
        is_bookmarked: false,
        is_difficult: false,
        mistake_count: 0,
        notes: null,
      };
      db.userVocabulary.push(uv);
    }

    let createdFlashcard: Flashcard | undefined;

    if (action === "bookmark") {
      uv.is_bookmarked = !uv.is_bookmarked;
    } else if (action === "difficult") {
      uv.is_difficult = !uv.is_difficult;
    } else if (action === "add_flashcard") {
      uv.is_bookmarked = true;
      const exists = db.flashcards.find(
        (fc) => fc.user_id === userId && fc.vocabulary_id === vocabularyId
      );
      if (!exists) {
        createdFlashcard = {
          id: `fc-${crypto.randomUUID()}`,
          user_id: userId,
          vocabulary_id: vocabularyId,
          language_code: vocab.language_code,
          deck_type: "personal",
          deck_name: "Từ vựng đã lưu",
          front_text: vocab.term,
          front_reading: vocab.reading_primary,
          back_meaning: vocab.meaning_vi,
          example_text: vocab.example_native ?? null,
          is_difficult: uv.is_difficult,
          source: "vocabulary",
          state: 0,
          stability: 0,
          difficulty: 0,
          elapsed_days: 0,
          scheduled_days: 0,
          reps: 0,
          lapses: 0,
          due_at: new Date().toISOString(),
          last_review_at: null,
        };
        db.flashcards.push(createdFlashcard);
      } else {
        createdFlashcard = exists;
      }
    }

    writeDb(db);
    return {
      userState: {
        vocabulary_id: uv.vocabulary_id,
        is_bookmarked: uv.is_bookmarked,
        is_difficult: uv.is_difficult,
        mistake_count: uv.mistake_count,
        notes: uv.notes,
      },
      createdFlashcard,
    };
  }

  async getFlashcards(
    userId: string,
    filters: {
      languageCode: LanguageCode;
      dueOnly?: boolean;
      deckType?: string;
      query?: string;
    }
  ): Promise<FlashcardListPayload> {
    const db = readDb();
    const nowMs = Date.now();
    const q = filters.query?.trim().toLowerCase() ?? "";

    const allUserLangCards = db.flashcards.filter(
      (f) => f.user_id === userId && f.language_code === filters.languageCode
    );

    const filtered = allUserLangCards
      .filter((f) =>
        filters.dueOnly ? new Date(f.due_at).getTime() <= nowMs : true
      )
      .filter((f) =>
        filters.deckType && filters.deckType !== "all"
          ? f.deck_type === filters.deckType
          : true
      )
      .filter((f) => {
        if (!q) return true;
        return (
          f.front_text.toLowerCase().includes(q) ||
          (f.front_reading?.toLowerCase().includes(q) ?? false) ||
          f.back_meaning.toLowerCase().includes(q)
        );
      })
      .sort(
        (a, b) => new Date(a.due_at).getTime() - new Date(b.due_at).getTime()
      );

    const cardIds = new Set(allUserLangCards.map((c) => c.id));
    const logs = db.reviewLogs.filter(
      (l) => l.user_id === userId && cardIds.has(l.flashcard_id)
    );
    const successfulReviews = logs.filter((l) => l.rating >= 3).length;
    const retentionRate =
      logs.length > 0 ? Math.round((successfulReviews / logs.length) * 100) : 100;

    return {
      cards: filtered,
      stats: {
        total: allUserLangCards.length,
        dueNow: allUserLangCards.filter(
          (f) => new Date(f.due_at).getTime() <= nowMs
        ).length,
        mastered: allUserLangCards.filter(
          (f) => f.state === 2 && f.scheduled_days >= 7
        ).length,
        totalReviews: logs.length,
        retentionRate,
      },
    };
  }

  async createFlashcard(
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
  ): Promise<Flashcard> {
    const db = readDb();
    const card: Flashcard = {
      id: `fc-${crypto.randomUUID()}`,
      user_id: userId,
      vocabulary_id: input.vocabulary_id ?? null,
      language_code: input.language_code,
      deck_type: input.deck_type,
      deck_name: input.deck_name,
      front_text: input.front_text,
      front_reading: input.front_reading ?? null,
      back_meaning: input.back_meaning,
      example_text: input.example_text ?? null,
      is_difficult: false,
      source: "manual",
      state: 0,
      stability: 0,
      difficulty: 0,
      elapsed_days: 0,
      scheduled_days: 0,
      reps: 0,
      lapses: 0,
      due_at: new Date().toISOString(),
      last_review_at: null,
    };
    db.flashcards.push(card);
    writeDb(db);
    return card;
  }

  async importFlashcards(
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
  ): Promise<Flashcard[]> {
    const db = readDb();
    const now = new Date().toISOString();
    const created: Flashcard[] = input.items.map((item) => ({
      id: `fc-${crypto.randomUUID()}`,
      user_id: userId,
      vocabulary_id: null,
      language_code: input.language_code,
      deck_type: "personal",
      deck_name: input.deck_name,
      front_text: item.front_text,
      front_reading: item.front_reading ?? null,
      back_meaning: item.back_meaning,
      example_text: item.example_text ?? null,
      is_difficult: false,
      source: "import",
      state: 0,
      stability: 0,
      difficulty: 0,
      elapsed_days: 0,
      scheduled_days: 0,
      reps: 0,
      lapses: 0,
      due_at: now,
      last_review_at: null,
    }));

    db.flashcards.push(...created);
    writeDb(db);
    return created;
  }

  async toggleFlashcardDifficult(userId: string, cardId: string) {
    const db = readDb();
    const card = db.flashcards.find(
      (f) => f.id === cardId && f.user_id === userId
    );
    if (!card) return null;
    card.is_difficult = !card.is_difficult;
    writeDb(db);
    return card;
  }

  async reviewFlashcard(
    userId: string,
    cardId: string,
    rating: FsrsRating
  ): Promise<{ card: Flashcard; log: ReviewLog } | null> {
    const db = readDb();
    const card = db.flashcards.find(
      (f) => f.id === cardId && f.user_id === userId
    );
    if (!card) return null;

    const scheduled = scheduleFlashcardReview(card, rating);
    Object.assign(card, scheduled.updatedFields);

    const log: ReviewLog = {
      id: `rl-${crypto.randomUUID()}`,
      flashcard_id: card.id,
      user_id: userId,
      rating: scheduled.log.rating,
      state: scheduled.log.state,
      scheduled_days: scheduled.log.scheduled_days,
      elapsed_days: scheduled.log.elapsed_days,
      reviewed_at: scheduled.log.reviewed_at,
    };
    db.reviewLogs.push(log);

    const stats = ensureStatsForLanguage(db, userId, card.language_code);
    stats.total_xp += rating >= 3 ? 5 : 2;
    stats.level = computeLevelFromXp(stats.total_xp).level;

    recordEvent(db, userId, "flashcard_reviewed", card.language_code, {
      cardId: card.id,
      rating,
      scheduledDays: log.scheduled_days,
    });

    writeDb(db);
    return { card, log };
  }

  async getPublicCatalog() {
    const db = readDb();
    const catalog = getMergedCatalog(db);
    const publishedCourses = catalog.courses
      .filter((c) => c.status === "published")
      .sort((a, b) => a.order_index - b.order_index);

    const lessonCounts: Record<string, number> = {};
    for (const c of publishedCourses) {
      const unitIds = new Set(
        catalog.units.filter((u) => u.course_id === c.id).map((u) => u.id)
      );
      lessonCounts[c.id] = catalog.lessons.filter(
        (l) => unitIds.has(l.unit_id) && l.status === "published"
      ).length;
    }

    const vocabCounts: Record<string, number> = {
      ja: catalog.vocabulary.filter((v) => v.language_code === "ja").length,
      zh: catalog.vocabulary.filter((v) => v.language_code === "zh").length,
    };

    return { courses: publishedCourses, lessonCounts, vocabCounts };
  }

  async listAdminCourses() {
    const db = readDb();
    const catalog = getMergedCatalog(db);
    return catalog.courses
      .slice()
      .sort((a, b) => a.order_index - b.order_index)
      .map((course) => ({
        ...course,
        units: catalog.units
          .filter((u) => u.course_id === course.id)
          .sort((a, b) => a.order_index - b.order_index)
          .map((unit) => ({
            ...unit,
            lessons: catalog.lessons
              .filter((l) => l.unit_id === unit.id)
              .sort((a, b) => a.order_index - b.order_index),
          })),
      }));
  }

  async createCourse(input: Omit<Course, "id">): Promise<Course> {
    const db = readDb();
    const course: Course = { id: `course-${crypto.randomUUID()}`, ...input };
    db.customCourses.push(course);
    writeDb(db);
    return course;
  }

  async updateCourse(id: string, patch: Partial<Course>): Promise<Course | null> {
    const db = readDb();
    const custom = db.customCourses.find((c) => c.id === id);
    if (custom) {
      Object.assign(custom, patch);
      writeDb(db);
      return custom;
    }
    const base = getStaticCatalog().courses.find((c) => c.id === id);
    if (!base) return null;
    db.courseOverrides[id] = { ...(db.courseOverrides[id] ?? {}), ...patch };
    writeDb(db);
    return { ...base, ...db.courseOverrides[id] };
  }

  async deleteCourse(id: string): Promise<boolean> {
    const db = readDb();
    const customIdx = db.customCourses.findIndex((c) => c.id === id);
    if (customIdx >= 0) {
      db.customCourses.splice(customIdx, 1);
      writeDb(db);
      return true;
    }
    const base = getStaticCatalog().courses.find((c) => c.id === id);
    if (!base) return false;
    if (!db.deletedCourseIds.includes(id)) {
      db.deletedCourseIds.push(id);
      writeDb(db);
    }
    return true;
  }

  async createUnit(input: Omit<Unit, "id">): Promise<Unit> {
    const db = readDb();
    const unit: Unit = { id: `unit-${crypto.randomUUID()}`, ...input };
    db.customUnits.push(unit);
    writeDb(db);
    return unit;
  }

  async updateUnit(id: string, patch: Partial<Unit>): Promise<Unit | null> {
    const db = readDb();
    const custom = db.customUnits.find((u) => u.id === id);
    if (custom) {
      Object.assign(custom, patch);
      writeDb(db);
      return custom;
    }
    const base = getStaticCatalog().units.find((u) => u.id === id);
    if (!base) return null;
    db.unitOverrides[id] = { ...(db.unitOverrides[id] ?? {}), ...patch };
    writeDb(db);
    return { ...base, ...db.unitOverrides[id] };
  }

  async createLesson(input: Omit<Lesson, "id">): Promise<Lesson> {
    const db = readDb();
    const lesson: Lesson = { id: `lesson-${crypto.randomUUID()}`, ...input };
    db.customLessons.push(lesson);
    writeDb(db);
    return lesson;
  }

  async updateLesson(id: string, patch: Partial<Lesson>): Promise<Lesson | null> {
    const db = readDb();
    const custom = db.customLessons.find((l) => l.id === id);
    if (custom) {
      Object.assign(custom, patch);
      writeDb(db);
      return custom;
    }
    const base = getStaticCatalog().lessons.find((l) => l.id === id);
    if (!base) return null;
    db.lessonOverrides[id] = { ...(db.lessonOverrides[id] ?? {}), ...patch };
    writeDb(db);
    return { ...base, ...db.lessonOverrides[id] };
  }

  async createVocabulary(input: Omit<VocabularyItem, "id">): Promise<VocabularyItem> {
    const db = readDb();
    const item: VocabularyItem = { id: `vocab-${crypto.randomUUID()}`, ...input };
    db.customVocabulary.push(item);
    writeDb(db);
    return item;
  }

  async importVocabularyBatch(
    items: Array<Omit<VocabularyItem, "id">>
  ): Promise<VocabularyItem[]> {
    const db = readDb();
    const created = items.map((item) => ({
      id: `vocab-${crypto.randomUUID()}`,
      ...item,
    }));
    db.customVocabulary.push(...created);
    writeDb(db);
    return created;
  }

  async listExercisesByLesson(lessonId: string): Promise<Exercise[]> {
    const db = readDb();
    const catalog = getMergedCatalog(db);
    return catalog.exercises
      .filter((e) => e.lesson_id === lessonId)
      .sort((a, b) => a.order_index - b.order_index);
  }

  async createExercise(input: Omit<Exercise, "id">): Promise<Exercise> {
    const db = readDb();
    const ex: Exercise = { id: `ex-${crypto.randomUUID()}`, ...input };
    db.customExercises.push(ex);
    writeDb(db);
    return ex;
  }

  async getAdminAnalytics(): Promise<AdminAnalyticsPayload> {
    const db = readDb();
    const catalog = getMergedCatalog(db);
    const avgAccuracy =
      db.lessonAttempts.length > 0
        ? Math.round(
            db.lessonAttempts.reduce((acc, a) => acc + a.accuracy, 0) /
              db.lessonAttempts.length
          )
        : 0;

    return {
      totalUsers: db.users.length,
      totalCourses: catalog.courses.length,
      totalLessons: catalog.lessons.length,
      totalVocabulary: catalog.vocabulary.length,
      totalExercises: catalog.exercises.length,
      totalLessonAttempts: db.lessonAttempts.length,
      averageAccuracy: avgAccuracy,
      recentEvents: db.analyticsEvents.slice(0, 15),
    };
  }
}
