import fs from "node:fs";
import path from "node:path";

const DATA_DIR = path.join(process.cwd(), "src", "data");

function stripHtmlKeepUnderline(html) {
  return String(html || "")
    .replace(/<u>([\s\S]*?)<\/u>/gi, "【$1】")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/\s+/g, " ")
    .trim();
}

function mapCategoryToSkill(cat) {
  if (cat === "bunpou") return "grammar";
  if (cat === "dokkai") return "reading";
  return "vocabulary";
}

function mapCategoryToPrompt(cat) {
  if (cat === "moji") return "Mondai 1 (Chữ Hán): Chọn cách đọc hoặc chữ Hán đúng nhất:";
  if (cat === "goi") return "Mondai 2 (Từ vựng): Chọn từ thích hợp nhất điền vào chỗ trống / gần nghĩa:";
  if (cat === "bunpou") return "Mondai 3 (Ngữ pháp): Chọn đáp án đúng nhất hoàn thành câu:";
  if (cat === "dokkai") return "Mondai 4 (Đọc hiểu): Đọc đoạn văn và chọn đáp án đúng:";
  return "Chọn đáp án đúng nhất:";
}

async function fetchJLPTSuccessLevel(level) {
  const out = [];
  const categories = ["moji", "goi", "bunpou", "dokkai"];
  const tasks = [];
  for (const cat of categories) {
    for (let p = 1; p <= 7; p++) {
      tasks.push({ cat, p });
    }
  }

  await Promise.all(
    tasks.map(async ({ cat, p }) => {
      const url = `https://raw.githubusercontent.com/gauravhq/JLPTSuccess/master/${level}/data/papers/${cat}/paper-${p}.json`;
      try {
        const res = await fetch(url, { signal: AbortSignal.timeout(8000) });
        if (!res.ok) return;
        const data = await res.json();
        const passage = data.passage_html ? stripHtmlKeepUnderline(data.passage_html) : "";
        for (const q of data.questions || []) {
          if (!Array.isArray(q.choices) || q.choices.length < 2) continue;
          const qPassage = q.passage_html ? stripHtmlKeepUnderline(q.passage_html) : passage;
          const stem = stripHtmlKeepUnderline(q.stem_html || q.question_ja || "");
          if (!stem) continue;
          const nativeText = qPassage ? `${qPassage}\n\n${stem}` : stem;
          out.push({
            id: `jlpt-${level.toLowerCase()}-${cat}-p${p}-${q.id}`,
            level_tag: `JLPT-${level}-ref`,
            paper_id: `paper-${p}`,
            paper_label: `Đề chuẩn JLPT ${level} — Đề số ${p}`,
            mondai_order: cat === "moji" ? 1 : cat === "goi" ? 2 : cat === "bunpou" ? 3 : 4,
            skill: mapCategoryToSkill(cat),
            prompt: mapCategoryToPrompt(cat),
            nativeText,
            reading: null,
            options: q.choices.map((label, idx) => ({
              id: `opt-${idx}`,
              label: String(label),
              isCorrect: idx === q.correctIndex,
            })),
            explanation: q.rationale || `Đáp án đúng: ${q.choices[q.correctIndex] || ""}`,
            tag: `JLPT-${level}-ref:${cat}`,
          });
        }
      } catch {
        // skip
      }
    })
  );
  return out;
}

