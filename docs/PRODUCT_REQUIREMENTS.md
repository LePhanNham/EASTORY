# Product Requirements Document (PRD) — Eastory

## 1. Tầm nhìn & Đối tượng người dùng

**Eastory** là nền tảng học tiếng Trung và tiếng Nhật cho người Việt, giải quyết vấn đề bỏ cuộc giữa chừng khi học ngoại ngữ chữ tượng hình bằng cách kết hợp:
- Lộ trình cấu trúc rõ ràng từ chưa biết gì (Kana/Pinyin) đến giao tiếp và luyện thi (HSK/JLPT tham khảo).
- Hệ thống lặp lại ngắt quãng FSRS ghi nhớ lâu dài.
- Học qua câu chuyện tương tác (Visual Novel / Story Mode) và Mini Games gắn trực tiếp với dữ liệu bài học.
- Đối chiếu Hán tự – Kanji – âm Hán Việt tận dụng lợi thế người Việt.

## 2. Phạm vi theo Phase

### Phase 0 – Project Foundation
- Tài liệu đặc tả, kiến trúc, database schema, design system, roadmap, task breakdown.
- Setup Next.js App Router, TypeScript, Tailwind CSS, shadcn/ui, Vitest, Playwright.
- Supabase schema + RLS + Seed data minh họa + Local Dev Adapter fallback.

### Phase 1 – Core Learning MVP (Triển khai thực tế đầy đủ)
1. **Public Pages:** Landing Page, Giới thiệu sản phẩm, Khám phá khóa học, Pricing (Freemium model), Đăng nhập, Đăng ký, Quên mật khẩu.
2. **Onboarding Flow:** Chọn ngôn ngữ (Tiếng Trung / Tiếng Nhật), trình độ hiện tại, mục tiêu học tập (giao tiếp, du lịch, công việc, du học, luyện thi), thời gian học mỗi ngày (5/10/15/30 phút), kiểm tra đầu vào tùy chọn. Lưu tiến độ độc lập theo từng ngôn ngữ.
3. **Dashboard:** Lời chào theo ngôn ngữ đang học, mục tiêu hôm nay, bài học đang dở, Daily Streak, XP & Level, số từ đã học, số từ cần ôn tập, biểu đồ thời gian học trong tuần, tiến độ khóa học, Daily Challenge, gợi ý ôn tập từ lỗi sai, truy cập nhanh.
4. **Learning Journey:** Bản đồ tiến trình `Language → Course → Unit → Lesson → Exercise` với trạng thái `Locked`, `Available`, `In Progress`, `Completed`, `Mastered`. Cho phép học lại bài đã hoàn thành.
5. **Lesson Engine:** Hỗ trợ nhiều dạng câu hỏi (Multiple Choice, True/False, Match Pairs, Fill in the Blank, Word Ordering, Listen and Choose, Translate Sentence, Conversation Choice...), lưu từng `exercise_attempt`, phân tích điểm yếu theo `knowledge_tags`, hỗ trợ nhiều đáp án hợp lệ cho câu hỏi tự do.
6. **Chinese & Japanese Learning Systems:**
   - Tiếng Trung: Bật/tắt Pinyin, âm Hán Việt, bộ thủ, thứ tự nét, giản/phồn thể, lộ trình HSK theo phiên bản.
   - Tiếng Nhật: Bật/tắt Romaji & Furigana, Hiragana/Katakana/Kanji (Onyomi/Kunyomi), lộ trình JLPT tham khảo (ghi rõ tính tham khảo).
7. **Smart Flashcard (FSRS):** Đánh giá `Again / Hard / Good / Easy`, tự động thêm từ trả lời sai, đánh dấu từ khó, tìm kiếm/lọc, thống kê ghi nhớ, Import/Export JSON/CSV, lưu `review_logs`.
8. **Admin Workspace (Core Content):** Quản lý khóa học, Unit, Lesson, Vocabulary, Exercise (Draft/Published, Preview), Import JSON/CSV, phân quyền backend (`super_admin`, `admin`, `content_editor`, `teacher`, `learner`).

### Phase 2 – Interactive Learning (Khung route + Roadmap tiếp theo)
- Writing Studio (Hanzi Writer / KanjiVG + Canvas), Listening, Speaking, Gamification mở rộng, Mini Games Framework (Phaser/Canvas), Dictionary & Personal Notebook.

### Phase 3 – Advanced Experience
- Story Engine & Interactive Visual Novel, AI Companion (multi-provider server abstraction), Cross Language Learning (Hán tự ↔ Kanji), Exam Center (HSK/JLPT practice vs official disclaimer).

### Phase 4 – Product Expansion
- Subscription billing thực tế, Advanced Analytics, PWA, Community, mở rộng thêm ngôn ngữ (Hàn, Anh...).

## 3. Ràng buộc chất lượng & Tuân thủ

- Không dùng cơ chế giới hạn lượt học (hearts/energy) gây cản trở việc học.
- Cho phép tắt Leaderboard và yếu tố cạnh tranh trong Settings.
- Mọi nội dung luyện thi / từ vựng theo cấp độ phải ghi chú rõ nguồn tham khảo / demo khi chưa phải đề thi chính thức.
- Hỗ trợ xóa/quản lý dữ liệu cá nhân và bảo vệ thông tin riêng tư.
