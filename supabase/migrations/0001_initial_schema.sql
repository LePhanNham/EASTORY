-- ==============================================================================
-- EASTORY - INITIAL DATABASE SCHEMA (PostgreSQL / Supabase)
-- ==============================================================================

create extension if not exists "pgcrypto";

-- ------------------------------------------------------------------------------
-- ENUMS
-- ------------------------------------------------------------------------------
do $$ begin
  create type user_role as enum ('super_admin', 'admin', 'content_editor', 'teacher', 'learner');
exception when duplicate_object then null; end $$;

do $$ begin
  create type content_status as enum ('draft', 'published', 'archived');
exception when duplicate_object then null; end $$;

do $$ begin
  create type lesson_progress_status as enum ('locked', 'available', 'in_progress', 'completed', 'mastered');
exception when duplicate_object then null; end $$;

do $$ begin
  create type exercise_type as enum (
    'multiple_choice',
    'true_false',
    'match_pairs',
    'fill_blank',
    'word_ordering',
    'sentence_ordering',
    'listen_choose',
    'listen_type',
    'image_to_word',
    'translate_sentence',
    'pronunciation_practice',
    'handwriting_practice',
    'conversation_choice'
  );
exception when duplicate_object then null; end $$;

-- ------------------------------------------------------------------------------
-- 1. USER & PERSONALIZATION
-- ------------------------------------------------------------------------------
create table if not exists languages (
  code text primary key, -- 'ja', 'zh'
  name_vi text not null,
  native_name text not null,
  accent_color text not null,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null unique,
  display_name text not null,
  avatar_url text,
  role user_role not null default 'learner',
  active_language_code text references languages(code) default 'ja',
  leaderboard_opt_in boolean not null default true,
  theme text not null default 'light',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists user_languages (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles(id) on delete cascade,
  language_code text not null references languages(code) on delete cascade,
  current_level text not null default 'beginner',
  goal_type text not null default 'communication',
  daily_goal_minutes int not null default 10 check (daily_goal_minutes in (5, 10, 15, 30)),
  placement_score int,
  onboarding_completed boolean not null default false,
  started_at timestamptz not null default now(),
  unique(user_id, language_code)
);

create table if not exists learning_preferences (
  user_id uuid primary key references profiles(id) on delete cascade,
  show_pinyin boolean not null default true,
  show_furigana boolean not null default true,
  show_romaji boolean not null default true,
  script_variant text not null default 'simplified' check (script_variant in ('simplified', 'traditional')),
  sound_effects boolean not null default true,
  auto_play_audio boolean not null default false,
  updated_at timestamptz not null default now()
);

create table if not exists user_statistics (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles(id) on delete cascade,
  language_code text not null references languages(code) on delete cascade,
  total_xp int not null default 0,
  level int not null default 1,
  current_streak int not null default 0,
  longest_streak int not null default 0,
  last_study_date date,
  weekly_minutes jsonb not null default '[0,0,0,0,0,0,0]'::jsonb,
  updated_at timestamptz not null default now(),
  unique(user_id, language_code)
);

-- ------------------------------------------------------------------------------
-- 2. LEARNING CONTENT
-- ------------------------------------------------------------------------------
create table if not exists courses (
  id uuid primary key default gen_random_uuid(),
  language_code text not null references languages(code) on delete cascade,
  slug text not null unique,
  title text not null,
  description text not null,
  level_label text not null,
  curriculum_version text not null default 'demo-v1',
  is_demo boolean not null default true,
  status content_status not null default 'draft',
  order_index int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists units (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references courses(id) on delete cascade,
  title text not null,
  description text not null default '',
  theme_slug text not null default 'general',
  order_index int not null default 0,
  estimated_minutes int not null default 15,
  status content_status not null default 'draft',
  created_at timestamptz not null default now()
);

create table if not exists lessons (
  id uuid primary key default gen_random_uuid(),
  unit_id uuid not null references units(id) on delete cascade,
  title text not null,
  description text not null default '',
  lesson_type text not null default 'practice',
  theory_markdown text not null default '',
  xp_reward int not null default 25,
  estimated_minutes int not null default 5,
  order_index int not null default 0,
  is_premium boolean not null default false,
  status content_status not null default 'draft',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists vocabulary (
  id uuid primary key default gen_random_uuid(),
  language_code text not null references languages(code) on delete cascade,
  term text not null,
  traditional_term text,
  reading_primary text not null, -- Pinyin or Kana
  reading_secondary text, -- Han-Viet or Romaji
  meaning_vi text not null,
  part_of_speech text not null default 'noun',
  level_tag text not null default 'demo',
  radical text,
  stroke_count int,
  onyomi text,
  kunyomi text,
  example_native text,
  example_reading text,
  example_vi text,
  audio_url text,
  is_demo boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists grammar_points (
  id uuid primary key default gen_random_uuid(),
  language_code text not null references languages(code) on delete cascade,
  pattern text not null,
  title_vi text not null,
  explanation_vi text not null,
  level_tag text not null default 'demo',
  examples jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists characters (
  id uuid primary key default gen_random_uuid(),
  language_code text not null references languages(code) on delete cascade,
  glyph text not null,
  traditional_glyph text,
  reading text not null,
  meaning_vi text not null,
  radical text,
  stroke_count int,
  hanzi_kanji_link_key text,
  false_friend_note text,
  stroke_data_json jsonb
);

create table if not exists lesson_vocabulary (
  lesson_id uuid not null references lessons(id) on delete cascade,
  vocabulary_id uuid not null references vocabulary(id) on delete cascade,
  order_index int not null default 0,
  primary key (lesson_id, vocabulary_id)
);

create table if not exists lesson_grammar (
  lesson_id uuid not null references lessons(id) on delete cascade,
  grammar_id uuid not null references grammar_points(id) on delete cascade,
  order_index int not null default 0,
  primary key (lesson_id, grammar_id)
);

create table if not exists exercises (
  id uuid primary key default gen_random_uuid(),
  lesson_id uuid not null references lessons(id) on delete cascade,
  exercise_type exercise_type not null,
  prompt text not null,
  prompt_native text,
  prompt_reading text,
  correct_answer jsonb not null,
  accepted_answers jsonb not null default '[]'::jsonb,
  explanation text not null default '',
  hint text,
  difficulty int not null default 1 check (difficulty between 1 and 5),
  audio_text text,
  audio_url text,
  image_url text,
  knowledge_tags text[] not null default '{}',
  vocabulary_id uuid references vocabulary(id) on delete set null,
  xp_reward int not null default 10,
  order_index int not null default 0
);

create table if not exists exercise_options (
  id uuid primary key default gen_random_uuid(),
  exercise_id uuid not null references exercises(id) on delete cascade,
  label text not null,
  value text not null,
  reading text,
  match_pair_key text,
  audio_url text,
  is_correct boolean not null default false,
  order_index int not null default 0
);

-- ------------------------------------------------------------------------------
-- 3. LEARNING ACTIVITY & FSRS
-- ------------------------------------------------------------------------------
create table if not exists user_progress (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles(id) on delete cascade,
  lesson_id uuid not null references lessons(id) on delete cascade,
  status lesson_progress_status not null default 'available',
  best_score int not null default 0,
  attempts_count int not null default 0,
  last_attempted_at timestamptz,
  completed_at timestamptz,
  unique(user_id, lesson_id)
);

create table if not exists lesson_attempts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles(id) on delete cascade,
  lesson_id uuid not null references lessons(id) on delete cascade,
  score int not null,
  accuracy numeric(5,2) not null,
  xp_earned int not null default 0,
  duration_seconds int not null default 0,
  completed_at timestamptz not null default now()
);

create table if not exists exercise_attempts (
  id uuid primary key default gen_random_uuid(),
  lesson_attempt_id uuid not null references lesson_attempts(id) on delete cascade,
  user_id uuid not null references profiles(id) on delete cascade,
  exercise_id uuid not null references exercises(id) on delete cascade,
  user_answer jsonb not null,
  is_correct boolean not null,
  knowledge_tags text[] not null default '{}',
  created_at timestamptz not null default now()
);

create table if not exists learning_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles(id) on delete cascade,
  language_code text not null references languages(code) on delete cascade,
  session_type text not null default 'lesson',
  minutes_spent int not null default 1,
  recorded_at timestamptz not null default now()
);

create table if not exists user_vocabulary (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles(id) on delete cascade,
  vocabulary_id uuid not null references vocabulary(id) on delete cascade,
  is_bookmarked boolean not null default false,
  is_difficult boolean not null default false,
  mistake_count int not null default 0,
  mastery_level int not null default 0,
  notes text,
  updated_at timestamptz not null default now(),
  unique(user_id, vocabulary_id)
);

create table if not exists flashcard_decks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references profiles(id) on delete cascade,
  language_code text not null references languages(code) on delete cascade,
  title text not null,
  deck_type text not null default 'personal' check (deck_type in ('personal', 'lesson', 'topic', 'level', 'mistakes')),
  is_public boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists flashcards (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles(id) on delete cascade,
  deck_id uuid references flashcard_decks(id) on delete set null,
  vocabulary_id uuid references vocabulary(id) on delete set null,
  language_code text not null references languages(code) on delete cascade,
  front_text text not null,
  front_reading text,
  back_meaning text not null,
  example_text text,
  is_difficult boolean not null default false,
  source text not null default 'manual',
  -- FSRS fields
  state int not null default 0, -- 0:New, 1:Learning, 2:Review, 3:Relearning
  stability double precision not null default 0,
  difficulty double precision not null default 0,
  elapsed_days int not null default 0,
  scheduled_days int not null default 0,
  reps int not null default 0,
  lapses int not null default 0,
  due_at timestamptz not null default now(),
  last_review_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists review_logs (
  id uuid primary key default gen_random_uuid(),
  flashcard_id uuid not null references flashcards(id) on delete cascade,
  user_id uuid not null references profiles(id) on delete cascade,
  rating int not null check (rating between 1 and 4), -- 1:Again, 2:Hard, 3:Good, 4:Easy
  state int not null,
  scheduled_days int not null,
  elapsed_days int not null,
  reviewed_at timestamptz not null default now()
);

-- ------------------------------------------------------------------------------
-- 4. STORY MODE (Data-driven Visual Novel)
-- ------------------------------------------------------------------------------
create table if not exists stories (
  id uuid primary key default gen_random_uuid(),
  language_code text not null references languages(code) on delete cascade,
  title text not null,
  synopsis text not null,
  status content_status not null default 'draft',
  created_at timestamptz not null default now()
);

create table if not exists story_chapters (
  id uuid primary key default gen_random_uuid(),
  story_id uuid not null references stories(id) on delete cascade,
  chapter_number int not null,
  title text not null,
  mission_objective text not null,
  is_premium boolean not null default false,
  xp_reward int not null default 50,
  status content_status not null default 'draft'
);

create table if not exists story_scenes (
  id uuid primary key default gen_random_uuid(),
  chapter_id uuid not null references story_chapters(id) on delete cascade,
  title text not null,
  background_url text,
  order_index int not null default 0
);

create table if not exists dialogue_nodes (
  id uuid primary key default gen_random_uuid(),
  scene_id uuid not null references story_scenes(id) on delete cascade,
  speaker_name text not null,
  text_native text not null,
  text_reading text,
  text_vi text not null,
  audio_url text,
  is_checkpoint boolean not null default false,
  next_node_id uuid
);

create table if not exists dialogue_choices (
  id uuid primary key default gen_random_uuid(),
  node_id uuid not null references dialogue_nodes(id) on delete cascade,
  choice_text_native text not null,
  choice_text_vi text not null,
  condition_json jsonb,
  next_node_id uuid,
  is_optimal boolean not null default true,
  feedback_vi text
);

create table if not exists user_story_progress (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles(id) on delete cascade,
  chapter_id uuid not null references story_chapters(id) on delete cascade,
  current_node_id uuid,
  completed boolean not null default false,
  choices_history jsonb not null default '[]'::jsonb,
  updated_at timestamptz not null default now(),
  unique(user_id, chapter_id)
);

-- ------------------------------------------------------------------------------
-- 5. GAMIFICATION & SYSTEM
-- ------------------------------------------------------------------------------
create table if not exists achievements (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  title_vi text not null,
  description_vi text not null,
  xp_reward int not null default 50,
  badge_icon text not null default 'award'
);

create table if not exists user_achievements (
  user_id uuid not null references profiles(id) on delete cascade,
  achievement_id uuid not null references achievements(id) on delete cascade,
  unlocked_at timestamptz not null default now(),
  primary key (user_id, achievement_id)
);

create table if not exists quests (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  quest_type text not null check (quest_type in ('daily', 'weekly')),
  title_vi text not null,
  target_value int not null,
  xp_reward int not null default 30
);

create table if not exists user_quests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles(id) on delete cascade,
  quest_id uuid not null references quests(id) on delete cascade,
  progress_value int not null default 0,
  completed boolean not null default false,
  period_key text not null,
  unique(user_id, quest_id, period_key)
);

create table if not exists xp_transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles(id) on delete cascade,
  language_code text not null references languages(code) on delete cascade,
  amount int not null,
  source_type text not null,
  source_id text,
  created_at timestamptz not null default now()
);

create table if not exists game_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles(id) on delete cascade,
  language_code text not null references languages(code) on delete cascade,
  game_slug text not null,
  score int not null default 0,
  accuracy numeric(5,2) not null default 0,
  xp_earned int not null default 0,
  played_at timestamptz not null default now()
);

create table if not exists media_assets (
  id uuid primary key default gen_random_uuid(),
  uploaded_by uuid references profiles(id) on delete set null,
  bucket text not null default 'eastory-media',
  storage_path text not null,
  mime_type text not null,
  size_bytes bigint not null,
  created_at timestamptz not null default now()
);

create table if not exists ai_conversations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles(id) on delete cascade,
  language_code text not null references languages(code) on delete cascade,
  mode text not null default 'free_talk',
  persona text not null default 'friendly_tutor',
  created_at timestamptz not null default now()
);

