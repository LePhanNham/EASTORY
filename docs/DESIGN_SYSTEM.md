# Design System — Eastory

Phong cách thiết kế lấy cảm hứng từ **Linear** (gọn gàng, tập trung, phân cấp rõ), **Notion** (dễ đọc, cấu trúc mạch lạc), **Duolingo** (micro-interaction khuyến khích học tập) và **thẩm mỹ Đông Á** (giấy gạo ấm, mực ấn, khoảng trắng tĩnh tại).

## 1. Color Tokens

### Light Mode (Mặc định)
- **Background:** `#F7F6F2` (Warm Rice Paper)
- **Surface / Card:** `#FFFFFF`
- **Elevated / Subtle Surface:** `#F0EDE6`
- **Primary Text:** `#202124`
- **Secondary Text:** `#777777`
- **Border:** `#E6E3DC`
- **Primary (Cinnabar / Ấn triện đỏ):** `#D94F45` (Hover: `#C24138`)
- **Success (Jade / Ngọc bích):** `#59866B`
- **Warning (Amber / Hổ phách):** `#D9A441`
- **Danger:** `#C83E37`

### Dark Mode
- **Background:** `#0D0D0D`
- **Surface:** `#161616`
- **Border:** `#262626`
- **Primary Text:** `#F5F5F5`
- **Secondary Text:** `#A1A1AA`

### Language Accent Tokens
- **Tiếng Nhật (`ja`):** Indigo Ink `#3F5E96` (nền phụ nhạt `#EEF2F9`) — gợi nét chàm Nhật Bản.
- **Tiếng Trung (`zh`):** Terracotta Seal `#C84B31` (nền phụ nhạt `#FDF0ED`) — gợi ấn triện chu sa.

## 2. Typography

- **UI Font:** `Inter` (Latin & Tiếng Việt chuẩn dấu)
- **Japanese Font:** `Noto Sans JP` (hiển thị Kanji, Hiragana, Katakana sắc nét)
- **Chinese Font:** `Noto Sans SC` (hiển thị Hán tự giản thể/phồn thể rõ nét)
- **Scale:**
  - Page Title: `28px–32px`, `font-semibold`, tracking `-0.02em`
  - Section Heading: `18px–20px`, `font-semibold`
  - Body: `15px–16px`, line-height `1.6`
  - Learning Term Display (Kanji/Hanzi): `32px–48px`, `font-medium`, line-height `1.25`
  - Metadata / Caption: `12px–13px`, `#777777`

## 3. Layout & Spacing

- **Bán kính bo góc:** `10px–14px` cho card, `8px` cho button/input, tạo cảm giác thân thiện nhưng chín chắn.
- **Shadow & Border:** Ưu tiên border mảnh `1px solid #E6E3DC` và shadow siêu nhẹ; tránh gradient gắt và glassmorphism nặng.
- **Desktop Learning Shell:**
  - Left Sidebar (`240px`): Điều hướng chính + Language Switcher (`Tiếng Nhật` / `Tiếng Trung`).
  - Main Canvas (`max-w-4xl` / linh hoạt): Nội dung học tập tập trung.
  - Right Rail (`300px` trên Dashboard/Journey): Daily Goal, Streak, Flashcard due, XP/Level.
- **Mobile Learning Shell:**
  - Compact top header + Bottom Navigation (`5` mục cốt lõi: Tổng quan, Lộ trình, Từ vựng, Ôn tập, Thêm).

## 4. States & Micro-interactions

- Mọi dữ liệu bất đồng bộ đều có **Skeleton Loader**, **Empty State** có hành động tiếp theo, và **Error State** cho phép thử lại.
- Hoàn thành câu trả lời đúng: phản hồi vi chuyển động (scale nhẹ + viền `#59866B` + âm thanh nhẹ có thể tắt).
- Hoàn thành bài học: thẻ tổng kết XP, độ chính xác, streak cập nhật.
- Đầy đủ `focus-visible` ring, phím tắt (`1–4` chọn đáp án, `Enter` kiểm tra/tiếp tục, `Space` phát âm/lật thẻ).
