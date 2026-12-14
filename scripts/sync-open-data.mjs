import fs from "node:fs";
import path from "node:path";

const DATA_DIR = path.join(process.cwd(), "src", "data");
fs.mkdirSync(DATA_DIR, { recursive: true });

async function fetchJson(url) {
  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`Failed to fetch ${url}: ${res.status}`);
  }
  return res.json();
}

function cleanViMeaning(raw) {
  if (!raw) return "";
  return String(raw).trim();
}

async function syncJapaneseVocabulary() {
  const levels = [5, 4, 3, 2, 1];
  for (const lvl of levels) {
    const url = `https://raw.githubusercontent.com/meiiie/hoc-tieng-nhat/main/data/n${lvl}.json`;
    console.log(`Fetching Japanese N${lvl} vocabulary from meiiie/hoc-tieng-nhat...`);
    const rows = await fetchJson(url);

    const normalized = rows.map((w, idx) => ({
      id: `vocab-ja-n${lvl}-${w.id ?? idx}`,
      language_code: "ja",
      term: w.kanji || w.kana,
      reading_primary: w.kana || w.kanji,
      reading_secondary: w.romaji || null,
      meaning_vi: cleanViMeaning(w.v) || (Array.isArray(w.en) ? w.en.slice(0, 2).join("; ") : ""),
      part_of_speech: w.pos || "từ vựng",
      level_tag: `JLPT-N${lvl}-ref`,
      han_viet: w.hv || null,
      pitch: Array.isArray(w.pitch) ? w.pitch : [],
      example_native: w.example?.text || null,
      example_reading: null,
      example_vi: w.example?.translation?.text || null,
      is_demo: false,
    }));

    const outPath = path.join(DATA_DIR, `vocab-ja-n${lvl}.json`);
    fs.writeFileSync(outPath, JSON.stringify(normalized));
    console.log(`Saved ${normalized.length} N${lvl} words -> ${outPath}`);
  }
}

async function syncJapaneseKanjiAndKana() {
  console.log("Fetching Kanji & Kana from meiiie/hoc-tieng-nhat...");
  const [kanjiObj, kanaArr] = await Promise.all([
    fetchJson("https://raw.githubusercontent.com/meiiie/hoc-tieng-nhat/main/data/kanji.json"),
    fetchJson("https://raw.githubusercontent.com/meiiie/hoc-tieng-nhat/main/data/kana.json"),
  ]);

  const kanjiList = Object.entries(kanjiObj)
    .filter(([, meta]) => [5, 4, 3, 2, 1].includes(meta.level) || meta.grade || meta.strokeCount)
    .map(([glyph, meta]) => {
      const lvl = [5, 4, 3, 2, 1].includes(meta.level) ? meta.level : 1;
      return {
        glyph,
        level: `N${lvl}`,
        level_tag: `JLPT-N${lvl}-ref`,
        han_viet: Array.isArray(meta.hv) ? meta.hv.join(", ") : "",
        onyomi: Array.isArray(meta.on) ? meta.on.join("・") : "",
        kunyomi: Array.isArray(meta.kun) ? meta.kun.join("・") : "",
        stroke_count: meta.strokeCount ?? null,
      };
    });

  fs.writeFileSync(
    path.join(DATA_DIR, "kanji-ja.json"),
    JSON.stringify(kanjiList)
  );
  console.log(`Saved ${kanjiList.length} Kanji (N5-N1)`);

  const kanaList = kanaArr.map((k) => ({
    id: k.id,
    kana: k.kana,
    script: k.script,
    group: k.group,
    romaji: k.romaji,
  }));
  fs.writeFileSync(
    path.join(DATA_DIR, "kana-ja.json"),
    JSON.stringify(kanaList)
  );
  console.log(`Saved ${kanaList.length} Kana entries`);
}

async function syncOpenJlptGrammar() {
  const levels = ["n5", "n4", "n3", "n2", "n1"];
  const allGrammar = [];
  for (const lvl of levels) {
    const url = `https://raw.githubusercontent.com/evanclan/OpenJLPT/main/data/json/grammar/${lvl}.json`;
    console.log(`Fetching OpenJLPT grammar ${lvl.toUpperCase()}...`);
    const rows = await fetchJson(url);
    for (const g of rows) {
      allGrammar.push({
        id: `gram-ja-${lvl}-${g.id}`,
        language_code: "ja",
        pattern: g.pattern,
        reading: g.reading || "",
        romaji: g.romaji || "",
        level: lvl.toUpperCase(),
        level_tag: `JLPT-${lvl.toUpperCase()}-ref`,
        meaning_en: g.meaning,
        formation: g.formation || "",
        notes_en: g.notes || "",
        tags: g.tags || [],
        examples: (g.examples || []).slice(0, 3).map((ex) => ({
          native: ex.ja,
          reading: ex.furigana || ex.ja,
          en: ex.en,
        })),
      });
    }
  }
  fs.writeFileSync(
    path.join(DATA_DIR, "grammar-ja-openjlpt.json"),
    JSON.stringify(allGrammar)
  );
  console.log(`Saved ${allGrammar.length} OpenJLPT grammar points (N5-N2)`);
}

async function syncChineseHskVocab() {
  console.log("Fetching Chinese HSK vocabulary from drkameleon/complete-hsk-vocabulary...");
  const url =
    "https://raw.githubusercontent.com/drkameleon/complete-hsk-vocabulary/main/complete.json";
  const rows = await fetchJson(url);

  const selected = [];
  for (const entry of rows) {
    const levels = entry.level || [];
    let levelTag = null;
    if (levels.includes("new-1") || levels.includes("old-1")) levelTag = "HSK1-ref";
    else if (levels.includes("new-2") || levels.includes("old-2")) levelTag = "HSK2-ref";
    else if (levels.includes("new-3") || levels.includes("old-3")) levelTag = "HSK3-ref";
    if (!levelTag) continue;

    const form = entry.forms?.[0];
    if (!form) continue;

    selected.push({
      id: `vocab-zh-hsk-${selected.length + 1}`,
      language_code: "zh",
      term: entry.simplified,
      traditional_term: form.traditional || entry.simplified,
      reading_primary: form.transcriptions?.pinyin || "",
      reading_secondary: null,
      meaning_vi: (form.meanings || []).slice(0, 3).join("; "),
      part_of_speech: (entry.pos || []).join(", ") || "từ vựng",
      level_tag: levelTag,
      radical: entry.radical || null,
      stroke_count: null,
      example_native: null,
      example_reading: null,
      example_vi: null,
      is_demo: true,
    });
    if (selected.length >= 1200) break;
  }

  fs.writeFileSync(
    path.join(DATA_DIR, "vocab-zh-hsk.json"),
    JSON.stringify(selected)
  );
  console.log(`Saved ${selected.length} Chinese HSK 1-3 reference words`);
}

async function main() {
  await syncJapaneseVocabulary();
  await syncJapaneseKanjiAndKana();
  await syncOpenJlptGrammar();
  await syncChineseHskVocab();
  console.log("All open curriculum datasets synced cleanly!");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