async function fetchN1Kumitaku() {
  const out = [];
  for (const file of ["bun1.js", "kumi.js"]) {
    const url = `https://raw.githubusercontent.com/Mocas-12/jlpt-n1-Kumitaku/main/js/bank/${file}`;
    try {
      const res = await fetch(url, { signal: AbortSignal.timeout(10000) });
      if (!res.ok) continue;
      const code = await res.text();
      const BANK = [];
      const fn = new Function("window", code);
      fn({ BANK });
      for (let gIdx = 0; gIdx < Math.min(35, BANK.length); gIdx++) {
        const group = BANK[gIdx];
        const paperNum = (gIdx % 7) + 1;
        for (let qi = 0; qi < (group.questions || []).length; qi++) {
          const q = group.questions[qi];
          if (!Array.isArray(q.options) || q.options.length < 4) continue;
          const isKumi = file === "kumi.js";
          out.push({
            id: `jlpt-n1-${file.replace(".js", "")}-${group.id}-${qi}`,
            level_tag: "JLPT-N1-ref",
            paper_id: `paper-${paperNum}`,
            paper_label: `Đề chuẩn JLPT N1 — Đề số ${paperNum}`,
            mondai_order: isKumi ? 3 : 3,
            skill: "grammar",
            prompt: isKumi
              ? "Mondai 6 (Sắp xếp câu ★): Chọn mảnh ghép đứng ở vị trí dấu ★:"
              : "Mondai 5 (Ngữ pháp N1): Chọn cấu trúc phù hợp nhất điền vào chỗ trống:",
            nativeText: q.q,
            reading: null,
            options: q.options.map((label, idx) => ({
              id: `opt-${idx}`,
              label: String(label),
              isCorrect: idx === q.answer,
            })),
            explanation: Array.isArray(q.explain)
              ? q.explain[q.answer] || `Đáp án đúng: ${q.options[q.answer]}`
              : `Đáp án đúng: ${q.options[q.answer]}`,
            tag: `JLPT-N1-ref:${isKumi ? "kumi" : "bunpou"}`,
          });
        }
      }
    } catch {
      // skip
    }
  }
  return out;
}

async function fetchN1Yomitaku() {
  const out = [];
  for (const file of ["tanbun.js", "chubun.js"]) {
    const url = `https://raw.githubusercontent.com/Mocas-12/jlpt-n1-Yomitaku/main/js/bank/${file}`;
    try {
      const res = await fetch(url, { signal: AbortSignal.timeout(10000) });
      if (!res.ok) continue;
      const code = await res.text();
      const BANK = [];
      const fn = new Function("window", code);
      fn({ BANK });
      for (let gIdx = 0; gIdx < Math.min(28, BANK.length); gIdx++) {
        const group = BANK[gIdx];
        const paperNum = (gIdx % 7) + 1;
        const passage = String(group.passage || "").trim();
        if (!passage) continue;
        for (let qi = 0; qi < (group.questions || []).length; qi++) {
          const q = group.questions[qi];
          if (!Array.isArray(q.options) || q.options.length < 4) continue;
          out.push({
            id: `jlpt-n1-${file.replace(".js", "")}-${group.id}-${qi}`,
            level_tag: "JLPT-N1-ref",
            paper_id: `paper-${paperNum}`,
            paper_label: `Đề chuẩn JLPT N1 — Đề số ${paperNum}`,
            mondai_order: 4,
            skill: "reading",
            prompt: "Mondai 8–9 (Đọc hiểu N1): Đọc đoạn văn sau và chọn đáp án đúng nhất:",
            nativeText: `${passage}\n\n${q.q}`,
            reading: null,
            options: q.options.map((label, idx) => ({
              id: `opt-${idx}`,
              label: String(label),
              isCorrect: idx === q.answer,
            })),
            explanation: Array.isArray(q.explain)
              ? q.explain[q.answer] || `Đáp án đúng: ${q.options[q.answer]}`
              : `Đáp án đúng: ${q.options[q.answer]}`,
            tag: `JLPT-N1-ref:dokkai`,
          });
        }
      }
    } catch {
      // skip
    }
  }
  return out;
}

