# Eastory — Học tiếng Trung & tiếng Nhật qua câu chuyện

> **Eastory** là nền tảng web học tiếng Trung và tiếng Nhật dành cho người Việt, kết hợp lộ trình học bài bản (Language → Course → Unit → Lesson → Exercise), lặp lại ngắt quãng FSRS, luyện viết, AI Companion, Mini Games và Interactive Visual Novel (Story Mode).

## Trạng thái dự án

- **Phase 0 (Project Foundation):** Đang triển khai (kiến trúc, schema database, design system, Next.js App Router, auth, testing).
- **Phase 1 (Core Learning MVP):** Đang triển khai (Landing Page, Auth, Onboarding, Dashboard, Learning Journey, Lesson Engine, Vocabulary, Smart Flashcards FSRS, Admin Content Management).
- **Dữ liệu hiện tại:** Bao gồm bộ dữ liệu minh họa (Demo Seed Data) cho các bài học sơ cấp tiếng Nhật (N5 tham khảo) và tiếng Trung (HSK 1 tham khảo) để trải nghiệm đầy đủ luồng học tập, không phải giáo trình hoàn chỉnh.

## Tech Stack

- **Frontend:** Next.js (App Router), TypeScript, Tailwind CSS, shadcn/ui, Motion, Lucide Icons, Recharts
- **State & Forms:** Zustand, TanStack Query, React Hook Form, Zod
- **Backend & Data:** Next.js Route Handlers / Server Actions, Supabase (Auth, PostgreSQL, Storage, RLS)
- **Learning Engines:** Custom Lesson Engine, FSRS (`ts-fsrs` / FSRS-5 algorithm), Web Speech / Web Audio API
- **Testing:** Vitest, Playwright

## Cấu trúc thư mục chính

```text
├── docs/                  # Tài liệu sản phẩm, kiến trúc, DB, design system, API
├── supabase/
│   ├── migrations/        # SQL migrations + RLS policies
│   └── seed.sql           # Seed data minh họa (Demo)
├── src/
│   ├── app/               # Next.js App Router (Public, Learning, Admin, API)
│   ├── components/        # UI primitives & layout components
│   ├── features/          # Feature modules (auth, onboarding, dashboard, journey, lesson, vocabulary, flashcards, admin)
│   ├── engines/           # Core engines (lesson-engine, fsrs, audio, ai-provider)
│   ├── lib/               # Supabase clients, repositories, env, validation, utils
│   └── types/             # Domain models & database types
├── tests/                 # Unit, integration & E2E tests
├── AGENTS.md              # Hướng dẫn dành cho AI agents & kỹ sư
├── TASKS.md               # Danh sách task & acceptance criteria
└── .env.example           # Mẫu biến môi trường
```

## Bắt đầu nhanh (Local Development)

### 1. Cài đặt dependencies

```bash
pnpm install
```

### 2. Cấu hình môi trường

Sao chép `.env.example` thành `.env.local`:

```bash
cp .env.example .env.local
```

- **Chế độ Supabase (Khuyến nghị cho production/staging):** Điền `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY` và chạy migration trong `supabase/migrations/` cùng `supabase/seed.sql`.
- **Chế độ Local Dev Adapter (Khi chưa cấu hình Supabase):** Nếu để trống biến môi trường Supabase trong môi trường dev, ứng dụng tự động dùng adapter lưu trữ cục bộ (`.eastory-dev/`) thông qua Next.js Server APIs để bạn có thể đăng ký, onboarding, làm bài học, ôn flashcard FSRS và quản trị nội dung thực tế ngay lập tức.

### 3. Chạy ứng dụng

```bash
pnpm dev
```

### 4. Kiểm tra chất lượng

```bash
pnpm typecheck
pnpm lint
pnpm test
pnpm test:e2e
```
