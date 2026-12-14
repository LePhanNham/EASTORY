import fs from "node:fs";
import path from "node:path";

const DATA_DIR = path.join(process.cwd(), "src", "data");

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

function normalizeStem(p) {
  return String(p || "")
    .replace(/[〜～~\s()（）\[\]・]/g, "")
    .replace(/（.*?）/g, "")
    .trim();
}

async function translateText(text, sl = "en") {
  const clean = String(text || "").trim();
  if (!clean) return "";
  try {
    const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=${sl}&tl=vi&dt=t&q=${encodeURIComponent(clean)}`;
    const res = await fetch(url, { signal: AbortSignal.timeout(4000) });
    if (res.ok) {
      const data = await res.json();
      const out = (data?.[0] || []).map((s) => s?.[0] || "").join("").trim();
      if (out) return out;
    }
  } catch {
    // fallback silently
  }
  return clean;
}

async function translateBatch(texts, sl = "en", concurrency = 8) {
  const results = new Array(texts.length);
  let idx = 0;
  async function worker() {
    while (idx < texts.length) {
      const cur = idx++;
      results[cur] = await translateText(texts[cur], sl);
    }
  }
  await Promise.all(Array.from({ length: concurrency }, () => worker()));
  return results;
}

// 1. Crawl JLPTsensei N3, N2, N1 grammar lists (all pages) and merge missing points
async function crawlExtraGrammar() {
  const existing = JSON.parse(
    fs.readFileSync(path.join(DATA_DIR, "grammar-ja-openjlpt.json"), "utf8")
  );
  const existingStems = new Set(existing.map((g) => normalizeStem(g.pattern)));

  const extraRaw = [];
  for (const lvl of ["n3", "n2", "n1"]) {
    const levelUpper = lvl.toUpperCase();
    for (let page = 1; page <= 10; page++) {
      const url =
        page === 1
          ? `https://jlptsensei.com/jlpt-${lvl}-grammar-list/`
          : `https://jlptsensei.com/jlpt-${lvl}-grammar-list/page/${page}/`;
      const res = await fetch(url, {
        headers: { "User-Agent": "Mozilla/5.0" },
        signal: AbortSignal.timeout(8000),
      });
      if (!res.ok) break;
      const html = await res.text();
      const rows = html.split("<tr class=jl-row>").slice(1);
      if (rows.length === 0) break;

      for (const row of rows) {
        const romaji = decodeHtmlEntities(
          row.match(/<td class="jl-td-gr[^"]*"><a[^>]*>([\s\S]*?)<\/a>/)?.[1] || ""
        );
        const pattern = decodeHtmlEntities(
          row.match(/<td class="jl-td-gj[^"]*"><a[^>]*>([\s\S]*?)<\/a>/)?.[1] || ""
        );
        const meaningEn = decodeHtmlEntities(
          row.match(/<td class="jl-td-gm[^"]*">([\s\S]*?)(?:<td|<tr|<\/tbody|$)/)?.[1]?.replace(/<[^>]+>/g, "") || ""
        );
        const stem = normalizeStem(pattern);
        if (!pattern || !meaningEn || !stem || existingStems.has(stem)) continue;
        existingStems.add(stem);
        extraRaw.push({
          id: `gram-ja-${lvl}-extra-${extraRaw.length + 1}`,
          pattern,
          romaji,
          level: levelUpper,
          level_tag: `JLPT-${levelUpper}-ref`,
          meaning_en: meaningEn,
        });
      }
    }
  }

  console.log(`[Extra Grammar] Found ${extraRaw.length} new N3-N1 grammar points from JLPTsensei.`);
  const meaningsVi = await translateBatch(
    extraRaw.map((g) => g.meaning_en),
    "en",
    8
  );

  const enriched = extraRaw.map((g, i) => ({
    id: g.id,
    language_code: "ja",
    pattern: g.pattern,
    reading: "",
    romaji: g.romaji,
    formation: "",
    title_vi: meaningsVi[i] || g.meaning_en,
    explanation_vi: `Mẫu ngữ pháp ${g.level} (${g.pattern}): ${meaningsVi[i] || g.meaning_en}.`,
    notes_en: g.meaning_en,
    level: g.level,
    level_tag: g.level_tag,
    tags: ["jlpt", g.level.toLowerCase()],
    examples: [],
  }));

  const outPath = path.join(DATA_DIR, "grammar-ja-extra-vi.json");
  fs.writeFileSync(outPath, JSON.stringify(enriched));
  console.log(`[Extra Grammar] Saved ${enriched.length} new Vietnamese grammar points -> ${outPath}`);
}

