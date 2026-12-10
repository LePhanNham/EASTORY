-- ==============================================================================
-- EASTORY - POSTGRESQL 16 STANDALONE / PRODUCTION SCHEMA
-- ==============================================================================

create table if not exists languages (
  code text primary key,
  name_vi text not null,
  native_name text not null,
  accent_color text not null,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists profiles (
  id text primary key,
  email text not null unique,
  password_hash text not null,
  display_name text not null,
  role text not null default 'learner',
  active_language_code text not null references languages(code) default 'ja',
  leaderboard_opt_in boolean not null default true,
  theme text not null default 'light',
  plan text not null default 'free',
  created_at timestamptz not null default now()
);

create table if not exists user_languages (
  id text primary key,
  user_id text not null references profiles(id) on delete cascade,
  language_code text not null references languages(code) on delete cascade,
  current_level text not null default 'beginner',
  goal_type text not null default 'communication',
  daily_goal_minutes int not null default 10,
  placement_score int,
  onboarding_completed boolean not null default false,
  started_at timestamptz not null default now(),
  unique(user_id, language_code)
);

create table if not exists learning_preferences (
  user_id text primary key references profiles(id) on delete cascade,
  show_pinyin boolean not null default true,
  show_furigana boolean not null default true,
  show_romaji boolean not null default true,
  script_variant text not null default 'simplified',
  sound_effects boolean not null default true,
  auto_play_audio boolean not null default false
);

create table if not exists user_statistics (
  user_id text not null references profiles(id) on delete cascade,
  language_code text not null references languages(code) on delete cascade,
  total_xp int not null default 0,
  level int not null default 1,
  current_streak int not null default 0,
  longest_streak int not null default 0,
  last_study_date text,
  weekly_minutes jsonb not null default '[0,0,0,0,0,0,0]'::jsonb,
  today_minutes int not null default 0,
  primary key (user_id, language_code)
);

create table if not exists courses (
  id text primary key,
  language_code text not null references languages(code) on delete cascade,
  slug text not null unique,
  title text not null,
  description text not null,
  level_label text not null,
  curriculum_version text not null default 'demo-v1',
  is_demo boolean not null default true,
  status text not null default 'published',
  order_index int not null default 0
);

create table if not exists units (
  id text primary key,
  course_id text not null references courses(id) on delete cascade,
  title text not null,
  description text not null default '',
  theme_slug text not null default 'general',
  order_index int not null default 0,
  estimated_minutes int not null default 15,
  episode_meta jsonb,
  status text not null default 'published'
);

alter table units add column if not exists episode_meta jsonb;

create table if not exists lessons (
  id text primary key,
  unit_id text not null references units(id) on delete cascade,
  title text not null,
  description text not null default '',
  lesson_type text not null default 'practice',
  theory_markdown text not null default '',
  xp_reward int not null default 25,
  estimated_minutes int not null default 5,
  order_index int not null default 0,
  is_premium boolean not null default false,
  status text not null default 'published'
);

create table if not exists vocabulary (
  id text primary key,
  language_code text not null references languages(code) on delete cascade,
  term text not null,
  traditional_term text,
  reading_primary text not null,
  reading_secondary text,
  meaning_vi text not null,
  part_of_speech text not null default 'noun',
  level_tag text not null default 'demo',
  han_viet text,
  pitch jsonb not null default '[]'::jsonb,
  radical text,
  stroke_count int,
  onyomi text,
  kunyomi text,
  example_native text,
  example_reading text,
  example_vi text,
  topic_slug text not null default 'communication_actions',
  topic_label_vi text not null default 'Giao tiếp & Hành động',
  is_demo boolean not null default false
);

alter table vocabulary add column if not exists topic_slug text not null default 'communication_actions';
alter table vocabulary add column if not exists topic_label_vi text not null default 'Giao tiếp & Hành động';
create index if not exists idx_vocab_lang_topic on vocabulary(language_code, topic_slug);

create table if not exists grammar_points (
  id text primary key,
  language_code text not null references languages(code) on delete cascade,
  pattern text not null,
  reading text,
  romaji text,
  formation text,
  title_vi text not null,
  explanation_vi text not null,
  notes_en text,
  register_tag text,
  nuance_vi text,
  contrast_vi text,
  level_tag text not null default 'demo',
  tags jsonb not null default '[]'::jsonb,
  examples jsonb not null default '[]'::jsonb
);

alter table grammar_points add column if not exists register_tag text;
alter table grammar_points add column if not exists nuance_vi text;
alter table grammar_points add column if not exists contrast_vi text;

create table if not exists kanji_entries (
  glyph text primary key,
  level text not null,
  level_tag text not null,
  han_viet text not null default '',
  onyomi text not null default '',
  kunyomi text not null default '',
  stroke_count int
);

create table if not exists character_strokes (
  glyph text primary key,
  language_code text not null references languages(code) on delete cascade,
  stroke_count int not null default 0,
  paths jsonb not null default '[]'::jsonb,
  medians jsonb not null default '[]'::jsonb,
  view_box text not null default '0 0 109 109',
  source text not null default 'kanjivg',
  updated_at timestamptz not null default now()
);

create table if not exists stories (
  id text primary key,
  language_code text not null references languages(code) on delete cascade,
  title text not null,
  synopsis text not null,
  cover_theme text not null default 'tokyo',
  status text not null default 'published'
);

create table if not exists story_chapters (
  id text primary key,
  story_id text not null references stories(id) on delete cascade,
  chapter_number int not null,
  title text not null,
  setting_location text not null,
  mission_objective text not null,
  xp_reward int not null default 60,
  status text not null default 'published'
);

create table if not exists dialogue_nodes (
  id text primary key,
  chapter_id text not null references story_chapters(id) on delete cascade,
  order_index int not null default 0,
  speaker_name text not null,
  speaker_role text not null default 'npc',
  text_native text not null,
  text_reading text,
  text_vi text not null,
  is_ending boolean not null default false,
  next_node_id text
);

create table if not exists dialogue_choices (
  id text primary key,
  node_id text not null references dialogue_nodes(id) on delete cascade,
  choice_text_native text not null,
  choice_text_reading text,
  choice_text_vi text not null,
  next_node_id text not null,
  is_optimal boolean not null default true,
  feedback_vi text not null default ''
);

create table if not exists user_story_progress (
  user_id text not null references profiles(id) on delete cascade,
  chapter_id text not null references story_chapters(id) on delete cascade,
  current_node_id text,
  completed boolean not null default false,
  updated_at timestamptz not null default now(),
  primary key (user_id, chapter_id)
);

create table if not exists cross_language_items (
  id text primary key,
  glyph text not null,
  zh_simplified text not null,
  zh_traditional text not null,
  zh_pinyin text not null,
  han_viet text not null,
  ja_word text not null,
  ja_kana text not null,
  ja_onyomi text not null default '',
  ja_kunyomi text not null default '',
  zh_meaning_vi text not null,
  ja_meaning_vi text not null,
  is_false_friend boolean not null default false,
  comparison_note_vi text not null default ''
);

create table if not exists grammar_clusters (
  id text primary key,
  pattern text not null,
  level_tag text not null,
  formation_vi text not null,
  meaning_vi text not null,
  nuance_diff_vi text not null default '',
  example_ja text not null,
  example_furigana text,
  example_vi text not null
);

create table if not exists game_sessions (
  id text primary key,
  user_id text not null references profiles(id) on delete cascade,
  language_code text not null references languages(code) on delete cascade,
  game_slug text not null,
  score int not null default 0,
  accuracy int not null default 0,
  xp_earned int not null default 0,
  played_at timestamptz not null default now()
);

create table if not exists exam_attempts (
  id text primary key,
  user_id text not null references profiles(id) on delete cascade,
  language_code text not null references languages(code) on delete cascade,
  level_tag text not null,
  mode text not null default 'practice',
  score int not null default 0,
  total_questions int not null default 0,
  accuracy int not null default 0,
  duration_seconds int not null default 0,
  weak_tags jsonb not null default '[]'::jsonb,
  completed_at timestamptz not null default now()
);

create table if not exists lesson_vocabulary (
  lesson_id text not null references lessons(id) on delete cascade,
  vocabulary_id text not null references vocabulary(id) on delete cascade,
  order_index int not null default 0,
  primary key (lesson_id, vocabulary_id)
);

create table if not exists lesson_grammar (
  lesson_id text not null references lessons(id) on delete cascade,
  grammar_id text not null references grammar_points(id) on delete cascade,
  order_index int not null default 0,
  primary key (lesson_id, grammar_id)
);

create table if not exists exercises (
  id text primary key,
  lesson_id text not null references lessons(id) on delete cascade,
  exercise_type text not null,
  prompt text not null,
  prompt_native text,
  prompt_reading text,
  options jsonb not null default '[]'::jsonb,
  correct_answer jsonb not null,
  accepted_answers jsonb not null default '[]'::jsonb,
  explanation text not null default '',
  hint text,
  difficulty int not null default 1,
  audio_text text,
  knowledge_tags jsonb not null default '[]'::jsonb,
  vocabulary_id text references vocabulary(id) on delete set null,
  challenge_tag text,
  xp_reward int not null default 10,
  order_index int not null default 0
);

alter table exercises add column if not exists challenge_tag text;

create table if not exists user_progress (
  user_id text not null references profiles(id) on delete cascade,
  lesson_id text not null references lessons(id) on delete cascade,
  status text not null default 'available',
  best_score int not null default 0,
  attempts_count int not null default 0,
  completed_at timestamptz,
  primary key (user_id, lesson_id)
);

create table if not exists lesson_attempts (
  id text primary key,
  user_id text not null references profiles(id) on delete cascade,
  lesson_id text not null references lessons(id) on delete cascade,
  score int not null,
  accuracy int not null,
  xp_earned int not null default 0,
  duration_seconds int not null default 0,
  completed_at timestamptz not null default now()
);

create table if not exists exercise_attempts (
  id text primary key,
  lesson_attempt_id text not null references lesson_attempts(id) on delete cascade,
  user_id text not null references profiles(id) on delete cascade,
  exercise_id text not null references exercises(id) on delete cascade,
  is_correct boolean not null,
  knowledge_tags jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists user_vocabulary (
  user_id text not null references profiles(id) on delete cascade,
  vocabulary_id text not null references vocabulary(id) on delete cascade,
  is_bookmarked boolean not null default false,
  is_difficult boolean not null default false,
  mistake_count int not null default 0,
  notes text,
  primary key (user_id, vocabulary_id)
);

create table if not exists flashcards (
  id text primary key,
  user_id text not null references profiles(id) on delete cascade,
  vocabulary_id text references vocabulary(id) on delete set null,
  language_code text not null references languages(code) on delete cascade,
  deck_type text not null default 'personal',
  deck_name text not null default 'Cá nhân',
  front_text text not null,
  front_reading text,
  back_meaning text not null,
  example_text text,
  is_difficult boolean not null default false,
  source text not null default 'manual',
  state int not null default 0,
  stability double precision not null default 0,
  difficulty double precision not null default 0,
  elapsed_days int not null default 0,
  scheduled_days int not null default 0,
  reps int not null default 0,
  lapses int not null default 0,
  due_at timestamptz not null default now(),
  last_review_at timestamptz
);

create table if not exists review_logs (
  id text primary key,
  flashcard_id text not null references flashcards(id) on delete cascade,
  user_id text not null references profiles(id) on delete cascade,
  rating int not null,
  state int not null,
  scheduled_days int not null,
  elapsed_days int not null,
  reviewed_at timestamptz not null default now()
);

create table if not exists analytics_events (
  id text primary key,
  user_id text references profiles(id) on delete set null,
  language_code text,
  event_name text not null,
  properties jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists user_rpg_profile (
  user_id text not null references profiles(id) on delete cascade,
  language_code text not null references languages(code) on delete cascade,
  persona_title text not null default 'Du học sinh tập sự',
  reputation_score int not null default 25,
  tone_mastery int not null default 30,
  cultural_iq int not null default 25,
  best_combo int not null default 0,
  updated_at timestamptz not null default now(),
  primary key (user_id, language_code)
);

create table if not exists hanko_seals (
  id text primary key,
  language_code text not null references languages(code) on delete cascade,
  kanji_seal text not null,
  title_vi text not null,
  district_name text not null,
  subtitle_vi text not null,
  lore_vi text not null,
  unlock_condition_type text not null,
  unlock_ref_id text,
  ink_color text not null default '#D94F45',
  order_index int not null default 0
);

create table if not exists user_hanko_seals (
  user_id text not null references profiles(id) on delete cascade,
  seal_id text not null references hanko_seals(id) on delete cascade,
  unlocked_at timestamptz not null default now(),
  primary key (user_id, seal_id)
);

create table if not exists cultural_situations (
  id text primary key,
  language_code text not null references languages(code) on delete cascade,
  seq_number int not null,
  title_vi text not null,
  topic_category text not null,
  level_tag text not null default 'Sơ cấp',
  setting_vi text not null,
  key_phrase text not null,
  key_reading text not null,
  key_meaning_vi text not null,
  grammar_note_vi text not null,
  tip_vi text not null,
  vocab_focus jsonb not null default '[]'::jsonb,
  source_name text not null,
  source_url text not null
);

create table if not exists writing_radicals (
  glyph text primary key,
  name_vi text not null,
  origin_vi text not null,
  stroke_order_rule_vi text not null,
  examples_ja jsonb not null default '[]'::jsonb,
  examples_zh jsonb not null default '[]'::jsonb,
  source_url text not null,
  order_index int not null default 0
);

create index if not exists idx_situations_lang_topic on cultural_situations(language_code, topic_category);

create index if not exists idx_vocab_lang_level on vocabulary(language_code, level_tag);
create index if not exists idx_vocab_term on vocabulary(term);
create index if not exists idx_grammar_lang_level on grammar_points(language_code, level_tag);
create index if not exists idx_kanji_level on kanji_entries(level_tag);
create index if not exists idx_exercises_lesson on exercises(lesson_id, order_index);
create index if not exists idx_flashcards_user_lang_due on flashcards(user_id, language_code, due_at);
create index if not exists idx_exercise_attempts_user on exercise_attempts(user_id, created_at desc);
create index if not exists idx_analytics_created on analytics_events(created_at desc);
