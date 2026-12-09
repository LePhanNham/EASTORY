import fs from "node:fs";
import path from "node:path";

const DATA_DIR = path.join(process.cwd(), "src", "data");

async function fetchJson(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Failed ${url}: ${res.status}`);
  return res.json();
}

function tokensToBracedFurigana(tokens) {
  if (!Array.isArray(tokens)) return null;
  return tokens
    .map((t) => (t.ruby ? `{${t.base}|${t.ruby}}` : t.base))
    .join("");
}

async function enrichJapaneseVocabFurigana() {
  for (const lvl of [5, 4, 3, 2]) {
    const url = `https://raw.githubusercontent.com/meiiie/hoc-tieng-nhat/main/data/n${lvl}.json`;
    console.log(`Enriching N${lvl} furigana & pitch...`);
    const rows = await fetchJson(url);

    const normalized = rows.map((w, idx) => ({
      id: `vocab-ja-n${lvl}-${w.id ?? idx}`,
      language_code: "ja",
      term: w.kanji || w.kana,
      reading_primary: w.kana || w.kanji,
      reading_secondary: w.romaji || null,
      meaning_vi: String(w.v || "").trim() || (Array.isArray(w.en) ? w.en.slice(0, 2).join("; ") : ""),
      part_of_speech: w.pos || "từ vựng",
      level_tag: `JLPT-N${lvl}-ref`,
      han_viet: w.hv || null,
      pitch: Array.isArray(w.pitch) ? w.pitch : [],
      example_native: w.example?.text || null,
      example_reading: tokensToBracedFurigana(w.example?.furigana) || null,
      example_vi: w.example?.translation?.text || null,
      is_demo: false,
    }));

    fs.writeFileSync(
      path.join(DATA_DIR, `vocab-ja-n${lvl}.json`),
      JSON.stringify(normalized)
    );
    console.log(`Updated N${lvl}: ${normalized.length} entries with furigana & pitch.`);
  }
}

enrichJapaneseVocabFurigana().catch((e) => {
  console.error(e);
  process.exit(1);
});
