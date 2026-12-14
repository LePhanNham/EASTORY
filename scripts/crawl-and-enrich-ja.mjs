import fs from "node:fs";
import path from "node:path";

const DATA_DIR = path.join(process.cwd(), "src", "data");

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

function decodeHtmlEntities(str) {
  return String(str || "")
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)))
    .replace(/&#x([0-9a-fA-F]+);/g, (_, h) => String.fromCharCode(parseInt(h, 16)))
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#8217;/g, "'")
    .replace(/&#8220;/g, '"')
    .replace(/&#8221;/g, '"')
    .replace(/&#8230;/g, "…")
    .replace(/&#8211;/g, "–")
    .replace(/\s+/g, " ")
    .trim();
}

const translateCache = new Map();

async function translateEnToVi(text) {
  const clean = String(text || "").trim();
  if (!clean) return "";
  if (translateCache.has(clean)) return translateCache.get(clean);

  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=en&tl=vi&dt=t&q=${encodeURIComponent(clean)}`;
      const res = await fetch(url, { signal: AbortSignal.timeout(6000) });
      if (!res.ok) {
        await sleep(500 * (attempt + 1));
        continue;
      }
      const data = await res.json();
      const translated = (data?.[0] || []).map((seg) => seg?.[0] || "").join("").trim();
      if (translated) {
        translateCache.set(clean, translated);
        return translated;
      }
    } catch {
      await sleep(500 * (attempt + 1));
    }
  }
  return clean;
}

async function translateBatch(texts, concurrency = 6) {
  const results = new Array(texts.length);
  let idx = 0;
  async function worker() {
    while (idx < texts.length) {
      const cur = idx++;
      results[cur] = await translateEnToVi(texts[cur]);
    }
  }
  await Promise.all(Array.from({ length: concurrency }, () => worker()));
  return results;
}

async function translateJaToVi(text) {
  const clean = String(text || "").trim();
  if (!clean) return "";
  const key = `ja:${clean}`;
  if (translateCache.has(key)) return translateCache.get(key);
  try {
    const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=ja&tl=vi&dt=t&q=${encodeURIComponent(clean)}`;
    const res = await fetch(url, { signal: AbortSignal.timeout(3000) });
    if (res.ok) {
      const data = await res.json();
      const translated = (data?.[0] || []).map((seg) => seg?.[0] || "").join("").trim();
      if (translated) {
        translateCache.set(key, translated);
        return translated;
      }
    }
  } catch {
    // Fallback cleanly if rate-limited
  }
  return "";
}

// 1. Enrich all 526+ OpenJLPT grammar points with Vietnamese translations
async function enrichGrammarVi() {
  const outPath = path.join(DATA_DIR, "grammar-ja-vi-full.json");
  const openGrammar = JSON.parse(
    fs.readFileSync(path.join(DATA_DIR, "grammar-ja-openjlpt.json"), "utf8")
  );
  console.log(`[Grammar] Translating ${openGrammar.length} JLPT N5-N1 grammar points to Vietnamese...`);

  // Collect all unique English strings to translate in batches
  const titlesEn = openGrammar.map((g) => g.meaning_en || "");
  const notesEn = openGrammar.map((g) => g.notes_en || "");
  const examplesEn = openGrammar.flatMap((g) => (g.examples || []).map((ex) => ex.en || ""));

  console.log(`[Grammar] Batch translating ${titlesEn.length} titles, ${notesEn.length} notes, ${examplesEn.length} examples...`);
  const [titlesVi, notesVi, examplesVi] = await Promise.all([
    translateBatch(titlesEn, 8),
    translateBatch(notesEn, 8),
    translateBatch(examplesEn, 10),
  ]);

  let exCursor = 0;
  const enriched = openGrammar.map((g, i) => {
    const exCount = (g.examples || []).length;
    const exViSlice = examplesVi.slice(exCursor, exCursor + exCount);
    exCursor += exCount;
    return {
      id: g.id,
      pattern: g.pattern,
      level: g.level,
      level_tag: g.level_tag,
      title_vi: titlesVi[i] || g.meaning_en,
      formation_vi: g.formation || "",
      explanation_vi: notesVi[i] || titlesVi[i] || g.meaning_en,
      examples: (g.examples || []).map((ex, j) => ({
        native: ex.native,
        reading: ex.reading,
        vi: exViSlice[j] || ex.en,
      })),
    };
  });

  fs.writeFileSync(outPath, JSON.stringify(enriched));
  console.log(`[Grammar] Saved ${enriched.length} Vietnamese grammar entries -> ${outPath}`);
}

// 2. Crawl Watanoc graded Japanese readers (N5-N2) via WP REST API
async function crawlWatanocStories() {
  const outPath = path.join(DATA_DIR, "ja-stories-full.json");
  console.log("[Stories] Fetching Watanoc graded Japanese reader posts...");

  // Fetch up to 80 posts across pages
  const allPosts = [];
  for (const page of [1, 2, 3, 4]) {
    const res = await fetch(
      `https://watanoc.com/wp-json/wp/v2/posts?per_page=20&page=${page}`,
      { headers: { "User-Agent": "Mozilla/5.0" } }
    );
    if (!res.ok) break;
    const posts = await res.json();
    if (!Array.isArray(posts) || posts.length === 0) break;
    allPosts.push(...posts);
  }
  console.log(`[Stories] Fetched ${allPosts.length} raw posts from Watanoc.`);

  const stories = [];
  for (const post of allPosts.slice(0, 40)) {
    const rawTitle = decodeHtmlEntities(post.title?.rendered || "");
    const lvlMatch = rawTitle.match(/\((n[1-5])\)/i);
    const level = lvlMatch ? lvlMatch[1].toUpperCase() : "N4";
    const cleanTitleJa = rawTitle.replace(/\s*\(n[1-5]\)\s*/i, "").trim();

    const html = post.content?.rendered || "";
    // Extract vocab tooltips (data-tipso='reading\nmeaning_en\nmeaning_vi...')
    const vocabNotes = [];
    const seenTerms = new Set();
    const tipsoRegex = /<span[^>]*class=['"]tipso['"][^>]*data-tipso=['"]([^'"]+)['"][^>]*>([^<]+)<\/span>/gi;
    let m;
    while ((m = tipsoRegex.exec(html)) !== null) {
      const tipLines = decodeHtmlEntities(m[1]).split(/\r?\n/).map((s) => s.trim()).filter(Boolean);
      const term = decodeHtmlEntities(m[2]);
      if (!term || seenTerms.has(term) || vocabNotes.length >= 12) continue;
      seenTerms.add(term);
      const reading = tipLines[0] || "";
      // Watanoc often puts Vietnamese in line 2 (slash-separated with Chinese/Thai/Indonesian)
      let meaningVi = "";
      for (const line of tipLines) {
        if (/[àáảãạăắằẳẵặâấầẩẫậđèéẻẽẹêếềểễệìíỉĩịòóỏõọôốồổỗộơớờởỡợùúủũụưứừửữựỳýỷỹỵ]/i.test(line)) {
          meaningVi = line.split(/[／/]/)[0].trim();
          break;
        }
      }
      if (!meaningVi && tipLines[1]) {
        meaningVi = tipLines[1];
      }
      vocabNotes.push({ term, reading, meaning_vi: meaningVi });
    }

    // Strip HTML tags to get clean Japanese sentences
    const plainText = decodeHtmlEntities(
      html
        .replace(/<script[\s\S]*?<\/script>/gi, "")
        .replace(/<style[\s\S]*?<\/style>/gi, "")
        .replace(/<\/?(p|div|br|li|h[1-6])[^>]*>/gi, "\n")
        .replace(/<[^>]+>/g, "")
    );

    const sentences = plainText
      .split(/[。\n]+/)
      .map((s) => s.trim())
      .filter((s) => /[\u3040-\u30ff\u4e00-\u9faf]/.test(s) && s.length >= 6 && s.length <= 160)
      .slice(0, 10);

    if (sentences.length < 3) continue;

    const joinedVi = await translateJaToVi([cleanTitleJa, ...sentences].join("\n"));
    const viParts = joinedVi.split("\n");
    const titleVi = (viParts[0] || cleanTitleJa).trim();
    const linesVi = sentences.map((_, idx) => (viParts[idx + 1] || "").trim());

    stories.push({
      id: `story-watanoc-${post.id}`,
      language_code: "ja",
      level,
      level_tag: `JLPT-${level}-ref`,
      title_ja: cleanTitleJa,
      title_vi: titleVi,
      summary_vi: `Bài đọc hiểu thực tế trình độ ${level} (nguồn tham khảo Watanoc).`,
      source_name: "Watanoc (Graded Japanese Reader)",
      source_url: post.link,
      lines: sentences.map((s, idx) => ({
        speaker: "Tác giả",
        native: s + "。",
        reading: "",
        vi: linesVi[idx] || "",
      })),
      vocab_notes: vocabNotes,
    });
  }

  fs.writeFileSync(outPath, JSON.stringify({ stories }));
  console.log(`[Stories] Saved ${stories.length} graded Japanese stories -> ${outPath}`);
}

// 3. Enrich all 2,535 Kanji with Vietnamese meanings & real compound examples from vocab-ja-n5..n1
async function enrichKanji() {
  const kanjiPath = path.join(DATA_DIR, "kanji-ja.json");
  const kanjiList = JSON.parse(fs.readFileSync(kanjiPath, "utf8"));

  // Load all Japanese vocab for compound word matching
  const allVocab = [];
  for (const lvl of [5, 4, 3, 2, 1]) {
    const p = path.join(DATA_DIR, `vocab-ja-n${lvl}.json`);
    if (fs.existsSync(p)) {
      allVocab.push(...JSON.parse(fs.readFileSync(p, "utf8")));
    }
  }

  // Index vocab by kanji character
  const vocabByKanji = new Map();
  for (const v of allVocab) {
    if (!v.term || !v.meaning_vi) continue;
    for (const ch of v.term) {
      if (/[\u4e00-\u9faf]/.test(ch)) {
        let arr = vocabByKanji.get(ch);
        if (!arr) {
          arr = [];
          vocabByKanji.set(ch, arr);
        }
        if (arr.length < 5 && !arr.some((x) => x.word === v.term)) {
          arr.push({
            word: v.term,
            reading: v.reading_primary || "",
            meaning_vi: v.meaning_vi,
          });
        }
      }
    }
  }

  const enriched = kanjiList.map((k) => {
    const examples = vocabByKanji.get(k.glyph) || [];
    const meaningVi =
      k.meaning_vi ||
      (k.han_viet ? `Hán Việt: ${k.han_viet}` : "") +
        (examples[0] ? ` (vd: ${examples[0].word} — ${examples[0].meaning_vi})` : "");
    return {
      ...k,
      meaning_vi: meaningVi.trim(),
      examples,
    };
  });

  fs.writeFileSync(kanjiPath, JSON.stringify(enriched));
  console.log(`[Kanji] Enriched ${enriched.length} Kanji with compound examples & meaning_vi -> ${kanjiPath}`);
}

async function main() {
  const only = process.argv[2];
  if (only === "--stories-only") {
    await crawlWatanocStories();
    return;
  }
  await enrichKanji();
  await enrichGrammarVi();
  await crawlWatanocStories();
  console.log("All Japanese enrichment & crawl tasks completed!");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
