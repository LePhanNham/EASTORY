import fs from "node:fs";
import path from "node:path";
import type {
  Course,
  Exercise,
  GrammarPoint,
  KanjiEntry,
  Lesson,
  Unit,
  UnitEpisodeMeta,
  VocabularyItem,
} from "@/types/domain";
import {
  CHINESE_BLUEPRINT_COURSES,
  JAPANESE_BLUEPRINT_COURSES,
  KANA_LESSONS_ROWS,
  type BlueprintCourse,
} from "./curriculum-blueprints";
import {
  SEED_COURSES,
  SEED_EXERCISES,
  SEED_GRAMMAR,
  SEED_LESSONS,
  SEED_VOCABULARY,
} from "./demo-data";
import { classifyVocabularyTopic } from "./topic-classifier";

interface RawOpenGrammar {
  id: string;
  language_code: "ja";
  pattern: string;
  reading: string;
  romaji: string;
  level: string;
  level_tag: string;
  meaning_en: string;
  formation: string;
  notes_en: string;
  tags: string[];
  examples: Array<{
    native: string;
    reading: string;
    en: string;
  }>;
}

export interface StaticCatalog {
  courses: Course[];
  units: Unit[];
  lessons: Lesson[];
  vocabulary: VocabularyItem[];
  grammar: GrammarPoint[];
  kanji: KanjiEntry[];
  exercises: Exercise[];
  lessonVocabIds: Map<string, string[]>;
  lessonGrammarIds: Map<string, string[]>;
}

interface ViGrammarEntry {
  id: string;
  pattern: string;
  level: string;
  title_vi: string;
  formation_vi?: string;
  explanation_vi: string;
  examples?: Array<{
    native: string;
    reading: string;
    vi: string;
  }>;
}

interface GrokUnitStoriesFile {
  units?: UnitEpisodeMeta[];
}

interface GrokGrammarUpgrade {
  pattern_match: string;
  level: string;
  title_vi: string;
  register_tag?: string;
  nuance_vi?: string;
  contrast_vi?: string;
  example_native?: string;
  example_reading?: string;
  example_vi?: string;
}

interface GrokSituationalDrill {
  lesson_id: string;
  challenge_tag?: string;
  prompt: string;
  prompt_native?: string | null;
  options: string[];
  correct_index: number;
  explanation_vi: string;
  hint_vi?: string | null;
}

interface GrokRichDrillsFile {
  grammar_upgrades_vi?: GrokGrammarUpgrade[];
  situational_exercises?: GrokSituationalDrill[];
}

interface GrokCrossGrammarFile {
  grammar_clusters_vi?: Array<{
    id: string;
    pattern: string;
    level_tag: string;
    formation_vi: string;
    meaning_vi: string;
    nuance_diff_vi: string;
    example_ja: string;
    example_furigana?: string;
    example_vi: string;
  }>;
}

function normalizePatternStem(p: string): string {
  return p
    .replace(/[〜～~\s()（）\[\]]/g, "")
    .replace(/（.*?）/g, "")
    .trim();
}

function buildLessonKeywords(
  unitTitle: string,
  lessonTitle: string,
  focusSummary: string,
  extraKeywords: string[]
): string[] {
  const combined = `${unitTitle} ${lessonTitle} ${focusSummary}`.toLowerCase();
  const domainMap: Array<[RegExp, string[]]> = [
    [/chào hỏi|giới thiệu|nghề nghiệp|quốc tịch|tên/i, ["chào", "tên", "người", "sinh viên", "nhật", "nước", "bạn", "私", "人", "名", "你好", "老师", "学生"]],
    [/ăn uống|ramen|trà sữa|gọi món|nhà hàng|mua sắm|giá/i, ["ăn", "uống", "nước", "cơm", "trà", "tiền", "mua", "đắt", "rẻ", "ngon", "食", "飲", "買", "茶", "钱", "喝", "吃", "店"]],
    [/đồ vật|chỉ thị|thời gian|giờ|ngày tháng|lịch hẹn|gia đình/i, ["này", "kia", "đó", "giờ", "phút", "ngày", "tháng", "gia đình", "bố", "mẹ", "今", "時", "分", "家", "家", "点", "月", "号"]],
    [/di chuyển|phương tiện|ga|đi lại|hỏi đường|tàu/i, ["đi", "đến", "về", "ga", "tàu", "xe", "đường", "gần", "xa", "行", "来", "駅", "電", "車", "路", "去", "坐"]],
    [/tồn tại|vị trí|tính từ|sở thích|năng lực|thời tiết|so sánh/i, ["có", "trên", "dưới", "trong", "đẹp", "to", "nhỏ", "nóng", "lạnh", "thích", "giỏi", "上", "下", "大", "小", "好", "冷", "热", "天气"]],
    [/yêu cầu|xin phép|công sở|thực tập|kính ngữ|khách hàng|họp/i, ["làm", "giúp", "công việc", "công ty", "giám đốc", "báo cáo", "kiểm tra", "họp", "会", "社", "仕", "報", "確認", "見"]],
    [/cảm xúc|tâm trạng|phỏng đoán|dấu hiệu|khuynh hướng/i, ["cảm thấy", "lo", "vui", "buồn", "mệt", "ốm", "dễ", "khó", "気", "心", "疲", "思", "見"]],
    [/kinh tế|báo chí|xã hội|môi trường|lập luận|quy định|hợp đồng/i, ["xã hội", "kinh tế", "vấn đề", "quyết định", "ảnh hưởng", "tăng", "giảm", "社", "経", "問", "決", "影", "増"]],
  ];
  const out = new Set<string>(extraKeywords.map((k) => k.toLowerCase()));
  for (const [rx, words] of domainMap) {
    if (rx.test(combined)) {
      words.forEach((w) => out.add(w.toLowerCase()));
    }
  }
  return Array.from(out);
}

function matchLessonVocabulary(
  pool: VocabularyItem[],
  keywords: string[],
  usedIds: Set<string>,
  count = 10
): VocabularyItem[] {
  if (pool.length === 0) return [];
  const scored = pool.map((v, idx) => {
    let score = usedIds.has(v.id) ? -50 : 25;
    const hay = `${v.term} ${v.reading_primary} ${v.meaning_vi} ${v.han_viet ?? ""} ${v.example_native ?? ""}`.toLowerCase();
    for (const kw of keywords) {
      if (kw && hay.includes(kw)) score += 6;
    }
    if (v.example_native && v.example_vi) score += 2;
    if (v.han_viet) score += 1;
    return { v, score, idx };
  });
  scored.sort((a, b) => b.score - a.score || a.idx - b.idx);
  const picked = scored.slice(0, count).map((x) => x.v);
  picked.forEach((v) => usedIds.add(v.id));
  return picked;
}

