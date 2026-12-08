# AGENTS.md — Hướng dẫn kỹ thuật & quy tắc phát triển Eastory

Tài liệu này quy định kiến trúc, quy ước code và tiêu chuẩn chất lượng cho mọi kỹ sư và AI agent đóng góp vào Eastory.

## 1. Nguyên tắc cốt lõi

1. **Product-first & Real Persistence:** Không tạo UI tĩnh giả lập hành vi. Mọi tính năng trong phạm vi đang triển khai phải kết nối API server, validate bằng Zod, xử lý lỗi rõ ràng và lưu trữ dữ liệu bền vững.
2. **Honest Demo Labeling:** Dữ liệu mẫu tiếng Trung / tiếng Nhật phải được gắn cờ hoặc nhãn rõ là nội dung minh họa (Demo). Không tuyên bố danh sách từ vựng/Kanji là chuẩn JLPT/HSK chính thức nếu chỉ mang tính tham khảo.
3. **Feature-based Architecture:** Tách biệt UI Components, Business Logic / Engines, Data Access (Repositories), API Services và Domain Models. Không đặt business logic phức tạp trực tiếp trong React component.
4. **Data-driven Content:** Không hardcode nội dung bài học, câu hỏi hay kịch bản Story Mode vào component. Toàn bộ đi qua schema chuẩn và database/repository.
5. **Security by Default:** Không expose secret key (`SUPABASE_SERVICE_ROLE_KEY`, AI keys) ra client. Kiểm tra quyền (RBAC) ở backend/API và database RLS, không chỉ ẩn UI.

## 2. Cấu trúc code & quy ước

- **App Router (`src/app/`):**
  - `(public)/`: Landing, Giới thiệu, Khóa học, Pricing, Auth (`/login`, `/register`, `/forgot-password`).
  - `(workspace)/`: Learning Workspace (`/dashboard`, `/journey`, `/vocabulary`, `/flashcards`, `/writing`, `/listening`, `/speaking`, `/story`, `/games`, `/exam`, `/dictionary`, `/notebook`, `/ai`, `/achievements`, `/settings`, `/onboarding`).
  - `(admin)/admin/`: Admin Workspace (`/admin`, `/admin/users`, `/admin/courses`, `/admin/lessons`, `/admin/vocabulary`, `/admin/grammar`, `/admin/questions`, `/admin/stories`, `/admin/games`, `/admin/media`, `/admin/analytics`, `/admin/subscriptions`, `/admin/settings`).
  - `api/`: RESTful Next.js Route Handlers sử dụng Zod validation và repository abstraction.
- **Engines (`src/engines/`):**
  - `lesson/`: Đánh giá câu trả lời (hỗ trợ nhiều đáp án hợp lệ, chuẩn hóa Unicode/kana/pinyin), tính điểm, XP, phân tích knowledge tags.
  - `fsrs/`: Thuật toán Spaced Repetition (FSRS) tính stability, difficulty, scheduled_days, state (`New`, `Learning`, `Review`, `Relearning`).
  - `ai/`: AI Provider abstraction (chỉ chạy server-side; trả về trạng thái demo/chưa cấu hình rõ ràng nếu thiếu API key).
- **Repositories (`src/lib/repositories/`):**
  - Định nghĩa interface chung cho dữ liệu.
  - Triển khai `SupabaseRepository` (khi có Supabase env) và `LocalDevRepository` (file-backed JSON store tại `.eastory-dev/` trong local dev khi chưa kết nối Supabase).

## 3. Quy ước UI/UX

- Ngôn ngữ giao diện mặc định: **Tiếng Việt**.
- Bảng màu tuân thủ `docs/DESIGN_SYSTEM.md` (Light `#F7F6F2`, Surface `#FFFFFF`, Primary `#D94F45`, Dark `#0D0D0D`).
- Fonts: `Inter` (UI), `Noto Sans JP` (tiếng Nhật), `Noto Sans SC` (tiếng Trung).
- Đầy đủ loading skeleton, empty state, error state, keyboard navigation và responsive (Desktop sidebar + right rail khi phù hợp, Mobile bottom nav).

## 4. Checklist trước khi hoàn thành mỗi module

1. `pnpm typecheck` không lỗi.
2. `pnpm lint` không lỗi.
3. `pnpm test` (Vitest) pass toàn bộ unit & integration tests liên quan.
4. Kiểm tra responsive & runtime error (Playwright / dev server).
5. Cập nhật `TASKS.md` và các file trong `docs/` nếu có thay đổi kiến trúc.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