function buildContextQuestionsForLevel(levelNum) {
  const levelTag = `JLPT-N${levelNum}-ref`;
  const vocab = JSON.parse(
    fs.readFileSync(path.join(DATA_DIR, `vocab-ja-n${levelNum}.json`), "utf8")
  );
  const grammar = JSON.parse(
    fs.readFileSync(path.join(DATA_DIR, "grammar-ja-openjlpt.json"), "utf8")
  ).filter((g) => g.level === `N${levelNum}`);

  const out = [];
  // 1. Cloze & Kanji reading from real N3/N2 example sentences
  const withEx = vocab.filter((v) => v.example_native && v.example_vi && v.example_native.includes(v.term));
  for (let i = 0; i < Math.min(120, withEx.length); i++) {
    const target = withEx[i];
    const stem = target.example_native.replace(target.term, "（　　　）");
    const distractors = vocab
      .filter((v) => v.id !== target.id && v.term !== target.term && v.part_of_speech === target.part_of_speech)
      .slice((i * 7) % 100, ((i * 7) % 100) + 3);
    if (distractors.length < 3) continue;
    const opts = [
      { id: "ok", label: target.term, isCorrect: true },
      ...distractors.map((d, idx) => ({ id: `d${idx}`, label: d.term, isCorrect: false })),
    ].sort((a, b) => a.label.localeCompare(b.label));

    const paperNum = (i % 5) + 1;
    out.push({
      id: `jlpt-n${levelNum}-ctx-${i + 1}`,
      level_tag: levelTag,
      paper_id: `paper-${paperNum}`,
      paper_label: `Đề chuẩn JLPT N${levelNum} — Đề số ${paperNum}`,
      mondai_order: 2,
      skill: "vocabulary",
      prompt: `Chọn từ phù hợp nhất điền vào chỗ trống (${target.example_vi}):`,
      nativeText: stem,
      reading: null,
      options: opts,
      explanation: `Đáp án: ${target.term} (${target.reading_primary}) — "${target.meaning_vi}". Câu đầy đủ: ${target.example_native}`,
      tag: `${levelTag}:goi`,
    });
  }

  // 2. Grammar cloze from real OpenJLPT N3/N2 examples
  for (let i = 0; i < grammar.length; i++) {
    const g = grammar[i];
    const ex = g.examples?.[0];
    if (!ex?.native) continue;
    const wrong = grammar
      .filter((og) => og.id !== g.id && og.pattern !== g.pattern)
      .slice((i * 5) % Math.max(1, grammar.length - 4), ((i * 5) % Math.max(1, grammar.length - 4)) + 3);
    if (wrong.length < 3) continue;
    const opts = [
      { id: "ok", label: g.pattern, isCorrect: true },
      ...wrong.map((w, idx) => ({ id: `d${idx}`, label: w.pattern, isCorrect: false })),
    ].sort((a, b) => a.label.localeCompare(b.label));

    const paperNum = (i % 5) + 1;
    out.push({
      id: `jlpt-n${levelNum}-gram-${i + 1}`,
      level_tag: levelTag,
      paper_id: `paper-${paperNum}`,
      paper_label: `Đề chuẩn JLPT N${levelNum} — Đề số ${paperNum}`,
      mondai_order: 3,
      skill: "grammar",
      prompt: "Chọn mẫu ngữ pháp phù hợp với câu ví dụ sau:",
      nativeText: ex.native,
      reading: ex.reading || null,
      options: opts,
      explanation: `Mẫu ngữ pháp: ${g.pattern} (${g.formation || g.meaning_en}).`,
      tag: `${levelTag}:bunpou`,
    });
  }

  return out;
}

async function main() {
  console.log("Fetching real JLPT N5 & N4 past/mock papers (804 questions)...");
  const [n5, n4, n1Gram, n1Read] = await Promise.all([
    fetchJLPTSuccessLevel("N5"),
    fetchJLPTSuccessLevel("N4"),
    fetchN1Kumitaku(),
    fetchN1Yomitaku(),
  ]);
  const n1 = [...n1Gram, ...n1Read];
  const n3 = buildContextQuestionsForLevel(3);
  const n2 = buildContextQuestionsForLevel(2);

  const all = [...n5, ...n4, ...n3, ...n2, ...n1];
  const outPath = path.join(DATA_DIR, "jlpt-exam-bank.json");
  fs.writeFileSync(outPath, JSON.stringify(all));
  console.log({
    n5: n5.length,
    n4: n4.length,
    n3: n3.length,
    n2: n2.length,
    n1: n1.length,
    total: all.length,
  });
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
