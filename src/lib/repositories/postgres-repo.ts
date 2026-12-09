import crypto from "node:crypto";
import type { PoolClient } from "pg";
import { scheduleFlashcardReview } from "@/engines/fsrs/scheduler";
import { gradeLessonSubmission } from "@/engines/lesson/grader";
import { hashPassword, verifyPassword } from "@/lib/auth/session";
import { getPgPool } from "@/lib/db/pool";
import { computeLevelFromXp, todayIsoDate } from "@/lib/utils";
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
  Lesson,
  LessonProgressStatus,
  ProficiencyLevel,
  ReviewLog,
  Unit,
  UserLessonProgress,
  UserProfile,
  UserStatistics,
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

function mapProfileRow(row: Record<string, unknown>): UserProfile {
  return {
    id: String(row.id),
    email: String(row.email),
    display_name: String(row.display_name),
    role: row.role as UserProfile["role"],
    active_language_code: row.active_language_code as LanguageCode,
    leaderboard_opt_in: Boolean(row.leaderboard_opt_in),
    theme: (row.theme as "light" | "dark") ?? "light",
    plan: (row.plan as UserProfile["plan"]) ?? "free",
    created_at: new Date(String(row.created_at)).toISOString(),
  };
}

function mapStatsRow(row: Record<string, unknown>): UserStatistics {
  return {
    user_id: String(row.user_id),
    language_code: row.language_code as LanguageCode,
    total_xp: Number(row.total_xp ?? 0),
    level: Number(row.level ?? 1),
    current_streak: Number(row.current_streak ?? 0),
    longest_streak: Number(row.longest_streak ?? 0),
    last_study_date: row.last_study_date ? String(row.last_study_date) : null,
    weekly_minutes: Array.isArray(row.weekly_minutes)
      ? (row.weekly_minutes as number[])
      : [0, 0, 0, 0, 0, 0, 0],
    today_minutes: Number(row.today_minutes ?? 0),
  };
}

function mapFlashcardRow(row: Record<string, unknown>): Flashcard {
  return {
    id: String(row.id),
    user_id: String(row.user_id),
    vocabulary_id: row.vocabulary_id ? String(row.vocabulary_id) : null,
    language_code: row.language_code as LanguageCode,
    deck_type: row.deck_type as Flashcard["deck_type"],
    deck_name: String(row.deck_name),
    front_text: String(row.front_text),
    front_reading: row.front_reading ? String(row.front_reading) : null,
    back_meaning: String(row.back_meaning),
    example_text: row.example_text ? String(row.example_text) : null,
    is_difficult: Boolean(row.is_difficult),
    source: row.source as Flashcard["source"],
    state: Number(row.state ?? 0) as 0 | 1 | 2 | 3,
    stability: Number(row.stability ?? 0),
    difficulty: Number(row.difficulty ?? 0),
    elapsed_days: Number(row.elapsed_days ?? 0),
    scheduled_days: Number(row.scheduled_days ?? 0),
    reps: Number(row.reps ?? 0),
    lapses: Number(row.lapses ?? 0),
    due_at: new Date(String(row.due_at)).toISOString(),
    last_review_at: row.last_review_at
      ? new Date(String(row.last_review_at)).toISOString()
      : null,
  };
}

function mapExerciseRow(row: Record<string, unknown>): Exercise {
  return {
    id: String(row.id),
    lesson_id: String(row.lesson_id),
    exercise_type: row.exercise_type as Exercise["exercise_type"],
    prompt: String(row.prompt),
    prompt_native: row.prompt_native ? String(row.prompt_native) : null,
    prompt_reading: row.prompt_reading ? String(row.prompt_reading) : null,
    options: (row.options as Exercise["options"]) ?? [],
    correct_answer: (row.correct_answer as Exercise["correct_answer"]) ?? {},
    accepted_answers: (row.accepted_answers as string[]) ?? [],
    explanation: String(row.explanation ?? ""),
    hint: row.hint ? String(row.hint) : null,
    difficulty: Number(row.difficulty ?? 1),
    audio_text: row.audio_text ? String(row.audio_text) : null,
    knowledge_tags: (row.knowledge_tags as string[]) ?? [],
    vocabulary_id: row.vocabulary_id ? String(row.vocabulary_id) : null,
    challenge_tag: row.challenge_tag ? String(row.challenge_tag) : null,
    xp_reward: Number(row.xp_reward ?? 10),
    order_index: Number(row.order_index ?? 0),
  };
}

async function ensureStatsRow(
  client: PoolClient,
  userId: string,
  languageCode: LanguageCode
): Promise<UserStatistics> {
  await client.query(
    `insert into user_statistics (user_id, language_code)
     values ($1, $2) on conflict (user_id, language_code) do nothing`,
    [userId, languageCode]
  );
  const { rows } = await client.query(
    `select * from user_statistics where user_id = $1 and language_code = $2`,
    [userId, languageCode]
  );
  return mapStatsRow(rows[0]);
}

async function recordPgEvent(
  client: PoolClient,
  userId: string | null,
  eventName: string,
  languageCode?: LanguageCode | null,
  properties: Record<string, unknown> = {}
) {
  await client.query(
    `insert into analytics_events (id, user_id, language_code, event_name, properties)
     values ($1, $2, $3, $4, $5)`,
    [
      crypto.randomUUID(),
      userId,
      languageCode ?? null,
      eventName,
      JSON.stringify(properties),
    ]
  );
}

export class PostgresRepository implements EastoryRepository {
  async registerUser(input: {
    email: string;
    password: string;
    displayName: string;
  }): Promise<UserProfile> {
    const pool = getPgPool();
    const client = await pool.connect();
    const emailNorm = input.email.trim().toLowerCase();

    try {
      await client.query("BEGIN");
      const existing = await client.query(
        `select id from profiles where lower(email) = $1`,
        [emailNorm]
      );
      if (existing.rows.length > 0) {
        throw new Error("EMAIL_EXISTS");
      }

      const id = `user-${crypto.randomUUID()}`;
      const { rows } = await client.query(
        `insert into profiles (id, email, password_hash, display_name, role, active_language_code, plan)
         values ($1, $2, $3, $4, 'learner', 'ja', 'free')
         returning *`,
        [id, emailNorm, hashPassword(input.password), input.displayName.trim()]
      );

      await client.query(
        `insert into learning_preferences (user_id) values ($1)`,
        [id]
      );
      await ensureStatsRow(client, id, "ja");
      await ensureStatsRow(client, id, "zh");
      await client.query("COMMIT");
      return mapProfileRow(rows[0]);
    } catch (err) {
      await client.query("ROLLBACK");
      throw err;
    } finally {
      client.release();
    }
  }

  async authenticateUser(input: {
    email: string;
    password: string;
  }): Promise<UserProfile | null> {
    const pool = getPgPool();
    const { rows } = await pool.query(
      `select * from profiles where lower(email) = $1`,
      [input.email.trim().toLowerCase()]
    );
    if (rows.length === 0) return null;
    const row = rows[0];
    if (!verifyPassword(input.password, String(row.password_hash))) {
      return null;
    }
    return mapProfileRow(row);
  }