function matchLessonGrammar(
  levelGrammar: GrammarPoint[],
  allJaGrammar: GrammarPoint[],
  lessonTitle: string,
  focusSummary: string,
  usedGrammarIds: Set<string>,
  count = 4
): GrammarPoint[] {
  const combinedText = `${lessonTitle} ${focusSummary}`;
  const rawTokens = Array.from(combinedText.matchAll(/[〜～][^\s・,&（）()]+/g)).map((m) =>
    normalizePatternStem(m[0])
  );
  const stems = rawTokens.filter((s) => s.length >= 1);
  const pool = levelGrammar.length > 0 ? [...levelGrammar] : [];
  for (const g of allJaGrammar) {
    if (!pool.some((p) => p.id === g.id)) pool.push(g);
  }

  const scored = pool.map((g, idx) => {
    const gStem = normalizePatternStem(g.pattern);
    let score = levelGrammar.some((lg) => lg.id === g.id) ? 3 : 0;
    if (!usedGrammarIds.has(g.id)) score += 2;
    if (g.nuance_vi || g.register_tag) score += 1;

    for (const stem of stems) {
      if (!stem) continue;
      if (gStem === stem) score += 40;
      else if (gStem.includes(stem) || stem.includes(gStem)) score += 22;
    }
    // Bonus for literal pattern chunks found directly inside lesson title
    for (const part of g.pattern.split(/[／/]/)) {
      const clean = normalizePatternStem(part);
      if (clean.length >= 2 && combinedText.includes(clean)) {
        score += 30;
      }
    }
    return { g, score, idx };
  });

  scored.sort((a, b) => b.score - a.score || a.idx - b.idx);
  const picked = scored.slice(0, count).map((x) => x.g);
  picked.forEach((g) => usedGrammarIds.add(g.id));
  return picked;
}

function readJsonSafe<T>(filename: string, fallback: T): T {
  const filePath = path.join(process.cwd(), "src", "data", filename);
  if (!fs.existsSync(/*turbopackIgnore: true*/ filePath)) {
    return fallback;
  }
  const raw = fs.readFileSync(/*turbopackIgnore: true*/ filePath, "utf8");
  return JSON.parse(raw) as T;
}

function buildKanaLessonExercises(lessonId: string): Exercise[] {
  const row = KANA_LESSONS_ROWS.find((r) => r.id === lessonId);
  if (!row) return [];
  const items = row.items;
  const exercises: Exercise[] = [];

  // 1. Multiple Choice for first 2 items
  items.slice(0, 2).forEach((item, idx) => {
    const distractors = items.filter((d) => d.kana !== item.kana).slice(0, 3);
    exercises.push({
      id: `${lessonId}-ex-mcq-${idx + 1}`,
      lesson_id: lessonId,
      exercise_type: "multiple_choice",
      prompt: `Chữ Kana '${item.kana}' đọc là gì?`,
      prompt_native: item.kana,
      prompt_reading: null,
      options: [
        { id: "opt-0", label: item.romaji, value: item.romaji, is_correct: true },
        ...distractors.map((d, di) => ({
          id: `opt-${di + 1}`,
          label: d.romaji,
          value: d.romaji,
          is_correct: false,
        })),
      ],
      correct_answer: { values: [item.romaji] },
      accepted_answers: [item.romaji],
      explanation: `'${item.kana}' phát âm là '${item.romaji}'. Mẹo nhớ: ${item.hint}.`,
      hint: item.hint,
      difficulty: 1,
      audio_text: item.kana,
      knowledge_tags: ["kana", "phonetics"],
      xp_reward: 10,
      order_index: exercises.length + 1,
    });
  });

  // 2. Listen and Choose
  const listenItem = items[2] ?? items[0];
  const listenDistractors = items
    .filter((d) => d.kana !== listenItem.kana)
    .slice(0, 2);
  exercises.push({
    id: `${lessonId}-ex-listen-1`,
    lesson_id: lessonId,
    exercise_type: "listen_choose",
    prompt: "Nghe phát âm và chọn chữ Kana tương ứng:",
    prompt_native: listenItem.kana,
    options: [
      { id: "l0", label: `${listenItem.kana} (${listenItem.romaji})`, value: listenItem.kana, is_correct: true },
      ...listenDistractors.map((d, di) => ({
        id: `l${di + 1}`,
        label: `${d.kana} (${d.romaji})`,
        value: d.kana,
        is_correct: false,
      })),
    ],
    correct_answer: { values: [listenItem.kana] },
    accepted_answers: [],
    explanation: `Âm vừa nghe là '${listenItem.kana}' (${listenItem.romaji}).`,
    difficulty: 1,
    audio_text: listenItem.kana,
    knowledge_tags: ["kana", "listening"],
    xp_reward: 10,
    order_index: exercises.length + 1,
  });

  // 3. Match Pairs
  const pairItems = items.slice(0, 3);
  exercises.push({
    id: `${lessonId}-ex-match-1`,
    lesson_id: lessonId,
    exercise_type: "match_pairs",
    prompt: "Ghép chữ Kana với cách đọc Romaji đúng:",
    options: pairItems.map((p, i) => ({
      id: `m-${i}`,
      label: p.kana,
      value: p.kana,
      match_pair_key: p.romaji,
      is_correct: true,
    })),
    correct_answer: {
      pairs: pairItems.map((p) => ({ left: p.kana, right: p.romaji })),
    },
    accepted_answers: [],
    explanation: pairItems.map((p) => `${p.kana} = ${p.romaji}`).join(", "),
    difficulty: 1,
    knowledge_tags: ["kana"],
    xp_reward: 15,
    order_index: exercises.length + 1,
  });

  // 4. Fill Blank Romaji
  const fillItem = items[items.length - 1];
  exercises.push({
    id: `${lessonId}-ex-fill-1`,
    lesson_id: lessonId,
    exercise_type: "fill_blank",
    prompt: `Nhập cách đọc Romaji của '${fillItem.kana}':`,
    prompt_native: fillItem.kana,
    options: [],
    correct_answer: { values: [fillItem.romaji] },
    accepted_answers: [fillItem.romaji],
    explanation: `'${fillItem.kana}' đọc là '${fillItem.romaji}'. ${fillItem.hint}.`,
    hint: fillItem.hint,
    difficulty: 1,
    audio_text: fillItem.kana,
    knowledge_tags: ["kana", "typing"],
    xp_reward: 12,
    order_index: exercises.length + 1,
  });

  // 5. Extra Match Pairs (items 3-5)
  const pairItems2 = items.slice(3, 6);
  if (pairItems2.length === 3) {
    exercises.push({
      id: `${lessonId}-ex-match-2`,
      lesson_id: lessonId,
      exercise_type: "match_pairs",
      prompt: "Ghép tiếp các chữ Kana còn lại trong bài với Romaji:",
      options: pairItems2.map((p, i) => ({
        id: `m2-${i}`,
        label: p.kana,
        value: p.kana,
        match_pair_key: p.romaji,
        is_correct: true,
      })),
      correct_answer: {
        pairs: pairItems2.map((p) => ({ left: p.kana, right: p.romaji })),
      },
      accepted_answers: [],
      explanation: pairItems2.map((p) => `${p.kana} = ${p.romaji}`).join(", "),
      difficulty: 1,
      knowledge_tags: ["kana"],
      xp_reward: 15,
      order_index: exercises.length + 1,
    });
  }

  // 6. Extra Listen & Choose (item 5 or 2)
  const listenItem2 = items[Math.min(5, items.length - 1)];
  const listenOther2 = items.filter((x) => x.kana !== listenItem2.kana).slice(0, 2);
  exercises.push({
    id: `${lessonId}-ex-listen-2`,
    lesson_id: lessonId,
    exercise_type: "listen_choose",
    prompt: "Nghe lại và chọn chữ Kana tương ứng:",
    prompt_native: listenItem2.kana,
    options: [
      { id: "kl2-0", label: listenItem2.kana, value: listenItem2.kana, is_correct: true },
      ...listenOther2.map((o, i) => ({
        id: `kl2-${i + 1}`,
        label: o.kana,
        value: o.kana,
        is_correct: false,
      })),
    ],
    correct_answer: { values: [listenItem2.kana] },
    accepted_answers: [],
    explanation: `Âm vừa nghe là '${listenItem2.kana}' (${listenItem2.romaji}) — ${listenItem2.hint}.`,
    difficulty: 1,
    audio_text: listenItem2.kana,
    knowledge_tags: ["kana", "listening"],
    xp_reward: 10,
    order_index: exercises.length + 1,
  });

  // 7. Extra Match Pairs (items 6-8)
  const pairItems3 = items.slice(6, 9);
  if (pairItems3.length === 3) {
    exercises.push({
      id: `${lessonId}-ex-match-3`,
      lesson_id: lessonId,
      exercise_type: "match_pairs",
      prompt: "Ghép nhóm chữ Kana nâng cao trong bài với Romaji:",
      options: pairItems3.map((p, i) => ({
        id: `m3-${i}`,
        label: p.kana,
        value: p.kana,
        match_pair_key: p.romaji,
        is_correct: true,
      })),
      correct_answer: {
        pairs: pairItems3.map((p) => ({ left: p.kana, right: p.romaji })),
      },
      accepted_answers: [],
      explanation: pairItems3.map((p) => `${p.kana} = ${p.romaji}`).join(", "),
      difficulty: 1,
      knowledge_tags: ["kana"],
      xp_reward: 15,
      order_index: exercises.length + 1,
    });
  }

  // 8. Extra Fill Blank (middle item)
  const fillItem2 = items[Math.floor(items.length / 2)];
  if (fillItem2 && fillItem2.kana !== fillItem.kana) {
    exercises.push({
      id: `${lessonId}-ex-fill-2`,
      lesson_id: lessonId,
      exercise_type: "fill_blank",
      prompt: `Nhập cách đọc Romaji của '${fillItem2.kana}':`,
      prompt_native: fillItem2.kana,
      options: [],
      correct_answer: { values: [fillItem2.romaji] },
      accepted_answers: [fillItem2.romaji],
      explanation: `'${fillItem2.kana}' đọc là '${fillItem2.romaji}'. ${fillItem2.hint}.`,
      hint: fillItem2.hint,
      difficulty: 1,
      audio_text: fillItem2.kana,
      knowledge_tags: ["kana", "typing"],
      xp_reward: 12,
      order_index: exercises.length + 1,
    });
  }

  return exercises;
}

