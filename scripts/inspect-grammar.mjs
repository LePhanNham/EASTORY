import fs from "node:fs";

const items = JSON.parse(
  fs.readFileSync("src/data/grammar-ja-openjlpt.json", "utf8"),
);
const levels = {};
for (const it of items) levels[it.level] = (levels[it.level] || 0) + 1;
const compact = items.map((it) => ({
  id: it.id,
  pattern: it.pattern,
  reading: it.reading,
  romaji: it.romaji,
  level: it.level,
  meaning_en: it.meaning_en,
  formation: it.formation,
  notes_en: it.notes_en,
  tags: it.tags,
  examples: (it.examples || []).map((ex) => ({
    native: ex.native,
    reading: ex.reading,
    en: ex.en,
  })),
}));
fs.writeFileSync(
  "scripts/.grammar-index.json",
  JSON.stringify({ count: items.length, levels, compact }, null, 2),
);
console.log("count", items.length);
console.log("levels", levels);
console.log("keys", Object.keys(items[0]));
console.log("sample", JSON.stringify(items[0], null, 2).slice(0, 1500));
