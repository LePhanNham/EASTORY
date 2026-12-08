# Software Architecture — Eastory

## 1. Kiến trúc tổng thể

Eastory áp dụng **Feature-based Modular Monolith** trên nền tảng Next.js App Router, tách rõ tầng giao diện (Presentation), tầng nghiệp vụ/engine (Domain & Engines), tầng truy cập dữ liệu (Repositories) và hạ tầng (Supabase / Local Dev Adapter).

```text
┌───────────────────────────────────────────────────────────────────┐
│                     Next.js App Router UI                         │
│   (public) Pages  │  (workspace) Learning  │  (admin) Backoffice  │
│   Zustand (UI/Audio/Display prefs) + TanStack Query + RHF/Zod     │
└───────────────────────────────┬───────────────────────────────────┘
                                │ HTTP JSON / Server Components
┌───────────────────────────────▼───────────────────────────────────┐
│                Next.js Route Handlers (/api/...)                  │
│        Auth Guard (Session + RBAC) + Zod Schema Validation        │
└───────────────┬───────────────────────────────┬───────────────────┘
                │                               │
┌───────────────▼───────────────┐ ┌─────────────▼───────────────────┐
│       Learning Engines        │ │      Application Services       │
│ - LessonEngine (grading/XP)   │ │ - ProgressService (streak/XP)   │
│ - FSRS Scheduler (4 ratings)  │ │ - EntitlementService (Freemium) │
│ - AudioService (TTS/WebAudio) │ │ - AnalyticsService (events)     │
│ - AIProvider (server-only)    │ │ - AdminContentService           │
└───────────────┬───────────────┘ └─────────────┬───────────────────┘
                └───────────────┬───────────────┘
                                │ Repository Interfaces
┌───────────────────────────────▼───────────────────────────────────┐
│                     Data Access Layer                             │
│  ┌─────────────────────────────┐ ┌──────────────────────────────┐ │
│  │ SupabaseRepository          │ │ LocalDevRepository           │ │
│  │ (PostgreSQL + RLS + Auth)   │ │ (.eastory-dev/ JSON + Cookie)│ │
│  └─────────────────────────────┘ └──────────────────────────────┘ │
└───────────────────────────────────────────────────────────────────┘
```

## 2. Tách biệt các lớp (Layer Boundaries)

1. **Domain Models (`src/types/domain.ts`):** Kiểu dữ liệu chuẩn cho User, Language, Course, Unit, Lesson, Exercise, Vocabulary, Flashcard, FSRS Card, Progress, Analytics Event, Subscription.
2. **Engines (`src/engines/`):** Pure TypeScript functions/classes, dễ unit test bằng Vitest:
   - `lesson/`: Đánh giá câu hỏi theo từng `ExerciseType`, chuẩn hóa chuỗi đa ngôn ngữ (xóa dấu thanh/khoảng trắng tùy chọn, hỗ trợ `accepted_answers`), tính XP và cập nhật knowledge tags yếu.
   - `fsrs/`: Tính toán khoảng thời gian ôn tập tiếp theo theo FSRS, cập nhật trạng thái thẻ và log đánh giá.
   - `audio/`: Wrapper cho Web Speech API (`zh-CN`, `ja-JP`) và Web Audio API (feedback âm thanh nhẹ khi đúng/sai/hoàn thành), fallback an toàn khi trình duyệt không hỗ trợ.
   - `ai/`: Interface `AIProvider` + `MockUnconfiguredProvider` (trả về thông báo rõ ràng trạng thái demo/chưa cấu hình, không giả lập AI thật).
3. **Repositories (`src/lib/repositories/`):**
   - `EastoryRepository` định nghĩa các phương thức CRUD và query theo domain.
   - Factory `getRepository()` tự động kiểm tra biến môi trường Supabase; nếu có đủ `NEXT_PUBLIC_SUPABASE_URL` và `NEXT_PUBLIC_SUPABASE_ANON_KEY`, dùng Supabase; nếu thiếu (trong môi trường phát triển cục bộ), dùng `LocalDevRepository` với dữ liệu seed sẵn.
4. **RBAC & Security:**
   - Mọi API `/api/admin/*` kiểm tra role trên server (`super_admin`, `admin`, `content_editor`, `teacher`).
   - Database Supabase áp dụng Row Level Security (RLS) cho dữ liệu người dùng và phân quyền quản trị.
   - Rate limiter in-memory/edge-ready cho các endpoint nhạy cảm (auth, AI, import).

## 3. Chiến lược Performance

- Lazy-load các module nặng (Phaser Mini Games, Hanzi Writer / KanjiVG stroke data, Recharts trên màn hình cần thiết).
- Prefetch dữ liệu bài học kế tiếp khi người dùng vào Learning Journey.
- Debounce search input (`300ms`) ở Vocabulary, Dictionary và Admin tables.
- Không truyền toàn bộ câu hỏi của cả khóa học về client; chỉ tải theo `lessonId` hoặc trang hiện tại.
