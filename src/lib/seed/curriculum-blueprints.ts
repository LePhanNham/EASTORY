import type { LanguageCode } from "@/types/domain";

export interface BlueprintLesson {
  id: string;
  title: string;
  description: string;
  lesson_type: "theory" | "practice" | "checkpoint" | "review";
  focus_summary_vi: string;
  grammar_hints?: string[];
}

export interface BlueprintUnit {
  id: string;
  title: string;
  description: string;
  theme_slug: string;
  estimated_minutes: number;
  lessons: BlueprintLesson[];
}

export interface BlueprintCourse {
  id: string;
  language_code: LanguageCode;
  slug: string;
  title: string;
  description: string;
  level_label: string;
  curriculum_version: string;
  is_demo: boolean;
  order_index: number;
  vocab_level_tag: string;
  units: BlueprintUnit[];
}

export const KANA_LESSONS_ROWS: Array<{
  id: string;
  title: string;
  description: string;
  unitId: string;
  items: Array<{ kana: string; romaji: string; hint: string }>;
}> = [
  {
    id: "lesson-ja-kana-1",
    unitId: "unit-ja-kana-1",
    title: "Hiragana 1: Nguyên âm (あ〜お) & Hàng K (か〜こ)",
    description: "Làm quen 5 nguyên âm nền tảng và 5 âm hàng K (10 chữ).",
    items: [
      { kana: "あ", romaji: "a", hint: "Giống chữ 'a' có nét vòng" },
      { kana: "い", romaji: "i", hint: "Hai nét đứng song song" },
      { kana: "う", romaji: "u", hint: "Nét cong như chữ u nghiêng" },
      { kana: "え", romaji: "e", hint: "Giống người đang chạy" },
      { kana: "お", romaji: "o", hint: "Có nét chấm bên phải" },
      { kana: "か", romaji: "ka", hint: "Nét phẩy cắt ngang" },
      { kana: "き", romaji: "ki", hint: "Giống chiếc chìa khóa (key)" },
      { kana: "く", romaji: "ku", hint: "Mỏ chim cúc cu (<)" },
      { kana: "け", romaji: "ke", hint: "Nét đứng + chữ thập nghiêng" },
      { kana: "こ", romaji: "ko", hint: "Hai nét ngang song song" },
    ],
  },
  {
    id: "lesson-ja-kana-2",
    unitId: "unit-ja-kana-1",
    title: "Hiragana 2: Hàng S (さ〜そ) & Hàng T (た〜と)",
    description: "Thuộc trọn bộ 10 chữ hàng S và hàng T; chú ý し (shi), ち (chi), つ (tsu).",
    items: [
      { kana: "さ", romaji: "sa", hint: "Giống き nhưng chỉ có 1 gạch ngang" },
      { kana: "し", romaji: "shi", hint: "Móc câu, đọc là 'shi'" },
      { kana: "す", romaji: "su", hint: "Vòng xoắn ở giữa" },
      { kana: "せ", romaji: "se", hint: "Ngang dài + hai nét dọc" },
      { kana: "そ", romaji: "so", hint: "Nét ziczac một mạch" },
      { kana: "た", romaji: "ta", hint: "Giống chữ 'ta'" },
      { kana: "ち", romaji: "chi", hint: "Giống số 5, đọc là 'chi'" },
      { kana: "つ", romaji: "tsu", hint: "Ngọn sóng nhỏ (tsunami)" },
      { kana: "て", romaji: "te", hint: "Giống chữ T cong" },
      { kana: "と", romaji: "to", hint: "Nét chéo + vòng cong (ngón chân toe)" },
    ],
  },
  {
    id: "lesson-ja-kana-3",
    unitId: "unit-ja-kana-1",
    title: "Hiragana 3: Hàng N (な〜の) & Hàng H (は〜ほ)",
    description: "Thuộc trọn bộ 10 chữ hàng N và hàng H; chú ý ふ (fu) và trợ từ は.",
    items: [
      { kana: "な", romaji: "na", hint: "Chữ thập + nút thắt" },
      { kana: "に", romaji: "ni", hint: "Nét đứng + こ (giống đầu gối knee)" },
      { kana: "ぬ", romaji: "nu", hint: "Vòng xoắn có đuôi (noodles)" },
      { kana: "ね", romaji: "ne", hint: "Giống con mèo cuộn đuôi (neko)" },
      { kana: "の", romaji: "no", hint: "Vòng tròn xoắn vào trong" },
      { kana: "は", romaji: "ha", hint: "Đọc là 'wa' khi làm trợ từ" },
      { kana: "ひ", romaji: "hi", hint: "Giống nụ cười (hi-hi)" },
      { kana: "ふ", romaji: "fu", hint: "Núi Phú Sĩ + 2 chấm hai bên" },
      { kana: "へ", romaji: "he", hint: "Đỉnh núi nhọn, đọc 'e' khi làm trợ từ" },
      { kana: "ほ", romaji: "ho", hint: "Giống は nhưng có 2 gạch ngang" },
    ],
  },
  {
    id: "lesson-ja-kana-4",
    unitId: "unit-ja-kana-1",
    title: "Hiragana 4: Hàng M (ま〜も) & Hàng Y (や・ゆ・よ)",
    description: "Hoàn thành 8 chữ hàng M và Y; chú ý phân biệt ま/も và ゆ.",
    items: [
      { kana: "ま", romaji: "ma", hint: "Hai gạch ngang + vòng thắt nút" },
      { kana: "み", romaji: "mi", hint: "Giống số 21 nối liền" },
      { kana: "む", romaji: "mu", hint: "Hình mặt bò (moo)" },
      { kana: "め", romaji: "me", hint: "Giống ぬ nhưng không có nút thắt" },
      { kana: "も", romaji: "mo", hint: "Lưỡi câu có 2 gạch ngang (more)" },
      { kana: "や", romaji: "ya", hint: "Đầu bò yak" },
      { kana: "ゆ", romaji: "yu", hint: "Hình con cá (u)" },
      { kana: "よ", romaji: "yo", hint: "Giống cái yo-yo" },
    ],
  },
  {
    id: "lesson-ja-kana-5",
    unitId: "unit-ja-kana-1",
    title: "Hiragana 5: Hàng R (ら〜ろ) & W/N (わ・を・ん)",
    description: "Hoàn thành trọn vẹn 46 chữ Hiragana cơ bản.",
    items: [
      { kana: "ら", romaji: "ra", hint: "Giống số 5 mềm" },
      { kana: "り", romaji: "ri", hint: "Hai nét đứng song song (reed)" },
      { kana: "る", romaji: "ru", hint: "Số 3 có vòng tròn ở đuôi" },
      { kana: "れ", romaji: "re", hint: "Giống ね nhưng đuôi hất ra" },
      { kana: "ろ", romaji: "ro", hint: "Giống る nhưng không có vòng" },
      { kana: "わ", romaji: "wa", hint: "Giống れ nhưng bụng tròn to" },
      { kana: "を", romaji: "wo", hint: "Trợ từ tân ngữ, đọc là 'o'" },
      { kana: "ん", romaji: "n", hint: "Âm mũi đứng cuối âm tiết" },
    ],
  },
  {
    id: "lesson-ja-kana-6",
    unitId: "unit-ja-kana-2",
    title: "Biến âm Hiragana: Dakuten (゛) & Handakuten (゜)",
    description: "Nắm trọn 25 biến âm hữu thanh: K→G, S→Z, T→D, H→B/P.",
    items: [
      { kana: "が", romaji: "ga", hint: "か + ゛ = ga" },
      { kana: "ぎ", romaji: "gi", hint: "き + ゛ = gi" },
      { kana: "ざ", romaji: "za", hint: "さ + ゛ = za" },
      { kana: "じ", romaji: "ji", hint: "し + ゛ = ji (phổ biến nhất)" },
      { kana: "だ", romaji: "da", hint: "た + ゛ = da" },
      { kana: "で", romaji: "de", hint: "て + ゛ = de" },
      { kana: "ど", romaji: "do", hint: "と + ゛ = do" },
      { kana: "ば", romaji: "ba", hint: "は + ゛ = ba" },
      { kana: "び", romaji: "bi", hint: "ひ + ゛ = bi" },
      { kana: "ぱ", romaji: "pa", hint: "は + ゜ = pa" },
      { kana: "ぴ", romaji: "pi", hint: "ひ + ゜ = pi" },
      { kana: "ぷ", romaji: "pu", hint: "ふ + ゜ = pu" },
    ],
  },
  {
    id: "lesson-ja-kana-7",
    unitId: "unit-ja-kana-2",
    title: "Âm ghép (Yōon), Âm ngắt (っ) & Trường âm",
    description: "Ghép きゃ・しゃ・ちゃ・にゃ・りゃ, âm ngắt gấp đôi phụ âm và trường âm.",
    items: [
      { kana: "きゃ", romaji: "kya", hint: "き + ゃ nhỏ" },
      { kana: "しゃ", romaji: "sha", hint: "し + ゃ nhỏ" },
      { kana: "しゅ", romaji: "shu", hint: "し + ゅ nhỏ" },
      { kana: "しょ", romaji: "sho", hint: "し + ょ nhỏ" },
      { kana: "ちゃ", romaji: "cha", hint: "ち + ゃ nhỏ" },
      { kana: "にゃ", romaji: "nya", hint: "に + ゃ nhỏ" },
      { kana: "りゃ", romaji: "rya", hint: "り + ゃ nhỏ" },
      { kana: "きって", romaji: "kitte", hint: "っ gấp đôi phụ âm t (tem thư)" },
      { kana: "おおきい", romaji: "ookii", hint: "Trường âm kéo dài gấp đôi (to lớn)" },
      { kana: "せんせい", romaji: "sensei", hint: "Trường âm ei (giáo viên)" },
    ],
  },
  {
    id: "lesson-ja-kana-8",
    unitId: "unit-ja-kana-2",
    title: "Tổng ôn Hiragana: Đọc từ vựng cơ bản bằng Bảng mềm",
    description: "Kiểm tra tổng hợp toàn bộ 46 chữ Hiragana, biến âm và âm ghép qua từ vựng thực tế.",
    items: [
      { kana: "おはよう", romaji: "ohayou", hint: "Chào buổi sáng" },
      { kana: "ありがとう", romaji: "arigatou", hint: "Cảm ơn" },
      { kana: "すみません", romaji: "sumimasen", hint: "Xin lỗi / Cho tôi hỏi" },
      { kana: "がっこう", romaji: "gakkou", hint: "Trường học (có っ + trường âm)" },
      { kana: "じしょ", romaji: "jisho", hint: "Từ điển (biến âm + âm ghép)" },
      { kana: "でんわ", romaji: "denwa", hint: "Điện thoại" },
      { kana: "にほんご", romaji: "nihongo", hint: "Tiếng Nhật" },
      { kana: "ざっし", romaji: "zasshi", hint: "Tạp chí" },
    ],
  },
  {
    id: "lesson-ja-kana-9",
    unitId: "unit-ja-kana-3",
    title: "Katakana 1: Hàng ア (A-O) & Hàng カ (Ka-Ko)",
    description: "Làm quen 10 chữ đầu tiên của Bảng chữ cứng Katakana.",
    items: [
      { kana: "ア", romaji: "a", hint: "Chữ A nét góc cạnh" },
      { kana: "イ", romaji: "i", hint: "Hai nét chéo đứng" },
      { kana: "ウ", romaji: "u", hint: "Giống Hiragana う nhưng vuông góc" },
      { kana: "エ", romaji: "e", hint: "Giống chữ I in hoa" },
      { kana: "オ", romaji: "o", hint: "Chữ thập + nét phẩy" },
      { kana: "カ", romaji: "ka", hint: "Giống Hiragana か bỏ dấu chấm" },
      { kana: "キ", romaji: "ki", hint: "Giống Hiragana き bỏ phần bụng" },
      { kana: "ク", romaji: "ku", hint: "Nét phẩy + góc nhọn" },
      { kana: "ケ", romaji: "ke", hint: "Giống chữ K nghiêng" },
      { kana: "コ", romaji: "ko", hint: "Góc vuông mở bên trái" },
    ],
  },
  {
    id: "lesson-ja-kana-10",
    unitId: "unit-ja-kana-3",
    title: "Katakana 2: Hàng サ (Sa-So) & Hàng タ (Ta-To)",
    description: "Phân biệt chuẩn hai cặp dễ nhầm nhất: シ (shi) vs ツ (tsu) và ソ (so) vs ン (n).",
    items: [
      { kana: "サ", romaji: "sa", hint: "Cổng torii 3 nét" },
      { kana: "シ", romaji: "shi", hint: "2 chấm đứng thẳng, nét dưới hất LÊN" },
      { kana: "ス", romaji: "su", hint: "Giống người đang trượt tuyết" },
      { kana: "セ", romaji: "se", hint: "Giống Hiragana せ góc cạnh" },
      { kana: "ソ", romaji: "so", hint: "1 chấm trên, nét phẩy XUỐNG" },
      { kana: "タ", romaji: "ta", hint: "Giống ク có thêm gạch ngang" },
      { kana: "チ", romaji: "chi", hint: "Giống chữ 千 (nghìn)" },
      { kana: "ツ", romaji: "tsu", hint: "2 chấm nằm ngang, nét phải phẩy XUỐNG" },
      { kana: "テ", romaji: "te", hint: "Cột điện 2 gạch ngang" },
      { kana: "ト", romaji: "to", hint: "Cột đứng + nét chấm phải" },
    ],
  },
  {
    id: "lesson-ja-kana-11",
    unitId: "unit-ja-kana-3",
    title: "Katakana 3: Hàng ナ (Na-No) & Hàng ハ (Ha-Ho)",
    description: "Thuộc trọn bộ 10 chữ hàng ナ và hàng ハ trong Katakana.",
    items: [
      { kana: "ナ", romaji: "na", hint: "Chữ thập cong nhẹ" },
      { kana: "ニ", romaji: "ni", hint: "Số 2 (ni)" },
      { kana: "ヌ", romaji: "nu", hint: "Nét góc + nét chéo" },
      { kana: "ネ", romaji: "ne", hint: "Giống chữ 礻" },
      { kana: "ノ", romaji: "no", hint: "Một nét phẩy đơn giản" },
      { kana: "ハ", romaji: "ha", hint: "Chữ bát (八)" },
      { kana: "ヒ", romaji: "hi", hint: "Giống chữ L có gạch ngang" },
      { kana: "フ", romaji: "fu", hint: "Một nét móc góc vuông" },
      { kana: "ヘ", romaji: "he", hint: "Giống hệt Hiragana へ" },
      { kana: "ホ", romaji: "ho", hint: "Chữ thập + hai chân" },
    ],
  },
  {
    id: "lesson-ja-kana-12",
    unitId: "unit-ja-kana-3",
    title: "Katakana 4: Hàng マ・ヤ・ラ・ワ・ヲ・ン",
    description: "Hoàn tất 46 chữ Katakana cơ bản của Bảng chữ cứng.",
    items: [
      { kana: "マ", romaji: "ma", hint: "Góc nhọn + chấm dưới" },
      { kana: "ミ", romaji: "mi", hint: "3 nét chéo song song" },
      { kana: "ム", romaji: "mu", hint: "Tam giác mở" },
      { kana: "メ", romaji: "me", hint: "Dấu nhân (X)" },
      { kana: "モ", romaji: "mo", hint: "Giống Hiragana も bỏ móc" },
      { kana: "ヤ", romaji: "ya", hint: "Giống Hiragana や góc cạnh" },
      { kana: "ユ", romaji: "yu", hint: "Góc vuông + gạch chân" },
      { kana: "ヨ", romaji: "yo", hint: "Chữ E quay ngược" },
      { kana: "ラ", romaji: "ra", hint: "Gạch trên + フ" },
      { kana: "リ", romaji: "ri", hint: "Giống Hiragana り" },
      { kana: "ル", romaji: "ru", hint: "Hai chân mở rộng" },
      { kana: "レ", romaji: "re", hint: "Dấu tích" },
      { kana: "ロ", romaji: "ro", hint: "Hình vuông (miệng 口)" },
      { kana: "ワ", romaji: "wa", hint: "Giống フ có thêm nét đứng trái" },
      { kana: "ン", romaji: "n", hint: "1 chấm trên, nét dưới hất LÊN" },
    ],
  },
  {
    id: "lesson-ja-kana-13",
    unitId: "unit-ja-kana-3",
    title: "Katakana Biến âm, Âm ghép & Từ mượn thực tế (ー)",
    description: "Đọc thành thạo biến âm Katakana (ガ〜ポ), âm ghép và dấu trường âm ー.",
    items: [
      { kana: "コーヒー", romaji: "koohii", hint: "Cà phê (coffee)" },
      { kana: "ラーメン", romaji: "raamen", hint: "Mì Ramen" },
      { kana: "ベトナム", romaji: "betonamu", hint: "Việt Nam (có biến âm ベ)" },
      { kana: "タクシー", romaji: "takushii", hint: "Xe taxi" },
      { kana: "ホテル", romaji: "hoteru", hint: "Khách sạn (hotel)" },
      { kana: "パソコン", romaji: "pasokon", hint: "Máy tính cá nhân (biến âm パ)" },
      { kana: "テレビ", romaji: "terebi", hint: "Ti vi (biến âm ビ)" },
      { kana: "シャツ", romaji: "shatsu", hint: "Áo sơ mi (âm ghép シャ + ツ)" },
    ],
  },
  {
    id: "lesson-ja-kana-14",
    unitId: "unit-ja-kana-3",
    title: "Checkpoint Tổng kết Nhập môn — Bảng mềm & Bảng cứng",
    description: "Kiểm tra phản xạ đọc cả Hiragana và Katakana trước khi bước vào JLPT N5.",
    items: [
      { kana: "わたし", romaji: "watashi", hint: "Tôi (Hiragana)" },
      { kana: "カメラ", romaji: "kamera", hint: "Máy ảnh (Katakana)" },
      { kana: "がくせい", romaji: "gakusei", hint: "Học sinh / sinh viên" },
      { kana: "レストラン", romaji: "resutoran", hint: "Nhà hàng (Katakana)" },
      { kana: "きっぷ", romaji: "kippu", hint: "Vé tàu (âm ngắt + biến âm ぷ)" },
      { kana: "スーパー", romaji: "suupaa", hint: "Siêu thị (trường âm ー)" },
      { kana: "びょういん", romaji: "byouin", hint: "Bệnh viện (âm ghép びょう)" },
      { kana: "コンビニ", romaji: "konbini", hint: "Cửa hàng tiện lợi" },
    ],
  },
];

