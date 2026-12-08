# API Specification — Eastory (Phase 0 & Phase 1)

Tất cả API nằm dưới `/api/*`, sử dụng JSON, validate payload bằng Zod và trả về cấu trúc lỗi thống nhất:

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Mô tả lỗi bằng tiếng Việt"
  }
}
```

## 1. Auth & Session

| Method | Endpoint | Mô tả |
| --- | --- | --- |
| `POST` | `/api/auth/register` | Đăng ký tài khoản mới (`email`, `password`, `displayName`) |
| `POST` | `/api/auth/login` | Đăng nhập bằng email/password |
| `POST` | `/api/auth/logout` | Đăng xuất và xóa session |
| `POST` | `/api/auth/forgot-password` | Yêu cầu đặt lại mật khẩu |
| `GET` | `/api/auth/me` | Lấy hồ sơ user hiện tại, ngôn ngữ đang học, tùy chọn & thống kê |

## 2. Onboarding & Preferences

| Method | Endpoint | Mô tả |
| --- | --- | --- |
| `POST` | `/api/onboarding` | Lưu lựa chọn ngôn ngữ, trình độ, mục tiêu, thời gian học, kết quả placement check và khởi tạo lộ trình |
| `PATCH` | `/api/preferences` | Cập nhật `active_language_code`, bật/tắt Pinyin/Furigana/Romaji, theme, leaderboard opt-in |

## 3. Learning & Dashboard

| Method | Endpoint | Mô tả |
| --- | --- | --- |
| `GET` | `/api/dashboard` | Trả về thống kê dashboard theo ngôn ngữ đang chọn, bài học tiếp theo, thẻ cần ôn, gợi ý từ lỗi sai |
| `GET` | `/api/journey` | Trả về cây `Course → Unit → Lesson` kèm trạng thái tiến độ của user |
| `GET` | `/api/lessons/[lessonId]` | Lấy chi tiết bài học, từ vựng liên quan, ngữ pháp và danh sách exercises |
| `POST` | `/api/lessons/[lessonId]/submit` | Chấm điểm & lưu `lesson_attempt`, `exercise_attempts`, cộng XP, cập nhật streak, mở khóa bài tiếp theo, tự động thêm từ sai vào flashcard |

## 4. Vocabulary & Smart Flashcards (FSRS)

| Method | Endpoint | Mô tả |
| --- | --- | --- |
| `GET` | `/api/vocabulary` | Tìm kiếm, lọc từ vựng theo `language`, `level`, `query` |
| `POST` | `/api/vocabulary/[vocabId]/bookmark` | Lưu / đánh dấu từ khó hoặc thêm vào Flashcard deck |
| `GET` | `/api/flashcards` | Lấy danh sách thẻ (`dueOnly=true`, `deckType`, `language`) và thống kê retention |
| `POST` | `/api/flashcards` | Tạo thẻ cá nhân mới hoặc import hàng loạt JSON/CSV |
| `POST` | `/api/flashcards/[cardId]/review` | Chấm điểm FSRS (`rating: 1 | 2 | 3 | 4`) và lưu `review_log` |
| `GET` | `/api/flashcards/export` | Export bộ từ vựng/thẻ dạng JSON hoặc CSV |

## 5. Admin Workspace (RBAC Required)

Yêu cầu role thuộc `['super_admin', 'admin', 'content_editor', 'teacher']`. Trả về `403` nếu không đủ quyền.

| Method | Endpoint | Mô tả |
| --- | --- | --- |
| `GET / POST` | `/api/admin/courses` | Danh sách và tạo mới Course |
| `PATCH / DELETE` | `/api/admin/courses/[id]` | Cập nhật / publish / xóa Course |
| `POST / PATCH` | `/api/admin/units` | Tạo / cập nhật Unit |
| `POST / PATCH` | `/api/admin/lessons` | Tạo / cập nhật / publish Lesson |
| `GET / POST` | `/api/admin/vocabulary` | Quản lý & import JSON/CSV từ vựng |
| `POST / PATCH` | `/api/admin/exercises` | Tạo / cập nhật câu hỏi đa dạng |
| `GET` | `/api/admin/analytics` | Thống kê người dùng, bài học, độ chính xác câu hỏi |
