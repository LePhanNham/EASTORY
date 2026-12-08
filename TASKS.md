# TASKS.md — Kế hoạch triển khai & Acceptance Criteria

## Phase 0 – Project Foundation

- [x] **T0.1 Khởi tạo tài liệu kiến trúc & đặc tả**
  - Acceptance Criteria: Đầy đủ `README.md`, `AGENTS.md`, `TASKS.md`, `.env.example`, và 7 file trong `docs/`.
- [x] **T0.2 Setup Next.js App Router, TypeScript, Tailwind CSS & Design System**
  - Acceptance Criteria: `pnpm typecheck` & `pnpm lint` chạy sạch; cấu hình font `Inter`, `Noto Sans JP`, `Noto Sans SC`; CSS tokens đúng Light (`#F7F6F2`, `#D94F45`, `#59866B`, `#D9A441`) và Dark (`#0D0D0D`).
- [x] **T0.3 Thiết kế Database Schema, RLS & Seed Data minh họa**
  - Acceptance Criteria: `supabase/migrations/0001_initial_schema.sql` có đầy đủ bảng User, Content, Activity, Story, Gamification, System + RLS; `supabase/seed.sql` và `src/lib/seed/demo-data.ts` đủ dữ liệu demo cho Tiếng Nhật & Tiếng Trung.
- [x] **T0.4 Setup Repository Abstraction (Supabase + Local Dev Adapter) & Testing**
  - Acceptance Criteria: Vitest & Playwright chạy được; repository hoạt động với cả Supabase config và chế độ Local Dev khi chưa có Supabase env.

## Phase 1 – Core Learning MVP

- [x] **T1.1 Public Pages (Landing, Giới thiệu, Khóa học, Pricing)**
  - Acceptance Criteria: Giao diện tiếng Việt chuẩn design system, responsive, nêu rõ dữ liệu demo và mô hình Freemium không khóa lượt học.
- [x] **T1.2 Authentication (Đăng nhập, Đăng ký, Quên mật khẩu, Session)**
  - Acceptance Criteria: Người dùng đăng ký, đăng nhập, đăng xuất thực tế; session cookie an toàn; tài khoản demo có sẵn để test nhanh; bảo vệ route private.
- [x] **T1.3 Onboarding Flow & Multi-language State**
  - Acceptance Criteria: Chọn ngôn ngữ (Trung/Nhật), trình độ, mục tiêu, thời gian/ngày, kiểm tra đầu vào tùy chọn; chuyển đổi ngôn ngữ giữ tiến độ độc lập.
- [x] **T1.4 Dashboard (Trung tâm điều hướng)**
  - Acceptance Criteria: Hiển thị lời chào theo ngôn ngữ, Daily Goal, Streak, XP/Level, từ đã học, từ cần ôn, biểu đồ tuần (Recharts), bài học gợi ý theo lỗi sai, layout desktop + bottom nav mobile.
- [x] **T1.5 Learning Journey Map**
  - Acceptance Criteria: Cây `Course → Unit → Lesson` tương tác với 5 trạng thái (`Locked`, `Available`, `In Progress`, `Completed`, `Mastered`), cho phép học lại bài đã hoàn thành.
- [x] **T1.6 Lesson Engine & Exercise Renderers**
  - Acceptance Criteria: Hỗ trợ 8 dạng câu hỏi (`multiple_choice`, `true_false`, `match_pairs`, `fill_blank`, `word_ordering`, `listen_choose`, `translate_sentence`, `conversation_choice`), chấm nhiều đáp án hợp lệ, lưu `exercise_attempts`, cộng XP & mở khóa bài tiếp theo.
- [x] **T1.7 Vocabulary & Language-specific Toggles**
  - Acceptance Criteria: Tra cứu, lọc, nghe TTS, bật/tắt Pinyin (Trung) hoặc Romaji/Furigana (Nhật), đánh dấu từ khó, thêm vào Flashcard.
- [x] **T1.8 Smart Flashcard & Thuật toán FSRS**
  - Acceptance Criteria: Ôn tập 4 mức (`Again`, `Hard`, `Good`, `Easy`), tính `due_at` theo FSRS, lưu `review_logs`, tự động thêm từ sai từ Lesson Engine, Import/Export CSV & JSON.
- [x] **T1.9 Admin Workspace (Quản lý nội dung & RBAC)**
  - Acceptance Criteria: Chặn user thường ở cả UI và API (`403`); cho phép Admin CRUD Course, Unit, Lesson, Vocabulary, Exercise, toggle Draft/Published, Preview bài học và Import CSV.
- [x] **T1.10 Kiểm thử toàn diện Phase 0 & Phase 1**
  - Acceptance Criteria: Unit tests (Lesson Engine, FSRS), Integration tests (`LocalDevRepository`), Playwright E2E cho luồng Đăng ký → Onboarding → Học bài → Flashcards → Vocabulary → Admin RBAC pass 100%.

## Phase 2 – Interactive Learning (Backlog)
- [ ] **T2.1 Writing Studio (Hanzi Writer + KanjiVG + Canvas)**
- [ ] **T2.2 Listening & Speaking Practice**
- [ ] **T2.3 Mini Games Framework (Phaser.js lazy-loaded)**
- [ ] **T2.4 Dictionary & Personal Notebook**

## Phase 3 – Advanced Experience (Backlog)
- [ ] **T3.1 Story Engine & Visual Novel Mode**
- [ ] **T3.2 AI Companion (Multi-provider server abstraction)**
- [ ] **T3.3 Cross Language Learning (Hán tự ↔ Kanji)**
- [ ] **T3.4 Exam Center (HSK & JLPT practice)**