  async getUserContext(userId: string): Promise<UserSessionContext | null> {
    const pool = getPgPool();
    const client = await pool.connect();
    try {
      const { rows: profileRows } = await client.query(
        `select * from profiles where id = $1`,
        [userId]
      );
      if (profileRows.length === 0) return null;

      const [{ rows: ulRows }, { rows: prefRows }] = await Promise.all([
        client.query(`select * from user_languages where user_id = $1`, [
          userId,
        ]),
        client.query(`select * from learning_preferences where user_id = $1`, [
          userId,
        ]),
      ]);

      const jaStats = await ensureStatsRow(client, userId, "ja");
      const zhStats = await ensureStatsRow(client, userId, "zh");

      return {
        profile: mapProfileRow(profileRows[0]),
        userLanguages: ulRows.map((r) => ({
          id: String(r.id),
          user_id: String(r.user_id),
          language_code: r.language_code as LanguageCode,
          current_level: r.current_level as ProficiencyLevel,
          goal_type: r.goal_type as GoalType,
          daily_goal_minutes: Number(r.daily_goal_minutes) as DailyGoalMinutes,
          placement_score:
            r.placement_score === null ? null : Number(r.placement_score),
          onboarding_completed: Boolean(r.onboarding_completed),
          started_at: new Date(String(r.started_at)).toISOString(),
        })),
        preferences: prefRows[0]
          ? {
              user_id: userId,
              show_pinyin: Boolean(prefRows[0].show_pinyin),
              show_furigana: Boolean(prefRows[0].show_furigana),
              show_romaji: Boolean(prefRows[0].show_romaji),
              script_variant: prefRows[0].script_variant as
                | "simplified"
                | "traditional",
              sound_effects: Boolean(prefRows[0].sound_effects),
              auto_play_audio: Boolean(prefRows[0].auto_play_audio),
            }
          : {
              user_id: userId,
              show_pinyin: true,
              show_furigana: true,
              show_romaji: true,
              script_variant: "simplified",
              sound_effects: true,
              auto_play_audio: false,
            },
        statistics: { ja: jaStats, zh: zhStats },
      };
    } finally {
      client.release();
    }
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
    const pool = getPgPool();
    const client = await pool.connect();
    try {
      await client.query("BEGIN");
      await client.query(
        `update profiles set active_language_code = $1 where id = $2`,
        [input.languageCode, userId]
      );
      await client.query(
        `insert into user_languages (id, user_id, language_code, current_level, goal_type, daily_goal_minutes, placement_score, onboarding_completed)
         values ($1, $2, $3, $4, $5, $6, $7, true)
         on conflict (user_id, language_code) do update set
           current_level = excluded.current_level,
           goal_type = excluded.goal_type,
           daily_goal_minutes = excluded.daily_goal_minutes,
           placement_score = excluded.placement_score,
           onboarding_completed = true`,
        [
          `ul-${crypto.randomUUID()}`,
          userId,
          input.languageCode,
          input.currentLevel,
          input.goalType,
          input.dailyGoalMinutes,
          input.placementScore ?? null,
        ]
      );
      await ensureStatsRow(client, userId, input.languageCode);
      await recordPgEvent(
        client,
        userId,
        "onboarding_completed",
        input.languageCode,
        {
          level: input.currentLevel,
          goal: input.goalType,
          dailyMinutes: input.dailyGoalMinutes,
        }
      );
      await client.query("COMMIT");
      return (await this.getUserContext(userId))!;
    } catch (err) {
      await client.query("ROLLBACK");
      throw err;
    } finally {
      client.release();
    }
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
    const pool = getPgPool();
    const client = await pool.connect();
    try {
      await client.query("BEGIN");
      if (
        patch.active_language_code !== undefined ||
        patch.leaderboard_opt_in !== undefined ||
        patch.theme !== undefined
      ) {
        await client.query(
          `update profiles set
             active_language_code = coalesce($1, active_language_code),
             leaderboard_opt_in = coalesce($2, leaderboard_opt_in),
             theme = coalesce($3, theme)
           where id = $4`,
          [
            patch.active_language_code ?? null,
            patch.leaderboard_opt_in ?? null,
            patch.theme ?? null,
            userId,
          ]
        );
      }

      if (patch.active_language_code) {
        await ensureStatsRow(client, userId, patch.active_language_code);
      }

      await client.query(
        `insert into learning_preferences (user_id) values ($1) on conflict do nothing`,
        [userId]
      );
      await client.query(
        `update learning_preferences set
           show_pinyin = coalesce($1, show_pinyin),
           show_furigana = coalesce($2, show_furigana),
           show_romaji = coalesce($3, show_romaji),
           script_variant = coalesce($4, script_variant),
           sound_effects = coalesce($5, sound_effects),
           auto_play_audio = coalesce($6, auto_play_audio)
         where user_id = $7`,
        [
          patch.show_pinyin ?? null,
          patch.show_furigana ?? null,
          patch.show_romaji ?? null,
          patch.script_variant ?? null,
          patch.sound_effects ?? null,
          patch.auto_play_audio ?? null,
          userId,
        ]
      );
      await client.query("COMMIT");
      return (await this.getUserContext(userId))!;
    } catch (err) {
      await client.query("ROLLBACK");
      throw err;
    } finally {
      client.release();
    }
  }