export const JAPANESE_BLUEPRINT_COURSES: BlueprintCourse[] = [
  {
    id: "course-ja-0",
    language_code: "ja",
    slug: "ja-kana-foundation",
    title: "Khóa 0: Nhập môn Hiragana, Katakana & Phát âm",
    description:
      "Nền tảng bắt buộc trước khi vào N5: thuộc mặt chữ Hiragana, Katakana, biến âm, âm ghép, âm ngắt và trường âm.",
    level_label: "Nhập môn · Kana",
    curriculum_version: "Eastory-Kana-v1",
    is_demo: false,
    order_index: 0,
    vocab_level_tag: "JLPT-N5-ref",
    units: [
      {
        id: "unit-ja-kana-1",
        title: "Unit 1: 46 chữ Hiragana cơ bản (Bảng mềm)",
        description: "Học trọn vẹn 46 chữ Hiragana từ nguyên âm đến hết hàng W/N.",
        theme_slug: "hiragana",
        estimated_minutes: 45,
        lessons: KANA_LESSONS_ROWS.slice(0, 5).map((r) => ({
          id: r.id,
          title: r.title,
          description: r.description,
          lesson_type: "practice",
          focus_summary_vi: r.description,
        })),
      },
      {
        id: "unit-ja-kana-2",
        title: "Unit 2: Biến âm, Âm ghép & Tổng ôn Hiragana",
        description: "Quy tắc đọc chuẩn tự nhiên: Dakuten, Handakuten, Youon, Sokuon.",
        theme_slug: "phonetics",
        estimated_minutes: 30,
        lessons: KANA_LESSONS_ROWS.slice(5, 8).map((r, idx) => ({
          id: r.id,
          title: r.title,
          description: r.description,
          lesson_type: idx === 2 ? "checkpoint" : "practice",
          focus_summary_vi: r.description,
        })),
      },
      {
        id: "unit-ja-kana-3",
        title: "Unit 3: 46 chữ Katakana (Bảng cứng) & Từ mượn",
        description: "Thuộc trọn bảng cứng Katakana để đọc biển hiệu, thực đơn và từ mượn.",
        theme_slug: "katakana",
        estimated_minutes: 50,
        lessons: KANA_LESSONS_ROWS.slice(8, 14).map((r, idx) => ({
          id: r.id,
          title: r.title,
          description: r.description,
          lesson_type: idx === 5 ? "checkpoint" : "practice",
          focus_summary_vi: r.description,
        })),
      },
    ],
  },
  {
    id: "course-ja-1",
    language_code: "ja",
    slug: "ja-n5-foundation-demo",
    title: "Khóa 1: Tiếng Nhật Sơ Cấp 1 — Khung JLPT N5 (Tham khảo)",
    description:
      "Lộ trình N5 tham khảo: 8 chặng từ chào hỏi, chỉ thị từ, chia động từ Masu, tính từ, thể て/ない đến so sánh và kinh nghiệm. Dữ liệu đối chiếu từ OpenJLPT/JMdict.",
    level_label: "Sơ cấp 1 · JLPT N5 (Tham khảo)",
    curriculum_version: "JLPT-N5-ref-v2",
    is_demo: false,
    order_index: 1,
    vocab_level_tag: "JLPT-N5-ref",
    units: [
      {
        id: "unit-ja-1",
        title: "Unit 1: Chào hỏi & Giới thiệu bản thân",
        description: "Câu chào theo thời điểm, đại từ nhân xưng và mẫu A は B です.",
        theme_slug: "greetings",
        estimated_minutes: 20,
        lessons: [
          // lesson-ja-1 & lesson-ja-2 preserved from core seed, plus lesson-ja-1-3
          {
            id: "lesson-ja-1-3",
            title: "Câu phủ định じゃありません & Câu hỏi か",
            description: "Hỏi nghề nghiệp, quốc tịch và trả lời khẳng định/phủ định.",
            lesson_type: "practice",
            focus_summary_vi: "A は B じゃありません (không phải) · A は B ですか (phải không?) · trợ từ も (cũng) và の (sở hữu).",
          },
        ],
      },
      {
        id: "unit-ja-2",
        title: "Unit 2: Ăn uống, Chỉ thị từ & Mua sắm",
        description: "Gọi món với 〜をください, chỉ đồ vật これ/それ/あれ và hỏi giá.",
        theme_slug: "food",
        estimated_minutes: 20,
        lessons: [
          // lesson-ja-3 preserved from core seed, plus 2 more lessons
          {
            id: "lesson-ja-n5-u2-2",
            title: "Chỉ đồ vật これ・それ・あれ & ここ・そこ・あそこ",
            description: "Phân biệt khoảng cách gần người nói, gần người nghe và xa cả hai.",
            lesson_type: "practice",
            focus_summary_vi: "これ/それ/あれ đứng độc lập; この/その/あの + Danh từ; いくらですか (Bao nhiêu tiền?).",
          },
          {
            id: "lesson-ja-n5-u2-3",
            title: "Số đếm, Giờ giấc & Hỏi giá tại cửa hàng",
            description: "Đếm số, nói giờ (〜時〜分) và hỏi giờ mở cửa.",
            lesson_type: "checkpoint",
            focus_summary_vi: "Cách đọc giờ (時 - ji), phút (分 - fun/pun), và 〜から〜まで (từ... đến...).",
          },
        ],
      },
      {
        id: "unit-ja-n5-3",
        title: "Unit 3: Động từ thì hiện tại/tương lai & Di chuyển",
        description: "Động từ thể ます, đi đâu làm gì với trợ từ へ・で・に・を.",
        theme_slug: "movement",
        estimated_minutes: 25,
        lessons: [
          {
            id: "lesson-ja-n5-u3-1",
            title: "Động từ ます / ません / ました / ませんでした",
            description: "Chia 4 dạng lịch sự của động từ theo thời gian và khẳng/phủ định.",
            lesson_type: "practice",
            focus_summary_vi: "Hiện tại/Tương lai: 〜ます / 〜ません; Quá khứ: 〜ました / 〜ませんでした.",
          },
          {
            id: "lesson-ja-n5-u3-2",
            title: "Di chuyển へ・に & Phương tiện で",
            description: "Đi đến địa điểm nào bằng phương tiện gì, cùng với ai (と).",
            lesson_type: "practice",
            focus_summary_vi: "[Địa điểm] へ 行きます/来ます/帰ります · [Phương tiện] で · [Người] と.",
          },
          {
            id: "lesson-ja-n5-u3-3",
            title: "Tân ngữ を & Địa điểm hành động で",
            description: "Diễn đạt làm việc gì ở đâu với trợ từ を và で.",
            lesson_type: "checkpoint",
            focus_summary_vi: "[Địa điểm] で [Danh từ] を [Động từ] · ませんか (rủ rê lịch sự).",
          },
        ],
      },
      {
        id: "unit-ja-n5-4",
        title: "Unit 4: Tồn tại あります・います & Tính từ い / な",
        description: "Miêu tả vị trí đồ vật/con người và tính chất sự vật.",
        theme_slug: "adjectives",
        estimated_minutes: 25,
        lessons: [
          {
            id: "lesson-ja-n5-u4-1",
            title: "Tồn tại あります (đồ vật) vs います (người/động vật)",
            description: "Hỏi và chỉ vị trí 上・下・中・前・後ろ.",
            lesson_type: "practice",
            focus_summary_vi: "[Nơi chốn] に [Vật] が あります / [Người] が います.",
          },
          {
            id: "lesson-ja-n5-u4-2",
            title: "Tính từ đuôi い & đuôi な ở hiện tại và quá khứ",
            description: "Quy tắc chia 〜い → 〜くない / 〜かった và 〜な → 〜じゃない / 〜でした.",
            lesson_type: "practice",
            focus_summary_vi: "Tính từ -i bỏ い thêm くない; Tính từ -na bỏ な thêm じゃありません.",
          },
          {
            id: "lesson-ja-n5-u4-3",
            title: "Sở thích, Năng lực & Mức độ (好き・上手・とても・あまり)",
            description: "Nói điều mình thích/ghét/giỏi với trợ từ が.",
            lesson_type: "checkpoint",
            focus_summary_vi: "[Danh từ] が 好きです / 嫌いです / 上手です / 分かります.",
          },
        ],
      },
      {
        id: "unit-ja-n5-5",
        title: "Unit 5: Thể て (Te-form) & Giao tiếp yêu cầu",
        description: "Chìa khóa ngữ pháp sơ cấp: chia thể て để yêu cầu, xin phép và tiếp diễn.",
        theme_slug: "te_form",
        estimated_minutes: 30,
        lessons: [
          {
            id: "lesson-ja-n5-u5-1",
            title: "Quy tắc chia Động từ Nhóm 1, 2, 3 sang thể て",
            description: "Quy tắc âm biến (っ・ん・い) và các động từ bất quy tắc.",
            lesson_type: "theory",
            focus_summary_vi: "Nhóm 1: う/つ/る→って, む/ぶ/ぬ→んで, く→いて, ぐ→いで, す→して (ngoại lệ 行く→行って).",
          },
          {
            id: "lesson-ja-n5-u5-2",
            title: "Nhờ vả 〜てください & Xin phép 〜てもいいですか",
            description: "Đề nghị giúp đỡ, xin phép và cấm đoán 〜てはいけません.",
            lesson_type: "practice",
            focus_summary_vi: "Vて ください (Hãy làm...), Vて もいいですか (Có được phép...?), Vて はいけません (Không được phép).",
          },
          {
            id: "lesson-ja-n5-u5-3",
            title: "Hành động đang diễn ra 〜ています & Nối câu 〜て〜",
            description: "Diễn đạt đang làm gì, nghề nghiệp, nơi cư trú và chuỗi hành động.",
            lesson_type: "checkpoint",
            focus_summary_vi: "Vて います diễn tả hành động đang xảy ra hoặc trạng thái duy trì.",
          },
        ],
      },
      {
        id: "unit-ja-n5-6",
        title: "Unit 6: Thể ない, Thể từ điển, Thể た & Tổng ôn N5",
        description: "Mong muốn 〜たい, khả năng 〜ことができる, kinh nghiệm 〜たことがある và so sánh.",
        theme_slug: "n5_review",
        estimated_minutes: 30,
        lessons: [
          {
            id: "lesson-ja-n5-u6-1",
            title: "Thể ない & Yêu cầu đừng làm 〜ないでください",
            description: "Cách chia V-nai và diễn đạt nghĩa vụ 〜なければなりません.",
            lesson_type: "practice",
            focus_summary_vi: "Vない でください (Xin đừng...), Vなければ なりません (Phải...), Vなくても いいです (Không cần...).",
          },
          {
            id: "lesson-ja-n5-u6-2",
            title: "Thể từ điển, Khả năng (〜ことができる) & Mong muốn (〜たい)",
            description: "Nói về sở thích (〜こと) và dự định muốn làm.",
            lesson_type: "practice",
            focus_summary_vi: "V-dict + ことができます / 趣味は V-dict ことです / V-masu + たいです.",
          },
          {
            id: "lesson-ja-n5-u6-3",
            title: "Thể た, Kinh nghiệm (〜たことがある) & So sánh",
            description: "Kể trải nghiệm quá khứ và so sánh 2 sự vật với より・のほうが.",
            lesson_type: "checkpoint",
            focus_summary_vi: "Vた ことがあります (Đã từng...) · A は B より [Adj] · [A] と [B] と どちらが...",
          },
        ],
      },
    ],
  },
  {
    id: "course-ja-2",
    language_code: "ja",
    slug: "ja-n4-elementary",
    title: "Khóa 2: Tiếng Nhật Sơ Cấp 2 — Khung JLPT N4 (Tham khảo)",
    description:
      "Chuyển sang giao tiếp tự nhiên và nền tảng công việc: thể khả năng, điều kiện, phỏng đoán, cho-nhận, bị động, sai khiến và kính ngữ cơ bản.",
    level_label: "Sơ cấp 2 · JLPT N4 (Tham khảo)",
    curriculum_version: "JLPT-N4-ref-v1",
    is_demo: false,
    order_index: 2,
    vocab_level_tag: "JLPT-N4-ref",
    units: [
      {
        id: "unit-ja-n4-1",
        title: "Unit 1: Thể Khả năng & Câu Điều kiện",
        description: "Diễn đạt năng lực tự nhiên và các dạng câu điều kiện と・ば・たら・なら.",
        theme_slug: "n4_potential",
        estimated_minutes: 25,
        lessons: [
          {
            id: "lesson-ja-n4-u1-1",
            title: "Thể Khả năng (可能形) & Trợ từ が",
            description: "Chia động từ nhóm 1/2/3 sang thể khả năng và dùng với しか〜ない.",
            lesson_type: "practice",
            focus_summary_vi: "Nhóm 1: u→eru (書く→書ける); Nhóm 2: ru→rareru (食べる→食べられる); する→できる, 来る→来られる.",
          },
          {
            id: "lesson-ja-n4-u1-2",
            title: "Điều kiện tự nhiên と & Điều kiện giả định ば",
            description: "Phân biệt hệ quả tất yếu (と) và điều kiện giả thiết (ば).",
            lesson_type: "practice",
            focus_summary_vi: "V-dict + と (hễ... thì tất yếu...); V-ば (nếu... thì...).",
          },
          {
            id: "lesson-ja-n4-u1-3",
            title: "Điều kiện thực tế たら & Theo ngữ cảnh なら",
            description: "Mẫu câu thông dụng nhất trong hội thoại hằng ngày.",
            lesson_type: "checkpoint",
            focus_summary_vi: "Vた + ら (nếu/sau khi...); [Chủ đề từ đối phương] + なら.",
          },
        ],
      },
      {
        id: "unit-ja-n4-2",
        title: "Unit 2: Dự định, Thử nghiệm & Hoàn tất",
        description: "Thể ý hướng, thử làm gì, chuẩn bị sẵn sàng và lỡ làm xong mất rồi.",
        theme_slug: "n4_intentions",
        estimated_minutes: 25,
        lessons: [
          {
            id: "lesson-ja-n4-u2-1",
            title: "Thể Ý hướng (〜ようと思う) & Dự định (〜つもりだ・予定だ)",
            description: "Diễn đạt kế hoạch cá nhân và rủ rê thân mật.",
            lesson_type: "practice",
            focus_summary_vi: "V-よう + と思っています (đang dự định); V-dict + つもりです.",
          },
          {
            id: "lesson-ja-n4-u2-2",
            title: "Thử làm 〜てみる & Chuẩn bị trước 〜ておく",
            description: "Diễn đạt thử trải nghiệm và làm trước cho tiện.",
            lesson_type: "practice",
            focus_summary_vi: "Vて みます (thử xem sao); Vて おきます (làm sẵn, giữ nguyên).",
          },
          {
            id: "lesson-ja-n4-u2-3",
            title: "Hoàn thành / Tiếc nuối 〜てしまう & Lời khuyên 〜たほうがいい",
            description: "Dùng 〜ちゃった trong văn nói và khuyên nhủ lịch sự.",
            lesson_type: "checkpoint",
            focus_summary_vi: "Vて しまいます (lỡ làm mất / làm xong hoàn toàn); Vた ほうがいいです (nên...).",
          },
        ],
      },
      {
        id: "unit-ja-n4-3",
        title: "Unit 3: Phỏng đoán, Nghe nói & Cho – Nhận",
        description: "Phân biệt 〜そうだ / 〜ようだ / 〜らしい và văn hóa cho nhận てあげる・てもらう・てくれる.",
        theme_slug: "n4_conjecture",
        estimated_minutes: 30,
        lessons: [
          {
            id: "lesson-ja-n4-u3-1",
            title: "Phỏng đoán trực giác 〜そうだ vs Truyền đạt 〜そうだ (Nghe nói)",
            description: "Phân biệt 2 cấu trúc giống mặt chữ nhưng khác quy tắc nối.",
            lesson_type: "practice",
            focus_summary_vi: "V-masu / Adj bỏ い + そうです (trông có vẻ); Thể thông thường + そうです (nghe nói là).",
          },
          {
            id: "lesson-ja-n4-u3-2",
            title: "Suy luận có căn cứ 〜ようだ / 〜らしい / 〜かもしれない",
            description: "Mức độ chắc chắn khi suy đoán sự việc.",
            lesson_type: "practice",
            focus_summary_vi: "〜かもしれません (có lẽ 50%); 〜ようです (hình như theo cảm nhận); 〜らしいです (nghe đồn / có vẻ).",
          },
          {
            id: "lesson-ja-n4-u3-3",
            title: "Cho và Nhận hành động: 〜てあげる・〜てもらう・〜てくれる",
            description: "Xác định đúng hướng hành động và lòng biết ơn trong giao tiếp Nhật.",
            lesson_type: "checkpoint",
            focus_summary_vi: "Làm cho ai: 〜てあげる; Nhờ ai làm/nhận: 〜てもらう; Ai đó làm cho mình: 〜てくれる.",
          },
        ],
      },
      {
        id: "unit-ja-n4-4",
        title: "Unit 4: Thể Bị động, Sai khiến & Kính ngữ N4",
        description: "Làm chủ bị động, sai khiến và giao tiếp trang trọng nơi công sở.",
        theme_slug: "n4_keigo",
        estimated_minutes: 30,
        lessons: [
          {
            id: "lesson-ja-n4-u4-1",
            title: "Thể Bị động (受身形) — Trực tiếp & Gián tiếp",
            description: "Cách chia 〜られる / 〜あれる và bị động gây phiền toái.",
            lesson_type: "practice",
            focus_summary_vi: "[Người chịu] は [Người làm] に V-(r)aremasu.",
          },
          {
            id: "lesson-ja-n4-u4-2",
            title: "Thể Sai khiến (使役形) & Xin phép 〜させてください",
            description: "Cho phép hoặc bắt ai làm gì, đặc biệt mẫu xin phép công việc.",
            lesson_type: "practice",
            focus_summary_vi: "V-(s)aseru · Vさせて いただけませんか (Xin phép cho tôi làm...).",
          },
          {
            id: "lesson-ja-n4-u4-3",
            title: "Kính ngữ N4: Tôn kính ngữ (尊敬語) & Khiêm nhường ngữ (謙譲語)",
            description: "Nâng cao đối phương (お〜になる / いらっしゃる) và hạ mình (お〜する / 申す).",
            lesson_type: "checkpoint",
            focus_summary_vi: "Tôn kính: お + V-masu + になります; Khiêm nhường: お + V-masu + します.",
          },
        ],
      },
    ],
  },
  {
    id: "course-ja-3",
    language_code: "ja",
    slug: "ja-n3-intermediate",
    title: "Khóa 3: Tiếng Nhật Trung Cấp 1 — Khung JLPT N3 (Tham khảo)",
    description:
      "Bước đệm quan trọng từ giao tiếp đời thường sang đọc báo, hiểu tin tức và diễn đạt sắc thái tinh tế của N3 (101 mẫu ngữ pháp & 1,768 từ tham khảo).",
    level_label: "Trung cấp 1 · JLPT N3 (Tham khảo)",
    curriculum_version: "JLPT-N3-ref-v1",
    is_demo: false,
    order_index: 3,
    vocab_level_tag: "JLPT-N3-ref",
    units: [
      {
        id: "unit-ja-n3-1",
        title: "Unit 1: Thời gian, Trình tự & Khoảnh khắc",
        description: "Diễn đạt đúng lúc đang làm, ngay vừa mới, nhân tiện.",
        theme_slug: "n3_time",
        estimated_minutes: 30,
        lessons: [
          {
            id: "lesson-ja-n3-u1-1",
            title: "Trong lúc 〜うちに・〜間に・〜最中に",
            description: "Phân biệt trạng thái kéo dài (うちに) và đúng lúc đỉnh điểm (最中に).",
            lesson_type: "practice",
            focus_summary_vi: "〜うちに (tranh thủ lúc còn...); 〜最中に (đúng ngay giữa lúc...).",
          },
          {
            id: "lesson-ja-n3-u1-2",
            title: "Ngay sau khi 〜たとたん・〜かと思うと・〜ばかりだ",
            description: "Diễn tả hành động kế tiếp đột ngột hoặc vừa mới xảy ra.",
            lesson_type: "practice",
            focus_summary_vi: "Vた + とたん(に) (vừa mới... thì lập tức bất ngờ...); Vた + ばかり (vừa mới theo cảm nhận).",
          },
          {
            id: "lesson-ja-n3-u1-3",
            title: "Nhân tiện 〜ついでに & Sau khi 〜てからでないと",
            description: "Kết hợp hai việc cùng lúc và điều kiện tiên quyết.",
            lesson_type: "checkpoint",
            focus_summary_vi: "V-dict / Vた + ついでに (nhân tiện...); Vて からでないと (nếu chưa... thì không thể...).",
          },
        ],
      },
      {
        id: "unit-ja-n3-2",
        title: "Unit 2: Nguyên nhân, Nhượng bộ & Nghịch lý",
        description: "Phân biệt nhờ có (おかげで) vs tại vì (せいで), mặc dù (にもかかわらず).",
        theme_slug: "n3_cause",
        estimated_minutes: 30,
        lessons: [
          {
            id: "lesson-ja-n3-u2-1",
            title: "Nhờ có 〜おかげで vs Tại vì 〜せいで",
            description: "Nguyên nhân mang kết quả tích cực và tiêu cực.",
            lesson_type: "practice",
            focus_summary_vi: "〜おかげで (nhờ ơn...); 〜せいで (tại vì... dẫn tới lỗi/hậu quả xấu).",
          },
          {
            id: "lesson-ja-n3-u2-2",
            title: "Bởi vì 〜によって・〜ことから & Chỉ vì 〜ばかりに",
            description: "Chỉ nguyên nhân khách quan, dấu hiệu nhận biết và hối tiếc.",
            lesson_type: "practice",
            focus_summary_vi: "〜によって (tùy vào / do bởi); 〜ばかりに (chỉ vì trót... mà ra nông nỗi).",
          },
          {
            id: "lesson-ja-n3-u2-3",
            title: "Mặc dù 〜にもかかわらず・〜くせに・〜わりに",
            description: "Diễn đạt nghịch lý trang trọng và phàn nàn trong văn nói.",
            lesson_type: "checkpoint",
            focus_summary_vi: "〜にもかかわらず (bất chấp); 〜くせに (vậy mà lại - hàm ý chê trách).",
          },
        ],
      },
      {
        id: "unit-ja-n3-3",
        title: "Unit 3: Quan điểm, Mức độ & Xu hướng biến đổi",
        description: "Đánh giá đối tượng, giới hạn và sự thay đổi theo thời gian.",
        theme_slug: "n3_viewpoint",
        estimated_minutes: 30,
        lessons: [
          {
            id: "lesson-ja-n3-u3-1",
            title: "Đối với 〜にとって・〜に対して・〜について",
            description: "Phân biệt chuẩn xác các cụm trợ từ ghép N3 hay gây nhầm lẫn.",
            lesson_type: "practice",
            focus_summary_vi: "〜にとって (đối với lập trường của ai); 〜に対して (hướng tới / đối lập với); 〜について (về chủ đề).",
          },
          {
            id: "lesson-ja-n3-u3-2",
            title: "Không chỉ 〜だけでなく & Không giới hạn 〜に限らず",
            description: "Mở rộng phạm vi chủ đề trong bài viết và thuyết trình.",
            lesson_type: "practice",
            focus_summary_vi: "〜だけでなく〜も (không chỉ... mà còn); 〜に限らず (không chỉ giới hạn ở...).",
          },
          {
            id: "lesson-ja-n3-u3-3",
            title: "Xu hướng 〜ていく・〜てくる & Mức độ 〜ほど・〜くらい",
            description: "Diễn tả quá trình phát triển và so sánh mức độ.",
            lesson_type: "checkpoint",
            focus_summary_vi: "〜ば〜ほど (càng... càng...); 〜てくる (bắt đầu trở nên đến hiện tại).",
          },
        ],
      },
      {
        id: "unit-ja-n3-4",
        title: "Unit 4: Nghĩa vụ, Cảm xúc & Hội thoại tự nhiên N3",
        description: "Đưa lời khuyên mạnh mẽ, bày tỏ cảm xúc không kìm được và văn nói tự nhiên.",
        theme_slug: "n3_conversation",
        estimated_minutes: 30,
        lessons: [
          {
            id: "lesson-ja-n3-u4-1",
            title: "Nên làm 〜べきだ & Không đời nào 〜わけがない",
            description: "Khẳng định đạo lý/trách nhiệm và phủ định suy luận.",
            lesson_type: "practice",
            focus_summary_vi: "V-dict + べきだ (nên/đáng lẽ phải); 〜わけがない (chắc chắn không có chuyện đó).",
          },
          {
            id: "lesson-ja-n3-u4-2",
            title: "Cảm xúc dâng trào 〜てたまらない・〜てしかたがない",
            description: "Diễn tả cảm giác cực độ (buồn ngủ không chịu nổi, vui khôn xiết).",
            lesson_type: "practice",
            focus_summary_vi: "Adj-te / V-te + たまらない / しかたがない (vô cùng, không chịu nổi).",
          },
          {
            id: "lesson-ja-n3-u4-3",
            title: "Văn nói tự nhiên: 〜ことにする/なる・〜って・〜っけ",
            description: "Luyện nghe hiểu và phản xạ giao tiếp như người bản xứ.",
            lesson_type: "checkpoint",
            focus_summary_vi: "〜ことにした (tự quyết định); 〜ことになった (quy định/kết quả khách quan đã chốt).",
          },
        ],
      },
    ],
  },
  {
    id: "course-ja-4",
    language_code: "ja",
    slug: "ja-n2-upper-intermediate",
    title: "Khóa 4: Tiếng Nhật Trung Cấp 2 — Khung JLPT N2 (Tham khảo)",
    description:
      "Chinh phục tiếng Nhật chuyên nghiệp, báo chí và văn phong kinh doanh trình độ N2 với 8 chặng ngữ pháp cốt lõi (123 mẫu OpenJLPT & 1,826 từ tham khảo).",
    level_label: "Trung cấp 2 · JLPT N2 (Tham khảo)",
    curriculum_version: "JLPT-N2-ref-v1",
    is_demo: false,
    order_index: 4,
    vocab_level_tag: "JLPT-N2-ref",
    units: [
      {
        id: "unit-ja-n2-1",
        title: "Unit 1: Phạm vi, Tiêu điểm & Liệt kê trang trọng",
        description: "Các mẫu ngữ pháp báo chí và thuyết trình: 〜をはじめ・〜を問わず・〜をめぐって.",
        theme_slug: "n2_scope",
        estimated_minutes: 35,
        lessons: [
          {
            id: "lesson-ja-n2-u1-1",
            title: "Khởi đầu tiêu biểu 〜をはじめ（として）& Xoay quanh 〜をめぐって",
            description: "Nêu ví dụ tiêu biểu đứng đầu và tranh luận xoay quanh vấn đề.",
            lesson_type: "practice",
            focus_summary_vi: "N + をはじめ（として）(đứng đầu là..., kể đến như...); N + をめぐって (xoay quanh vấn đề...).",
          },
          {
            id: "lesson-ja-n2-u1-2",
            title: "Bất kể 〜を問わず & Dựa trên cơ sở 〜をもとに（して）",
            description: "Dùng trong thông báo tuyển dụng, quy định và báo cáo.",
            lesson_type: "practice",
            focus_summary_vi: "年齢・性別を問わず (bất kể tuổi tác/giới tính); 実話をもとにした映画 (dựa trên chuyện có thật).",
          },
          {
            id: "lesson-ja-n2-u1-3",
            title: "Tuân theo 〜に沿って & Kể từ khi 〜て以来",
            description: "Thực hiện theo chính sách/lộ trình và mốc thời gian kéo dài đến nay.",
            lesson_type: "checkpoint",
            focus_summary_vi: "方針に沿って (theo đúng phương châm); Vて 以来 (kể từ khi... đến suốt thời gian sau đó).",
          },
        ],
      },
      {
        id: "unit-ja-n2-2",
        title: "Unit 2: Xu hướng, Dấu hiệu & Trạng thái biến đổi",
        description: "Phân biệt nhóm mẫu dễ nhầm ở N2: 〜気味・〜がち・〜っぽい・〜つつある・〜一方だ.",
        theme_slug: "n2_tendency",
        estimated_minutes: 35,
        lessons: [
          {
            id: "lesson-ja-n2-u2-1",
            title: "Chớm có dấu hiệu 〜気味 vs Hay mắc phải 〜がち",
            description: "So sánh sắc thái tạm thời (気味) và khuynh hướng lặp lại tiêu cực (がち).",
            lesson_type: "practice",
            focus_summary_vi: "風邪気味 (hơi có dấu hiệu cảm); 遅れがち (hay bị trễ, thường xuyên trễ).",
          },
          {
            id: "lesson-ja-n2-u2-2",
            title: "Tỏ ra/Giống 〜っぽい・〜げ & Đang tiến triển 〜つつある",
            description: "Miêu tả cảm giác, vẻ mặt và xu hướng biến đổi đang diễn ra.",
            lesson_type: "practice",
            focus_summary_vi: "怒りっぽい (hay nổi nóng); V-masu + つつある (đang dần dần...).",
          },
          {
            id: "lesson-ja-n2-u2-3",
            title: "Ngày càng một chiều 〜一方だ & Ngày càng tiếp tục 〜ばかりだ",
            description: "Diễn đạt xu hướng tăng/giảm liên tục (chi phí tăng, tình hình xấu đi).",
            lesson_type: "checkpoint",
            focus_summary_vi: "V-dict + 一方だ (cứ tiếp tục theo một chiều hướng); V-dict + ばかりだ (ngày càng xấu/tăng thêm).",
          },
        ],
      },
      {
        id: "unit-ja-n2-3",
        title: "Unit 3: Giới hạn, Cực đoan & Nghĩa vụ bất khả kháng",
        description: "Đầy rẫy 〜だらけ, làm đến cùng 〜ぬく, buộc phải 〜ざるを得ない.",
        theme_slug: "n2_limits",
        estimated_minutes: 35,
        lessons: [
          {
            id: "lesson-ja-n2-u3-1",
            title: "Đầy rẫy 〜だらけ・Chỉ mỗi 〜きり & Làm tới cùng 〜ぬく",
            description: "Sắc thái tích cực của 〜ぬく và sắc thái lộn xộn/sai sót của 〜だらけ.",
            lesson_type: "practice",
            focus_summary_vi: "間違いだらけ (đầy lỗi sai); 考えぬく (suy nghĩ thấu đáo đến cùng).",
          },
          {
            id: "lesson-ja-n2-u3-2",
            title: "Không chỉ 〜ばかりか・〜のみならず",
            description: "Nhấn mạnh mức độ vượt ngoài mong đợi trong bài luận N2.",
            lesson_type: "practice",
            focus_summary_vi: "A ばかりか B も / A のみならず B も (không những A mà ngay cả B cũng...).",
          },
          {
            id: "lesson-ja-n2-u3-3",
            title: "Buộc phải 〜ざるを得ない・〜ないわけにはいかない・〜ずに済む",
            description: "Phân biệt bắt buộc khách quan (ざるを得ない) vs áp lực đạo lý/xã hội (ないわけにはいかない).",
            lesson_type: "checkpoint",
            focus_summary_vi: "V-nai + ざるを得ない (bất đắc dĩ phải - riêng する→せざるを得ない); V-nai + ずに済む (thoát khỏi việc phải làm).",
          },
        ],
      },
      {
        id: "unit-ja-n2-4",
        title: "Unit 4: Đánh giá, Tiêu chuẩn & Kết cục sau quá trình",
        description: "Nâng cao lập luận: 〜にしては・〜からして・〜にほかならない・〜末に・〜挙句.",
        theme_slug: "n2_evaluation",
        estimated_minutes: 35,
        lessons: [
          {
            id: "lesson-ja-n2-u4-1",
            title: "So với chuẩn 〜にしては・〜わりに & Ngay từ 〜からして",
            description: "Đánh giá bất ngờ so với kỳ vọng và xét ngay từ điểm nhỏ nhất.",
            lesson_type: "practice",
            focus_summary_vi: "初心者にしては上手だ (xét ở mức người mới thì giỏi); 態度からして気に入らない (ngay từ thái độ đã không ưa).",
          },
          {
            id: "lesson-ja-n2-u4-2",
            title: "Chính là 〜にほかならない & Dành riêng cho 〜向き・〜向け",
            description: "Khẳng định nguyên nhân duy nhất và phân biệt hợp với (向き) vs thiết kế cho (向け).",
            lesson_type: "practice",
            focus_summary_vi: "努力の結果にほかならない (không gì khác chính là kết quả của nỗ lực); 初心者向け (dành cho người mới).",
          },
          {
            id: "lesson-ja-n2-u4-3",
            title: "Kết quả cuối cùng 〜末に (tích/tiêu cực) vs 〜挙句 (kết cục tệ)",
            description: "Tổng kết quá trình dài và hậu quả không mong muốn.",
            lesson_type: "checkpoint",
            focus_summary_vi: "話し合いの末に (sau khi bàn bạc kỹ cuối cùng...); 迷った挙句 (đắn đo mãi rồi rốt cuộc lại...).",
          },
        ],
      },
      {
        id: "unit-ja-n2-5",
        title: "Unit 5: Tương phản mạnh, Giả định & Văn phong Doanh nghiệp N2",
        description: "Hoàn thiện đọc hiểu và hội thoại công sở cấp độ N2: 〜どころか・〜に際して・〜に伴って・〜を皮切りに.",
        theme_slug: "n2_business",
        estimated_minutes: 40,
        lessons: [
          {
            id: "lesson-ja-n2-u5-1",
            title: "Đừng nói là 〜どころか & Nếu có thể 〜ものなら・〜としても",
            description: "Phủ định mạnh và đặt giả thiết khó xảy ra.",
            lesson_type: "practice",
            focus_summary_vi: "漢字どころかひらがなも書けない (đừng nói chữ Hán, ngay cả Hiragana cũng không viết được).",
          },
          {
            id: "lesson-ja-n2-u5-2",
            title: "Nhân dịp trọng đại 〜に際して・〜にあたって & Đi kèm 〜に伴って",
            description: "Mẫu câu chuẩn mực trong email, phát biểu và tin tức kinh tế.",
            lesson_type: "practice",
            focus_summary_vi: "開会にあたって (trước khi khai mạc); 少子化に伴って (cùng với việc giảm tỷ lệ sinh).",
          },
          {
            id: "lesson-ja-n2-u5-3",
            title: "Mở màn chuỗi sự kiện 〜を皮切りに & Tổng ôn phỏng vấn/công sở N2",
            description: "Tình huống giao tiếp chuyên nghiệp với đối tác và cấp trên.",
            lesson_type: "checkpoint",
            focus_summary_vi: "東京公演を皮切りに全国を回る (mở đầu bằng buổi diễn ở Tokyo rồi lưu diễn toàn quốc).",
          },
        ],
      },
    ],
  },
  {
    id: "course-ja-5",
    language_code: "ja",
    slug: "japanese-n1-advanced",
    title: "Khóa 5: Tiếng Nhật Cao Cấp — Khung JLPT N1 (Tham khảo)",
    description: "Chinh phục văn phong học thuật, báo chí chuyên sâu, văn bản pháp lý/hành chính và biểu đạt sắc thái tinh tế bậc cao (3.400+ từ vựng & 120+ mẫu ngữ pháp N1).",
    level_label: "JLPT N1 (Tham khảo)",
    curriculum_version: "2026.2-ref",
    is_demo: false,
    order_index: 6,
    vocab_level_tag: "JLPT-N1-ref",
    units: [
      {
        id: "unit-ja-n1-1",
        title: "Unit 1: Văn phong Trang trọng & Kết nối Mệnh đề Cao cấp",
        description: "Các mẫu câu văn viết trang trọng: 〜にあって・〜をもって・〜いかんにかかわらず・〜をよそに.",
        theme_slug: "n1_formal_clauses",
        estimated_minutes: 40,
        lessons: [
          {
            id: "lesson-ja-n1-u1-1",
            title: "Trong bối cảnh 〜にあって & Bằng phương tiện 〜をもって",
            description: "Diễn đạt bối cảnh đặc biệt và phương tiện/mốc thời gian trang trọng.",
            lesson_type: "theory",
            focus_summary_vi: "N + にあって (trong tình huống/hoàn cảnh đặc biệt); N + をもって (bằng/tính đến mốc thời gian).",
          },
          {
            id: "lesson-ja-n1-u1-2",
            title: "Bất chấp 〜いかんにかかわらず・〜をよそに",
            description: "Nhấn mạnh hành động không bị ảnh hưởng bởi điều kiện hay ánh nhìn xung quanh.",
            lesson_type: "practice",
            focus_summary_vi: "理由のいかんにかかわらず (bất kể lý do gì); 周囲の心配をよそに (bất chấp sự lo lắng của mọi người).",
          },
          {
            id: "lesson-ja-n1-u1-3",
            title: "Không thể không 〜ざるを得ない・〜ずにはおかない・〜ないではおかない",
            description: "Tất yếu khách quan và sự thúc đẩy cảm xúc mạnh mẽ.",
            lesson_type: "checkpoint",
            focus_summary_vi: "V-nai + ずにはおかない (chắc chắn sẽ khiến người ta phải...); 感動させずにはおかない.",
          },
        ],
      },
      {
        id: "unit-ja-n1-2",
        title: "Unit 2: Sắc thái Cảm xúc, Nuối tiếc & Phán đoán Tinh tế",
        description: "Biểu đạt nội tâm tinh tế: 〜てやまない・〜極まる・〜極まりない・〜ものがある・〜に堪えない.",
        theme_slug: "n1_emotion_nuance",
        estimated_minutes: 40,
        lessons: [
          {
            id: "lesson-ja-n1-u2-1",
            title: "Vô cùng 〜極まる・〜極まりない & Hết lòng mong mỏi 〜てやまない",
            description: "Nhấn mạnh mức độ tột cùng trong bài phát biểu và thư từ trang trọng.",
            lesson_type: "theory",
            focus_summary_vi: "失礼極まりない (vô cùng thất lễ); 成功を願ってやまない (hết lòng cầu chúc thành công).",
          },
          {
            id: "lesson-ja-n1-u2-2",
            title: "Quả thực đáng 〜に堪えない・〜に値する & Có nét 〜ものがある",
            description: "Đánh giá giá trị, sự đáng tiếc hoặc cảm xúc sâu sắc.",
            lesson_type: "practice",
            focus_summary_vi: "遺憾に堪えない (vô cùng đáng tiếc); 見るに堪えない (không nỡ nhìn); 胸を打つものがある.",
          },
          {
            id: "lesson-ja-n1-u2-3",
            title: "Phủ định hoàn toàn 〜べくもない・〜ようがない & Tổng ôn sắc thái N1",
            description: "Khẳng định sự bất khả thi một cách trang nhã.",
            lesson_type: "checkpoint",
            focus_summary_vi: "V-ru + べくもない (không thể nào... được, riêng する→すべくもない).",
          },
        ],
      },
      {
        id: "unit-ja-n1-3",
        title: "Unit 3: Điều kiện Giả định, Nhượng bộ & Nghịch lý N1",
        description: "Cấu trúc lập luận phức tạp: 〜たところで・〜ようと・〜であれ・〜ないまでも・〜ともなると.",
        theme_slug: "n1_conditionals",
        estimated_minutes: 45,
        lessons: [
          {
            id: "lesson-ja-n1-u3-1",
            title: "Dù có làm cũng vô ích 〜たところで & Cho dù 〜であれ・〜ようと",
            description: "Diễn đạt sự vô ích và giả định nhượng bộ rộng.",
            lesson_type: "theory",
            focus_summary_vi: "今さら謝ったところで許されない (bây giờ có xin lỗi cũng chẳng được tha thứ).",
          },
          {
            id: "lesson-ja-n1-u3-2",
            title: "Tuy không đến mức 〜ないまでも & Một khi đã đạt tầm 〜ともなると",
            description: "Nhượng bộ chừng mực và quy luật tất yếu ở cấp độ cao.",
            lesson_type: "practice",
            focus_summary_vi: "満点とは言わないまでも合格点は取れる; プロともなると厳しい.",
          },
          {
            id: "lesson-ja-n1-u3-3",
            title: "Ngay cả khi 〜てまで・〜てすら & Tổng ôn lập luận N1",
            description: "Nhấn mạnh mức độ cực đoan và ví dụ tiêu biểu.",
            lesson_type: "checkpoint",
            focus_summary_vi: "借金してまで買う (vay nợ để mua bằng được); 子供ですら知っている.",
          },
        ],
      },
      {
        id: "unit-ja-n1-4",
        title: "Unit 4: Thời điểm Tức thì, Quá trình & Kết cục N1",
        description: "Diễn đạt diễn biến thời gian chính xác: 〜や否や・〜が早いか・〜なり・〜そばから・〜に至るまで.",
        theme_slug: "n1_temporal_flow",
        estimated_minutes: 40,
        lessons: [
          {
            id: "lesson-ja-n1-u4-1",
            title: "Vừa mới... lập tức 〜や否や・〜が早いか・〜なり",
            description: "Phân biệt sắc thái hành động nối tiếp tức thì trong văn viết và tường thuật.",
            lesson_type: "theory",
            focus_summary_vi: "ベルが鳴るや否や飛び出した (vừa reo chuông là lao ra ngay).",
          },
          {
            id: "lesson-ja-n1-u4-2",
            title: "Hễ cứ... lại 〜そばから & Cho đến tận 〜に至るまで",
            description: "Lặp đi lặp lại không kịp giữ và phạm vi bao quát toàn diện.",
            lesson_type: "practice",
            focus_summary_vi: "覚えるそばから忘れてしまう (cứ nhớ xong lại quên ngay); 細部に至るまで.",
          },
          {
            id: "lesson-ja-n1-u4-3",
            title: "Đúng lúc sắp 〜んばかりに & Tổng ôn diễn biến N1",
            description: "Miêu tả trạng thái như sắp sửa xảy ra ngay trước mắt.",
            lesson_type: "checkpoint",
            focus_summary_vi: "泣き出さんばかりの顔 (gương mặt như sắp bật khóc).",
          },
        ],
      },
      {
        id: "unit-ja-n1-5",
        title: "Unit 5: Đọc hiểu Báo chí, Kinh tế & Học thuật JLPT N1",
        description: "Tổng hợp từ vựng Hán tự chuyên sâu và cấu trúc văn bản nghị luận N1: 〜を禁じ得ない・〜に即して・〜を踏まえて.",
        theme_slug: "n1_academic_reading",
        estimated_minutes: 45,
        lessons: [
          {
            id: "lesson-ja-n1-u5-1",
            title: "Dựa trên thực tế 〜に即して・〜を踏まえて",
            description: "Cấu trúc nền tảng trong báo cáo nghiên cứu và phân tích chính sách.",
            lesson_type: "theory",
            focus_summary_vi: "現状に即して対策を立てる; 調査結果を踏まえて議論する.",
          },
          {
            id: "lesson-ja-n1-u5-2",
            title: "Không kìm được 〜を禁じ得ない & Xứng tầm 〜に足る",
            description: "Đánh giá độ tin cậy và biểu đạt cảm xúc mạnh trong bình luận.",
            lesson_type: "practice",
            focus_summary_vi: "驚きを禁じ得ない (không khỏi kinh ngạc); 信頼に足る人物.",
          },
          {
            id: "lesson-ja-n1-u5-3",
            title: "Checkpoint Tổng kết N1 — Đọc hiểu & Phản xạ Cao cấp",
            description: "Kiểm tra tổng hợp từ vựng, Hán tự và ngữ pháp cấp độ N1.",
            lesson_type: "checkpoint",
            focus_summary_vi: "Tổng hợp toàn bộ cấu trúc và từ vựng học thuật, kinh tế, xã hội cấp độ N1.",
          },
        ],
      },
    ],
  },
];

