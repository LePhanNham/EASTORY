# Development Roadmap — Eastory

## Phase 0 – Project Foundation (Hoàn tất trong đợt khởi tạo)
- Phân tích yêu cầu, kiến trúc Feature-based, thiết kế Database Schema & RLS.
- Thiết lập bộ tài liệu (`README.md`, `AGENTS.md`, `docs/*`, `TASKS.md`, `.env.example`).
- Khởi tạo Next.js (App Router + TypeScript + Tailwind + shadcn tokens + Vitest + Playwright).
- Chuẩn bị Supabase migrations + demo seed data + Local Dev Adapter.

## Phase 1 – Core Learning MVP (Triển khai đầy đủ ngay)
- **Public Experience:** Landing Page, Giới thiệu, Khám phá khóa học, Pricing (Freemium), Đăng nhập, Đăng ký, Quên mật khẩu.
- **Onboarding & Multi-language Profile:** Chọn ngôn ngữ, trình độ, mục tiêu, thời gian học/ngày, kiểm tra đầu vào tùy chọn; lưu tiến độ độc lập theo ngôn ngữ.
- **Dashboard:** Lời chào bản địa hóa, mục tiêu hôm nay, bài học hiện tại, streak, XP/level, từ đã học/cần ôn, biểu đồ tuần (Recharts), Daily Challenge, gợi ý từ lỗi sai.
- **Learning Journey:** Bản đồ tiến trình `Course → Unit → Lesson` với 5 trạng thái (`Locked`, `Available`, `In Progress`, `Completed`, `Mastered`), học lại bài cũ.
- **Lesson Engine:** Hỗ trợ nhiều Exercise Types (Multiple Choice, True/False, Match Pairs, Fill in the Blank, Word Ordering, Listen and Choose, Translate Sentence, Conversation Choice), hỗ trợ nhiều đáp án hợp lệ, lưu `exercise_attempts`, tính XP & cập nhật độ yếu knowledge tags.
- **Language-specific Controls:** Bật/tắt Pinyin (Trung), Romaji & Furigana (Nhật), hiển thị bộ thủ / âm Hán Việt / Onyomi-Kunyomi.
- **Smart Flashcard (FSRS):** Lịch ôn tập FSRS (`Again`, `Hard`, `Good`, `Easy`), tự động thêm từ sai, đánh dấu từ khó, lọc/tìm kiếm, thống kê ghi nhớ, Import/Export JSON & CSV.
- **Admin Workspace (MVP):** Quản lý Khóa học, Unit, Lesson, Từ vựng, Câu hỏi (Draft/Published, Preview, Import JSON/CSV), kiểm tra RBAC ở API.

## Phase 2 – Interactive Learning (Khung điều hướng & kế hoạch kế tiếp)
- Writing Studio (Hanzi Writer + KanjiVG + Canvas stroke practice).
- Listening & Speaking Studio (Web Audio / Speech Recognition / Shadowing).
- Mini Games Framework (Phaser.js lazy-loaded: Character Match, Word Drop, Tone Challenge...).
- Integrated Dictionary & Personal Notebook.
- Gamification mở rộng (Daily/Weekly Quests, Badges, Optional Leaderboard).

## Phase 3 – Advanced Experience
- Story Engine (data-driven branching dialogue + Visual Node Editor trong Admin).
- Story Mode (Nhật Bản 8 chương, Trung Quốc 7 chương).
- AI Companion (multi-provider server abstraction, rate limiting, token cap).
- Cross Language Learning (Hán tự ↔ Kanji đối chiếu có phân biệt false friends).
- Exam Center (HSK & JLPT mock/practice tests với ghi chú phân biệt đề chính thức).

## Phase 4 – Product Expansion
- Thanh toán & Subscription thực tế, Advanced Retention Analytics, Community, PWA offline sync, mở rộng ngôn ngữ thứ 3+.
