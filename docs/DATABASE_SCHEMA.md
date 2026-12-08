# Database Schema — Eastory

Database được thiết kế trên PostgreSQL (Supabase), hỗ trợ đa ngôn ngữ, tiến độ độc lập theo từng ngôn ngữ trên cùng một tài khoản, nội dung bài học hướng dữ liệu, FSRS flashcards, Story Mode, Gamification và Analytics.

File migration đầy đủ nằm tại `supabase/migrations/0001_initial_schema.sql`.

## 1. Nhóm bảng User & Personalization

| Bảng | Mục đích | Ghi chú thiết kế |
| --- | --- | --- |
| `profiles` | Hồ sơ người dùng mở rộng từ `auth.users` | Lưu `role`, `display_name`, `avatar_url`, `active_language_code`, `leaderboard_opt_in` |
| `languages` | Danh mục ngôn ngữ (`zh`, `ja`, ...) | Có `accent_color`, `native_name`, `is_active` |
| `user_languages` | Ngôn ngữ người dùng đang học | Tiến độ độc lập (`current_level`, `goal_type`, `daily_goal_minutes`, `onboarding_completed`) |
| `learning_preferences` | Tùy chọn hiển thị học tập | `show_pinyin`, `show_furigana`, `show_romaji`, `script_variant` (`simplified`/`traditional`), `sound_effects` |
| `user_progress` | Tiến độ từng bài học của user | `status` (`locked`, `available`, `in_progress`, `completed`, `mastered`), `best_score`, `attempts_count` |
| `user_statistics` | Thống kê tổng hợp theo ngôn ngữ | `total_xp`, `level`, `current_streak`, `longest_streak`, `last_study_date`, `weekly_minutes` |

## 2. Nhóm bảng Learning Content

| Bảng | Mục đích | Ghi chú thiết kế |
| --- | --- | --- |
| `courses` | Khóa học theo ngôn ngữ & phiên bản | Hỗ trợ `curriculum_version` (VD: `HSK-3.0-demo`, `JLPT-ref-demo`), `is_demo`, `status` (`draft`/`published`) |
| `units` | Chủ đề thực tế trong khóa học | `order_index`, `theme_slug`, `estimated_minutes` |
| `lessons` | Bài học thuộc Unit | `lesson_type` (`theory`, `practice`, `checkpoint`, `review`), `xp_reward`, `status` |
| `exercises` | Câu hỏi trong Lesson Engine | `exercise_type`, `prompt`, `correct_answer` (JSONB), `accepted_answers` (JSONB), `explanation`, `hint`, `knowledge_tags` |
| `exercise_options` | Phương án lựa chọn cho câu hỏi | `label`, `value`, `reading`, `audio_url`, `is_correct` |
| `vocabulary` | Kho từ vựng chuẩn hóa | Đa ngôn ngữ: `term`, `reading_primary` (pinyin/kana), `reading_secondary` (romaji/han_viet), `meaning_vi`, `pos`, `level_tag`, `radical`, `stroke_count` |
| `grammar_points` | Điểm ngữ pháp | `pattern`, `title_vi`, `explanation_vi`, `examples` (JSONB), `level_tag` |
| `characters` | Hán tự / Kanji / Kana | Hỗ trợ học nét viết và đối chiếu Cross-Language (`hanzi_kanji_link_key`) |
| `lesson_vocabulary` | Quan hệ N-N Lesson ↔ Vocabulary | Không trùng lặp dữ liệu từ vựng |
| `lesson_grammar` | Quan hệ N-N Lesson ↔ Grammar | Không trùng lặp dữ liệu ngữ pháp |

## 3. Nhóm bảng Learning Activity & FSRS

| Bảng | Mục đích | Ghi chú thiết kế |
| --- | --- | --- |
| `lesson_attempts` | Lịch sử làm bài học | `score`, `accuracy`, `xp_earned`, `duration_seconds`, `completed_at` |
| `exercise_attempts` | Chi tiết từng câu trả lời | Lưu `user_answer`, `is_correct`, `knowledge_tags` để phân tích điểm yếu |
| `learning_sessions` | Phiên học tính thời gian học tuần/ngày | `language_code`, `minutes_spent`, `session_type` |
| `user_vocabulary` | Trạng thái từ vựng của người dùng | `is_difficult`, `is_bookmarked`, `mistake_count`, `mastery_level` |
| `flashcard_decks` | Bộ thẻ (cá nhân, theo bài, chủ đề) | `deck_type`, `language_code`, `is_public` |
| `flashcards` | Thẻ FSRS của người dùng | `stability`, `difficulty`, `elapsed_days`, `scheduled_days`, `reps`, `lapses`, `state`, `due_at` |
| `review_logs` | Lịch sử ôn tập FSRS | `rating` (`1:Again`, `2:Hard`, `3:Good`, `4:Easy`), `reviewed_at`, `scheduled_days` |

## 4. Nhóm bảng Story, Gamification & System

- **Story:** `stories`, `story_chapters`, `story_scenes`, `dialogue_nodes`, `dialogue_choices`, `user_story_progress`
- **Gamification:** `achievements`, `user_achievements`, `quests`, `user_quests`, `xp_transactions`, `game_sessions`
- **System:** `media_assets`, `ai_conversations`, `ai_messages`, `subscriptions`, `audit_logs`, `analytics_events`

## 5. Indexes & Row Level Security (RLS)

- Index trên `(user_id, language_code)` cho tất cả bảng hoạt động học tập.
- Index trên `flashcards(user_id, due_at)` để truy vấn thẻ cần ôn tập nhanh.
- Index tìm kiếm từ vựng theo `language_code`, `term`, `reading_primary`, `meaning_vi`.
- **RLS:** Người học chỉ đọc/ghi dữ liệu của chính mình (`auth.uid() = user_id`), đọc nội dung có `status = 'published'`. Chỉ `super_admin`, `admin`, `content_editor` mới có quyền ghi vào bảng nội dung (`courses`, `units`, `lessons`, `exercises`, `vocabulary`, `grammar_points`).