// Mở rộng lộ trình chuyên sâu theo đúng dung lượng dữ liệu N5–N1 (tương ứng ~300+ bài học)
const LEVEL_EXTRA_UNITS: Record<
  string,
  {
    prefix: string;
    lessonsPerUnit: number;
    themes: Array<{ slug: string; title: string; focus: string }>;
  }
> = {
  "course-ja-1": {
    prefix: "n5",
    lessonsPerUnit: 3,
    themes: [
      { slug: "n5_daily_routine", title: "Sinh hoạt hàng ngày & Thói quen", focus: "Động từ sinh hoạt, tần suất, giờ giấc và trạng từ cơ bản." },
      { slug: "n5_shopping_food", title: "Đi chợ, Nhà hàng & Gọi món", focus: "Từ vựng ẩm thực, đơn vị đếm, hỏi giá và yêu cầu lịch sự." },
      { slug: "n5_health_weather", title: "Sức khỏe, Cơ thể & Thời tiết bốn mùa", focus: "Tính từ -i/-na, mô tả triệu chứng, thời tiết và lời khuyên." },
      { slug: "n5_review_exam", title: "Tổng ôn N5 — Phản xạ & Đọc hiểu Sơ cấp", focus: "Tổng hợp trợ từ, thể て/ない/た và luyện đề tham khảo N5." },
    ],
  },
  "course-ja-2": {
    prefix: "n4",
    lessonsPerUnit: 3,
    themes: [
      { slug: "n4_giving_receiving", title: "Cho & Nhận (あげる・もらう・くれる)", focus: "Phân biệt chiều hành động và sự biết ơn trong giao tiếp Nhật." },
      { slug: "n4_conditionals", title: "Câu điều kiện (〜たら・〜ば・〜と・〜なら)", focus: "Phân biệt 4 mẫu câu điều kiện cốt lõi ở trình độ N4." },
      { slug: "n4_passive_causative", title: "Thể Bị động & Sai khiến (られる・させる)", focus: "Chuyển đổi động từ và ngữ cảnh lịch sự trong công việc/gia đình." },
      { slug: "n4_keigo_basic", title: "Kính ngữ & Khiêm nhường ngữ Sơ cấp", focus: "Tôn kính ngữ và khiêm nhường ngữ cơ bản khi gặp khách và cấp trên." },
      { slug: "n4_conjecture", title: "Phỏng đoán & Truyền đạt (〜そうだ・〜ようだ・〜らしい)", focus: "Diễn đạt thông tin nghe được, dự đoán và suy luận." },
      { slug: "n4_review_exam", title: "Tổng ôn N4 — Đọc hiểu & Hội thoại Sơ-Trung cấp", focus: "Hệ thống toàn bộ 50 bài Minna no Nihongo & mẫu N4." },
    ],
  },
  "course-ja-3": {
    prefix: "n3",
    lessonsPerUnit: 4,
    themes: [
      { slug: "n3_workplace", title: "Môi trường Công sở & Báo cáo Công việc", focus: "Từ vựng văn phòng, trao đổi tiến độ và xử lý sự cố." },
      { slug: "n3_city_life", title: "Đời sống Đô thị, Thuê nhà & Thủ tục", focus: "Thủ tục hành chính, hợp đồng thuê nhà và dịch vụ công." },
      { slug: "n3_media_tech", title: "Tin tức, Công nghệ & Mạng xã hội", focus: "Đọc hiểu bản tin ngắn, diễn đạt ý kiến và xu hướng số." },
      { slug: "n3_relationships", title: "Quan hệ Xã hội, Giao tiếp & Thuyết phục", focus: "Từ chối khéo, đề xuất giải pháp và bày tỏ quan điểm." },
      { slug: "n3_culture_travel", title: "Văn hóa Nhật Bản, Lễ hội & Du lịch", focus: "Phong tục địa phương, đặt phòng và trải nghiệm văn hóa." },
      { slug: "n3_cause_effect", title: "Nguyên nhân, Mục đích & Kết quả N3", focus: "〜せいで・〜おかげで・〜ために・〜ように và sắc thái." },
      { slug: "n3_contrast_concession", title: "Tương phản & Nhượng bộ Trung cấp", focus: "〜のに・〜ものの・〜くせに・〜わりに trong hội thoại." },
      { slug: "n3_time_aspect", title: "Diễn biến Thời gian & Trạng thái Hành động", focus: "〜ところだ・〜ばかりだ・〜つつある・〜一方だ." },
      { slug: "n3_emotion_attitude", title: "Cảm xúc, Thái độ & Đánh giá Chủ quan", focus: "〜てたまらない・〜わけにはいかない・〜べきだ." },
      { slug: "n3_compound_verbs", title: "Động từ ghép & Cụm từ Thông dụng N3", focus: "Động từ ghép với 〜出す・〜始める・〜続ける・〜直す." },
      { slug: "n3_reading_dokkai", title: "Đọc hiểu Đoạn văn Trung cấp (Dokkai N3)", focus: "Phân tích mạch văn, đại từ chỉ thị và ý chính tác giả." },
      { slug: "n3_review_exam", title: "Tổng ôn N3 — Chuyển tiếp Trung cấp", focus: "Ôn tập toàn diện 1.700+ từ vựng và 110+ mẫu ngữ pháp N3." },
    ],
  },
  "course-ja-4": {
    prefix: "n2",
    lessonsPerUnit: 4,
    themes: [
      { slug: "n2_business_email", title: "Email Thương mại & Đàm phán Đối tác", focus: "Kính ngữ doanh nghiệp, thư từ chuẩn mực và xử lý khiếu nại." },
      { slug: "n2_economy_finance", title: "Kinh tế, Tài chính & Thị trường Lao động", focus: "Từ vựng kinh tế vĩ mô, biến động giá cả và báo cáo tài chính." },
      { slug: "n2_science_env", title: "Khoa học, Môi trường & Biến đổi Khí hậu", focus: "Văn phong khoa học phổ thông, số liệu và giải pháp bền vững." },
      { slug: "n2_society_law", title: "Xã hội Hiện đại, Dân số & Quy định Pháp luật", focus: "Vấn đề già hóa dân số, phúc lợi và quy phạm xã hội." },
      { slug: "n2_psychology", title: "Tâm lý Con người, Giáo dục & Nghệ thuật", focus: "Từ vựng trừu tượng về tư duy, cảm xúc và giáo dục." },
      { slug: "n2_formal_particles", title: "Ngữ pháp Văn viết & Trợ từ Kết nối N2", focus: "〜にあたり・〜において・〜をめぐって・〜に伴って." },
      { slug: "n2_extent_limit", title: "Giới hạn, Phạm vi & Mức độ Tột cùng N2", focus: "〜に限らず・〜はおろか・〜ばかりに・〜に至るまで." },
      { slug: "n2_assumption_condition", title: "Giả định & Điều kiện Phức tạp N2", focus: "〜としたら・〜ものなら・〜ないことには・〜限り." },
      { slug: "n2_tendency_inevitability", title: "Khuynh hướng & Tính tất yếu N2", focus: "〜がちだ・〜気味だ・〜ざるを得ない・〜かねない." },
      { slug: "n2_compound_nouns", title: "Từ ghép Hán tự & Phó từ Học thuật N2", focus: "Mở rộng vốn Hán tự chuyên sâu và phó từ nhấn mạnh." },
      { slug: "n2_reading_dokkai", title: "Đọc hiểu Nghị luận & Phỏng vấn N2", focus: "Chiến thuật đọc nhanh văn bản dài và tìm luận điểm chính." },
      { slug: "n2_review_exam", title: "Tổng ôn N2 — Chinh phục Trình độ Làm việc", focus: "Hệ thống hóa 1.800+ từ vựng và toàn bộ ngữ pháp N2." },
    ],
  },
  "course-ja-5": {
    prefix: "n1",
    lessonsPerUnit: 5,
    themes: [
      { slug: "n1_politics_policy", title: "Chính trị, Chính sách Công & Ngoại giao", focus: "Thuật ngữ hành chính, cải cách và nghị sự quốc tế." },
      { slug: "n1_macroeconomics", title: "Kinh tế Vĩ mô, Đầu tư & Quản trị Chiến lược", focus: "Phân tích doanh nghiệp, chu kỳ kinh tế và toàn cầu hóa." },
      { slug: "n1_law_ethics", title: "Pháp lý, Đạo đức Nghề nghiệp & Quyền lợi", focus: "Ngôn ngữ điều khoản, trách nhiệm pháp lý và tranh luận." },
      { slug: "n1_philosophy", title: "Triết học, Tư tưởng & Lịch sử Văn hóa", focus: "Khái niệm trừu tượng, bình luận văn hóa và tư duy phản biện." },
      { slug: "n1_literature", title: "Văn học Hiện đại & Biểu đạt Tu từ", focus: "Ẩn dụ, sắc thái văn chương và từ láy nâng cao." },
      { slug: "n1_science_med", title: "Y học, Công nghệ Sinh học & Vũ trụ", focus: "Thuật ngữ nghiên cứu, thí nghiệm và báo cáo học thuật." },
      { slug: "n1_media_critique", title: "Phê bình Truyền thông & Dư luận Xã hội", focus: "Phân tích lập luận báo chí và góc nhìn đa chiều." },
      { slug: "n1_formal_connectors", title: "Liên từ & Cấu trúc Văn bản Học thuật N1", focus: "〜をもって・〜にあって・〜を踏まえて・〜に即して." },
      { slug: "n1_concession_extreme", title: "Nhượng bộ Tuyệt đối & Bất chấp N1", focus: "〜いかんにかかわらず・〜をよそに・〜であれ・〜たところで." },
      { slug: "n1_emotion_formal", title: "Cảm xúc Trang trọng & Đánh giá Cao cấp", focus: "〜極まる・〜てやまない・〜に堪えない・〜を禁じ得ない." },
      { slug: "n1_impossibility", title: "Phủ định & Bất khả thi Trang nhã N1", focus: "〜べくもない・〜ようがない・〜まじき・〜ないではおかない." },
      { slug: "n1_temporal_instant", title: "Thời điểm Tức thì & Chuỗi Biến cố N1", focus: "〜や否や・〜が早いか・〜なり・〜そばから." },
      { slug: "n1_idioms_proverbs", title: "Thành ngữ, Quán dụng ngữ & Tục ngữ (Kanyouku)", focus: "Thành ngữ 4 chữ (Yojijukugo) và quán dụng ngữ thường gặp." },
      { slug: "n1_keigo_mastery", title: "Kính ngữ Tối cao & Giao tiếp Ngoại giao", focus: "Kính ngữ kép, văn phong nghi lễ và diễn văn trang trọng." },
      { slug: "n1_vocab_abstract", title: "Từ vựng Trừu tượng & Hán tự Cao cấp (Phần 1)", focus: "Nhóm từ Hán-Nhật hai chữ và phó từ học thuật N1." },
      { slug: "n1_vocab_precision", title: "Từ vựng Chuyên ngành & Sắc thái Tinh tế (Phần 2)", focus: "Phân biệt từ đồng nghĩa Hán tự và động từ phức N1." },
      { slug: "n1_dokkai_long", title: "Đọc hiểu Văn bản Dài & So sánh Luận điểm", focus: "Phân tích bài luận đa đoạn và so sánh hai quan điểm đối lập." },
      { slug: "n1_review_mastery", title: "Tổng ôn N1 — Thành thạo Toàn diện", focus: "Tổng kết 3.400+ từ vựng và 120+ mẫu ngữ pháp N1." },
    ],
  },
};