function buildVocabDrivenExercises(
  lessonId: string,
  levelTag: string,
  lessonVocab: VocabularyItem[],
  poolVocab: VocabularyItem[],
  grammarPoints: GrammarPoint[],
  otherGrammarPool: GrammarPoint[],
  situationalDrills: GrokSituationalDrill[]
): Exercise[] {
  const exercises: Exercise[] = [];
  const levelDifficulty = levelTag.includes("N2")
    ? 4
    : levelTag.includes("N3")
      ? 3
      : levelTag.includes("N4")
        ? 2
        : 1;

  // 0. Inject authentic Grok situational & nuance drills FIRST
  situationalDrills.forEach((drill, sIdx) => {
    exercises.push({
      id: `${lessonId}-ex-sit-${sIdx + 1}`,
      lesson_id: lessonId,
      exercise_type: "conversation_choice",
      prompt: drill.prompt,
      prompt_native: drill.prompt_native ?? null,
      prompt_reading: null,
      options: drill.options.map((label, optIdx) => ({
        id: `sit-${sIdx}-${optIdx}`,
        label,
        value: `opt_${optIdx}`,
        is_correct: optIdx === drill.correct_index,
      })),
      correct_answer: { values: [`opt_${drill.correct_index}`] },
      accepted_answers: [],
      explanation: drill.explanation_vi,
      hint: drill.hint_vi ?? null,
      difficulty: levelDifficulty,
      audio_text: drill.prompt_native
        ? drill.prompt_native.replace(/\{([^|{}]+)\|[^{}]+\}/g, "$1")
        : null,
      knowledge_tags: [levelTag, "situational_nuance"],
      challenge_tag: drill.challenge_tag ?? "Phản xạ tình huống",
      xp_reward: 18,
      order_index: exercises.length + 1,
    });
  });

  if (lessonVocab.length < 3) return exercises;

  // Deterministic helper for distractors
  const pickDistractors = (target: VocabularyItem, count = 3) => {
    const candidates = poolVocab.filter(
      (v) => v.id !== target.id && v.meaning_vi && v.meaning_vi !== target.meaning_vi
    );
    const out: VocabularyItem[] = [];
    const step = Math.max(1, Math.floor(candidates.length / (count + 2)));
    for (let i = 0; i < candidates.length && out.length < count; i += step) {
      out.push(candidates[i]);
    }
    return out;
  };

  // 1. Multiple Choice (Word -> Vietnamese Meaning)
  const w0 = lessonVocab[0];
  const d0 = pickDistractors(w0, 3);
  exercises.push({
    id: `${lessonId}-ex-1`,
    lesson_id: lessonId,
    exercise_type: "multiple_choice",
    prompt: `Từ '${w0.term}' (${w0.reading_primary}) có nghĩa là gì?`,
    prompt_native: w0.term,
    prompt_reading: w0.reading_primary,
    options: [
      { id: "o0", label: w0.meaning_vi, value: w0.id, is_correct: true },
      ...d0.map((d, i) => ({
        id: `o${i + 1}`,
        label: d.meaning_vi,
        value: d.id,
        is_correct: false,
      })),
    ],
    correct_answer: { values: [w0.id] },
    accepted_answers: [],
    explanation: `${w0.term} (${w0.reading_primary}) nghĩa là "${w0.meaning_vi}"${w0.han_viet ? ` · Hán Việt: ${w0.han_viet}` : ""}.`,
    hint: w0.han_viet ? `Gợi ý âm Hán Việt: ${w0.han_viet}` : `Từ loại: ${w0.part_of_speech}`,
    difficulty: levelDifficulty,
    audio_text: w0.term,
    knowledge_tags: [levelTag, "vocab_meaning"],
    vocabulary_id: w0.id,
    xp_reward: 10,
    order_index: exercises.length + 1,
  });

  // 2. Listen and Choose
  const w1 = lessonVocab[1];
  const d1 = pickDistractors(w1, 2);
  exercises.push({
    id: `${lessonId}-ex-2`,
    lesson_id: lessonId,
    exercise_type: "listen_choose",
    prompt: "Nghe phát âm và chọn nghĩa tiếng Việt chính xác:",
    prompt_native: w1.term,
    prompt_reading: w1.reading_primary,
    options: [
      ...d1.slice(0, 1).map((d) => ({
        id: "l1",
        label: d.meaning_vi,
        value: d.id,
        is_correct: false,
      })),
      { id: "l0", label: w1.meaning_vi, value: w1.id, is_correct: true },
      ...d1.slice(1, 2).map((d) => ({
        id: "l2",
        label: d.meaning_vi,
        value: d.id,
        is_correct: false,
      })),
    ],
    correct_answer: { values: [w1.id] },
    accepted_answers: [],
    explanation: `Từ vừa phát âm là ${w1.term} (${w1.reading_primary}) — "${w1.meaning_vi}".`,
    difficulty: levelDifficulty,
    audio_text: w1.term,
    knowledge_tags: [levelTag, "listening"],
    vocabulary_id: w1.id,
    xp_reward: 10,
    order_index: exercises.length + 1,
  });

  // 3. Match Pairs (3 words from lesson)
  const pairWords = lessonVocab.slice(2, 5);
  if (pairWords.length === 3) {
    exercises.push({
      id: `${lessonId}-ex-3`,
      lesson_id: lessonId,
      exercise_type: "match_pairs",
      prompt: "Ghép từ vựng với nghĩa tiếng Việt tương ứng:",
      options: pairWords.map((pw, idx) => ({
        id: `mp-${idx}`,
        label: pw.term,
        value: pw.term,
        match_pair_key: pw.meaning_vi,
        is_correct: true,
      })),
      correct_answer: {
        pairs: pairWords.map((pw) => ({ left: pw.term, right: pw.meaning_vi })),
      },
      accepted_answers: [],
      explanation: pairWords
        .map((pw) => `${pw.term} (${pw.reading_primary}) = ${pw.meaning_vi}`)
        .join(" | "),
      difficulty: levelDifficulty,
      knowledge_tags: [levelTag, "vocab_matching"],
      vocabulary_id: pairWords[0].id,
      xp_reward: 15,
      order_index: exercises.length + 1,
    });
  }

  // 4. Fill Blank (Reading / Kana or Pinyin)
  const wFill = lessonVocab[Math.min(5, lessonVocab.length - 1)];
  const acceptedFill = [wFill.reading_primary];
  if (wFill.reading_secondary) acceptedFill.push(wFill.reading_secondary);
  exercises.push({
    id: `${lessonId}-ex-4`,
    lesson_id: lessonId,
    exercise_type: "fill_blank",
    prompt:
      wFill.language_code === "ja"
        ? `Nhập cách đọc Kana (hoặc Romaji) cho từ '${wFill.term}' (nghĩa: ${wFill.meaning_vi}):`
        : `Nhập Pinyin (hoặc không dấu) cho từ '${wFill.term}' (nghĩa: ${wFill.meaning_vi}):`,
    prompt_native: wFill.term,
    options: [],
    correct_answer: { values: [wFill.reading_primary] },
    accepted_answers: acceptedFill,
    explanation: `'${wFill.term}' đọc là '${wFill.reading_primary}'${wFill.reading_secondary ? ` (${wFill.reading_secondary})` : ""}.`,
    hint: `Nghĩa tiếng Việt: ${wFill.meaning_vi}`,
    difficulty: levelDifficulty,
    audio_text: wFill.term,
    knowledge_tags: [levelTag, "reading_recall"],
    vocabulary_id: wFill.id,
    xp_reward: 12,
    order_index: exercises.length + 1,
  });

  // 5. True / False using Hán Việt or meaning
  const wTf = lessonVocab[Math.min(6, lessonVocab.length - 1)];
  const tfTrue = Boolean(wTf.han_viet && wTf.han_viet.trim().length > 0);
  exercises.push({
    id: `${lessonId}-ex-5`,
    lesson_id: lessonId,
    exercise_type: "true_false",
    prompt: tfTrue
      ? `Đúng hay Sai: Từ '${wTf.term}' (${wTf.reading_primary}) có âm Hán Việt liên quan là '${wTf.han_viet}' và nghĩa '${wTf.meaning_vi}'.`
      : `Đúng hay Sai: Từ '${wTf.term}' đọc là '${wTf.reading_primary}' và có nghĩa là '${wTf.meaning_vi}'.`,
    prompt_native: wTf.term,
    prompt_reading: wTf.reading_primary,
    options: [
      { id: "tf1", label: "Đúng", value: "true", is_correct: true },
      { id: "tf2", label: "Sai", value: "false", is_correct: false },
    ],
    correct_answer: { values: ["true"] },
    accepted_answers: [],
    explanation: `Chính xác! ${wTf.term} (${wTf.reading_primary}) = ${wTf.meaning_vi}.`,
    difficulty: levelDifficulty,
    audio_text: wTf.term,
    knowledge_tags: [levelTag, "han_viet"],
    vocabulary_id: wTf.id,
    xp_reward: 10,
    order_index: exercises.length + 1,
  });

  // 6. Translate / Grammar Context Exercise if an example exists
  const withExample = lessonVocab.find((v) => v.example_native && v.example_vi);
  if (withExample && withExample.example_native && withExample.example_vi) {
    const distractors = pickDistractors(withExample, 2).map(
      (d) => d.example_vi || d.meaning_vi
    );
    exercises.push({
      id: `${lessonId}-ex-6`,
      lesson_id: lessonId,
      exercise_type: "conversation_choice",
      prompt: `Chọn bản dịch tiếng Việt đúng nhất cho câu ví dụ chứa '${withExample.term}':`,
      prompt_native: withExample.example_native,
      prompt_reading: withExample.reading_primary,
      options: [
        {
          id: "c0",
          label: withExample.example_vi,
          value: "correct",
          is_correct: true,
        },
        ...distractors.map((label, idx) => ({
          id: `c${idx + 1}`,
          label,
          value: `wrong_${idx}`,
          is_correct: false,
        })),
      ],
      correct_answer: { values: ["correct"] },
      accepted_answers: [],
      explanation: `Câu "${withExample.example_native}" nghĩa là: "${withExample.example_vi}".`,
      difficulty: levelDifficulty,
      audio_text: withExample.example_native,
      knowledge_tags: [levelTag, "sentence_comprehension"],
      challenge_tag: "Ngữ cảnh câu",
      vocabulary_id: withExample.id,
      xp_reward: 15,
      order_index: exercises.length + 1,
    });
  } else if (grammarPoints[0]) {
    const g = grammarPoints[0];
    const wrongGrammars = otherGrammarPool
      .filter((og) => og.id !== g.id && og.title_vi !== g.title_vi)
      .slice(0, 2);
    exercises.push({
      id: `${lessonId}-ex-6`,
      lesson_id: lessonId,
      exercise_type: "multiple_choice",
      prompt: `Mẫu ngữ pháp '${g.pattern}' (${g.level_tag}) diễn đạt sắc thái nào?`,
      prompt_native: g.examples[0]?.native ?? g.pattern,
      prompt_reading: g.examples[0]?.reading ?? g.reading ?? null,
      options: [
        { id: "g0", label: g.title_vi, value: "correct", is_correct: true },
        {
          id: "g1",
          label: wrongGrammars[0]?.title_vi ?? "Diễn tả mệnh lệnh bắt buộc tuyệt đối",
          value: "wrong_1",
          is_correct: false,
        },
        {
          id: "g2",
          label: wrongGrammars[1]?.title_vi ?? "Chỉ dùng cho ngôi thứ nhất số nhiều",
          value: "wrong_2",
          is_correct: false,
        },
      ],
      correct_answer: { values: ["correct"] },
      accepted_answers: [],
      explanation: `${g.pattern}: ${g.nuance_vi || g.explanation_vi}`,
      difficulty: levelDifficulty,
      knowledge_tags: [levelTag, "grammar"],
      challenge_tag: "Phân biệt sắc thái",
      xp_reward: 15,
      order_index: exercises.length + 1,
    });
  }

  // 7. Extra Multiple Choice (word 3 in lesson)
  if (lessonVocab.length > 7) {
    const wExtra = lessonVocab[7];
    const dExtra = pickDistractors(wExtra, 3);
    exercises.push({
      id: `${lessonId}-ex-7`,
      lesson_id: lessonId,
      exercise_type: "multiple_choice",
      prompt: `Từ '${wExtra.term}' (${wExtra.reading_primary}) có nghĩa tiếng Việt là gì?`,
      prompt_native: wExtra.term,
      prompt_reading: wExtra.reading_primary,
      options: [
        { id: "ex7-0", label: wExtra.meaning_vi, value: wExtra.id, is_correct: true },
        ...dExtra.map((d, idx) => ({
          id: `ex7-${idx + 1}`,
          label: d.meaning_vi,
          value: d.id,
          is_correct: false,
        })),
      ],
      correct_answer: { values: [wExtra.id] },
      accepted_answers: [],
      explanation: `${wExtra.term} (${wExtra.reading_primary}) nghĩa là "${wExtra.meaning_vi}".`,
      difficulty: levelDifficulty,
      audio_text: wExtra.term,
      knowledge_tags: [levelTag, "vocab_recall"],
      vocabulary_id: wExtra.id,
      xp_reward: 10,
      order_index: exercises.length + 1,
    });
  }

  // 8. Extra Match Pairs (words 8-10 in lesson)
  const pairWords2 = lessonVocab.slice(8, 11);
  if (pairWords2.length === 3) {
    exercises.push({
      id: `${lessonId}-ex-8`,
      lesson_id: lessonId,
      exercise_type: "match_pairs",
      prompt: "Ghép thêm cặp từ vựng mở rộng trong bài với nghĩa tiếng Việt:",
      options: pairWords2.map((pw, idx) => ({
        id: `mp2-${idx}`,
        label: pw.term,
        value: pw.term,
        match_pair_key: pw.meaning_vi,
        is_correct: true,
      })),
      correct_answer: {
        pairs: pairWords2.map((pw) => ({ left: pw.term, right: pw.meaning_vi })),
      },
      accepted_answers: [],
      explanation: pairWords2
        .map((pw) => `${pw.term} (${pw.reading_primary}) = ${pw.meaning_vi}`)
        .join(" | "),
      difficulty: levelDifficulty,
      knowledge_tags: [levelTag, "vocab_matching"],
      vocabulary_id: pairWords2[0].id,
      xp_reward: 15,
      order_index: exercises.length + 1,
    });
  }

  // 9. Extra Listen & Choose (word 11 in lesson)
  if (lessonVocab.length > 11) {
    const wListen2 = lessonVocab[11];
    const dListen2 = pickDistractors(wListen2, 2);
    exercises.push({
      id: `${lessonId}-ex-9`,
      lesson_id: lessonId,
      exercise_type: "listen_choose",
      prompt: "Nghe lại từ vựng trọng tâm và chọn nghĩa đúng:",
      prompt_native: wListen2.term,
      prompt_reading: wListen2.reading_primary,
      options: [
        { id: "l2-0", label: wListen2.meaning_vi, value: wListen2.id, is_correct: true },
        ...dListen2.map((d, idx) => ({
          id: `l2-${idx + 1}`,
          label: d.meaning_vi,
          value: d.id,
          is_correct: false,
        })),
      ],
      correct_answer: { values: [wListen2.id] },
      accepted_answers: [],
      explanation: `Từ phát âm là ${wListen2.term} (${wListen2.reading_primary}) — "${wListen2.meaning_vi}".`,
      difficulty: levelDifficulty,
      audio_text: wListen2.term,
      knowledge_tags: [levelTag, "listening"],
      vocabulary_id: wListen2.id,
      xp_reward: 10,
      order_index: exercises.length + 1,
    });
  }

  // 10. Extra Grammar Drill (grammarPoints[1])
  if (grammarPoints[1]) {
    const g2 = grammarPoints[1];
    const wrongG2 = otherGrammarPool
      .filter((og) => og.id !== g2.id && og.title_vi !== g2.title_vi)
      .slice(0, 2);
    exercises.push({
      id: `${lessonId}-ex-10`,
      lesson_id: lessonId,
      exercise_type: "multiple_choice",
      prompt: `Mẫu ngữ pháp '${g2.pattern}' (${g2.level_tag}) dùng để diễn đạt ý nào?`,
      prompt_native: g2.examples[0]?.native ?? g2.pattern,
      prompt_reading: g2.examples[0]?.reading ?? g2.reading ?? null,
      options: [
        { id: "g2-0", label: g2.title_vi, value: "correct", is_correct: true },
        {
          id: "g2-1",
          label: wrongG2[0]?.title_vi ?? "Diễn tả hành động đã kết thúc hoàn toàn",
          value: "wrong_1",
          is_correct: false,
        },
        {
          id: "g2-2",
          label: wrongG2[1]?.title_vi ?? "Dùng để phủ định hoàn toàn mệnh đề trước",
          value: "wrong_2",
          is_correct: false,
        },
      ],
      correct_answer: { values: ["correct"] },
      accepted_answers: [],
      explanation: `${g2.pattern}: ${g2.nuance_vi || g2.explanation_vi}`,
      difficulty: levelDifficulty,
      knowledge_tags: [levelTag, "grammar"],
      challenge_tag: "Ngữ pháp trọng tâm",
      xp_reward: 15,
      order_index: exercises.length + 1,
    });
  }

  return exercises;
}