create table if not exists ai_messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references ai_conversations(id) on delete cascade,
  role text not null check (role in ('user', 'assistant', 'system')),
  content text not null,
  tokens_used int not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles(id) on delete cascade unique,
  plan text not null default 'free' check (plan in ('free', 'premium_monthly', 'premium_yearly')),
  status text not null default 'active',
  current_period_end timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references profiles(id) on delete set null,
  action text not null,
  entity_type text not null,
  entity_id text,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists analytics_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references profiles(id) on delete set null,
  language_code text,
  event_name text not null,
  properties jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

-- ------------------------------------------------------------------------------
-- INDEXES
-- ------------------------------------------------------------------------------
create index if not exists idx_user_languages_user on user_languages(user_id, language_code);
create index if not exists idx_user_progress_user on user_progress(user_id, lesson_id);
create index if not exists idx_vocabulary_lang_term on vocabulary(language_code, term);
create index if not exists idx_exercises_lesson on exercises(lesson_id, order_index);
create index if not exists idx_flashcards_due on flashcards(user_id, language_code, due_at);
create index if not exists idx_exercise_attempts_user on exercise_attempts(user_id, created_at desc);
create index if not exists idx_analytics_event_name on analytics_events(event_name, created_at desc);

-- ------------------------------------------------------------------------------
-- ROW LEVEL SECURITY (RLS)
-- ------------------------------------------------------------------------------
create or replace function public.is_staff()
returns boolean
language sql
security definer
stable
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid()
      and role in ('super_admin', 'admin', 'content_editor', 'teacher')
  );