  async getJourneyTree(
    userId: string,
    languageCode: LanguageCode,
    includeDrafts = false
  ): Promise<JourneyCourseTree[]> {
    const pool = getPgPool();
    const statusFilter = includeDrafts ? "" : `and status = 'published'`;

    const [
      { rows: courses },
      { rows: units },
      { rows: lessons },
      { rows: exCounts },
      { rows: progressRows },
      { rows: grammarPreviewRows },
      { rows: vocabPreviewRows },
    ] = await Promise.all([
      pool.query(
        `select * from courses where language_code = $1 ${statusFilter} order by order_index`,
        [languageCode]
      ),
      pool.query(
        `select * from units where 1=1 ${statusFilter} order by order_index`
      ),
      pool.query(
        `select * from lessons where 1=1 ${statusFilter} order by order_index`
      ),
      pool.query(
        `select lesson_id, count(*)::int as cnt from exercises group by lesson_id`
      ),
      pool.query(`select * from user_progress where user_id = $1`, [userId]),
      pool.query(
        `select lg.lesson_id, g.pattern, g.title_vi, g.register_tag
         from lesson_grammar lg
         join grammar_points g on g.id = lg.grammar_id
         where g.language_code = $1
         order by lg.lesson_id, lg.order_index`,
        [languageCode]
      ),
      pool.query(
        `select lv.lesson_id, v.term, v.reading_primary, v.meaning_vi, v.han_viet
         from lesson_vocabulary lv
         join vocabulary v on v.id = lv.vocabulary_id
         where v.language_code = $1
         order by lv.lesson_id, lv.order_index`,
        [languageCode]
      ),
    ]);

    const exMap = new Map<string, number>();
    for (const r of exCounts) exMap.set(String(r.lesson_id), Number(r.cnt));

    const gramPrevMap = new Map<
      string,
      Array<{ pattern: string; title_vi: string; register_tag?: string | null }>
    >();
    for (const r of grammarPreviewRows) {
      const lid = String(r.lesson_id);
      const list = gramPrevMap.get(lid) ?? [];
      if (list.length < 3) {
        list.push({
          pattern: String(r.pattern),
          title_vi: String(r.title_vi),
          register_tag: r.register_tag ? String(r.register_tag) : null,
        });
        gramPrevMap.set(lid, list);
      }
    }

    const vocabPrevMap = new Map<
      string,
      Array<{ term: string; reading: string; meaning_vi: string; han_viet?: string | null }>
    >();
    for (const r of vocabPreviewRows) {
      const lid = String(r.lesson_id);
      const list = vocabPrevMap.get(lid) ?? [];
      if (list.length < 4) {
        list.push({
          term: String(r.term),
          reading: String(r.reading_primary ?? ""),
          meaning_vi: String(r.meaning_vi),
          han_viet: r.han_viet ? String(r.han_viet) : null,
        });
        vocabPrevMap.set(lid, list);
      }
    }

    const progressMap = new Map<string, UserLessonProgress>();
    for (const r of progressRows) {
      progressMap.set(String(r.lesson_id), {
        lesson_id: String(r.lesson_id),
        status: r.status as LessonProgressStatus,
        best_score: Number(r.best_score ?? 0),
        attempts_count: Number(r.attempts_count ?? 0),
        completed_at: r.completed_at
          ? new Date(String(r.completed_at)).toISOString()
          : null,
      });
    }

    return (courses as Course[]).map((course) => {
      let previousCompleted = course.order_index <= 1;

      const courseUnits = (units as Unit[])
        .filter((u) => u.course_id === course.id)
        .map((unit) => {
          const unitLessons = (lessons as Lesson[])
            .filter((l) => l.unit_id === unit.id)
            .map((lesson) => {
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
                exercise_count: exMap.get(lesson.id) ?? 0,
                grammar_preview: gramPrevMap.get(lesson.id) ?? [],
                vocab_preview: vocabPrevMap.get(lesson.id) ?? [],
                progress: {
                  lesson_id: lesson.id,
                  status,
                  best_score: stored?.best_score ?? 0,
                  attempts_count: stored?.attempts_count ?? 0,
                  completed_at: stored?.completed_at ?? null,
                },
              };
            });
          return { ...unit, lessons: unitLessons };
        });

      return { ...course, units: courseUnits };
    });
  }

  async unlockCourse(userId: string, courseId: string): Promise<string | null> {
    const pool = getPgPool();
    const { rows } = await pool.query(
      `select l.id
       from lessons l
       join units u on u.id = l.unit_id
       where u.course_id = $1 and u.status = 'published' and l.status = 'published'
       order by u.order_index, l.order_index
       limit 1`,
      [courseId]
    );
    if (rows.length === 0) return null;
    const lessonId = String(rows[0].id);

    await pool.query(
      `insert into user_progress (user_id, lesson_id, status)
       values ($1, $2, 'available')
       on conflict (user_id, lesson_id) do update set
         status = case when user_progress.status = 'locked' then 'available' else user_progress.status end`,
      [userId, lessonId]
    );
    return lessonId;
  }

  async getDashboardData(
    userId: string,
    languageCode: LanguageCode
  ): Promise<DashboardPayload> {
    const pool = getPgPool();
    const ctx = await this.getUserContext(userId);
    const stats = ctx!.statistics[languageCode];
    const userLanguage =
      ctx!.userLanguages.find((ul) => ul.language_code === languageCode) ?? null;

    const tree = await this.getJourneyTree(userId, languageCode);
    let nextLesson: DashboardPayload["nextLesson"] = null;
    for (const course of tree) {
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

    const [
      { rows: fcStats },
      { rows: uvCounts },
      { rows: recVocabRows },
      { rows: attemptRows },
      { rows: todayAttempt },
      { rows: reviewStatRows },
      { rows: topicCovRows },
      { rows: catalogCountRows },
      { rows: storyStatRows },
      { rows: practiceStatRows },
      { rows: rpgRows },
    ] = await Promise.all([
      pool.query(
        `select
           count(*)::int as total,
           count(*) filter (where due_at <= now())::int as due_now,
           count(*) filter (where state = 0)::int as state_new,
           count(*) filter (where state = 1)::int as state_learning,
           count(*) filter (where state = 2)::int as state_review,
           count(*) filter (where state = 3)::int as state_relearning
         from flashcards
         where user_id = $1 and language_code = $2`,
        [userId, languageCode]
      ),
      pool.query(
        `select count(*)::int as bookmarked
         from user_vocabulary uv
         join vocabulary v on v.id = uv.vocabulary_id
         where uv.user_id = $1 and v.language_code = $2 and uv.is_bookmarked = true`,
        [userId, languageCode]
      ),
      pool.query(
        `select v.*
         from user_vocabulary uv
         join vocabulary v on v.id = uv.vocabulary_id
         where uv.user_id = $1 and v.language_code = $2 and (uv.mistake_count > 0 or uv.is_difficult = true)
         order by uv.mistake_count desc
         limit 4`,
        [userId, languageCode]
      ),
      pool.query(
        `select ea.knowledge_tags
         from exercise_attempts ea
         join exercises e on e.id = ea.exercise_id
         join lessons l on l.id = e.lesson_id
         join units u on u.id = l.unit_id
         join courses c on c.id = u.course_id
         where ea.user_id = $1 and ea.is_correct = false and c.language_code = $2
         order by ea.created_at desc
         limit 50`,
        [userId, languageCode]
      ),
      pool.query(
        `select 1 from lesson_attempts
         where user_id = $1 and accuracy >= 60 and completed_at::date = current_date
         limit 1`,
        [userId]
      ),
      pool.query(
        `select
           count(*)::int as total_reviews,
           count(*) filter (where rl.rating >= 3)::int as passed_reviews
         from review_logs rl
         join flashcards f on f.id = rl.flashcard_id
         where rl.user_id = $1 and f.language_code = $2`,
        [userId, languageCode]
      ),
      pool.query(
        `with user_saved as (
           select vocabulary_id from flashcards where user_id = $1 and language_code = $2 and vocabulary_id is not null
           union
           select uv.vocabulary_id from user_vocabulary uv join vocabulary v on v.id = uv.vocabulary_id
           where uv.user_id = $1 and v.language_code = $2 and (uv.is_bookmarked = true or uv.is_difficult = true)
         )
         select
           v.topic_slug as slug,
           v.topic_label_vi as label_vi,
           count(*)::int as total_words,
           count(us.vocabulary_id)::int as saved_words
         from vocabulary v
         left join user_saved us on us.vocabulary_id = v.id
         where v.language_code = $2
         group by v.topic_slug, v.topic_label_vi
         order by saved_words desc, total_words desc
         limit 6`,
        [userId, languageCode]
      ),
      pool.query(
        `select
           (select count(*)::int from vocabulary where language_code = $1) as vocab_count,
           (select count(*)::int from grammar_points where language_code = $1) as grammar_count,
           (select count(*)::int from kanji_entries) as kanji_count,
           (select count(distinct topic_slug)::int from vocabulary where language_code = $1) as topic_count`,
        [languageCode]
      ),
      pool.query(
        `select
           (select count(*)::int
            from story_chapters sc
            join stories s on s.id = sc.story_id
            where s.language_code = $2 and s.status = 'published' and sc.status = 'published') as story_count,
           (select count(*)::int
            from user_story_progress usp
            join story_chapters sc on sc.id = usp.chapter_id
            join stories s on s.id = sc.story_id
            where usp.user_id = $1 and s.language_code = $2 and usp.completed = true) as completed_stories_count`,
        [userId, languageCode]
      ),
      pool.query(
        `select
           (select coalesce(round(avg(la.accuracy))::int, 0)
            from lesson_attempts la
            join lessons l on l.id = la.lesson_id
            join units u on u.id = l.unit_id
            join courses c on c.id = u.course_id
            where la.user_id = $1 and c.language_code = $2) as lesson_avg_acc,
           (select count(*)::int from game_sessions where user_id = $1 and language_code = $2) as games_played,
           (select count(*)::int from exam_attempts where user_id = $1 and language_code = $2) as exams_completed,
           (select coalesce(round(avg(accuracy))::int, 0) from exam_attempts where user_id = $1 and language_code = $2) as exam_avg_acc,
           (select coalesce(round(avg(accuracy))::int, 0) from game_sessions where user_id = $1 and language_code = $2) as game_avg_acc`,
        [userId, languageCode]
      ),
      pool.query(
        `select tone_mastery, cultural_iq from user_rpg_profile where user_id = $1 and language_code = $2`,
        [userId, languageCode]
      ),
    ]);

    const tagCounts = new Map<string, number>();
    for (const r of attemptRows) {
      const tags = (r.knowledge_tags as string[]) ?? [];
      for (const t of tags) {
        tagCounts.set(t, (tagCounts.get(t) ?? 0) + 1);
      }
    }
    const weakTags = Array.from(tagCounts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 4)
      .map(([tag, mistakes]) => ({ tag, mistakes }));

    const allTreeLessons = tree.flatMap((c) => c.units.flatMap((u) => u.lessons));
    const lessonCount = allTreeLessons.length;
    const completedLessonsCount = allTreeLessons.filter(
      (l) => l.progress.status === "completed" || l.progress.status === "mastered"
    ).length;

    const totalCards = Number(fcStats[0]?.total ?? 0);
    const totalReviews = Number(reviewStatRows[0]?.total_reviews ?? 0);
    const passedReviews = Number(reviewStatRows[0]?.passed_reviews ?? 0);
    const retentionRate =
      totalReviews > 0 ? Math.round((passedReviews / totalReviews) * 100) : 0;

    const learnedVocabCount =
      totalCards + Number(uvCounts[0]?.bookmarked ?? 0);

    const storyCount = Number(storyStatRows[0]?.story_count ?? 0);
    const completedStoriesCount = Number(
      storyStatRows[0]?.completed_stories_count ?? 0
    );

    const gamesPlayed = Number(practiceStatRows[0]?.games_played ?? 0);
    const examsCompleted = Number(practiceStatRows[0]?.exams_completed ?? 0);
    const accSources = [
      Number(practiceStatRows[0]?.lesson_avg_acc ?? 0),
      Number(practiceStatRows[0]?.exam_avg_acc ?? 0),
      Number(practiceStatRows[0]?.game_avg_acc ?? 0),
    ].filter((x) => x > 0);
    const avgAccuracy =
      accSources.length > 0
        ? Math.round(accSources.reduce((a, b) => a + b, 0) / accSources.length)
        : 0;

    const toneMastery = Number(rpgRows[0]?.tone_mastery ?? 30);
    const culturalIq = Number(rpgRows[0]?.cultural_iq ?? 25);

    const lessonScore =
      lessonCount > 0 ? Math.round((completedLessonsCount / lessonCount) * 100) : 0;
    const vocabScore =
      totalReviews > 0
        ? Math.round(retentionRate * 0.65 + Math.min(100, learnedVocabCount * 4) * 0.35)
        : Math.min(100, learnedVocabCount * 5);
    const storyScore =
      storyCount > 0 ? Math.round((completedStoriesCount / storyCount) * 100) : 0;
    const practiceScore = avgAccuracy;
    const nuanceScore = Math.min(100, Math.round((toneMastery + culturalIq) / 2));

    const weeklyTotalMinutes = stats.weekly_minutes.reduce(
      (sum, m) => sum + (Number(m) || 0),
      0
    );
    const dailyGoal = userLanguage?.daily_goal_minutes ?? 10;

    const today = todayIsoDate();
    return {
      languageCode,
      userLanguage,
      stats,
      learnedVocabCount,
      dueFlashcardsCount: Number(fcStats[0]?.due_now ?? 0),
      weakTags,
      recommendedVocab: recVocabRows as VocabularyItem[],
      nextLesson,
      dailyChallenge: {
        id: `daily-${today}`,
        title: "Hoàn thành 1 bài học với độ chính xác ≥ 80%",
        description:
          "Giữ nhịp học mỗi ngày và củng cố kiến thức bằng bài tập thực hành.",
        completed: todayAttempt.length > 0,
        xpReward: 25,
      },
      telemetry: {
        plan: ctx!.profile.plan,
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
            score: storyScore,
            detail: `${completedStoriesCount}/${storyCount} chương`,
          },
          {
            key: "practice",
            label: "Phản xạ",
            score: practiceScore,
            detail: `${avgAccuracy}% chính xác · ${gamesPlayed + examsCompleted} lượt`,
          },
          {
            key: "nuance",
            label: "Ngữ khí",
            score: nuanceScore,
            detail: `Ngữ khí ${toneMastery}% · Văn hóa ${culturalIq}%`,
          },
        ],
        memoryDistribution: {
          newCount: Number(fcStats[0]?.state_new ?? 0),
          learningCount: Number(fcStats[0]?.state_learning ?? 0),
          reviewCount: Number(fcStats[0]?.state_review ?? 0),
          relearningCount: Number(fcStats[0]?.state_relearning ?? 0),
          totalCards,
          totalReviews,
          retentionRate,
        },
        topicCoverage: topicCovRows.map((row) => ({
          slug: String(row.slug),
          label_vi: String(row.label_vi),
          totalWords: Number(row.total_words ?? 0),
          savedWords: Number(row.saved_words ?? 0),
        })),
        catalogTotals: {
          vocabCount: Number(catalogCountRows[0]?.vocab_count ?? 0),
          grammarCount: Number(catalogCountRows[0]?.grammar_count ?? 0),
          kanjiCount:
            languageCode === "ja"
              ? Number(catalogCountRows[0]?.kanji_count ?? 0)
              : 0,
          lessonCount,
          completedLessonsCount,
          storyCount,
          completedStoriesCount,
          topicCount: Number(catalogCountRows[0]?.topic_count ?? 0),
        },
        activitySummary: {
          weeklyTotalMinutes,
          weeklyGoalMinutes: dailyGoal * 7,
          avgAccuracy,
          gamesPlayed,
          examsCompleted,
        },
      },
    };
  }

  async getLessonDetail(
    userId: string,
    lessonId: string,
    includeDrafts = false
  ): Promise<LessonDetailPayload | null> {
    const pool = getPgPool();
    const { rows: lessonRows } = await pool.query(
      `select * from lessons where id = $1`,
      [lessonId]
    );
    if (lessonRows.length === 0) return null;
    const lesson = lessonRows[0] as Lesson;
    if (!includeDrafts && lesson.status !== "published") return null;

    const { rows: unitRows } = await pool.query(
      `select * from units where id = $1`,
      [lesson.unit_id]
    );
    if (unitRows.length === 0) return null;
    const unit = unitRows[0] as Unit;

    const { rows: courseRows } = await pool.query(
      `select * from courses where id = $1`,
      [unit.course_id]
    );
    if (courseRows.length === 0) return null;
    const course = courseRows[0] as Course;

    const [{ rows: exRows }, { rows: vocabRows }, { rows: grammarRows }, { rows: progRows }] =
      await Promise.all([
        pool.query(
          `select * from exercises where lesson_id = $1 order by order_index`,
          [lessonId]
        ),
        pool.query(
          `select distinct v.*
           from vocabulary v
           where v.id in (
             select vocabulary_id from lesson_vocabulary where lesson_id = $1
             union
             select vocabulary_id from exercises where lesson_id = $1 and vocabulary_id is not null
           )`,
          [lessonId]
        ),
        pool.query(
          `select g.*
           from grammar_points g
           join lesson_grammar lg on lg.grammar_id = g.id
           where lg.lesson_id = $1
           order by lg.order_index
           limit 5`,
          [lessonId]
        ),
        pool.query(
          `select * from user_progress where user_id = $1 and lesson_id = $2`,
          [userId, lessonId]
        ),
      ]);

    const client = await pool.connect();
    try {
      await recordPgEvent(client, userId, "lesson_started", course.language_code, {
        lessonId,
      });
    } finally {
      client.release();
    }

    const p = progRows[0];
    return {
      course,
      unit,
      lesson,
      exercises: exRows.map(mapExerciseRow),
      vocabulary: vocabRows as VocabularyItem[],
      grammar: grammarRows as GrammarPoint[],
      progress: {
        lesson_id: lessonId,
        status: (p?.status as LessonProgressStatus) ?? "available",
        best_score: Number(p?.best_score ?? 0),
        attempts_count: Number(p?.attempts_count ?? 0),
        completed_at: p?.completed_at
          ? new Date(String(p.completed_at)).toISOString()
          : null,
      },
    };
  }

  async submitLesson(
    userId: string,
    lessonId: string,
    answers: Array<{ exerciseId: string; answer: unknown }>,
    durationSeconds: number
  ) {
    const pool = getPgPool();
    const client = await pool.connect();

    try {
      await client.query("BEGIN");
      const { rows: metaRows } = await client.query(
        `select l.xp_reward, c.id as course_id, c.language_code
         from lessons l
         join units u on u.id = l.unit_id
         join courses c on c.id = u.course_id
         where l.id = $1`,
        [lessonId]
      );
      if (metaRows.length === 0) throw new Error("LESSON_NOT_FOUND");
      const { xp_reward: baseLessonXp, course_id: courseId, language_code: lang } =
        metaRows[0];

      const { rows: exRows } = await client.query(
        `select * from exercises where lesson_id = $1 order by order_index`,
        [lessonId]
      );
      const exercises = exRows.map(mapExerciseRow);
      const summary = gradeLessonSubmission(
        exercises,
        answers,
        Number(baseLessonXp)
      );

      const attemptId = `la-${crypto.randomUUID()}`;
      await client.query(
        `insert into lesson_attempts (id, user_id, lesson_id, score, accuracy, xp_earned, duration_seconds)
         values ($1, $2, $3, $4, $5, $6, $7)`,
        [
          attemptId,
          userId,
          lessonId,
          summary.score,
          summary.accuracy,
          summary.xpEarned,
          durationSeconds,
        ]
      );

      for (const r of summary.results) {
        await client.query(
          `insert into exercise_attempts (id, lesson_attempt_id, user_id, exercise_id, is_correct, knowledge_tags)
           values ($1, $2, $3, $4, $5, $6)`,
          [
            `ea-${crypto.randomUUID()}`,
            attemptId,
            userId,
            r.exerciseId,
            r.isCorrect,
            JSON.stringify(r.knowledgeTags),
          ]
        );
        await recordPgEvent(
          client,
          userId,
          r.isCorrect ? "exercise_answered" : "exercise_failed",
          lang as LanguageCode,
          { exerciseId: r.exerciseId, isCorrect: r.isCorrect }
        );
      }

      // Auto-add mistaken vocab to FSRS flashcards
      for (const vocabId of summary.mistakeVocabularyIds) {
        const { rows: vRows } = await client.query(
          `select * from vocabulary where id = $1`,
          [vocabId]
        );
        if (vRows.length === 0) continue;
        const v = vRows[0] as VocabularyItem;

        await client.query(
          `insert into user_vocabulary (user_id, vocabulary_id, is_difficult, mistake_count)
           values ($1, $2, true, 1)
           on conflict (user_id, vocabulary_id) do update set
             mistake_count = user_vocabulary.mistake_count + 1,
             is_difficult = true`,
          [userId, vocabId]
        );

        const { rows: existingFc } = await client.query(
          `select id from flashcards where user_id = $1 and vocabulary_id = $2`,
          [userId, vocabId]
        );
        if (existingFc.length === 0) {
          await client.query(
            `insert into flashcards (id, user_id, vocabulary_id, language_code, deck_type, deck_name, front_text, front_reading, back_meaning, example_text, is_difficult, source)
             values ($1, $2, $3, $4, 'mistakes', 'Từ hay sai', $5, $6, $7, $8, true, 'lesson_mistake')`,
            [
              `fc-${crypto.randomUUID()}`,
              userId,
              vocabId,
              v.language_code,
              v.term,
              v.reading_primary,
              v.meaning_vi,
              v.example_native ?? null,
            ]
          );
        }
      }

      // Update lesson progress
      const { rows: curProg } = await client.query(
        `select * from user_progress where user_id = $1 and lesson_id = $2`,
        [userId, lessonId]
      );
      const rankOrder: Record<LessonProgressStatus, number> = {
        locked: 0,
        available: 1,
        in_progress: 2,
        completed: 3,
        mastered: 4,
      };
      const prevStatus =
        (curProg[0]?.status as LessonProgressStatus | undefined) ?? "available";
      const finalStatus =
        rankOrder[summary.newProgressStatus] >= rankOrder[prevStatus]
          ? summary.newProgressStatus
          : prevStatus;
      const completedAt =
        finalStatus === "completed" || finalStatus === "mastered"
          ? new Date().toISOString()
          : null;

      await client.query(
        `insert into user_progress (user_id, lesson_id, status, best_score, attempts_count, completed_at)
         values ($1, $2, $3, $4, 1, $5)
         on conflict (user_id, lesson_id) do update set
           status = excluded.status,
           best_score = greatest(user_progress.best_score, excluded.best_score),
           attempts_count = user_progress.attempts_count + 1,
           completed_at = coalesce(user_progress.completed_at, excluded.completed_at)`,
        [userId, lessonId, finalStatus, summary.score, completedAt]
      );

      // Unlock next lesson in course
      let unlockedLessonId: string | null = null;
      if (
        summary.newProgressStatus === "completed" ||
        summary.newProgressStatus === "mastered"
      ) {
        const { rows: orderedLessons } = await client.query(
          `select l.id
           from lessons l
           join units u on u.id = l.unit_id
           where u.course_id = $1 and u.status = 'published' and l.status = 'published'
           order by u.order_index, l.order_index`,
          [courseId]
        );
        const idx = orderedLessons.findIndex((r) => r.id === lessonId);
        if (idx >= 0 && idx + 1 < orderedLessons.length) {
          unlockedLessonId = String(orderedLessons[idx + 1].id);
          await client.query(
            `insert into user_progress (user_id, lesson_id, status)
             values ($1, $2, 'available')
             on conflict (user_id, lesson_id) do update set
               status = case when user_progress.status = 'locked' then 'available' else user_progress.status end`,
            [userId, unlockedLessonId]
          );
        }
      }

      // Update stats
      const stats = await ensureStatsRow(client, userId, lang as LanguageCode);
      const nextXp = stats.total_xp + summary.xpEarned;
      const nextLevel = computeLevelFromXp(nextXp).level;

      const today = todayIsoDate();
      const yesterday = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
      let nextStreak = stats.current_streak;
      let nextTodayMinutes = stats.today_minutes;
      if (stats.last_study_date !== today) {
        nextStreak = stats.last_study_date === yesterday ? stats.current_streak + 1 : 1;
        nextTodayMinutes = 0;
        await recordPgEvent(client, userId, "streak_updated", lang as LanguageCode, {
          streak: nextStreak,
        });
      }
      const longestStreak = Math.max(stats.longest_streak, nextStreak);
      const minutesAdded = Math.max(1, Math.round(durationSeconds / 60));
      nextTodayMinutes += minutesAdded;
      const weekly = [...stats.weekly_minutes];
      const dayIdx = (new Date().getDay() + 6) % 7;
      weekly[dayIdx] = (weekly[dayIdx] ?? 0) + minutesAdded;

      const { rows: updatedStatRows } = await client.query(
        `update user_statistics set
           total_xp = $1,
           level = $2,
           current_streak = $3,
           longest_streak = $4,
           last_study_date = $5,
           weekly_minutes = $6,
           today_minutes = $7
         where user_id = $8 and language_code = $9
         returning *`,
        [
          nextXp,
          nextLevel,
          nextStreak,
          longestStreak,
          today,
          JSON.stringify(weekly),
          nextTodayMinutes,
          userId,
          lang,
        ]
      );

      await recordPgEvent(client, userId, "lesson_completed", lang as LanguageCode, {
        lessonId,
        accuracy: summary.accuracy,
        xpEarned: summary.xpEarned,
      });

      await client.query("COMMIT");
      return {
        summary,
        updatedStats: mapStatsRow(updatedStatRows[0]),
        unlockedLessonId,
      };
    } catch (err) {
      await client.query("ROLLBACK");
      throw err;
    } finally {
      client.release();
    }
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
    const pool = getPgPool();
    const page = Math.max(1, filters.page ?? 1);
    const limit = Math.min(100, Math.max(1, filters.limit ?? 24));
    const offset = (page - 1) * limit;

    const conditions = [`v.language_code = $1`];
    const params: unknown[] = [filters.languageCode];

    if (filters.levelTag && filters.levelTag !== "all") {
      params.push(filters.levelTag);
      conditions.push(`v.level_tag = $${params.length}`);
    }

    if (filters.topicSlug && filters.topicSlug !== "all") {
      params.push(filters.topicSlug);
      conditions.push(`v.topic_slug = $${params.length}`);
    }

    if (filters.query && filters.query.trim()) {
      params.push(`%${filters.query.trim()}%`);
      const p = `$${params.length}`;
      conditions.push(
        `(v.term ilike ${p} or v.reading_primary ilike ${p} or coalesce(v.reading_secondary, '') ilike ${p} or coalesce(v.han_viet, '') ilike ${p} or v.meaning_vi ilike ${p})`
      );
    }

    if (filters.bookmarkedOnly) {
      conditions.push(`uv.is_bookmarked = true`);
    }

    const whereSql = conditions.join(" and ");
    params.push(userId);
    const userParam = `$${params.length}`;

    const [
      { rows: levelRows },
      { rows: topicRows },
      { rows: countRows },
      { rows: itemRows },
    ] = await Promise.all([
      pool.query(
        `select distinct level_tag from vocabulary where language_code = $1 order by level_tag`,
        [filters.languageCode]
      ),
      pool.query(
        `select topic_slug as slug, max(topic_label_vi) as label_vi, count(*)::int as cnt
         from vocabulary
         where language_code = $1
         group by topic_slug
         order by cnt desc`,
        [filters.languageCode]
      ),
      pool.query(
        `select count(*)::int as total
         from vocabulary v
         left join user_vocabulary uv on uv.vocabulary_id = v.id and uv.user_id = ${userParam}
         where ${whereSql}`,
        params
      ),
      pool.query(
        `select v.*, uv.is_bookmarked, uv.is_difficult, uv.mistake_count, uv.notes
         from vocabulary v
         left join user_vocabulary uv on uv.vocabulary_id = v.id and uv.user_id = ${userParam}
         where ${whereSql}
         order by v.id
         limit ${limit} offset ${offset}`,
        params
      ),
    ]);

    const total = Number(countRows[0]?.total ?? 0);
    const items = itemRows.map((r) => ({
      ...(r as VocabularyItem),
      userState:
        r.is_bookmarked !== null || r.is_difficult !== null
          ? {
              vocabulary_id: String(r.id),
              is_bookmarked: Boolean(r.is_bookmarked),
              is_difficult: Boolean(r.is_difficult),
              mistake_count: Number(r.mistake_count ?? 0),
              notes: r.notes ? String(r.notes) : null,
            }
          : null,
    }));

    return {
      items,
      total,
      page,
      totalPages: Math.max(1, Math.ceil(total / limit)),
      availableLevels: levelRows.map((r) => String(r.level_tag)),
      availableTopics: topicRows.map((r) => ({
        slug: String(r.slug),
        label_vi: String(r.label_vi),
        count: Number(r.cnt),
      })),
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
    const pool = getPgPool();
    const page = Math.max(1, filters.page ?? 1);
    const limit = Math.min(60, Math.max(1, filters.limit ?? 24));
    const offset = (page - 1) * limit;

    const gConds = [`language_code = $1`];
    const gParams: unknown[] = [filters.languageCode];
    if (filters.levelTag && filters.levelTag !== "all") {
      gParams.push(filters.levelTag);
      gConds.push(`level_tag = $${gParams.length}`);
    }
    if (filters.query && filters.query.trim()) {
      gParams.push(`%${filters.query.trim()}%`);
      const p = `$${gParams.length}`;
      gConds.push(
        `(pattern ilike ${p} or title_vi ilike ${p} or coalesce(reading, '') ilike ${p} or coalesce(romaji, '') ilike ${p})`
      );
    }

    const [{ rows: gCount }, { rows: gRows }] = await Promise.all([
      pool.query(
        `select count(*)::int as total from grammar_points where ${gConds.join(" and ")}`,
        gParams
      ),
      pool.query(
        `select * from grammar_points where ${gConds.join(" and ")} order by id limit ${limit} offset ${offset}`,
        gParams
      ),
    ]);

    if (filters.languageCode !== "ja") {
      return {
        grammar: gRows as GrammarPoint[],
        grammarTotal: Number(gCount[0]?.total ?? 0),
        kanji: [],
        kanjiTotal: 0,
      };
    }

    const kConds = [`1=1`];
    const kParams: unknown[] = [];
    if (filters.levelTag && filters.levelTag !== "all") {
      kParams.push(filters.levelTag);
      kConds.push(`level_tag = $${kParams.length}`);
    }
    if (filters.query && filters.query.trim()) {
      kParams.push(`%${filters.query.trim()}%`);
      const p = `$${kParams.length}`;
      kConds.push(
        `(glyph ilike ${p} or han_viet ilike ${p} or onyomi ilike ${p} or kunyomi ilike ${p})`
      );
    }

    const [{ rows: kCount }, { rows: kRows }] = await Promise.all([
      pool.query(
        `select count(*)::int as total from kanji_entries where ${kConds.join(" and ")}`,
        kParams
      ),
      pool.query(
        `select * from kanji_entries where ${kConds.join(" and ")} order by level desc, stroke_count asc limit ${limit} offset ${offset}`,
        kParams
      ),
    ]);

    return {
      grammar: gRows as GrammarPoint[],
      grammarTotal: Number(gCount[0]?.total ?? 0),
      kanji: kRows as KanjiEntry[],
      kanjiTotal: Number(kCount[0]?.total ?? 0),
    };
  }

  async toggleVocabularyState(
    userId: string,
    vocabularyId: string,
    action: "bookmark" | "difficult" | "add_flashcard"
  ) {
    const pool = getPgPool();
    const { rows: vRows } = await pool.query(
      `select * from vocabulary where id = $1`,
      [vocabularyId]
    );
    if (vRows.length === 0) throw new Error("VOCAB_NOT_FOUND");
    const vocab = vRows[0] as VocabularyItem;

    const { rows: existing } = await pool.query(
      `select * from user_vocabulary where user_id = $1 and vocabulary_id = $2`,
      [userId, vocabularyId]
    );
    const cur = existing[0];
    const nextBookmarked =
      action === "bookmark"
        ? !cur?.is_bookmarked
        : action === "add_flashcard"
          ? true
          : Boolean(cur?.is_bookmarked);
    const nextDifficult =
      action === "difficult" ? !cur?.is_difficult : Boolean(cur?.is_difficult);

    const { rows: upserted } = await pool.query(
      `insert into user_vocabulary (user_id, vocabulary_id, is_bookmarked, is_difficult)
       values ($1, $2, $3, $4)
       on conflict (user_id, vocabulary_id) do update set
         is_bookmarked = excluded.is_bookmarked,
         is_difficult = excluded.is_difficult
       returning *`,
      [userId, vocabularyId, nextBookmarked, nextDifficult]
    );

    let createdFlashcard: Flashcard | undefined;
    if (action === "add_flashcard") {
      const { rows: fcExist } = await pool.query(
        `select * from flashcards where user_id = $1 and vocabulary_id = $2`,
        [userId, vocabularyId]
      );
      if (fcExist.length > 0) {
        createdFlashcard = mapFlashcardRow(fcExist[0]);
      } else {
        const { rows: insertedFc } = await pool.query(
          `insert into flashcards (id, user_id, vocabulary_id, language_code, deck_type, deck_name, front_text, front_reading, back_meaning, example_text, is_difficult, source)
           values ($1, $2, $3, $4, 'personal', 'Từ vựng đã lưu', $5, $6, $7, $8, $9, 'vocabulary')
           returning *`,
          [
            `fc-${crypto.randomUUID()}`,
            userId,
            vocabularyId,
            vocab.language_code,
            vocab.term,
            vocab.reading_primary,
            vocab.meaning_vi,
            vocab.example_native ?? null,
            nextDifficult,
          ]
        );
        createdFlashcard = mapFlashcardRow(insertedFc[0]);
      }
    }

    return {
      userState: {
        vocabulary_id: vocabularyId,
        is_bookmarked: Boolean(upserted[0].is_bookmarked),
        is_difficult: Boolean(upserted[0].is_difficult),
        mistake_count: Number(upserted[0].mistake_count ?? 0),
        notes: upserted[0].notes ? String(upserted[0].notes) : null,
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
    const pool = getPgPool();
    const { rows: allRows } = await pool.query(
      `select * from flashcards where user_id = $1 and language_code = $2 order by due_at asc`,
      [userId, filters.languageCode]
    );
    const allCards = allRows.map(mapFlashcardRow);
    const nowMs = Date.now();
    const q = filters.query?.trim().toLowerCase() ?? "";

    const filtered = allCards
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
      });

    const { rows: logRows } = await pool.query(
      `select rl.rating
       from review_logs rl
       join flashcards f on f.id = rl.flashcard_id
       where rl.user_id = $1 and f.language_code = $2`,
      [userId, filters.languageCode]
    );
    const totalReviews = logRows.length;
    const goodReviews = logRows.filter((r) => Number(r.rating) >= 3).length;

    return {
      cards: filtered,
      stats: {
        total: allCards.length,
        dueNow: allCards.filter((c) => new Date(c.due_at).getTime() <= nowMs)
          .length,
        mastered: allCards.filter((c) => c.state === 2 && c.scheduled_days >= 7)
          .length,
        totalReviews,
        retentionRate:
          totalReviews > 0 ? Math.round((goodReviews / totalReviews) * 100) : 100,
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
    const pool = getPgPool();
    const { rows } = await pool.query(
      `insert into flashcards (id, user_id, vocabulary_id, language_code, deck_type, deck_name, front_text, front_reading, back_meaning, example_text, source)
       values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, 'manual')
       returning *`,
      [
        `fc-${crypto.randomUUID()}`,
        userId,
        input.vocabulary_id ?? null,
        input.language_code,
        input.deck_type,
        input.deck_name,
        input.front_text,
        input.front_reading ?? null,
        input.back_meaning,
        input.example_text ?? null,
      ]
    );
    return mapFlashcardRow(rows[0]);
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
    const pool = getPgPool();
    const created: Flashcard[] = [];
    for (const item of input.items) {
      const { rows } = await pool.query(
        `insert into flashcards (id, user_id, language_code, deck_type, deck_name, front_text, front_reading, back_meaning, example_text, source)
         values ($1, $2, $3, 'personal', $4, $5, $6, $7, $8, 'import')
         returning *`,
        [
          `fc-${crypto.randomUUID()}`,
          userId,
          input.language_code,
          input.deck_name,
          item.front_text,
          item.front_reading ?? null,
          item.back_meaning,
          item.example_text ?? null,
        ]
      );
      created.push(mapFlashcardRow(rows[0]));
    }
    return created;
  }

  async toggleFlashcardDifficult(userId: string, cardId: string) {
    const pool = getPgPool();
    const { rows } = await pool.query(
      `update flashcards set is_difficult = not is_difficult
       where id = $1 and user_id = $2
       returning *`,
      [cardId, userId]
    );
    return rows[0] ? mapFlashcardRow(rows[0]) : null;
  }

  async reviewFlashcard(
    userId: string,
    cardId: string,
    rating: FsrsRating
  ): Promise<{ card: Flashcard; log: ReviewLog } | null> {
    const pool = getPgPool();
    const client = await pool.connect();
    try {
      await client.query("BEGIN");
      const { rows } = await client.query(
        `select * from flashcards where id = $1 and user_id = $2`,
        [cardId, userId]
      );
      if (rows.length === 0) {
        await client.query("ROLLBACK");
        return null;
      }
      const card = mapFlashcardRow(rows[0]);
      const scheduled = scheduleFlashcardReview(card, rating);

      const { rows: updatedRows } = await client.query(
        `update flashcards set
           state = $1,
           stability = $2,
           difficulty = $3,
           elapsed_days = $4,
           scheduled_days = $5,
           reps = $6,
           lapses = $7,
           due_at = $8,
           last_review_at = $9
         where id = $10
         returning *`,
        [
          scheduled.updatedFields.state,
          scheduled.updatedFields.stability,
          scheduled.updatedFields.difficulty,
          scheduled.updatedFields.elapsed_days,
          scheduled.updatedFields.scheduled_days,
          scheduled.updatedFields.reps,
          scheduled.updatedFields.lapses,
          scheduled.updatedFields.due_at,
          scheduled.updatedFields.last_review_at,
          cardId,
        ]
      );

      const logId = `rl-${crypto.randomUUID()}`;
      const { rows: logRows } = await client.query(
        `insert into review_logs (id, flashcard_id, user_id, rating, state, scheduled_days, elapsed_days, reviewed_at)
         values ($1, $2, $3, $4, $5, $6, $7, $8)
         returning *`,
        [
          logId,
          cardId,
          userId,
          scheduled.log.rating,
          scheduled.log.state,
          scheduled.log.scheduled_days,
          scheduled.log.elapsed_days,
          scheduled.log.reviewed_at,
        ]
      );

      const stats = await ensureStatsRow(client, userId, card.language_code);
      const nextXp = stats.total_xp + (rating >= 3 ? 5 : 2);
      await client.query(
        `update user_statistics set total_xp = $1, level = $2 where user_id = $3 and language_code = $4`,
        [nextXp, computeLevelFromXp(nextXp).level, userId, card.language_code]
      );

      await recordPgEvent(
        client,
        userId,
        "flashcard_reviewed",
        card.language_code,
        {
          cardId,
          rating,
          scheduledDays: scheduled.log.scheduled_days,
        }
      );

      await client.query("COMMIT");
      return {
        card: mapFlashcardRow(updatedRows[0]),
        log: {
          id: String(logRows[0].id),
          flashcard_id: String(logRows[0].flashcard_id),
          user_id: String(logRows[0].user_id),
          rating: Number(logRows[0].rating) as FsrsRating,
          state: Number(logRows[0].state),
          scheduled_days: Number(logRows[0].scheduled_days),
          elapsed_days: Number(logRows[0].elapsed_days),
          reviewed_at: new Date(String(logRows[0].reviewed_at)).toISOString(),
        },
      };
    } catch (err) {
      await client.query("ROLLBACK");
      throw err;
    } finally {
      client.release();
    }
  }

  async getPublicCatalog() {
    const pool = getPgPool();
    const [{ rows: courses }, { rows: counts }, { rows: vocabCounts }] =
      await Promise.all([
        pool.query(
          `select * from courses where status = 'published' order by order_index`
        ),
        pool.query(
          `select u.course_id, count(l.id)::int as cnt
           from units u
           join lessons l on l.unit_id = u.id
           where l.status = 'published'
           group by u.course_id`
        ),
        pool.query(
          `select language_code, count(*)::int as cnt from vocabulary group by language_code`
        ),
      ]);

    const lessonCounts: Record<string, number> = {};
    for (const r of counts) lessonCounts[String(r.course_id)] = Number(r.cnt);
    const vCounts: Record<string, number> = { ja: 0, zh: 0 };
    for (const r of vocabCounts) vCounts[String(r.language_code)] = Number(r.cnt);

    return {
      courses: courses as Course[],
      lessonCounts,
      vocabCounts: vCounts,
    };
  }

  async listAdminCourses() {
    const pool = getPgPool();
    const [{ rows: courses }, { rows: units }, { rows: lessons }] =
      await Promise.all([
        pool.query(`select * from courses order by order_index`),
        pool.query(`select * from units order by order_index`),
        pool.query(`select * from lessons order by order_index`),
      ]);

    return (courses as Course[]).map((c) => ({
      ...c,
      units: (units as Unit[])
        .filter((u) => u.course_id === c.id)
        .map((u) => ({
          ...u,
          lessons: (lessons as Lesson[]).filter((l) => l.unit_id === u.id),
        })),
    }));
  }

  async createCourse(input: Omit<Course, "id">): Promise<Course> {
    const pool = getPgPool();
    const id = `course-${crypto.randomUUID()}`;
    const { rows } = await pool.query(
      `insert into courses (id, language_code, slug, title, description, level_label, curriculum_version, is_demo, status, order_index)
       values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10) returning *`,
      [
        id,
        input.language_code,
        input.slug,
        input.title,
        input.description,
        input.level_label,
        input.curriculum_version,
        input.is_demo,
        input.status,
        input.order_index,
      ]
    );
    return rows[0] as Course;
  }

  async updateCourse(id: string, patch: Partial<Course>): Promise<Course | null> {
    const pool = getPgPool();
    const { rows } = await pool.query(
      `update courses set
         title = coalesce($1, title),
         description = coalesce($2, description),
         level_label = coalesce($3, level_label),
         status = coalesce($4, status)
       where id = $5 returning *`,
      [
        patch.title ?? null,
        patch.description ?? null,
        patch.level_label ?? null,
        patch.status ?? null,
        id,
      ]
    );
    return (rows[0] as Course) ?? null;
  }

  async deleteCourse(id: string): Promise<boolean> {
    const pool = getPgPool();
    const res = await pool.query(`delete from courses where id = $1`, [id]);
    return (res.rowCount ?? 0) > 0;
  }

  async createUnit(input: Omit<Unit, "id">): Promise<Unit> {
    const pool = getPgPool();
    const id = `unit-${crypto.randomUUID()}`;
    const { rows } = await pool.query(
      `insert into units (id, course_id, title, description, theme_slug, order_index, estimated_minutes, status)
       values ($1, $2, $3, $4, $5, $6, $7, $8) returning *`,
      [
        id,
        input.course_id,
        input.title,
        input.description,
        input.theme_slug,
        input.order_index,
        input.estimated_minutes,
        input.status,
      ]
    );
    return rows[0] as Unit;
  }

  async updateUnit(id: string, patch: Partial<Unit>): Promise<Unit | null> {
    const pool = getPgPool();
    const { rows } = await pool.query(
      `update units set
         title = coalesce($1, title),
         description = coalesce($2, description),
         status = coalesce($3, status)
       where id = $4 returning *`,
      [patch.title ?? null, patch.description ?? null, patch.status ?? null, id]
    );
    return (rows[0] as Unit) ?? null;
  }

  async createLesson(input: Omit<Lesson, "id">): Promise<Lesson> {
    const pool = getPgPool();
    const id = `lesson-${crypto.randomUUID()}`;
    const { rows } = await pool.query(
      `insert into lessons (id, unit_id, title, description, lesson_type, theory_markdown, xp_reward, estimated_minutes, order_index, is_premium, status)
       values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11) returning *`,
      [
        id,
        input.unit_id,
        input.title,
        input.description,
        input.lesson_type,
        input.theory_markdown,
        input.xp_reward,
        input.estimated_minutes,
        input.order_index,
        input.is_premium,
        input.status,
      ]
    );
    return rows[0] as Lesson;
  }

  async updateLesson(id: string, patch: Partial<Lesson>): Promise<Lesson | null> {
    const pool = getPgPool();
    const { rows } = await pool.query(
      `update lessons set
         title = coalesce($1, title),
         description = coalesce($2, description),
         theory_markdown = coalesce($3, theory_markdown),
         status = coalesce($4, status)
       where id = $5 returning *`,
      [
        patch.title ?? null,
        patch.description ?? null,
        patch.theory_markdown ?? null,
        patch.status ?? null,
        id,
      ]
    );
    return (rows[0] as Lesson) ?? null;
  }

  async createVocabulary(input: Omit<VocabularyItem, "id">): Promise<VocabularyItem> {
    const pool = getPgPool();
    const id = `vocab-${crypto.randomUUID()}`;
    const { rows } = await pool.query(
      `insert into vocabulary (id, language_code, term, traditional_term, reading_primary, reading_secondary, meaning_vi, part_of_speech, level_tag, is_demo)
       values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10) returning *`,
      [
        id,
        input.language_code,
        input.term,
        input.traditional_term ?? null,
        input.reading_primary,
        input.reading_secondary ?? null,
        input.meaning_vi,
        input.part_of_speech,
        input.level_tag,
        input.is_demo,
      ]
    );
    return rows[0] as VocabularyItem;
  }

  async importVocabularyBatch(
    items: Array<Omit<VocabularyItem, "id">>
  ): Promise<VocabularyItem[]> {
    const created: VocabularyItem[] = [];
    for (const item of items) {
      created.push(await this.createVocabulary(item));
    }
    return created;
  }

  async listExercisesByLesson(lessonId: string): Promise<Exercise[]> {
    const pool = getPgPool();
    const { rows } = await pool.query(
      `select * from exercises where lesson_id = $1 order by order_index`,
      [lessonId]
    );
    return rows.map(mapExerciseRow);
  }

  async createExercise(input: Omit<Exercise, "id">): Promise<Exercise> {
    const pool = getPgPool();
    const id = `ex-${crypto.randomUUID()}`;
    const { rows } = await pool.query(
      `insert into exercises (id, lesson_id, exercise_type, prompt, prompt_native, prompt_reading, options, correct_answer, accepted_answers, explanation, hint, difficulty, audio_text, knowledge_tags, vocabulary_id, xp_reward, order_index)
       values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17) returning *`,
      [
        id,
        input.lesson_id,
        input.exercise_type,
        input.prompt,
        input.prompt_native ?? null,
        input.prompt_reading ?? null,
        JSON.stringify(input.options),
        JSON.stringify(input.correct_answer),
        JSON.stringify(input.accepted_answers ?? []),
        input.explanation,
        input.hint ?? null,
        input.difficulty,
        input.audio_text ?? null,
        JSON.stringify(input.knowledge_tags ?? []),
        input.vocabulary_id ?? null,
        input.xp_reward,
        input.order_index,
      ]
    );
    return mapExerciseRow(rows[0]);
  }

  async getAdminAnalytics(): Promise<AdminAnalyticsPayload> {
    const pool = getPgPool();
    const [
      { rows: uCnt },
      { rows: cCnt },
      { rows: lCnt },
      { rows: vCnt },
      { rows: eCnt },
      { rows: aStats },
      { rows: evRows },
    ] = await Promise.all([
      pool.query(`select count(*)::int as cnt from profiles`),
      pool.query(`select count(*)::int as cnt from courses`),
      pool.query(`select count(*)::int as cnt from lessons`),
      pool.query(`select count(*)::int as cnt from vocabulary`),
      pool.query(`select count(*)::int as cnt from exercises`),
      pool.query(
        `select count(*)::int as cnt, coalesce(round(avg(accuracy))::int, 0) as avg_acc from lesson_attempts`
      ),
      pool.query(
        `select * from analytics_events order by created_at desc limit 15`
      ),
    ]);

    return {
      totalUsers: Number(uCnt[0]?.cnt ?? 0),
      totalCourses: Number(cCnt[0]?.cnt ?? 0),
      totalLessons: Number(lCnt[0]?.cnt ?? 0),
      totalVocabulary: Number(vCnt[0]?.cnt ?? 0),
      totalExercises: Number(eCnt[0]?.cnt ?? 0),
      totalLessonAttempts: Number(aStats[0]?.cnt ?? 0),
      averageAccuracy: Number(aStats[0]?.avg_acc ?? 0),
      recentEvents: evRows.map((r) => ({
        id: String(r.id),
        user_id: r.user_id ? String(r.user_id) : null,
        language_code: r.language_code as LanguageCode | null,
        event_name: String(r.event_name),
        properties: (r.properties as Record<string, unknown>) ?? {},
        created_at: new Date(String(r.created_at)).toISOString(),
      })) as AnalyticsEvent[],
    };
  }
}
