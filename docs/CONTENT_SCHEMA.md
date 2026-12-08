# Content Schema & Import Format — Eastory

Tất cả nội dung học tập được quản lý qua dữ liệu cấu trúc thống nhất, không hardcode trong UI components.

## 1. Cấu trúc phân cấp nội dung

```text
Language (zh | ja)
 └── Course (curriculum_version, is_demo, status)
      └── Unit (order_index, theme_slug)
           └── Lesson (lesson_type, xp_reward, status)
                ├── lesson_vocabulary -> Vocabulary[]
                ├── lesson_grammar -> GrammarPoint[]
                └── Exercises[] (exercise_type, prompt, options, answer, knowledge_tags)
```

## 2. Schema Exercise chuẩn

```json
{
  "exercise_type": "multiple_choice | true_false | match_pairs | fill_blank | word_ordering | listen_choose | translate_sentence | conversation_choice",
  "prompt": "Câu hỏi hoặc tình huống",
  "prompt_native": "你好！",
  "prompt_reading": "Nǐ hǎo!",
  "options": [
    { "id": "opt_1", "label": "Xin chào", "value": "xin_chao", "is_correct": true }
  ],
  "correct_answer": {
    "values": ["xin_chao"],
    "accepted_answers": ["xin chào", "chào bạn"]
  },
  "explanation": "你好 (nǐ hǎo) là cách chào phổ biến nhất trong tiếng Trung.",
  "hint": "Từ này dùng khi gặp mặt lịch sự.",
  "difficulty": 1,
  "audio_text": "你好",
  "knowledge_tags": ["greeting", "pinyin_tone_3"],
  "xp_reward": 10
}
```

## 3. Schema Vocabulary & Quy chuẩn ngôn ngữ

### Tiếng Trung (`zh`)
- `term`: Chữ Hán (VD: `你好`)
- `traditional_term`: Phồn thể nếu khác (VD: `你好` / `學習`)
- `reading_primary`: Pinyin có dấu thanh (`nǐ hǎo`)
- `reading_secondary`: Âm Hán Việt (`nhĩ hảo`)
- `radical`: Bộ thủ (`亻`)
- `stroke_count`: Số nét
- `level_tag`: Nhãn chương trình theo phiên bản (VD: `HSK1-demo`)

### Tiếng Nhật (`ja`)
- `term`: Từ tiếng Nhật (`食べる`, `こんにちは`)
- `reading_primary`: Kana (`たべる`, `こんにちは`)
- `reading_secondary`: Romaji (`taberu`, `konnichiwa`)
- `onyomi` / `kunyomi`: Âm On / Kun nếu là Kanji đơn
- `level_tag`: Nhãn tham khảo (VD: `JLPT-N5-ref`) — **luôn hiển thị chú thích mang tính tham khảo, không phải danh sách chính thức của kỳ thi JLPT**.

## 4. Quy chuẩn Import JSON / CSV (Admin)

Admin có thể import hàng loạt từ vựng hoặc câu hỏi thông qua JSON array hoặc CSV có header chuẩn:
- Vocabulary CSV headers: `language_code,term,reading_primary,reading_secondary,meaning_vi,part_of_speech,level_tag,example_native,example_reading,example_vi,radical,stroke_count`
- Mọi bản ghi import đều đi qua Zod schema validator trước khi ghi vào database.