// 2. Crawl N3 Watanoc (tag 45) + N2 & N1 Japanese Wikipedia authentic reading passages
async function crawlN3N2N1Stories() {
  const storiesPath = path.join(DATA_DIR, "ja-stories-full.json");
  const currentData = fs.existsSync(storiesPath)
    ? JSON.parse(fs.readFileSync(storiesPath, "utf8"))
    : { stories: [] };
  const existingIds = new Set(currentData.stories.map((s) => s.id));
  const newStories = [];

  // 2a. Watanoc N3 (tag 45, 18 posts)
  const wRes = await fetch(
    "https://watanoc.com/wp-json/wp/v2/posts?tags=45&per_page=20",
    { headers: { "User-Agent": "Mozilla/5.0" }, signal: AbortSignal.timeout(8000) }
  );
  if (wRes.ok) {
    const posts = await wRes.json();
    for (const post of posts) {
      const id = `story-watanoc-${post.id}`;
      if (existingIds.has(id)) continue;
      const cleanTitleJa = decodeHtmlEntities(post.title?.rendered || "")
        .replace(/\s*\(n[1-5]\)\s*/i, "")
        .trim();
      const html = post.content?.rendered || "";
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

      const joinedVi = await translateText([cleanTitleJa, ...sentences].join("\n"), "ja");
      const viParts = joinedVi.split("\n");
      newStories.push({
        id,
        language_code: "ja",
        level: "N3",
        level_tag: "JLPT-N3-ref",
        title_ja: cleanTitleJa,
        title_vi: (viParts[0] || cleanTitleJa).trim(),
        summary_vi: "Bài đọc hiểu thực tế trình độ N3 (nguồn tham khảo Watanoc).",
        source_name: "Watanoc (N3 Intermediate)",
        source_url: post.link,
        lines: sentences.map((s, idx) => ({
          speaker: "Tác giả",
          native: s + "。",
          reading: "",
          vi: (viParts[idx + 1] || "").trim(),
        })),
        vocab_notes: [],
      });
    }
  }

  // 2b. N2 & N1 authentic reading passages from Japanese Wikipedia
  const wikiTopics = [
    // N2 topics (12)
    { level: "N2", topic: "新幹線" },
    { level: "N2", topic: "和食" },
    { level: "N2", topic: "温泉" },
    { level: "N2", topic: "四季" },
    { level: "N2", topic: "敬語" },
    { level: "N2", topic: "少子化" },
    { level: "N2", topic: "再生可能エネルギー" },
    { level: "N2", topic: "コンビニエンスストア" },
    { level: "N2", topic: "アニメ" },
    { level: "N2", topic: "桜" },
    { level: "N2", topic: "富士山" },
    { level: "N2", topic: "東京" },
    // N1 topics (12)
    { level: "N1", topic: "日本経済" },
    { level: "N1", topic: "人工知能" },
    { level: "N1", topic: "地球温暖化" },
    { level: "N1", topic: "グローバル化" },
    { level: "N1", topic: "日本国憲法" },
    { level: "N1", topic: "持続可能性" },
    { level: "N1", topic: "高齢化社会" },
    { level: "N1", topic: "著作権" },
    { level: "N1", topic: "量子コンピュータ" },
    { level: "N1", topic: "情報リテラシー" },
    { level: "N1", topic: "文化遺産" },
    { level: "N1", topic: "金融政策" },
  ];

  for (const item of wikiTopics) {
    const id = `story-wiki-${item.level.toLowerCase()}-${encodeURIComponent(item.topic)}`;
    if (existingIds.has(id)) continue;
    try {
      const res = await fetch(
        `https://ja.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(item.topic)}`,
        { headers: { "User-Agent": "EastoryLearningApp/1.0" }, signal: AbortSignal.timeout(5000) }
      );
      if (!res.ok) continue;
      const data = await res.json();
      const extract = String(data.extract || "").trim();
      const sentences = extract
        .split(/。+/)
        .map((s) => s.trim())
        .filter((s) => s.length >= 10)
        .slice(0, 6);
      if (sentences.length < 2) continue;

      const joinedVi = await translateText([item.topic, ...sentences].join("\n"), "ja");
      const viParts = joinedVi.split("\n");
      newStories.push({
        id,
        language_code: "ja",
        level: item.level,
        level_tag: `JLPT-${item.level}-ref`,
        title_ja: item.topic,
        title_vi: (viParts[0] || item.topic).trim(),
        summary_vi: `Bài đọc hiểu học thuật & xã hội trình độ ${item.level} (nguồn Wikipedia Nhật Bản).`,
        source_name: "Wikipedia Nhật Bản",
        source_url: data.content_urls?.desktop?.page || "",
        lines: sentences.map((s, idx) => ({
          speaker: "Bài đọc",
          native: s + "。",
          reading: "",
          vi: (viParts[idx + 1] || "").trim(),
        })),
        vocab_notes: [],
      });
    } catch {
      // skip if failed
    }
  }

  const merged = [...currentData.stories, ...newStories];
  fs.writeFileSync(storiesPath, JSON.stringify({ stories: merged }));
  console.log(`[Stories] Added ${newStories.length} N3/N2/N1 stories -> total ${merged.length} stories.`);
}

async function main() {
  await crawlExtraGrammar();
  await crawlN3N2N1Stories();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
