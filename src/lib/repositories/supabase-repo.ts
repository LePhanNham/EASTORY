import { scheduleFlashcardReview } from "@/engines/fsrs/scheduler";
import { gradeLessonSubmission } from "@/engines/lesson/grader";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { computeLevelFromXp, todayIsoDate } from "@/lib/utils";
import type {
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
  LessonProgressStatus,
  ProficiencyLevel,
  ReviewLog,
  Unit,
  UserLanguage,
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

async function getClientOrThrow() {
  const client = await createSupabaseServerClient();
  if (!client) throw new Error("SUPABASE_NOT_CONFIGURED");
  return client;
}

export class SupabaseRepository implements EastoryRepository {
  async registerUser(input: {
    email: string;
    password: string;
    displayName: string;
  }): Promise<UserProfile> {
    const supabase = await getClientOrThrow();
    const { data, error } = await supabase.auth.signUp({
      email: input.email,
      password: input.password,
      options: { data: { display_name: input.displayName } },
    });
    if (error || !data.user) {
      throw new Error(error?.message ?? "REGISTER_FAILED");
    }

    const profile: UserProfile = {
      id: data.user.id,
      email: input.email.toLowerCase(),
      display_name: input.displayName,
      role: "learner",
      active_language_code: "ja",
      leaderboard_opt_in: true,
      theme: "light",
      plan: "free",
      created_at: new Date().toISOString(),
    };

    await supabase.from("profiles").upsert({
      id: profile.id,
      email: profile.email,
      display_name: profile.display_name,
      role: profile.role,
      active_language_code: profile.active_language_code,
    });
    await supabase.from("learning_preferences").upsert({ user_id: profile.id });
    return profile;
  }

  async authenticateUser(input: {
    email: string;
    password: string;
  }): Promise<UserProfile | null> {
    const supabase = await getClientOrThrow();
    const { data, error } = await supabase.auth.signInWithPassword({
      email: input.email,
      password: input.password,
    });
    if (error || !data.user) return null;
    const ctx = await this.getUserContext(data.user.id);
    return ctx?.profile ?? null;
  }

  async getUserContext(userId: string): Promise<UserSessionContext | null> {
    const supabase = await getClientOrThrow();
    const { data: profile } = await supabase
      .from("profiles")
      .select("*")
      .eq("id", userId)
      .single();
    if (!profile) return null;

    const [{ data: userLanguages }, { data: prefs }, { data: statsRows }] =
      await Promise.all([
        supabase.from("user_languages").select("*").eq("user_id", userId),
        supabase
          .from("learning_preferences")
          .select("*")
          .eq("user_id", userId)
          .maybeSingle(),
        supabase.from("user_statistics").select("*").eq("user_id", userId),
      ]);

    const emptyStats = (lang: LanguageCode): UserStatistics => ({
      user_id: userId,
      language_code: lang,
      total_xp: 0,
      level: 1,
      current_streak: 0,
      longest_streak: 0,
      last_study_date: null,
      weekly_minutes: [0, 0, 0, 0, 0, 0, 0],
      today_minutes: 0,
    });

    const jaRow = statsRows?.find((s) => s.language_code === "ja");
    const zhRow = statsRows?.find((s) => s.language_code === "zh");

    return {
      profile: {
        ...(profile as UserProfile),
        plan: "free",
      },
      userLanguages: (userLanguages as UserLanguage[]) ?? [],
      preferences: (prefs as LearningPreferences) ?? {
        user_id: userId,
        show_pinyin: true,
        show_furigana: true,
        show_romaji: true,
        script_variant: "simplified",
        sound_effects: true,
        auto_play_audio: false,
      },
      statistics: {
        ja: jaRow ? { ...(jaRow as UserStatistics), today_minutes: 0 } : emptyStats("ja"),
        zh: zhRow ? { ...(zhRow as UserStatistics), today_minutes: 0 } : emptyStats("zh"),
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
    const supabase = await getClientOrThrow();
    await supabase
      .from("profiles")
      .update({ active_language_code: input.languageCode })
      .eq("id", userId);

    await supabase.from("user_languages").upsert(
      {
        user_id: userId,
        language_code: input.languageCode,
        current_level: input.currentLevel,
        goal_type: input.goalType,
        daily_goal_minutes: input.dailyGoalMinutes,
        placement_score: input.placementScore ?? null,
        onboarding_completed: true,
      },
      { onConflict: "user_id,language_code" }
    );

    await supabase.from("user_statistics").upsert(
      { user_id: userId, language_code: input.languageCode },
      { onConflict: "user_id,language_code" }
    );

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
    const supabase = await getClientOrThrow();
    const profilePatch: Record<string, unknown> = {};
    if (patch.active_language_code)
      profilePatch.active_language_code = patch.active_language_code;
    if (typeof patch.leaderboard_opt_in === "boolean")
      profilePatch.leaderboard_opt_in = patch.leaderboard_opt_in;
    if (patch.theme) profilePatch.theme = patch.theme;

    if (Object.keys(profilePatch).length > 0) {
      await supabase.from("profiles").update(profilePatch).eq("id", userId);
    }

    const prefPatch: Record<string, unknown> = {};
    for (const key of [
      "show_pinyin",
      "show_furigana",
      "show_romaji",
      "script_variant",
      "sound_effects",
      "auto_play_audio",
    ] as const) {
      if (patch[key] !== undefined) prefPatch[key] = patch[key];
    }
    if (Object.keys(prefPatch).length > 0) {
      await supabase
        .from("learning_preferences")
        .upsert({ user_id: userId, ...prefPatch });
    }

    return (await this.getUserContext(userId))!;
  }

  async getJourneyTree(
    userId: string,
    languageCode: LanguageCode,
    includeDrafts = false
  ): Promise<JourneyCourseTree[]> {
    const supabase = await getClientOrThrow();
    let courseQuery = supabase
      .from("courses")
      .select("*")
      .eq("language_code", languageCode)
      .order("order_index");
    if (!includeDrafts) courseQuery = courseQuery.eq("status", "published");
    const { data: courses } = await courseQuery;
    if (!courses?.length) return [];

    const courseIds = courses.map((c) => c.id);
    const { data: units } = await supabase
      .from("units")
      .select("*")
      .in("course_id", courseIds)
      .order("order_index");

    const unitIds = (units ?? []).map((u) => u.id);
    const { data: lessons } = unitIds.length
      ? await supabase
          .from("lessons")
          .select("*")
          .in("unit_id", unitIds)
          .order("order_index")
      : { data: [] };

    const { data: progressRows } = await supabase
      .from("user_progress")
      .select("*")
      .eq("user_id", userId);

    return (courses as Course[]).map((course) => {
      let prevDone = true;
      const courseUnits = (units as Unit[] | null ?? [])
        .filter((u) => u.course_id === course.id)
        .map((unit) => {
          const unitLessons = (lessons as Lesson[] | null ?? [])
            .filter((l) => l.unit_id === unit.id)
            .map((lesson) => {
              const p = progressRows?.find((row) => row.lesson_id === lesson.id);
              let status: LessonProgressStatus =
                (p?.status as LessonProgressStatus) ?? (prevDone ? "available" : "locked");
              if (status === "locked" && prevDone) status = "available";
              prevDone = status === "completed" || status === "mastered";

              return {
                ...lesson,
                exercise_count: 0,
                progress: {
                  lesson_id: lesson.id,
                  status,
                  best_score: p?.best_score ?? 0,
                  attempts_count: p?.attempts_count ?? 0,
                  completed_at: p?.completed_at ?? null,
                },
              };
            });
          return { ...unit, lessons: unitLessons };
        });
      return { ...course, units: courseUnits };
    });
  }

  async getDashboardData(
    userId: string,
    languageCode: LanguageCode
  ): Promise<DashboardPayload> {
    const ctx = await this.getUserContext(userId);
    const tree = await this.getJourneyTree(userId, languageCode);
    const flashcards = await this.getFlashcards(userId, { languageCode, dueOnly: true });
    const stats = ctx?.statistics[languageCode] ?? {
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

    const firstUnit = tree[0]?.units[0];
    const firstLesson = firstUnit?.lessons[0];

    const allTreeLessons = tree.flatMap((c) => c.units.flatMap((u) => u.lessons));
    const lessonCount = allTreeLessons.length;
    const completedLessonsCount = allTreeLessons.filter(
      (l) => l.progress.status === "completed" || l.progress.status === "mastered"
    ).length;
    const userLang =
      ctx?.userLanguages.find((u) => u.language_code === languageCode) ?? null;
    const dailyGoal = userLang?.daily_goal_minutes ?? 10;
    const weeklyTotalMinutes = stats.weekly_minutes.reduce(
      (sum, m) => sum + (Number(m) || 0),
      0
    );

    return {
      languageCode,
      userLanguage: userLang,
      stats,
      learnedVocabCount: flashcards.stats.total,
      dueFlashcardsCount: flashcards.stats.dueNow,
      weakTags: [],
      recommendedVocab: [],
      nextLesson: firstLesson
        ? {
            courseTitle: tree[0].title,
            unitTitle: firstUnit.title,
            lesson: firstLesson,
            status: firstLesson.progress.status,
          }
        : null,
      dailyChallenge: {
        id: `daily-${todayIsoDate()}`,
        title: "Hoàn thành 1 bài học hôm nay",
        description: "Giữ nhịp học mỗi ngày trên Eastory.",
        completed: false,
        xpReward: 25,
      },
      telemetry: {
        plan: ctx?.profile.plan ?? "free",
        skillBalance: [
          {
            key: "lessons",
            label: "Bài học",
            score:
              lessonCount > 0
                ? Math.round((completedLessonsCount / lessonCount) * 100)
                : 0,
            detail: `${completedLessonsCount}/${lessonCount} bài hoàn thành`,
          },
          {
            key: "vocabulary",
            label: "Từ vựng",
            score: Math.min(100, flashcards.stats.total * 4),
            detail: `${flashcards.stats.total} từ · ${flashcards.stats.retentionRate}% nhớ`,
          },
          { key: "story", label: "Story", score: 0, detail: "0 chương" },
          { key: "practice", label: "Phản xạ", score: 0, detail: "0% chính xác" },
          { key: "nuance", label: "Ngữ khí", score: 25, detail: "Đang cập nhật" },
        ],
        memoryDistribution: {
          newCount: flashcards.cards.filter((c) => c.state === 0).length,
          learningCount: flashcards.cards.filter((c) => c.state === 1).length,
          reviewCount: flashcards.cards.filter((c) => c.state === 2).length,
          relearningCount: flashcards.cards.filter((c) => c.state === 3).length,
          totalCards: flashcards.stats.total,
          totalReviews: flashcards.stats.totalReviews,
          retentionRate: flashcards.stats.retentionRate,
        },
        topicCoverage: [],
        catalogTotals: {
          vocabCount: 0,
          grammarCount: 0,
          kanjiCount: 0,
          lessonCount,
          completedLessonsCount,
          storyCount: 0,
          completedStoriesCount: 0,
          topicCount: 10,
        },
        activitySummary: {
          weeklyTotalMinutes,
          weeklyGoalMinutes: dailyGoal * 7,
          avgAccuracy: 0,
          gamesPlayed: 0,
          examsCompleted: 0,
        },
      },
    };
  }

  async getLessonDetail(
    userId: string,
    lessonId: string
  ): Promise<LessonDetailPayload | null> {
    const supabase = await getClientOrThrow();
    const { data: lesson } = await supabase
      .from("lessons")
      .select("*")
      .eq("id", lessonId)
      .single();
    if (!lesson) return null;

    const { data: unit } = await supabase
      .from("units")
      .select("*")
      .eq("id", lesson.unit_id)
      .single();
    if (!unit) return null;

    const { data: course } = await supabase
      .from("courses")
      .select("*")
      .eq("id", unit.course_id)
      .single();
    if (!course) return null;

    const { data: exercisesRows } = await supabase
      .from("exercises")
      .select("*, exercise_options(*)")
      .eq("lesson_id", lessonId)
      .order("order_index");

    const exercises: Exercise[] = (exercisesRows ?? []).map((row) => ({
      ...row,
      options: row.exercise_options ?? [],
    }));

    const { data: progress } = await supabase
      .from("user_progress")
      .select("*")
      .eq("user_id", userId)
      .eq("lesson_id", lessonId)
      .maybeSingle();

    return {
      course: course as Course,
      unit: unit as Unit,
      lesson: lesson as Lesson,
      exercises,
      vocabulary: [],
      grammar: [],
      progress: {
        lesson_id: lessonId,
        status: (progress?.status as LessonProgressStatus) ?? "available",
        best_score: progress?.best_score ?? 0,
        attempts_count: progress?.attempts_count ?? 0,
        completed_at: progress?.completed_at ?? null,
      },
    };
  }

  async submitLesson(
    userId: string,
    lessonId: string,
    answers: Array<{ exerciseId: string; answer: unknown }>,
    durationSeconds: number
  ) {
    const detail = await this.getLessonDetail(userId, lessonId);
    if (!detail) throw new Error("LESSON_NOT_FOUND");
    const supabase = await getClientOrThrow();

    const summary = gradeLessonSubmission(
      detail.exercises,
      answers,
      detail.lesson.xp_reward
    );

    await supabase.from("user_progress").upsert(
      {
        user_id: userId,
        lesson_id: lessonId,
        status: summary.newProgressStatus,
        best_score: Math.max(detail.progress.best_score, summary.score),
        attempts_count: detail.progress.attempts_count + 1,
        completed_at: new Date().toISOString(),
      },
      { onConflict: "user_id,lesson_id" }
    );

    const ctx = await this.getUserContext(userId);
    const prevStats = ctx!.statistics[detail.course.language_code];
    const totalXp = prevStats.total_xp + summary.xpEarned;
    const updatedStats: UserStatistics = {
      ...prevStats,
      total_xp: totalXp,
      level: computeLevelFromXp(totalXp).level,
      today_minutes:
        prevStats.today_minutes + Math.max(1, Math.round(durationSeconds / 60)),
    };

    await supabase
      .from("user_statistics")
      .upsert(
        {
          user_id: userId,
          language_code: detail.course.language_code,
          total_xp: updatedStats.total_xp,
          level: updatedStats.level,
        },
        { onConflict: "user_id,language_code" }
      );

    return { summary, updatedStats, unlockedLessonId: null };
  }

  async getVocabularyList(
    userId: string,
    filters: { languageCode: LanguageCode; query?: string; levelTag?: string }
  ) {
    const supabase = await getClientOrThrow();
    let q = supabase
      .from("vocabulary")
      .select("*")
      .eq("language_code", filters.languageCode);
    if (filters.levelTag) q = q.eq("level_tag", filters.levelTag);
    const { data: vocab } = await q;
    const { data: states } = await supabase
      .from("user_vocabulary")
      .select("*")
      .eq("user_id", userId);

    const termQuery = filters.query?.toLowerCase().trim() ?? "";
    return ((vocab as VocabularyItem[]) ?? [])
      .filter((v) =>
        termQuery
          ? v.term.toLowerCase().includes(termQuery) ||
            v.reading_primary.toLowerCase().includes(termQuery) ||
            v.meaning_vi.toLowerCase().includes(termQuery)
          : true
      )
      .map((v) => ({
        ...v,
        userState:
          ((states as UserVocabularyState[] | null) ?? []).find(
            (s) => s.vocabulary_id === v.id
          ) ?? null,
      }));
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
    const items = await this.getVocabularyList(userId, filters);
    const page = Math.max(1, filters.page ?? 1);
    const limit = Math.min(100, Math.max(1, filters.limit ?? 24));
    const filtered = items
      .filter((i) => (filters.bookmarkedOnly ? i.userState?.is_bookmarked : true))
      .filter((i) =>
        filters.topicSlug && filters.topicSlug !== "all"
          ? i.topic_slug === filters.topicSlug
          : true
      );
    return {
      items: filtered.slice((page - 1) * limit, page * limit),
      total: filtered.length,
      page,
      totalPages: Math.max(1, Math.ceil(filtered.length / limit)),
      availableLevels: Array.from(new Set(items.map((i) => i.level_tag))),
      availableTopics: [],
    };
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
    const supabase = await getClientOrThrow();
    let gq = supabase
      .from("grammar_points")
      .select("*")
      .eq("language_code", filters.languageCode);
    if (filters.levelTag && filters.levelTag !== "all") {
      gq = gq.eq("level_tag", filters.levelTag);
    }
    const { data: gRows } = await gq;
    const grammarAll = (gRows as GrammarPoint[]) ?? [];
    const page = Math.max(1, filters.page ?? 1);
    const limit = Math.min(60, Math.max(1, filters.limit ?? 24));
    return {
      grammar: grammarAll.slice((page - 1) * limit, page * limit),
      grammarTotal: grammarAll.length,
      kanji: [],
      kanjiTotal: 0,
    };
  }

  async unlockCourse(userId: string, courseId: string): Promise<string | null> {
    const supabase = await getClientOrThrow();
    const { data: units } = await supabase
      .from("units")
      .select("*")
      .eq("course_id", courseId)
      .order("order_index")
      .limit(1);
    const firstUnit = units?.[0];
    if (!firstUnit) return null;
    const { data: lessons } = await supabase
      .from("lessons")
      .select("*")
      .eq("unit_id", firstUnit.id)
      .order("order_index")
      .limit(1);
    const firstLesson = lessons?.[0];
    if (!firstLesson) return null;
    await supabase.from("user_progress").upsert(
      { user_id: userId, lesson_id: firstLesson.id, status: "available" },
      { onConflict: "user_id,lesson_id" }
    );
    return firstLesson.id;
  }

  async toggleVocabularyState(
    userId: string,
    vocabularyId: string,
    action: "bookmark" | "difficult" | "add_flashcard"
  ) {
    const supabase = await getClientOrThrow();
    const { data: existing } = await supabase
      .from("user_vocabulary")
      .select("*")
      .eq("user_id", userId)
      .eq("vocabulary_id", vocabularyId)
      .maybeSingle();

    const nextState: UserVocabularyState = {
      vocabulary_id: vocabularyId,
      is_bookmarked:
        action === "bookmark"
          ? !existing?.is_bookmarked
          : action === "add_flashcard"
            ? true
            : Boolean(existing?.is_bookmarked),
      is_difficult:
        action === "difficult"
          ? !existing?.is_difficult
          : Boolean(existing?.is_difficult),
      mistake_count: existing?.mistake_count ?? 0,
    };

    await supabase
      .from("user_vocabulary")
      .upsert({ user_id: userId, ...nextState }, { onConflict: "user_id,vocabulary_id" });

    return { userState: nextState };
  }

  async getFlashcards(
    userId: string,
    filters: { languageCode: LanguageCode; dueOnly?: boolean }
  ): Promise<FlashcardListPayload> {
    const supabase = await getClientOrThrow();
    const { data } = await supabase
      .from("flashcards")
      .select("*")
      .eq("user_id", userId)
      .eq("language_code", filters.languageCode)
      .order("due_at");

    const all = (data as Flashcard[]) ?? [];
    const nowMs = Date.now();
    const dueCards = all.filter((c) => new Date(c.due_at).getTime() <= nowMs);

    return {
      cards: filters.dueOnly ? dueCards : all,
      stats: {
        total: all.length,
        dueNow: dueCards.length,
        mastered: all.filter((c) => c.state === 2 && c.scheduled_days >= 7).length,
        totalReviews: 0,
        retentionRate: 100,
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
    const supabase = await getClientOrThrow();
    const { data, error } = await supabase
      .from("flashcards")
      .insert({
        user_id: userId,
        language_code: input.language_code,
        front_text: input.front_text,
        front_reading: input.front_reading ?? null,
        back_meaning: input.back_meaning,
        example_text: input.example_text ?? null,
        vocabulary_id: input.vocabulary_id ?? null,
      })
      .select()
      .single();
    if (error || !data) throw new Error(error?.message ?? "CREATE_CARD_FAILED");
    return data as Flashcard;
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
    const supabase = await getClientOrThrow();
    const rows = input.items.map((item) => ({
      user_id: userId,
      language_code: input.language_code,
      front_text: item.front_text,
      front_reading: item.front_reading ?? null,
      back_meaning: item.back_meaning,
      example_text: item.example_text ?? null,
      source: "import",
    }));
    const { data } = await supabase.from("flashcards").insert(rows).select();
    return (data as Flashcard[]) ?? [];
  }

  async toggleFlashcardDifficult(userId: string, cardId: string) {
    const supabase = await getClientOrThrow();
    const { data: card } = await supabase
      .from("flashcards")
      .select("*")
      .eq("id", cardId)
      .eq("user_id", userId)
      .single();
    if (!card) return null;
    const { data: updated } = await supabase
      .from("flashcards")
      .update({ is_difficult: !card.is_difficult })
      .eq("id", cardId)
      .select()
      .single();
    return (updated as Flashcard) ?? null;
  }

  async reviewFlashcard(
    userId: string,
    cardId: string,
    rating: FsrsRating
  ): Promise<{ card: Flashcard; log: ReviewLog } | null> {
    const supabase = await getClientOrThrow();
    const { data: card } = await supabase
      .from("flashcards")
      .select("*")
      .eq("id", cardId)
      .eq("user_id", userId)
      .single();
    if (!card) return null;

    const scheduled = scheduleFlashcardReview(card as Flashcard, rating);
    const { data: updated } = await supabase
      .from("flashcards")
      .update(scheduled.updatedFields)
      .eq("id", cardId)
      .select()
      .single();

    const { data: logRow } = await supabase
      .from("review_logs")
      .insert({
        flashcard_id: cardId,
        user_id: userId,
        ...scheduled.log,
      })
      .select()
      .single();

    return {
      card: updated as Flashcard,
      log: logRow as ReviewLog,
    };
  }

  async getPublicCatalog() {
    const supabase = await getClientOrThrow();
    const { data: courses } = await supabase
      .from("courses")
      .select("*")
      .eq("status", "published")
      .order("order_index");
    return {
      courses: (courses as Course[]) ?? [],
      lessonCounts: {},
      vocabCounts: { ja: 0, zh: 0 },
    };
  }

  async listAdminCourses() {
    const supabase = await getClientOrThrow();
    const { data: courses } = await supabase.from("courses").select("*").order("order_index");
    const { data: units } = await supabase.from("units").select("*").order("order_index");
    const { data: lessons } = await supabase.from("lessons").select("*").order("order_index");

    return ((courses as Course[]) ?? []).map((c) => ({
      ...c,
      units: ((units as Unit[]) ?? [])
        .filter((u) => u.course_id === c.id)
        .map((u) => ({
          ...u,
          lessons: ((lessons as Lesson[]) ?? []).filter((l) => l.unit_id === u.id),
        })),
    }));
  }

  async createCourse(input: Omit<Course, "id">) {
    const supabase = await getClientOrThrow();
    const { data, error } = await supabase.from("courses").insert(input).select().single();
    if (error || !data) throw new Error(error?.message ?? "CREATE_COURSE_FAILED");
    return data as Course;
  }

  async updateCourse(id: string, patch: Partial<Course>) {
    const supabase = await getClientOrThrow();
    const { data } = await supabase.from("courses").update(patch).eq("id", id).select().single();
    return (data as Course) ?? null;
  }

  async deleteCourse(id: string) {
    const supabase = await getClientOrThrow();
    const { error } = await supabase.from("courses").delete().eq("id", id);
    return !error;
  }

  async createUnit(input: Omit<Unit, "id">) {
    const supabase = await getClientOrThrow();
    const { data, error } = await supabase.from("units").insert(input).select().single();
    if (error || !data) throw new Error(error?.message ?? "CREATE_UNIT_FAILED");
    return data as Unit;
  }

  async updateUnit(id: string, patch: Partial<Unit>) {
    const supabase = await getClientOrThrow();
    const { data } = await supabase.from("units").update(patch).eq("id", id).select().single();
    return (data as Unit) ?? null;
  }

  async createLesson(input: Omit<Lesson, "id">) {
    const supabase = await getClientOrThrow();
    const { data, error } = await supabase.from("lessons").insert(input).select().single();
    if (error || !data) throw new Error(error?.message ?? "CREATE_LESSON_FAILED");
    return data as Lesson;
  }

  async updateLesson(id: string, patch: Partial<Lesson>) {
    const supabase = await getClientOrThrow();
    const { data } = await supabase.from("lessons").update(patch).eq("id", id).select().single();
    return (data as Lesson) ?? null;
  }

  async createVocabulary(input: Omit<VocabularyItem, "id">) {
    const supabase = await getClientOrThrow();
    const { data, error } = await supabase.from("vocabulary").insert(input).select().single();
    if (error || !data) throw new Error(error?.message ?? "CREATE_VOCAB_FAILED");
    return data as VocabularyItem;
  }

  async importVocabularyBatch(items: Array<Omit<VocabularyItem, "id">>) {
    const supabase = await getClientOrThrow();
    const { data, error } = await supabase.from("vocabulary").insert(items).select();
    if (error) throw new Error(error.message);
    return (data as VocabularyItem[]) ?? [];
  }

  async listExercisesByLesson(lessonId: string) {
    const supabase = await getClientOrThrow();
    const { data } = await supabase
      .from("exercises")
      .select("*, exercise_options(*)")
      .eq("lesson_id", lessonId)
      .order("order_index");
    return (data ?? []).map((row) => ({
      ...row,
      options: row.exercise_options ?? [],
    })) as Exercise[];
  }

  async createExercise(input: Omit<Exercise, "id">) {
    const supabase = await getClientOrThrow();
    const { options, ...exerciseRow } = input;
    const { data, error } = await supabase
      .from("exercises")
      .insert(exerciseRow)
      .select()
      .single();
    if (error || !data) throw new Error(error?.message ?? "CREATE_EXERCISE_FAILED");
    if (options.length > 0) {
      await supabase.from("exercise_options").insert(
        options.map((opt, idx) => ({
          exercise_id: data.id,
          label: opt.label,
          value: opt.value,
          reading: opt.reading ?? null,
          match_pair_key: opt.match_pair_key ?? null,
          is_correct: opt.is_correct,
          order_index: idx,
        }))
      );
    }
    return { ...(data as Exercise), options };
  }

  async getAdminAnalytics(): Promise<AdminAnalyticsPayload> {
    const supabase = await getClientOrThrow();
    const [users, courses, lessons, vocab, exercises, attempts] = await Promise.all([
      supabase.from("profiles").select("*", { count: "exact", head: true }),
      supabase.from("courses").select("*", { count: "exact", head: true }),
      supabase.from("lessons").select("*", { count: "exact", head: true }),
      supabase.from("vocabulary").select("*", { count: "exact", head: true }),
      supabase.from("exercises").select("*", { count: "exact", head: true }),
      supabase.from("lesson_attempts").select("*", { count: "exact", head: true }),
    ]);

    return {
      totalUsers: users.count ?? 0,
      totalCourses: courses.count ?? 0,
      totalLessons: lessons.count ?? 0,
      totalVocabulary: vocab.count ?? 0,
      totalExercises: exercises.count ?? 0,
      totalLessonAttempts: attempts.count ?? 0,
      averageAccuracy: 0,
      recentEvents: [],
    };
  }
}