for (const course of JAPANESE_BLUEPRINT_COURSES) {
  const spec = LEVEL_EXTRA_UNITS[course.id];
  if (!spec) continue;
  const startUnitNum = course.units.length + 1;
  spec.themes.forEach((theme, idx) => {
    const unitNum = startUnitNum + idx;
    const unitId = `unit-ja-${spec.prefix}-${unitNum}`;
    const lessons: BlueprintLesson[] = [];
    for (let l = 1; l <= spec.lessonsPerUnit; l++) {
      const lessonType: BlueprintLesson["lesson_type"] =
        l === 1
          ? "theory"
          : l === spec.lessonsPerUnit
            ? "checkpoint"
            : l === spec.lessonsPerUnit - 1
              ? "review"
              : "practice";
      const phaseLabel =
        lessonType === "theory"
          ? "Kiến thức cốt lõi & Từ vựng"
          : lessonType === "practice"
            ? "Luyện tập Ngữ cảnh & Mẫu câu"
            : lessonType === "review"
              ? "Tổng hợp & Phân biệt sắc thái"
              : "Kiểm tra Hoàn thành Chặng";
      lessons.push({
        id: `lesson-ja-${spec.prefix}-u${unitNum}-${l}`,
        title: `${theme.title} — Phần ${l}: ${phaseLabel}`,
        description: `${theme.focus} (Chặng ${unitNum}, Bài ${l}/${spec.lessonsPerUnit}).`,
        lesson_type: lessonType,
        focus_summary_vi: `${theme.focus} Trọng tâm phần ${l}: ${phaseLabel}.`,
      });
    }
    course.units.push({
      id: unitId,
      title: `Unit ${unitNum}: ${theme.title}`,
      description: theme.focus,
      theme_slug: theme.slug,
      estimated_minutes: spec.lessonsPerUnit * 15,
      lessons,
    });
  });
}