$$;

alter table profiles enable row level security;
alter table user_languages enable row level security;
alter table learning_preferences enable row level security;
alter table user_statistics enable row level security;
alter table user_progress enable row level security;
alter table lesson_attempts enable row level security;
alter table exercise_attempts enable row level security;
alter table learning_sessions enable row level security;
alter table user_vocabulary enable row level security;
alter table flashcard_decks enable row level security;
alter table flashcards enable row level security;
alter table review_logs enable row level security;
alter table courses enable row level security;
alter table units enable row level security;
alter table lessons enable row level security;
alter table exercises enable row level security;
alter table exercise_options enable row level security;
alter table vocabulary enable row level security;
alter table subscriptions enable row level security;

-- User own-data policies
create policy "Users view own profile" on profiles for select using (auth.uid() = id or public.is_staff());
create policy "Users update own profile" on profiles for update using (auth.uid() = id);
create policy "Users manage own languages" on user_languages for all using (auth.uid() = user_id);
create policy "Users manage own prefs" on learning_preferences for all using (auth.uid() = user_id);
create policy "Users manage own stats" on user_statistics for all using (auth.uid() = user_id);
create policy "Users manage own progress" on user_progress for all using (auth.uid() = user_id);
create policy "Users manage own lesson attempts" on lesson_attempts for all using (auth.uid() = user_id);
create policy "Users manage own exercise attempts" on exercise_attempts for all using (auth.uid() = user_id);
create policy "Users manage own sessions" on learning_sessions for all using (auth.uid() = user_id);
create policy "Users manage own vocab" on user_vocabulary for all using (auth.uid() = user_id);
create policy "Users manage own decks" on flashcard_decks for all using (auth.uid() = user_id or is_public = true);
create policy "Users manage own flashcards" on flashcards for all using (auth.uid() = user_id);
create policy "Users manage own review logs" on review_logs for all using (auth.uid() = user_id);
create policy "Users view own subscription" on subscriptions for select using (auth.uid() = user_id or public.is_staff());

-- Published content readable by authenticated & anon learners; full CRUD for staff
create policy "Read published courses" on courses for select using (status = 'published' or public.is_staff());
create policy "Staff manage courses" on courses for all using (public.is_staff());

create policy "Read published units" on units for select using (status = 'published' or public.is_staff());
create policy "Staff manage units" on units for all using (public.is_staff());

create policy "Read published lessons" on lessons for select using (status = 'published' or public.is_staff());
create policy "Staff manage lessons" on lessons for all using (public.is_staff());

create policy "Read exercises" on exercises for select using (true);
create policy "Staff manage exercises" on exercises for all using (public.is_staff());

create policy "Read exercise options" on exercise_options for select using (true);
create policy "Staff manage exercise options" on exercise_options for all using (public.is_staff());

create policy "Read vocabulary" on vocabulary for select using (true);
create policy "Staff manage vocabulary" on vocabulary for all using (public.is_staff());
