-- ==============================================================================
-- EASTORY - DEMO SEED DATA (Supabase PostgreSQL)
-- Ghi chú: Đây là dữ liệu minh họa (Demo) phục vụ trải nghiệm MVP,
-- không phải toàn bộ giáo trình HSK / JLPT chính thức.
-- ==============================================================================

insert into languages (code, name_vi, native_name, accent_color, is_active)
values
  ('ja', 'Tiếng Nhật', '日本語', '#3F5E96', true),
  ('zh', 'Tiếng Trung', '中文', '#C84B31', true)
on conflict (code) do nothing;

insert into courses (id, language_code, slug, title, description, level_label, curriculum_version, is_demo, status, order_index)
values
  ('11111111-1111-1111-1111-111111111101', 'ja', 'ja-n5-foundation-demo', 'Tiếng Nhật Sơ Cấp (Demo)', 'Khóa học minh họa từ chào hỏi đến gọi món tại Nhật Bản. Nội dung N5 mang tính tham khảo.', 'Sơ cấp · JLPT N5 (Tham khảo)', 'JLPT-N5-ref-demo-v1', true, 'published', 1),
  ('11111111-1111-1111-1111-111111111102', 'zh', 'zh-hsk1-foundation-demo', 'Tiếng Trung Giao Tiếp Cơ Bản (Demo)', 'Khóa học minh họa Pinyin, thanh điệu và hội thoại sinh hoạt theo khung HSK 1 (Demo).', 'Sơ cấp · HSK 1 (Demo)', 'HSK-1-demo-v1', true, 'published', 1)
on conflict (slug) do nothing;

insert into units (id, course_id, title, description, theme_slug, order_index, estimated_minutes, status)
values
  ('22222222-2222-2222-2222-222222222201', '11111111-1111-1111-1111-111111111101', 'Unit 1: Chào hỏi & Làm quen', 'Các câu chào cơ bản theo thời điểm trong ngày.', 'greetings', 1, 15, 'published'),
  ('22222222-2222-2222-2222-222222222202', '11111111-1111-1111-1111-111111111102', 'Unit 1: Pinyin, Thanh điệu & Chào hỏi', 'Làm quen thanh điệu cơ bản và chào hỏi lịch sự.', 'greetings', 1, 15, 'published')
on conflict do nothing;

insert into achievements (code, title_vi, description_vi, xp_reward, badge_icon)
values
  ('first_lesson', 'Bước chân đầu tiên', 'Hoàn thành bài học đầu tiên trên Eastory', 30, 'sparkles'),
  ('streak_3', 'Nhịp học 3 ngày', 'Duy trì chuỗi học 3 ngày liên tiếp', 50, 'flame'),
  ('fsrs_10', 'Trí nhớ bền vững', 'Ôn tập 10 thẻ Flashcard FSRS', 40, 'brain')
on conflict (code) do nothing;

insert into quests (code, quest_type, title_vi, target_value, xp_reward)
values
  ('daily_1_lesson', 'daily', 'Hoàn thành 1 bài học hôm nay', 1, 25),
  ('daily_5_cards', 'daily', 'Ôn tập 5 thẻ Flashcard FSRS', 5, 20),
  ('weekly_100_xp', 'weekly', 'Tích lũy 100 XP trong tuần', 100, 60)
on conflict (code) do nothing;