export const CHINESE_BLUEPRINT_COURSES: BlueprintCourse[] = [
  {
    id: "course-zh-1",
    language_code: "zh",
    slug: "zh-hsk1-foundation-demo",
    title: "Khóa 1: Tiếng Trung Giao Tiếp Cơ Bản — HSK 1 (Tham khảo)",
    description:
      "Làm quen Pinyin, 4 thanh điệu, chữ Hán cơ bản, số đếm, gia đình và hội thoại sinh hoạt theo khung HSK 1 tham khảo.",
    level_label: "Sơ cấp · HSK 1 (Tham khảo)",
    curriculum_version: "HSK-1-ref-v2",
    is_demo: true,
    order_index: 1,
    vocab_level_tag: "HSK1-ref",
    units: [
      {
        id: "unit-zh-1",
        title: "Unit 1: Pinyin, Thanh điệu & Chào hỏi",
        description: "Làm quen thanh điệu cơ bản và chào hỏi lịch sự trong tiếng Trung.",
        theme_slug: "greetings",
        estimated_minutes: 20,
        lessons: [
          // lesson-zh-1 & lesson-zh-2 preserved, plus lesson-zh-1-3
          {
            id: "lesson-zh-1-3",
            title: "Hỏi thăm sức khỏe & Câu hỏi với 吗 (ma)",
            description: "Mẫu câu 你好吗？(Bạn khỏe không?) và cách trả lời với 很 (rất).",
            lesson_type: "practice",
            focus_summary_vi: "Thêm trợ từ nghi vấn 吗 ở cuối câu trần thuật để tạo câu hỏi Có/Không.",
          },
        ],
      },
      {
        id: "unit-zh-2",
        title: "Unit 2: Số đếm, Mua sắm & Gọi trà sữa",
        description: "Số đếm 1–100, hỏi giá 多少钱 và đặt đồ uống.",
        theme_slug: "food",
        estimated_minutes: 20,
        lessons: [
          // lesson-zh-3 preserved, plus 2 lessons
          {
            id: "lesson-zh-u2-2",
            title: "Gia đình, Lượng từ 个 (gè) & Động từ 有 (yǒu)",
            description: "Giới thiệu thành viên gia đình và nói có/không có (没有).",
            lesson_type: "practice",
            focus_summary_vi: "Phủ định của 有 luôn dùng 没 (没有), tuyệt đối không dùng 不有.",
          },
          {
            id: "lesson-zh-u2-3",
            title: "Thời gian, Ngày tháng & Lịch hẹn",
            description: "Nói giờ (点 - diǎn), thứ ngày và câu mời đi cùng nhau.",
            lesson_type: "checkpoint",
            focus_summary_vi: "Cấu trúc thời gian tiếng Trung đi từ lớn đến nhỏ: Năm → Tháng → Ngày → Giờ.",
          },
        ],
      },
    ],
  },
  {
    id: "course-zh-2",
    language_code: "zh",
    slug: "zh-hsk2-elementary",
    title: "Khóa 2: Tiếng Trung Sơ Cấp 2 — HSK 2 (Tham khảo)",
    description:
      "Mở rộng hội thoại du lịch, công việc, so sánh với 比 (bǐ), trạng thái đang diễn ra 正在 và bổ ngữ kết quả.",
    level_label: "Sơ cấp 2 · HSK 2 (Tham khảo)",
    curriculum_version: "HSK-2-ref-v1",
    is_demo: true,
    order_index: 2,
    vocab_level_tag: "HSK2-ref",
    units: [
      {
        id: "unit-zh-2-1",
        title: "Unit 1: So sánh, Thời tiết & Đi lại",
        description: "So sánh hơn với 比, hỏi đường và phương tiện giao thông.",
        theme_slug: "travel",
        estimated_minutes: 25,
        lessons: [
          {
            id: "lesson-zh-2-1",
            title: "So sánh hơn với 比 (bǐ) & Hỏi thời tiết",
            description: "Mẫu A 比 B + Tính từ và diễn tả mức độ chênh lệch.",
            lesson_type: "practice",
            focus_summary_vi: "A 比 B + Adj (A hơn B...) · Không đặt 很 trước tính từ trong câu 比.",
          },
          {
            id: "lesson-zh-2-2",
            title: "Trạng thái đang diễn ra 正在 (zhèngzài) & Đã hoàn thành 了 (le)",
            description: "Phân biệt hành động đang xảy ra và đã hoàn tất.",
            lesson_type: "checkpoint",
            focus_summary_vi: "正在 + V + 呢 (đang...) · V + 了 (đã hoàn thành).",
          },
        ],
      },
    ],
  },
  {
    id: "course-zh-3",
    language_code: "zh",
    slug: "zh-hsk3-intermediate",
    title: "Khóa 3: Tiếng Trung Trung Cấp — HSK 3 (Tham khảo)",
    description:
      "Làm chủ câu chữ 把 (bǎ), câu bị động 被 (bèi), liên từ phức hợp (虽然...但是..., 因为...所以...) và giao tiếp công sở.",
    level_label: "Trung cấp · HSK 3 (Tham khảo)",
    curriculum_version: "HSK-3-ref-v1",
    is_demo: true,
    order_index: 3,
    vocab_level_tag: "HSK3-ref",
    units: [
      {
        id: "unit-zh-3-1",
        title: "Unit 1: Câu chữ 把 (bǎ) & Liên từ lập luận",
        description: "Cấu trúc xử lý tân ngữ đặc trưng và nối câu nhân quả/tương phản.",
        theme_slug: "hsk3_core",
        estimated_minutes: 30,
        lessons: [
          {
            id: "lesson-zh-3-1",
            title: "Câu chữ 把 (bǎ) — Tác động làm thay đổi đối tượng",
            description: "Chủ ngữ + 把 + Tân ngữ + Động từ + Thành phần khác.",
            lesson_type: "practice",
            focus_summary_vi: "Dùng 把 để đưa tân ngữ xác định lên trước động từ khi nhấn mạnh kết quả xử lý.",
          },
          {
            id: "lesson-zh-3-2",
            title: "Tuy... nhưng... (虽然...但是...) & Nếu... thì... (如果...就...)",
            description: "Lập luận mạch lạc trong hội thoại công việc và viết đoạn văn.",
            lesson_type: "checkpoint",
            focus_summary_vi: "虽然 A 但是 B (Tuy A nhưng B) · 如果 A 就 B (Nếu A thì B).",
          },
        ],
      },
    ],
  },
];