let cachedCatalog: StaticCatalog | null = null;

export function getStaticCatalog(): StaticCatalog {
  if (cachedCatalog) return cachedCatalog;

  // 1. Load open datasets + Grok Bot curated rich datasets
  const jaN5 = readJsonSafe<VocabularyItem[]>("vocab-ja-n5.json", []);
  const jaN4 = readJsonSafe<VocabularyItem[]>("vocab-ja-n4.json", []);
  const jaN3 = readJsonSafe<VocabularyItem[]>("vocab-ja-n3.json", []);
  const jaN2 = readJsonSafe<VocabularyItem[]>("vocab-ja-n2.json", []);
  const jaN1 = readJsonSafe<VocabularyItem[]>("vocab-ja-n1.json", []);
  const kanjiJa = readJsonSafe<KanjiEntry[]>("kanji-ja.json", []);
  const rawGrammarJa = readJsonSafe<RawOpenGrammar[]>(
    "grammar-ja-openjlpt.json",
    []
  );
  const viGrammarFull = readJsonSafe<ViGrammarEntry[]>(
    "grammar-ja-vi-full.json",
    []
  );
  const extraGrammarVi = readJsonSafe<GrammarPoint[]>(
    "grammar-ja-extra-vi.json",
    []
  );
  const viGrammarById = new Map(viGrammarFull.map((v) => [v.id, v]));
  const zhHsk = readJsonSafe<VocabularyItem[]>("vocab-zh-hsk.json", []);
  const grokStories = readJsonSafe<GrokUnitStoriesFile>("grok-unit-stories.json", {});
  const grokStoriesP1 = readJsonSafe<GrokUnitStoriesFile>("grok-units-part1.json", {});
  const grokStoriesP2 = readJsonSafe<GrokUnitStoriesFile>("grok-units-part2.json", {});
  const grokDrills = readJsonSafe<GrokRichDrillsFile>("grok-rich-drills.json", {});
  const grokCross = readJsonSafe<GrokCrossGrammarFile>("grok-cross-grammar.json", {});
  const researcherGrammar = readJsonSafe<{ patterns?: GrokGrammarUpgrade[] }>(
    "researcher-grammar-vi.json",
    {}
  );

  const unitStoryMap = new Map<string, UnitEpisodeMeta>();
  for (const u of [
    ...(grokStories.units ?? []),
    ...(grokStoriesP1.units ?? []),
    ...(grokStoriesP2.units ?? []),
  ]) {
    if (u && u.unit_id) unitStoryMap.set(u.unit_id, u);
  }

  const situationalByLesson = new Map<string, GrokSituationalDrill[]>();
  for (const d of grokDrills.situational_exercises ?? []) {
    const arr = situationalByLesson.get(d.lesson_id) ?? [];
    arr.push(d);
    situationalByLesson.set(d.lesson_id, arr);
  }

  const upgradeList = [
    ...(grokDrills.grammar_upgrades_vi ?? []),
    ...(researcherGrammar.patterns ?? []),
  ];
  const clusterList = grokCross.grammar_clusters_vi ?? [];

  const grammarJa: GrammarPoint[] = rawGrammarJa.map((g) => {
    const viEntry = viGrammarById.get(g.id);
    const gStem = normalizePatternStem(g.pattern);
    const upg = upgradeList.find((u) => {
      const uStem = normalizePatternStem(u.pattern_match);
      return uStem && (gStem === uStem || gStem.includes(uStem) || uStem.includes(gStem));
    });
    const clu = clusterList.find((c) => {
      const cStem = normalizePatternStem(c.pattern);
      return cStem && (gStem === cStem || gStem.includes(cStem));
    });

    const baseExplanation = viEntry?.explanation_vi
      ? (g.formation ? `Cấu trúc: ${g.formation}. ${viEntry.explanation_vi}` : viEntry.explanation_vi)
      : g.formation
        ? `Cấu trúc ghép: ${g.formation}. ${g.notes_en ? `Ghi chú gốc: ${g.notes_en}` : ""}`
        : g.notes_en || g.meaning_en;

    const examples = g.examples.map((ex, idx) => ({
      native: ex.native,
      reading: ex.reading,
      vi: viEntry?.examples?.[idx]?.vi || ex.en,
    }));
    if (upg?.example_native && upg?.example_vi) {
      examples.unshift({
        native: upg.example_native,
        reading: upg.example_reading ?? "",
        vi: upg.example_vi,
      });
    } else if (clu) {
      examples.unshift({
        native: clu.example_furigana || clu.example_ja,
        reading: "",
        vi: clu.example_vi,
      });
    }

    return {
      id: g.id,
      language_code: "ja",
      pattern: g.pattern,
      reading: g.reading,
      romaji: g.romaji,
      formation: clu?.formation_vi || viEntry?.formation_vi || g.formation,
      title_vi: upg?.title_vi || clu?.meaning_vi || viEntry?.title_vi || g.meaning_en,
      explanation_vi: upg?.nuance_vi || clu?.nuance_diff_vi || baseExplanation,
      notes_en: g.notes_en,
      register_tag: upg?.register_tag ?? null,
      nuance_vi: upg?.nuance_vi ?? clu?.nuance_diff_vi ?? null,
      contrast_vi: upg?.contrast_vi ?? null,
      level_tag: g.level_tag,
      tags: g.tags,
      examples,
    };
  });

  const allVocabulary: VocabularyItem[] = [
    ...SEED_VOCABULARY,
    ...jaN5,
    ...jaN4,
    ...jaN3,
    ...jaN2,
    ...jaN1,
    ...zhHsk,
  ].map((v) => {
    const t = classifyVocabularyTopic({
      term: v.term,
      meaning_vi: v.meaning_vi,
      part_of_speech: v.part_of_speech,
      han_viet: v.han_viet,
      example_vi: v.example_vi,
    });
    return {
      ...v,
      topic_slug: v.topic_slug || t.topic_slug,
      topic_label_vi: v.topic_label_vi || t.topic_label_vi,
    };
  });

  const allGrammar: GrammarPoint[] = [
    ...SEED_GRAMMAR,
    ...grammarJa,
    ...extraGrammarVi,
  ];

  const courses: Course[] = [];
  const units: Unit[] = [];
  const lessons: Lesson[] = [];
  const exercises: Exercise[] = [...SEED_EXERCISES];
  const lessonVocabIds = new Map<string, string[]>();
  const lessonGrammarIds = new Map<string, string[]>();

  // Link core seed lessons to core seed vocabulary
  lessonVocabIds.set("lesson-ja-1", ["vocab-ja-1", "vocab-ja-2", "vocab-ja-3"]);
  lessonVocabIds.set("lesson-ja-2", ["vocab-ja-4", "vocab-ja-5"]);
  lessonVocabIds.set("lesson-ja-3", ["vocab-ja-6", "vocab-ja-7"]);
  lessonGrammarIds.set("lesson-ja-2", ["gram-ja-1"]);
  lessonVocabIds.set("lesson-zh-1", ["vocab-zh-1", "vocab-zh-2", "vocab-zh-3", "vocab-zh-7"]);
  lessonVocabIds.set("lesson-zh-2", ["vocab-zh-4", "vocab-zh-5"]);
  lessonVocabIds.set("lesson-zh-3", ["vocab-zh-6"]);
  lessonGrammarIds.set("lesson-zh-2", ["gram-zh-1"]);

  const vocabPoolByLevel: Record<string, VocabularyItem[]> = {
    "JLPT-N5-ref": jaN5,
    "JLPT-N4-ref": jaN4,
    "JLPT-N3-ref": jaN3,
    "JLPT-N2-ref": jaN2,
    "JLPT-N1-ref": jaN1,
    "HSK1-ref": zhHsk.filter((v) => v.level_tag === "HSK1-ref"),
    "HSK2-ref": zhHsk.filter((v) => v.level_tag === "HSK2-ref"),
    "HSK3-ref": zhHsk.filter((v) => v.level_tag === "HSK3-ref"),
  };

  const jaGrammarPool = [...grammarJa, ...extraGrammarVi];
  const grammarPoolByLevel: Record<string, GrammarPoint[]> = {
    "JLPT-N5-ref": jaGrammarPool.filter((g) => g.level_tag === "JLPT-N5-ref"),
    "JLPT-N4-ref": jaGrammarPool.filter((g) => g.level_tag === "JLPT-N4-ref"),
    "JLPT-N3-ref": jaGrammarPool.filter((g) => g.level_tag === "JLPT-N3-ref"),
    "JLPT-N2-ref": jaGrammarPool.filter((g) => g.level_tag === "JLPT-N2-ref"),
    "JLPT-N1-ref": jaGrammarPool.filter((g) => g.level_tag === "JLPT-N1-ref"),
  };

  const processBlueprints = (blueprints: BlueprintCourse[]) => {
    for (const bpCourse of blueprints) {
      const existingCourse = SEED_COURSES.find((c) => c.id === bpCourse.id);
      courses.push({
        id: bpCourse.id,
        language_code: bpCourse.language_code,
        slug: bpCourse.slug,
        title: bpCourse.title,
        description: bpCourse.description,
        level_label: bpCourse.level_label,
        curriculum_version: bpCourse.curriculum_version,
        is_demo: bpCourse.is_demo,
        status: existingCourse?.status ?? "published",
        order_index: bpCourse.order_index,
      });

      const levelVocabPool = vocabPoolByLevel[bpCourse.vocab_level_tag] ?? [];
      const levelGrammarPool = grammarPoolByLevel[bpCourse.vocab_level_tag] ?? [];
      const totalCourseLessons = bpCourse.units.reduce((acc, u) => acc + u.lessons.length, 0);
      const vocabPerLesson = Math.min(
        35,
        Math.max(20, Math.ceil(levelVocabPool.length / Math.max(1, totalCourseLessons)))
      );
      const usedVocabIds = new Set<string>();
      const usedGrammarIds = new Set<string>();

      bpCourse.units.forEach((bpUnit, uIdx) => {
        const episodeMeta = unitStoryMap.get(bpUnit.id) ?? null;
        units.push({
          id: bpUnit.id,
          course_id: bpCourse.id,
          title: bpUnit.title,
          description: bpUnit.description,
          theme_slug: bpUnit.theme_slug,
          order_index: uIdx + 1,
          estimated_minutes: bpUnit.estimated_minutes,
          episode_meta: episodeMeta,
          status: "published",
        });

        // Prepend preserved core seed lessons for unit-ja-1, unit-ja-2, unit-zh-1, unit-zh-2
        const seedUnitLessons = SEED_LESSONS.filter((l) => l.unit_id === bpUnit.id);
        seedUnitLessons.forEach((sl) => {
          lessons.push(sl);
          if (sl.id === "lesson-ja-1") return;
          const extraDrills = situationalByLesson.get(sl.id) ?? [];
          extraDrills.forEach((drill, sIdx) => {
            exercises.push({
              id: `${sl.id}-ex-sit-${sIdx + 1}`,
              lesson_id: sl.id,
              exercise_type: "conversation_choice",
              prompt: drill.prompt,
              prompt_native: drill.prompt_native ?? null,
              prompt_reading: null,
              options: drill.options.map((label, optIdx) => ({
                id: `sit-${sIdx}-${optIdx}`,
                label,
                value: `opt_${optIdx}`,
                is_correct: optIdx === drill.correct_index,
              })),
              correct_answer: { values: [`opt_${drill.correct_index}`] },
              accepted_answers: [],
              explanation: drill.explanation_vi,
              hint: drill.hint_vi ?? null,
              difficulty: 1,
              audio_text: drill.prompt_native
                ? drill.prompt_native.replace(/\{([^|{}]+)\|[^{}]+\}/g, "$1")
                : null,
              knowledge_tags: [bpCourse.vocab_level_tag, "situational_nuance"],
              challenge_tag: drill.challenge_tag ?? "Phản xạ tình huống",
              xp_reward: 18,
              order_index: 20 + sIdx,
            });
          });
        });

        bpUnit.lessons.forEach((bpLesson, lIdx) => {
          const orderIndex = seedUnitLessons.length + lIdx + 1;
          const isKana = bpCourse.id === "course-ja-0";

          const unitKeywords = buildLessonKeywords(
            bpUnit.title,
            bpLesson.title,
            bpLesson.focus_summary_vi,
            episodeMeta?.thematic_keywords ?? []
          );
          const lessonVocab = isKana
            ? []
            : matchLessonVocabulary(levelVocabPool, unitKeywords, usedVocabIds, vocabPerLesson);

          const lessonGrammar =
            isKana || bpCourse.language_code === "zh"
              ? []
              : matchLessonGrammar(
                  levelGrammarPool,
                  grammarJa,
                  bpLesson.title,
                  bpLesson.focus_summary_vi,
                  usedGrammarIds,
                  5
                );

function escapeMdCell(s: string): string {
  return String(s || "").replace(/\|/g, "\\|").replace(/\r?\n/g, " ").trim();
}

const KANA_FULL_TABLES: Record<string, string> = {
  "lesson-ja-kana-1": `### Bảng 5 Nguyên âm nền tảng (Hiragana & Katakana)
| Hiragana (Mềm) | Katakana (Cứng) | Romaji | Phát âm & Mẹo nhớ |
| --- | --- | --- | --- |
| あ | ア | a | Đọc như "a" tiếng Việt, miệng mở tự nhiên |
| い | イ | i | Đọc như "i" ngắn, dứt khoát |
| う | ウ | u | Môi thả lỏng, không chu môi như "u" Việt |
| え | エ | e | Đọc như "ê/e" nhẹ, gọn |
| お | オ | o | Đọc như "ô" tròn môi |`,
  "lesson-ja-kana-2": `### Bảng đầy đủ Hàng K (か行) & Hàng S (さ行)
| Hiragana | Katakana | Romaji | Lưu ý phát âm |
| --- | --- | --- | --- |
| か / き / く / け / こ | カ / キ / ク / ケ / コ | ka / ki / ku / ke / ko | Âm K nhẹ, không bật hơi mạnh |
| さ / し / す / せ / そ | サ / シ / ス / セ / ソ | sa / **shi** / su / se / so | **し (shi)** đọc cong lưỡi nhẹ như "si/xi", không đọc là "si" cứng |`,
  "lesson-ja-kana-3": `### Bảng đầy đủ Hàng T (た行) & Hàng N (な行)
| Hiragana | Katakana | Romaji | Lưu ý phát âm |
| --- | --- | --- | --- |
| た / ち / つ / て / と | タ / チ / ツ / テ / ト | ta / **chi** / **tsu** / te / to | **ち (chi)** như "chi"; **つ (tsu)** bật hơi nhẹ đầu lưỡi (ts + u) |
| な / に / ぬ / ね / の | ナ / ニ / ヌ / ネ / ノ | na / ni / nu / ne / no | **の (no)** là trợ từ sở hữu ("của") xuất hiện liên tục |`,
  "lesson-ja-kana-4": `### Bảng đầy đủ Hàng H · M · Y · R · W · N & Tổng hợp 46 chữ Hiragana
| Hàng | A | I | U | E | O |
| --- | --- | --- | --- | --- | --- |
| **H** | は (ha/wa) | ひ (hi) | ふ (fu) | へ (he/e) | ほ (ho) |
| **M** | ま (ma) | み (mi) | む (mu) | め (me) | も (mo) |
| **Y** | や (ya) | — | ゆ (yu) | — | よ (yo) |
| **R** | ら (ra) | り (ri) | る (ru) | れ (re) | ろ (ro) |
| **W / N** | わ (wa) | — | ん (n) | — | を (wo/o) |

- **Lưu ý:** **は** khi làm trợ từ chủ đề đọc là *wa*; **へ** khi làm trợ từ chỉ hướng đọc là *e*; **を** làm trợ từ tân ngữ đọc là *o*.`,
  "lesson-ja-kana-5": `### Bảng đầy đủ Biến âm Dakuten (゛) & Handakuten (゜)
| Nhóm | A | I | U | E | O |
| --- | --- | --- | --- | --- | --- |
| **G (か+゛)** | が (ga) | ぎ (gi) | ぐ (gu) | げ (ge) | ご (go) |
| **Z (さ+゛)** | ざ (za) | じ (**ji**) | ず (zu) | ぜ (ze) | ぞ (zo) |
| **D (た+゛)** | だ (da) | ぢ (ji) | づ (zu) | で (de) | ど (do) |
| **B (は+゛)** | ば (ba) | び (bi) | ぶ (bu) | べ (be) | ぼ (bo) |
| **P (は+゜)** | ぱ (pa) | ぴ (pi) | ぷ (pu) | ぺ (pe) | ぽ (po) |`,
  "lesson-ja-kana-6": `### Bảng Âm ghép (Yōon), Âm ngắt (っ) & Trường âm
| Dạng ghép | Ví dụ tiêu biểu | Romaji | Nghĩa tiếng Việt |
| --- | --- | --- | --- |
| **き/し/ち + ゃ・ゅ・ょ** | きゃ / しゃ / ちゃ | kya / sha / cha | Ghép âm i + y (viết nhỏ ゃゅょ) |
| **Âm ngắt (っ nhỏ)** | きって / ざっし | kitte / zasshi | Gấp đôi phụ âm sau, ngắt nhịp 1 phách (tem thư / tạp chí) |
| **Trường âm** | おかあさん / せんせい | okaasan / sensei | Kéo dài nguyên âm gấp đôi (mẹ / giáo viên) |`,
  "lesson-ja-kana-7": `### Bảng chữ cứng Katakana cơ bản (Hàng ア・カ・サ・タ・ナ)
| Hàng | A | I | U | E | O |
| --- | --- | --- | --- | --- | --- |
| **∅** | ア (a) | イ (i) | ウ (u) | エ (e) | オ (o) |
| **K** | カ (ka) | キ (ki) | ク (ku) | ケ (ke) | コ (ko) |
| **S** | サ (sa) | シ (**shi**) | ス (su) | セ (se) | ソ (so) |
| **T** | タ (ta) | チ (**chi**) | ツ (**tsu**) | テ (te) | ト (to) |
| **N** | ナ (na) | ニ (ni) | ヌ (nu) | ネ (ne) | ノ (no) |`,
  "lesson-ja-kana-8": `### Bảng Katakana mở rộng (Hàng ハ・マ・ヤ・ラ・ワ) & Phân biệt nét dễ nhầm
| Hàng | A | I | U | E | O |
| --- | --- | --- | --- | --- | --- |
| **H** | ハ (ha) | ヒ (hi) | フ (fu) | ヘ (he) | ホ (ho) |
| **M** | マ (ma) | ミ (mi) | ム (mu) | メ (me) | モ (mo) |
| **Y / R** | ヤ (ya) / ラ (ra) | リ (ri) | ユ (yu) / ル (ru) | レ (re) | ヨ (yo) / ロ (ro) |
| **W / N / ー** | ワ (wa) | — | ン (n) | — | ヲ (wo) · ー (trường âm) |

- **Mẹo phân biệt cặp dễ nhầm:** **シ (shi)** 2 chấm đứng thẳng từ dưới lên; **ツ (tsu)** 2 chấm nằm ngang từ trên xuống. Tương tự **ン (n)** hất lên, **ソ (so)** phẩy xuống. Mở **Writing Studio** để xem trọn bộ bảng mềm & bảng cứng kèm phát âm.`,
};

function buildRichTheoryMarkdown(
  bpLesson: { id: string; focus_summary_vi: string },
  levelTag: string,
  lessonVocab: VocabularyItem[],
  lessonGrammar: GrammarPoint[],
  isKana: boolean
): string {
  if (isKana) {
    const kanaRow = KANA_LESSONS_ROWS.find((r) => r.id === bpLesson.id);
    const itemsTable =
      kanaRow && kanaRow.items.length > 0
        ? `### Bảng chữ cái chi tiết trong bài (${kanaRow.items.length} mục)\n| Chữ Kana | Romaji | Mẹo nhớ & Lưu ý phát âm |\n| --- | --- | --- |\n` +
          kanaRow.items
            .map(
              (it) =>
                `| **${escapeMdCell(it.kana)}** | \`${escapeMdCell(it.romaji)}\` | ${escapeMdCell(it.hint)} |`
            )
            .join("\n")
        : KANA_FULL_TABLES[bpLesson.id] ?? "";
    return `### Kiến thức nhập môn\n${bpLesson.focus_summary_vi}\n\n${itemsTable}`.trim();
  }

  const parts: string[] = [
    `### Kiến thức trọng tâm & Bối cảnh\n${bpLesson.focus_summary_vi}`,
  ];

  if (lessonGrammar.length > 0) {
    parts.push(`### Bảng phân tích Ngữ pháp (${levelTag})`);
    const rows = lessonGrammar.map((g) => {
      const ex = g.examples?.[0];
      const exStr = ex ? `${ex.native} (${ex.vi})` : "—";
      const explain = g.nuance_vi || g.explanation_vi || g.title_vi;
      return `| **${escapeMdCell(g.pattern)}** | ${escapeMdCell(g.formation || "—")} | ${escapeMdCell(g.title_vi)} — ${escapeMdCell(explain)} | ${escapeMdCell(exStr)} |`;
    });
    parts.push(
      `| Mẫu câu | Cấu trúc | Ý nghĩa & Giải thích | Ví dụ |\n| --- | --- | --- | --- |\n${rows.join("\n")}`
    );
  }

  if (lessonVocab.length > 0) {
    const preview = lessonVocab.slice(0, 12);
    parts.push(`### Bảng tổng hợp Từ vựng cốt lõi (${preview.length}/${lessonVocab.length} từ)`);
    const vRows = preview.map(
      (v) =>
        `| **${escapeMdCell(v.term)}** | ${escapeMdCell(v.reading_primary)} | ${escapeMdCell(v.han_viet || "—")} | ${escapeMdCell(v.meaning_vi)} |`
    );
    parts.push(
      `| Từ vựng | Cách đọc | Hán-Việt | Nghĩa tiếng Việt |\n| --- | --- | --- | --- |\n${vRows.join("\n")}`
    );
  }

  return parts.join("\n\n");
}

          const xpReward = bpLesson.lesson_type === "checkpoint" ? 45 : 30;
          lessons.push({
            id: bpLesson.id,
            unit_id: bpUnit.id,
            title: bpLesson.title,
            description: bpLesson.description,
            lesson_type: bpLesson.lesson_type,
            theory_markdown: buildRichTheoryMarkdown(
              bpLesson,
              bpCourse.vocab_level_tag,
              lessonVocab,
              lessonGrammar,
              isKana
            ),
            xp_reward: xpReward,
            estimated_minutes: 7,
            order_index: orderIndex,
            is_premium: false,
            status: "published",
          });

          lessonVocabIds.set(
            bpLesson.id,
            lessonVocab.map((v) => v.id)
          );
          lessonGrammarIds.set(
            bpLesson.id,
            lessonGrammar.map((g) => g.id)
          );

          const drillsForLesson = situationalByLesson.get(bpLesson.id) ?? [];
          const generatedExercises = isKana
            ? buildKanaLessonExercises(bpLesson.id)
            : buildVocabDrivenExercises(
                bpLesson.id,
                bpCourse.vocab_level_tag,
                lessonVocab,
                levelVocabPool,
                lessonGrammar,
                levelGrammarPool,
                drillsForLesson
              );
          exercises.push(...generatedExercises);
        });
      });
    }
  };

  processBlueprints(JAPANESE_BLUEPRINT_COURSES);
  processBlueprints(CHINESE_BLUEPRINT_COURSES);

  cachedCatalog = {
    courses,
    units,
    lessons,
    vocabulary: allVocabulary,
    grammar: allGrammar,
    kanji: kanjiJa,
    exercises,
    lessonVocabIds,
    lessonGrammarIds,
  };

  return cachedCatalog;
}
