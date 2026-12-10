import fs from "node:fs";
import path from "node:path";
import { Pool } from "pg";
import { hashPassword } from "../src/lib/auth/session";
import { getStaticCatalog } from "../src/lib/seed/catalog-loader";
import { SEED_LANGUAGES } from "../src/lib/seed/demo-data";
import { classifyVocabularyTopic } from "../src/lib/seed/topic-classifier";

function loadEnvLocal() {
  const envPath = path.join(process.cwd(), ".env.local");
  if (!fs.existsSync(envPath)) return;
  const lines = fs.readFileSync(envPath, "utf8").split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eq = trimmed.indexOf("=");
    if (eq > 0) {
      const key = trimmed.slice(0, eq).trim();
      const val = trimmed.slice(eq + 1).trim();
      if (!process.env[key]) process.env[key] = val;
    }
  }
}

async function main() {
  loadEnvLocal();
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) {
    throw new Error("DATABASE_URL is not set");
  }

  const pool = new Pool({ connectionString: databaseUrl });
  const client = await pool.connect();

  try {
    console.log("Applying db/schema.sql...");
    const schemaSql = fs.readFileSync(
      path.join(process.cwd(), "db", "schema.sql"),
      "utf8"
    );
    await client.query(schemaSql);

    const catalog = getStaticCatalog();
    await client.query("BEGIN");

    // 1. Languages
    for (const lang of SEED_LANGUAGES) {
      await client.query(
        `insert into languages (code, name_vi, native_name, accent_color, is_active)
         values ($1, $2, $3, $4, $5)
         on conflict (code) do update set
           name_vi = excluded.name_vi,
           native_name = excluded.native_name,
           accent_color = excluded.accent_color`,
        [lang.code, lang.name_vi, lang.native_name, lang.accent_color, lang.is_active]
      );
    }

    // 2. Courses
    for (const c of catalog.courses) {
      await client.query(
        `insert into courses (id, language_code, slug, title, description, level_label, curriculum_version, is_demo, status, order_index)
         values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
         on conflict (id) do update set
           title = excluded.title,
           description = excluded.description,
           level_label = excluded.level_label,
           curriculum_version = excluded.curriculum_version,
           order_index = excluded.order_index`,
        [
          c.id,
          c.language_code,
          c.slug,
          c.title,
          c.description,
          c.level_label,
          c.curriculum_version,
          c.is_demo,
          c.status,
          c.order_index,
        ]
      );
    }

    // 3. Units
    for (const u of catalog.units) {
      await client.query(
        `insert into units (id, course_id, title, description, theme_slug, order_index, estimated_minutes, episode_meta, status)
         values ($1, $2, $3, $4, $5, $6, $7, $8, $9)
         on conflict (id) do update set
           title = excluded.title,
           description = excluded.description,
           theme_slug = excluded.theme_slug,
           order_index = excluded.order_index,
           estimated_minutes = excluded.estimated_minutes,
           episode_meta = excluded.episode_meta`,
        [
          u.id,
          u.course_id,
          u.title,
          u.description,
          u.theme_slug,
          u.order_index,
          u.estimated_minutes,
          u.episode_meta ? JSON.stringify(u.episode_meta) : null,
          u.status,
        ]
      );
    }

    // 4. Lessons
    for (const l of catalog.lessons) {
      await client.query(
        `insert into lessons (id, unit_id, title, description, lesson_type, theory_markdown, xp_reward, estimated_minutes, order_index, is_premium, status)
         values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
         on conflict (id) do update set
           title = excluded.title,
           description = excluded.description,
           theory_markdown = excluded.theory_markdown,
           xp_reward = excluded.xp_reward,
           order_index = excluded.order_index`,
        [
          l.id,
          l.unit_id,
          l.title,
          l.description,
          l.lesson_type,
          l.theory_markdown,
          l.xp_reward,
          l.estimated_minutes,
          l.order_index,
          l.is_premium,
          l.status,
        ]
      );
    }

    // 5. Vocabulary (batch insert in chunks of 250)
    console.log(`Seeding ${catalog.vocabulary.length} vocabulary items...`);
    for (let i = 0; i < catalog.vocabulary.length; i += 250) {
      const chunk = catalog.vocabulary.slice(i, i + 250);
      const values: unknown[] = [];
      const placeholders: string[] = [];
      chunk.forEach((v, idx) => {
        const base = idx * 20;
        placeholders.push(
          `($${base + 1}, $${base + 2}, $${base + 3}, $${base + 4}, $${base + 5}, $${base + 6}, $${base + 7}, $${base + 8}, $${base + 9}, $${base + 10}, $${base + 11}, $${base + 12}, $${base + 13}, $${base + 14}, $${base + 15}, $${base + 16}, $${base + 17}, $${base + 18}, $${base + 19}, $${base + 20})`
        );
        values.push(
          v.id,
          v.language_code,
          v.term,
          v.traditional_term ?? null,
          v.reading_primary,
          v.reading_secondary ?? null,
          v.meaning_vi,
          v.part_of_speech,
          v.level_tag,
          v.han_viet ?? null,
          JSON.stringify(v.pitch ?? []),
          v.radical ?? null,
          v.stroke_count ?? null,
          v.onyomi ?? null,
          v.kunyomi ?? null,
          v.example_native ?? null,
          v.example_reading ?? null,
          v.example_vi ?? null,
          v.topic_slug ?? "communication_actions",
          v.topic_label_vi ?? "Giao tiếp & Hành động"
        );
      });
      await client.query(
        `insert into vocabulary (id, language_code, term, traditional_term, reading_primary, reading_secondary, meaning_vi, part_of_speech, level_tag, han_viet, pitch, radical, stroke_count, onyomi, kunyomi, example_native, example_reading, example_vi, topic_slug, topic_label_vi)
         values ${placeholders.join(",")}
         on conflict (id) do update set
           example_reading = excluded.example_reading,
           pitch = excluded.pitch,
           topic_slug = excluded.topic_slug,
           topic_label_vi = excluded.topic_label_vi`,
        values
      );
    }

    // 6. Grammar points
    console.log(`Seeding ${catalog.grammar.length} grammar points...`);
    for (let i = 0; i < catalog.grammar.length; i += 100) {
      const chunk = catalog.grammar.slice(i, i + 100);
      const values: unknown[] = [];
      const placeholders: string[] = [];
      chunk.forEach((g, idx) => {
        const base = idx * 15;
        placeholders.push(
          `($${base + 1}, $${base + 2}, $${base + 3}, $${base + 4}, $${base + 5}, $${base + 6}, $${base + 7}, $${base + 8}, $${base + 9}, $${base + 10}, $${base + 11}, $${base + 12}, $${base + 13}, $${base + 14}, $${base + 15})`
        );
        values.push(
          g.id,
          g.language_code,
          g.pattern,
          g.reading ?? null,
          g.romaji ?? null,
          g.formation ?? null,
          g.title_vi,
          g.explanation_vi,
          g.notes_en ?? null,
          g.register_tag ?? null,
          g.nuance_vi ?? null,
          g.contrast_vi ?? null,
          g.level_tag,
          JSON.stringify(g.tags ?? []),
          JSON.stringify(g.examples ?? [])
        );
      });
      await client.query(
        `insert into grammar_points (id, language_code, pattern, reading, romaji, formation, title_vi, explanation_vi, notes_en, register_tag, nuance_vi, contrast_vi, level_tag, tags, examples)
         values ${placeholders.join(",")}
         on conflict (id) do update set
           formation = excluded.formation,
           title_vi = excluded.title_vi,
           explanation_vi = excluded.explanation_vi,
           register_tag = excluded.register_tag,
           nuance_vi = excluded.nuance_vi,
           contrast_vi = excluded.contrast_vi,
           examples = excluded.examples`,
        values
      );
    }

    // 7. Kanji entries
    console.log(`Seeding ${catalog.kanji.length} Kanji entries...`);
    for (let i = 0; i < catalog.kanji.length; i += 250) {
      const chunk = catalog.kanji.slice(i, i + 250);
      const values: unknown[] = [];
      const placeholders: string[] = [];
      chunk.forEach((k, idx) => {
        const base = idx * 7;
        placeholders.push(
          `($${base + 1}, $${base + 2}, $${base + 3}, $${base + 4}, $${base + 5}, $${base + 6}, $${base + 7})`
        );
        values.push(
          k.glyph,
          k.level,
          k.level_tag,
          k.han_viet,
          k.onyomi,
          k.kunyomi,
          k.stroke_count
        );
      });
      await client.query(
        `insert into kanji_entries (glyph, level, level_tag, han_viet, onyomi, kunyomi, stroke_count)
         values ${placeholders.join(",")}
         on conflict (glyph) do nothing`,
        values
      );
    }

    // 8. Lesson <-> Vocab & Lesson <-> Grammar links (refresh thematic assignments)
    for (const [lessonId, vocabIds] of catalog.lessonVocabIds.entries()) {
      await client.query(`delete from lesson_vocabulary where lesson_id = $1`, [lessonId]);
      for (let i = 0; i < vocabIds.length; i++) {
        await client.query(
          `insert into lesson_vocabulary (lesson_id, vocabulary_id, order_index)
           values ($1, $2, $3) on conflict do nothing`,
          [lessonId, vocabIds[i], i]
        );
      }
    }
    for (const [lessonId, grammarIds] of catalog.lessonGrammarIds.entries()) {
      await client.query(`delete from lesson_grammar where lesson_id = $1`, [lessonId]);
      for (let i = 0; i < grammarIds.length; i++) {
        await client.query(
          `insert into lesson_grammar (lesson_id, grammar_id, order_index)
           values ($1, $2, $3) on conflict do nothing`,
          [lessonId, grammarIds[i], i]
        );
      }
    }

    // 9. Exercises
    console.log(`Seeding ${catalog.exercises.length} exercises...`);
    for (const ex of catalog.exercises) {
      await client.query(
        `insert into exercises (id, lesson_id, exercise_type, prompt, prompt_native, prompt_reading, options, correct_answer, accepted_answers, explanation, hint, difficulty, audio_text, knowledge_tags, vocabulary_id, challenge_tag, xp_reward, order_index)
         values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18)
         on conflict (id) do update set
           exercise_type = excluded.exercise_type,
           prompt = excluded.prompt,
           prompt_native = excluded.prompt_native,
           prompt_reading = excluded.prompt_reading,
           options = excluded.options,
           correct_answer = excluded.correct_answer,
           accepted_answers = excluded.accepted_answers,
           explanation = excluded.explanation,
           hint = excluded.hint,
           difficulty = excluded.difficulty,
           audio_text = excluded.audio_text,
           knowledge_tags = excluded.knowledge_tags,
           vocabulary_id = excluded.vocabulary_id,
           challenge_tag = excluded.challenge_tag,
           xp_reward = excluded.xp_reward,
           order_index = excluded.order_index`,
        [
          ex.id,
          ex.lesson_id,
          ex.exercise_type,
          ex.prompt,
          ex.prompt_native ?? null,
          ex.prompt_reading ?? null,
          JSON.stringify(ex.options),
          JSON.stringify(ex.correct_answer),
          JSON.stringify(ex.accepted_answers ?? []),
          ex.explanation,
          ex.hint ?? null,
          ex.difficulty,
          ex.audio_text ?? null,
          JSON.stringify(ex.knowledge_tags ?? []),
          ex.vocabulary_id ?? null,
          ex.challenge_tag ?? null,
          ex.xp_reward,
          ex.order_index,
        ]
      );
    }

    // 10. Demo accounts (Learner & Super Admin)
    const demoLearnerId = "user-demo-learner";
    const demoAdminId = "user-demo-admin";

    await client.query(
      `insert into profiles (id, email, password_hash, display_name, role, active_language_code, plan)
       values
         ($1, 'hocvien@eastory.vn', $2, 'Minh Anh (Demo)', 'learner', 'ja', 'free'),
         ($3, 'admin@eastory.vn', $4, 'Quản trị Eastory', 'super_admin', 'ja', 'premium_yearly')
       on conflict (email) do nothing`,
      [
        demoLearnerId,
        hashPassword("Eastory123!"),
        demoAdminId,
        hashPassword("Admin123!"),
      ]
    );

    await client.query(
      `insert into learning_preferences (user_id) values ($1), ($2) on conflict do nothing`,
      [demoLearnerId, demoAdminId]
    );

    await client.query(
      `insert into user_languages (id, user_id, language_code, current_level, goal_type, daily_goal_minutes, onboarding_completed)
       values
         ('ul-demo-ja', $1, 'ja', 'beginner', 'communication', 10, true),
         ('ul-demo-admin-ja', $2, 'ja', 'intermediate', 'work', 15, true)
       on conflict (user_id, language_code) do nothing`,
      [demoLearnerId, demoAdminId]
    );

    await client.query(
      `insert into user_statistics (user_id, language_code, total_xp, level, current_streak, longest_streak, weekly_minutes)
       values
         ($1, 'ja', 45, 1, 2, 2, '[10,15,0,20,10,5,0]'::jsonb),
         ($1, 'zh', 0, 1, 0, 0, '[0,0,0,0,0,0,0]'::jsonb),
         ($2, 'ja', 220, 2, 5, 5, '[15,20,15,20,15,10,5]'::jsonb),
         ($2, 'zh', 120, 2, 3, 3, '[10,10,0,15,10,0,0]'::jsonb)
       on conflict (user_id, language_code) do nothing`,
      [demoLearnerId, demoAdminId]
    );

    await client.query(
      `insert into flashcards (id, user_id, vocabulary_id, language_code, deck_type, deck_name, front_text, front_reading, back_meaning, example_text, source)
       values
         ('fc-demo-ja-1', $1, 'vocab-ja-1', 'ja', 'lesson', 'Chào hỏi cơ bản', 'こんにちは', 'konnichiwa', 'Xin chào (ban ngày)', '先生、こんにちは。', 'vocabulary'),
         ('fc-demo-zh-1', $1, 'vocab-zh-1', 'zh', 'lesson', 'Chào hỏi cơ bản', '你好', 'nǐ hǎo', 'Xin chào', '你好！很高兴认识你。', 'vocabulary')
       on conflict (id) do nothing`,
      [demoLearnerId]
    );

    // 11. Interactive Story Mode Chapters (Japanese & Chinese)
    await client.query(
      `insert into stories (id, language_code, title, synopsis, cover_theme)
       values
         ('story-ja-tokyo', 'ja', 'Mùa Thu Ở Tokyo', 'Hành trình du học sinh Việt Nam từ sân bay Narita, thuê căn hộ đến quán ramen và phỏng vấn làm thêm.', 'tokyo'),
         ('story-zh-beijing', 'zh', 'Chuyến Đi Bắc Kinh', 'Trải nghiệm du lịch & giao tiếp thực tế từ nhận phòng khách sạn, gọi trà sữa đến đi tàu điện ngầm.', 'beijing')
       on conflict (id) do update set title = excluded.title, synopsis = excluded.synopsis`
    );

    await client.query(
      `insert into story_chapters (id, story_id, chapter_number, title, setting_location, mission_objective, xp_reward)
       values
         ('chap-ja-1', 'story-ja-tokyo', 1, 'Chương 1: Hạ cánh tại sân bay Narita', 'Sân bay Narita · Quầy thông tin', 'Hỏi đường ra tàu điện Narita Express và mua thẻ Suica.', 60),
         ('chap-ja-2', 'story-ja-tokyo', 2, 'Chương 2: Quán Ramen đêm khuya', 'Quán Ichiran · Shinjuku', 'Đọc thực đơn, gọi món bằng 〜をください và thanh toán.', 70),
         ('chap-zh-1', 'story-zh-beijing', 1, 'Chương 1: Nhận phòng khách sạn', 'Khách sạn · Quận Triều Dương', 'Check-in bằng tiếng Trung và hỏi mật khẩu Wi-Fi.', 60),
         ('chap-zh-2', 'story-zh-beijing', 2, 'Chương 2: Quán trà sữa phố cổ', 'Nam La Cổ Hạng', 'Gọi đồ uống tùy chỉnh lượng đường/đá với 我要一杯奶茶.', 70)
       on conflict (id) do update set title = excluded.title, mission_objective = excluded.mission_objective`
    );

    const storyNodes = [
      // JA Chapter 1
      ['node-ja1-1', 'chap-ja-1', 1, 'Nhân viên sân bay', 'npc', 'いらっしゃいませ！{何か|なにか}お{手伝|てつだ}いしましょうか？', 'irasshaimase! nanika otetsudai shimashou ka?', 'Xin chào quý khách! Tôi có thể giúp gì cho bạn ạ?', false, null],
      ['node-ja1-2', 'chap-ja-1', 2, 'Nhân viên sân bay', 'npc', 'JR{線|せん}の{乗|の}り{場|ば}は{地下|ちか}1{階|かい}です。エスカレーターで{下|お}りてください。', 'JR-sen no noriba wa chika ikkai desu. esukareetaa de orite kudasai.', 'Sân ga tuyến JR ở tầng hầm B1. Bạn hãy đi thang cuốn xuống nhé.', false, 'node-ja1-end'],
      ['node-ja1-alt', 'chap-ja-1', 2, 'Nhân viên sân bay', 'npc', 'えっ？すみません、もう一度ゆっくり言ってください。', 'e? sumimasen, mou ichido yukkuri itte kudasai.', 'Hả? Xin lỗi, bạn vui lòng nói lại chậm hơn một chút nhé.', false, 'node-ja1-2'],
      ['node-ja1-end', 'chap-ja-1', 3, 'Minh (Bạn)', 'player', 'わかりました！ありがとうございます。', 'wakarimashita! arigatou gozaimasu.', 'Tôi hiểu rồi ạ! Cảm ơn rất nhiều.', true, null],

      // JA Chapter 2
      ['node-ja2-1', 'chap-ja-2', 1, 'Chủ quán Ramen', 'npc', 'いらっしゃいませ！ご{注文|ちゅうもん}はお{決|き}まりですか？', 'irasshaimase! gochuumon wa okimari desu ka?', 'Mời vào! Quý khách đã chọn được món chưa ạ?', false, null],
      ['node-ja2-2', 'chap-ja-2', 2, 'Chủ quán Ramen', 'npc', 'かしこまりました！ラーメンとお{水|みず}ですね。{少々|しょうしょう}お{待|ま}ちください。', 'kashikomarimashita! raamen to omizu desu ne. shoushou omachi kudasai.', 'Tôi rõ rồi ạ! Một mì Ramen và nước lọc nhé. Vui lòng đợi một chút.', false, 'node-ja2-end'],
      ['node-ja2-end', 'chap-ja-2', 3, 'Chủ quán Ramen', 'npc', 'お{待|ま}たせしました！どうぞ、ごゆっくり。', 'omatase shimashita! douzo, goyukkuri.', 'Xin lỗi đã để bạn đợi lâu! Mời bạn dùng bữa ngon miệng.', true, null],

      // ZH Chapter 1
      ['node-zh1-1', 'chap-zh-1', 1, 'Lễ tân khách sạn', 'npc', '您好！欢迎光临。请问您有预订吗？', 'Nínhǎo! Huānyíng guānglín. Qǐngwèn nín yǒu yùdìng ma?', 'Xin chào! Chào mừng quý khách. Xin hỏi bạn đã đặt phòng trước chưa?', false, null],
      ['node-zh1-2', 'chap-zh-1', 2, 'Lễ tân khách sạn', 'npc', '好的，这是您的房卡，房间在五楼。', 'Hǎode, zhè shì nín de fángkǎ, fángjiān zài wǔ lóu.', 'Vâng, đây là thẻ phòng của bạn, phòng ở tầng 5 ạ.', false, 'node-zh1-end'],
      ['node-zh1-end', 'chap-zh-1', 3, 'Bạn', 'player', '谢谢您！请问 Wi-Fi 密码是多少？', 'Xièxie nín! Qǐngwèn Wi-Fi mìmǎ shì duōshao?', 'Cảm ơn chị! Xin hỏi mật khẩu Wi-Fi là bao nhiêu ạ?', true, null],

      // ZH Chapter 2
      ['node-zh2-1', 'chap-zh-2', 1, 'Nhân viên quán trà', 'npc', '你好，请问今天想喝点什么？', 'Nǐ hǎo, qǐngwèn jīntiān xiǎng hē diǎn shénme?', 'Chào bạn, hôm nay bạn muốn uống gì ạ?', false, null],
      ['node-zh2-2', 'chap-zh-2', 2, 'Nhân viên quán trà', 'npc', '好的，一杯珍珠奶茶，半糖少冰。一共十八块。', 'Hǎode, yī bēi zhēnzhū nǎichá, bàn táng shǎo bīng. Yīgòng shíbā kuài.', 'Vâng, một ly trà sữa trân châu, nửa đường ít đá. Tổng cộng 18 tệ ạ.', false, 'node-zh2-end'],
      ['node-zh2-end', 'chap-zh-2', 3, 'Bạn', 'player', '好喝！谢谢你！', 'Hǎohē! Xièxie nǐ!', 'Ngon quá! Cảm ơn bạn!', true, null],
    ];

    for (const n of storyNodes) {
      await client.query(
        `insert into dialogue_nodes (id, chapter_id, order_index, speaker_name, speaker_role, text_native, text_reading, text_vi, is_ending, next_node_id)
         values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)
         on conflict (id) do update set text_native = excluded.text_native, text_reading = excluded.text_reading, text_vi = excluded.text_vi`,
        n
      );
    }

    const storyChoices = [
      ['ch-ja1-1a', 'node-ja1-1', 'すみません、電車の乗り場はどこですか？', 'sumimasen, densha no noriba wa doko desu ka?', 'Xin lỗi, chỗ lên tàu điện ở đâu ạ?', 'node-ja1-2', true, 'Tuyệt vời! Bạn đã dùng cấu trúc hỏi địa điểm 〜はどこですか rất tự nhiên.'],
      ['ch-ja1-1b', 'node-ja1-1', 'おはようございます。私は学生です。', 'ohayou gozaimasu. watashi wa gakusei desu.', 'Chào buổi sáng. Tôi là sinh viên.', 'node-ja1-alt', false, 'Câu này đúng ngữ pháp nhưng chưa trả lời đúng mục tiêu hỏi đường ra tàu!'],
      ['ch-ja2-1a', 'node-ja2-1', 'ラーメンとお水をください。', 'raamen to omizu o kudasai.', 'Cho tôi xin một mì Ramen và nước lọc ạ.', 'node-ja2-2', true, 'Chuẩn xác! Mẫu [A] と [B] をください rất lịch sự khi gọi món.'],
      ['ch-ja2-1b', 'node-ja2-1', 'ここは図書館ですか？', 'koko wa toshokan desu ka?', 'Đây có phải thư viện không?', 'node-ja2-2', false, 'Nhân viên đang hỏi gọi món, bạn nên dùng 〜をください nhé!'],
      ['ch-zh1-1a', 'node-zh1-1', '有，我叫阿明，这是我的护照。', 'Yǒu, wǒ jiào Āmíng, zhè shì wǒ de hùzhào.', 'Có ạ, tôi tên Minh, đây là hộ chiếu của tôi.', 'node-zh1-2', true, 'Rất tự nhiên! Trả lời ngắn gọn bằng 有 và đưa hộ chiếu khi check-in.'],
      ['ch-zh1-1b', 'node-zh1-1', '我要一杯奶茶。', 'Wǒ yào yī bēi nǎichá.', 'Tôi muốn một ly trà sữa.', 'node-zh1-2', false, 'Đang ở quầy lễ tân khách sạn chứ chưa phải quán trà sữa!'],
      ['ch-zh2-1a', 'node-zh2-1', '我要一杯珍珠奶茶，半糖少冰。', 'Wǒ yào yī bēi zhēnzhū nǎichá, bàn táng shǎo bīng.', 'Cho tôi một ly trà sữa trân châu, nửa đường ít đá.', 'node-zh2-2', true, 'Xuất sắc! 半糖少冰 (nửa đường ít đá) là cụm từ cực kỳ thực tế khi gọi trà sữa ở Trung Quốc.'],
      ['ch-zh2-1b', 'node-zh2-1', '再见！', 'Zàijiàn!', 'Tạm biệt!', 'node-zh2-2', false, 'Bạn chưa gọi đồ uống mà đã chào tạm biệt rồi!'],
    ];

    for (const c of storyChoices) {
      await client.query(
        `insert into dialogue_choices (id, node_id, choice_text_native, choice_text_reading, choice_text_vi, next_node_id, is_optimal, feedback_vi)
         values ($1,$2,$3,$4,$5,$6,$7,$8)
         on conflict (id) do update set choice_text_native = excluded.choice_text_native, feedback_vi = excluded.feedback_vi`,
        c
      );
    }

    // 12. Ingest Grok Bot researched datasets (HSK 1-3 VI, Story Chapters, Cross-Language, Grammar Clusters)
    const grokHskStoryPath = path.join(process.cwd(), "src", "data", "grok-hsk-story.json");
    if (fs.existsSync(grokHskStoryPath)) {
      const hskStory = JSON.parse(fs.readFileSync(grokHskStoryPath, "utf8")) as {
        hsk_core_vi?: Array<{
          simplified: string;
          traditional: string;
          pinyin: string;
          han_viet: string;
          meaning_vi: string;
          pos: string;
          level_tag: string;
          example_zh: string;
          example_pinyin: string;
          example_vi: string;
        }>;
        story_chapters?: Array<{
          chapter_id: string;
          language: "ja" | "zh";
          level: string;
          title_vi: string;
          setting_vi: string;
          nodes: Array<{
            node_id: string;
            speaker: string;
            line: string;
            reading?: string;
            translation_vi: string;
            choices: Array<{
              choice_id: string;
              text: string;
              reading?: string;
              translation_vi: string;
              next_node: string;
              score: number;
              feedback_vi: string;
            }>;
          }>;
        }>;
      };

      for (const [idx, w] of (hskStory.hsk_core_vi ?? []).entries()) {
        const topic = classifyVocabularyTopic({
          term: w.simplified,
          meaning_vi: w.meaning_vi,
          part_of_speech: w.pos,
          han_viet: w.han_viet,
          example_vi: w.example_vi,
        });
        await client.query(
          `insert into vocabulary (id, language_code, term, traditional_term, reading_primary, reading_secondary, meaning_vi, part_of_speech, level_tag, han_viet, example_native, example_reading, example_vi, topic_slug, topic_label_vi, is_demo)
           values ($1,'zh',$2,$3,$4,$5,$6,$7,$8,$5,$9,$10,$11,$12,$13,false)
           on conflict (id) do update set
             meaning_vi = excluded.meaning_vi,
             han_viet = excluded.han_viet,
             example_native = excluded.example_native,
             example_reading = excluded.example_reading,
             example_vi = excluded.example_vi,
             topic_slug = excluded.topic_slug,
             topic_label_vi = excluded.topic_label_vi`,
          [
            `vocab-zh-grok-${idx + 1}`,
            w.simplified,
            w.traditional,
            w.pinyin,
            w.han_viet,
            w.meaning_vi,
            w.pos,
            w.level_tag,
            w.example_zh,
            w.example_pinyin,
            w.example_vi,
            topic.topic_slug,
            topic.topic_label_vi,
          ]
        );
      }

      for (const [cIdx, ch] of (hskStory.story_chapters ?? []).entries()) {
        const storyId = ch.language === "ja" ? "story-ja-tokyo" : "story-zh-beijing";
        const chapId = `chap-grok-${ch.chapter_id}`;
        await client.query(
          `insert into story_chapters (id, story_id, chapter_number, title, setting_location, mission_objective, xp_reward)
           values ($1, $2, $3, $4, $5, $6, 85)
           on conflict (id) do update set title = excluded.title, setting_location = excluded.setting_location`,
          [
            chapId,
            storyId,
            cIdx + 3,
            `${ch.title_vi} (${ch.level})`,
            ch.setting_vi,
            ch.setting_vi,
          ]
        );

        const endNodeId = `${chapId}-end`;
        for (const [nIdx, n] of ch.nodes.entries()) {
          const nid = `${chapId}-${n.node_id}`;
          await client.query(
            `insert into dialogue_nodes (id, chapter_id, order_index, speaker_name, speaker_role, text_native, text_reading, text_vi, is_ending, next_node_id)
             values ($1,$2,$3,$4,'npc',$5,$6,$7,false,null)
             on conflict (id) do update set text_native = excluded.text_native, text_vi = excluded.text_vi`,
            [
              nid,
              chapId,
              nIdx + 1,
              n.speaker,
              n.line,
              n.reading ?? null,
              n.translation_vi,
            ]
          );

          for (const choice of n.choices) {
            const targetNodeId =
              choice.next_node === "end"
                ? endNodeId
                : `${chapId}-${choice.next_node}`;
            await client.query(
              `insert into dialogue_choices (id, node_id, choice_text_native, choice_text_reading, choice_text_vi, next_node_id, is_optimal, feedback_vi)
               values ($1,$2,$3,$4,$5,$6,$7,$8)
               on conflict (id) do update set choice_text_native = excluded.choice_text_native, feedback_vi = excluded.feedback_vi`,
              [
                `${nid}-${choice.choice_id}`,
                nid,
                choice.text,
                choice.reading ?? null,
                choice.translation_vi,
                targetNodeId,
                choice.score >= 2,
                choice.feedback_vi,
              ]
            );
          }
        }

        await client.query(
          `insert into dialogue_nodes (id, chapter_id, order_index, speaker_name, speaker_role, text_native, text_reading, text_vi, is_ending, next_node_id)
           values ($1,$2,$3,'Bạn','player',$4,$5,$6,true,null)
           on conflict (id) do nothing`,
          [
            endNodeId,
            chapId,
            ch.nodes.length + 1,
            ch.language === "ja"
              ? "ありがとうございました！失礼します。"
              : "非常感谢！再见！",
            ch.language === "ja"
              ? "arigatou gozaimashita! shitsurei shimasu."
              : "Fēicháng gǎnxiè! Zàijiàn!",
            ch.language === "ja"
              ? "Em xin cảm ơn rất nhiều! Em xin phép ạ."
              : "Cảm ơn bạn rất nhiều! Tạm biệt!",
          ]
        );
      }
    }

    const grokCrossPath = path.join(process.cwd(), "src", "data", "grok-cross-grammar.json");
    if (fs.existsSync(grokCrossPath)) {
      const crossData = JSON.parse(fs.readFileSync(grokCrossPath, "utf8")) as {
        cross_language?: Array<{
          id: string;
          glyph: string;
          zh_simplified: string;
          zh_traditional: string;
          zh_pinyin: string;
          han_viet: string;
          ja_word: string;
          ja_kana: string;
          ja_onyomi: string;
          ja_kunyomi: string;
          zh_meaning_vi: string;
          ja_meaning_vi: string;
          is_false_friend: boolean;
          comparison_note_vi: string;
        }>;
        grammar_clusters_vi?: Array<{
          id: string;
          pattern: string;
          level_tag: string;
          formation_vi: string;
          meaning_vi: string;
          nuance_diff_vi: string;
          example_ja: string;
          example_furigana: string;
          example_vi: string;
        }>;
      };

      for (const item of crossData.cross_language ?? []) {
        await client.query(
          `insert into cross_language_items (id, glyph, zh_simplified, zh_traditional, zh_pinyin, han_viet, ja_word, ja_kana, ja_onyomi, ja_kunyomi, zh_meaning_vi, ja_meaning_vi, is_false_friend, comparison_note_vi)
           values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14)
           on conflict (id) do update set comparison_note_vi = excluded.comparison_note_vi, zh_simplified = excluded.zh_simplified`,
          [
            item.id,
            item.glyph,
            item.zh_simplified,
            item.zh_traditional,
            item.zh_pinyin,
            item.han_viet,
            item.ja_word,
            item.ja_kana,
            item.ja_onyomi,
            item.ja_kunyomi,
            item.zh_meaning_vi,
            item.ja_meaning_vi,
            item.is_false_friend,
            item.comparison_note_vi,
          ]
        );
      }

      for (const gc of crossData.grammar_clusters_vi ?? []) {
        await client.query(
          `insert into grammar_clusters (id, pattern, level_tag, formation_vi, meaning_vi, nuance_diff_vi, example_ja, example_furigana, example_vi)
           values ($1,$2,$3,$4,$5,$6,$7,$8,$9)
           on conflict (id) do update set nuance_diff_vi = excluded.nuance_diff_vi, example_furigana = excluded.example_furigana`,
          [
            gc.id,
            gc.pattern,
            gc.level_tag,
            gc.formation_vi,
            gc.meaning_vi,
            gc.nuance_diff_vi,
            gc.example_ja,
            gc.example_furigana,
            gc.example_vi,
          ]
        );
      }
    }

    // 14. Signature Hanko Seals (12 Japanese & Chinese District Seals)
    const hankoSeals = [
      ['hanko-ja-starter', 'ja', '初', 'Khởi hành Tokyo', 'Cảng Hàng không Narita', 'Ấn triện nhập cảnh dành cho du học sinh mới.', 'Trong văn hóa Nhật, con dấu Hanko (判子) là chữ ký cá nhân thiêng liêng khi làm thủ tục cư trú và mở tài khoản.', 'starter', null, '#D94F45', 1],
      ['hanko-ja-narita', 'ja', '礼', 'Lễ nghi Narita', 'Nhà ga Narita Express', 'Hoàn thành Chương 1 Story Mode tại sân bay.', 'Cách dùng すみません (Sumimasen) đúng lúc giúp bạn nhận được sự hỗ trợ tận tình tại mọi nhà ga ở Nhật.', 'story_chapter', 'chap-ja-1', '#C84B31', 2],
      ['hanko-ja-ramen', 'ja', '味', 'Thực khách Shinjuku', 'Phố đêm Shinjuku', 'Hoàn thành Chương 2 gọi món bằng 〜をください.', 'Tại quán ăn truyền thống Nhật, nói ごちそうさまでした khi đứng dậy là cách tôn trọng đầu bếp tinh tế nhất.', 'story_chapter', 'chap-ja-2', '#B45309', 3],
      ['hanko-ja-baito', 'ja', '働', 'Tinh thần Arubaito', 'Shibuya Café', 'Vượt qua phỏng vấn làm thêm tiếng Nhật N4–N3.', 'Đi làm thêm đúng giờ trước 10 phút và hiểu cấu trúc khiêm nhường ngữ là chìa khóa ghi điểm với Tenchou.', 'story_chapter', 'chap-grok-ja_tokyo_baito_interview', '#3F5E96', 4],
      ['hanko-ja-n5', 'ja', '歩', 'Bước chân Asakusa', 'Khu phố cổ Asakusa', 'Hoàn thành tối thiểu 5 bài học trên Lộ trình.', 'Khu phố Nakamise mang dấu ấn Edo giúp người học nắm vững các chỉ thị từ và hội thoại mua bán đời thường.', 'lesson_count', '5', '#D94F45', 5],
      ['hanko-ja-n4', 'ja', '技', 'Thực tập Yokohama', 'Cảng công nghệ Yokohama', 'Hoàn thành tối thiểu 12 bài học trên Lộ trình.', 'Quy tắc 報・連・相 (Báo cáo – Liên lạc – Thảo luận) ở công ty Nhật giúp mọi thành viên nắm tiến độ kịp thời.', 'lesson_count', '12', '#15803D', 6],
      ['hanko-ja-n2', 'ja', '雅', 'Thương thuyết Marunouchi', 'Khu tài chính Marunouchi', 'Mở khóa hoặc chinh phục lộ trình JLPT N2.', 'Ngôn ngữ văn phòng N2 đòi hỏi cân bằng giữa tôn kính ngữ cho khách hàng và tính khiêm tốn khi nói về công ty mình.', 'course', 'course-ja-4', '#7C3AED', 7],
      ['hanko-zh-starter', 'zh', '启', 'Mở màn Thượng Hải', 'Sân bay Hồng Kiều', 'Ấn triện khởi đầu hành trình Hoa ngữ.', 'Chữ 启 (Khởi) tượng trưng cho cánh cửa mở ra khi nắm chắc 4 thanh điệu tiếng Phổ thông.', 'starter', null, '#D94F45', 1],
      ['hanko-zh-hotel', 'zh', '宿', 'Check-in Triều Dương', 'Quận Triều Dương · Bắc Kinh', 'Hoàn thành Chương 1 Story Mode tại khách sạn.', 'Dùng 请问 (Qǐngwèn) và 您 (Nín) tạo thiện cảm ngay từ giây đầu giao tiếp với lễ tân Trung Quốc.', 'story_chapter', 'chap-zh-1', '#C84B31', 2],
      ['hanko-zh-tea', 'zh', '茶', 'Trà sữa Phố cổ', 'Nam La Cổ Hạng', 'Hoàn thành Chương 2 gọi đồ tùy chỉnh lượng đường/đá.', 'Cụm từ 半糖少冰 (nửa đường ít đá) là câu cửa miệng không thể thiếu khi sống ở Thượng Hải hay Bắc Kinh.', 'story_chapter', 'chap-zh-2', '#B45309', 3],
      ['hanko-zh-metro', 'zh', '行', 'Tàu điện Số 2', 'Quảng trường Nhân dân', 'Hoàn thành Chương 3 chuyển tuyến tàu điện ngầm.', 'Biết cách hỏi 怎么换乘 (đổi tuyến thế nào) giúp bạn làm chủ hệ thống Metro lớn nhất thế giới.', 'story_chapter', 'chap-grok-zh_shanghai_metro_directions', '#3F5E96', 4],
      ['hanko-zh-hsk3', 'zh', '策', 'Dự án Lục Gia Chủy', 'Khu tài chính Phố Đông', 'Hoàn thành tối thiểu 4 bài học tiếng Trung.', 'Cấu trúc câu chữ 把 (bǎ) và liên từ lập luận là nền tảng để thuyết trình dự án bằng tiếng Trung.', 'lesson_count', '4', '#15803D', 5],
    ];

    for (const hs of hankoSeals) {
      await client.query(
        `insert into hanko_seals (id, language_code, kanji_seal, title_vi, district_name, subtitle_vi, lore_vi, unlock_condition_type, unlock_ref_id, ink_color, order_index)
         values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)
         on conflict (id) do update set
           kanji_seal = excluded.kanji_seal,
           title_vi = excluded.title_vi,
           district_name = excluded.district_name,
           subtitle_vi = excluded.subtitle_vi,
           lore_vi = excluded.lore_vi,
           ink_color = excluded.ink_color,
           order_index = excluded.order_index`,
        hs
      );
    }

    await client.query(
      `insert into user_rpg_profile (user_id, language_code, persona_title, reputation_score, tone_mastery, cultural_iq, best_combo)
       values
         ($1, 'ja', 'Du học sinh tập sự Tokyo', 32, 35, 30, 2),
         ($1, 'zh', 'Thực tập sinh Thượng Hải', 25, 30, 25, 0),
         ($2, 'ja', 'Cố vấn Giao tiếp Yokohama', 78, 82, 85, 6),
         ($2, 'zh', 'Điều phối viên Phố Đông', 64, 70, 72, 4)
       on conflict (user_id, language_code) do nothing`,
      [demoLearnerId, demoAdminId]
    );

    await client.query(
      `insert into user_hanko_seals (user_id, seal_id)
       values ($1, 'hanko-ja-starter'), ($1, 'hanko-zh-starter'), ($2, 'hanko-ja-starter'), ($2, 'hanko-ja-narita'), ($2, 'hanko-zh-starter')
       on conflict do nothing`,
      [demoLearnerId, demoAdminId]
    );

    // 15. Crawled Cultural Situations (NHK World VI & AllSet Learning) + Writing Radicals (Wiktionary)
    const nhkPath = path.join(process.cwd(), "src/data/nhk-vi-lessons.json");
    if (fs.existsSync(nhkPath)) {
      const nhkLessons = JSON.parse(fs.readFileSync(nhkPath, "utf8")) as Array<{
        lesson_number: number;
        title_vi: string;
        source_url: string;
        setting_vi: string;
        topic_category: string;
        key_phrase_ja: string;
        key_phrase_romaji_or_kana: string;
        key_phrase_vi: string;
        grammar_point: string;
        cultural_tip_vi: string;
        vocab_focus: Array<{ ja: string; reading: string; meaning_vi: string }>;
      }>;

      for (const item of nhkLessons) {
        const id = `nhk-ja-${String(item.lesson_number).padStart(2, "0")}`;
        await client.query(
          `insert into cultural_situations
            (id, language_code, seq_number, title_vi, topic_category, level_tag, setting_vi, key_phrase, key_reading, key_meaning_vi, grammar_note_vi, tip_vi, vocab_focus, source_name, source_url)
           values ($1,'ja',$2,$3,$4,'Sơ cấp (NHK)',$5,$6,$7,$8,$9,$10,$11::jsonb,'NHK World Tiếng Việt',$12)
           on conflict (id) do update set
             title_vi = excluded.title_vi,
             topic_category = excluded.topic_category,
             setting_vi = excluded.setting_vi,
             key_phrase = excluded.key_phrase,
             key_reading = excluded.key_reading,
             key_meaning_vi = excluded.key_meaning_vi,
             grammar_note_vi = excluded.grammar_note_vi,
             tip_vi = excluded.tip_vi,
             vocab_focus = excluded.vocab_focus,
             source_url = excluded.source_url`,
          [
            id,
            item.lesson_number,
            item.title_vi.replace(/\.$/, ""),
            item.topic_category,
            item.setting_vi,
            item.key_phrase_ja,
            item.key_phrase_romaji_or_kana,
            item.key_phrase_vi,
            item.grammar_point,
            item.cultural_tip_vi,
            JSON.stringify(
              item.vocab_focus.map((v) => ({
                term: v.ja,
                reading: v.reading,
                meaning_vi: v.meaning_vi,
              }))
            ),
            item.source_url,
          ]
        );
      }
    }

    const zhRadPath = path.join(process.cwd(), "src/data/grok-zh-radicals.json");
    if (fs.existsSync(zhRadPath)) {
      const zhTopicLabel: Record<string, string> = {
        greetings_introductions: "Giao tiếp",
        ordering_food: "Ẩm thực",
        shopping_prices: "Mua sắm",
        shopping_bargaining: "Mua sắm",
        time_and_schedule: "Thời gian",
        asking_directions: "Di chuyển",
        taxi_transport: "Di chuyển",
        metro_transfer: "Di chuyển",
        high_speed_rail: "Di chuyển",
        payment: "Mua sắm",
        cafe_choices: "Ẩm thực",
        health_advice: "Sức khỏe",
        hospital: "Sức khỏe",
        renting: "Đời sống",
        bank: "Mua sắm",
        job_interview: "Công việc",
        office: "Công việc",
        procedures: "Đời sống",
        making_plans: "Kế hoạch",
        planning: "Kế hoạch",
      };

      const raw = JSON.parse(fs.readFileSync(zhRadPath, "utf8")) as {
        zh_situations: Array<{
          id: string;
          source_url: string;
          level_tag: string;
          title_vi: string;
          topic_category: string;
          key_sentence_zh: string;
          pinyin: string;
          meaning_vi: string;
          grammar_note_vi: string;
          tone_tip_vi: string;
          vocab_focus: Array<{ zh: string; pinyin: string; meaning_vi: string }>;
        }>;
        writing_radicals: Array<{
          glyph: string;
          name_vi: string;
          origin_vi: string;
          stroke_order_rule_vi: string;
          examples_ja: string[];
          examples_zh: string[];
          source_url: string;
        }>;
        extra_stories?: Array<{
          chapter_id: string;
          language: "ja" | "zh";
          level: string;
          title_vi: string;
          setting_vi: string;
          nodes: Array<{
            node_id: string;
            speaker: string;
            line: string;
            pinyin?: string;
            reading?: string;
            translation_vi: string;
            choices: Array<{
              choice_id: string;
              text: string;
              pinyin?: string;
              reading?: string;
              translation_vi: string;
              next_node: string;
              score: number;
              feedback_vi: string;
            }>;
          }>;
        }>;
      };

      for (const [idx, s] of raw.zh_situations.entries()) {
        await client.query(
          `insert into cultural_situations
            (id, language_code, seq_number, title_vi, topic_category, level_tag, setting_vi, key_phrase, key_reading, key_meaning_vi, grammar_note_vi, tip_vi, vocab_focus, source_name, source_url)
           values ($1,'zh',$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12::jsonb,'AllSet Learning',$13)
           on conflict (id) do update set
             title_vi = excluded.title_vi,
             topic_category = excluded.topic_category,
             level_tag = excluded.level_tag,
             key_phrase = excluded.key_phrase,
             key_reading = excluded.key_reading,
             key_meaning_vi = excluded.key_meaning_vi,
             grammar_note_vi = excluded.grammar_note_vi,
             tip_vi = excluded.tip_vi,
             vocab_focus = excluded.vocab_focus,
             source_url = excluded.source_url`,
          [
            s.id,
            idx + 1,
            s.title_vi,
            zhTopicLabel[s.topic_category] ?? "Giao tiếp",
            s.level_tag,
            `Ngữ cảnh ${s.level_tag} thực tế`,
            s.key_sentence_zh,
            s.pinyin,
            s.meaning_vi,
            s.grammar_note_vi,
            s.tone_tip_vi,
            JSON.stringify(
              s.vocab_focus.map((v) => ({
                term: v.zh,
                reading: v.pinyin,
                meaning_vi: v.meaning_vi,
              }))
            ),
            s.source_url,
          ]
        );
      }

      for (const [idx, r] of raw.writing_radicals.entries()) {
        await client.query(
          `insert into writing_radicals
            (glyph, name_vi, origin_vi, stroke_order_rule_vi, examples_ja, examples_zh, source_url, order_index)
           values ($1,$2,$3,$4,$5::jsonb,$6::jsonb,$7,$8)
           on conflict (glyph) do update set
             name_vi = excluded.name_vi,
             origin_vi = excluded.origin_vi,
             stroke_order_rule_vi = excluded.stroke_order_rule_vi,
             examples_ja = excluded.examples_ja,
             examples_zh = excluded.examples_zh,
             source_url = excluded.source_url,
             order_index = excluded.order_index`,
          [
            r.glyph,
            r.name_vi,
            r.origin_vi,
            r.stroke_order_rule_vi,
            JSON.stringify(r.examples_ja),
            JSON.stringify(r.examples_zh),
            r.source_url,
            idx + 1,
          ]
        );
      }

      for (const [cIdx, ch] of (raw.extra_stories ?? []).entries()) {
        const storyId = ch.language === "ja" ? "story-ja-tokyo" : "story-zh-beijing";
        const chapId = `chap-grok-${ch.chapter_id}`;
        await client.query(
          `insert into story_chapters (id, story_id, chapter_number, title, setting_location, mission_objective, xp_reward)
           values ($1, $2, $3, $4, $5, $6, 95)
           on conflict (id) do update set title = excluded.title, setting_location = excluded.setting_location, mission_objective = excluded.mission_objective`,
          [
            chapId,
            storyId,
            cIdx + 8,
            `${ch.title_vi} (${ch.level})`,
            ch.setting_vi,
            ch.setting_vi,
          ]
        );

        const endNodeId = `${chapId}-end`;
        for (const [nIdx, n] of ch.nodes.entries()) {
          const nid = `${chapId}-${n.node_id}`;
          await client.query(
            `insert into dialogue_nodes (id, chapter_id, order_index, speaker_name, speaker_role, text_native, text_reading, text_vi, is_ending, next_node_id)
             values ($1,$2,$3,$4,'npc',$5,$6,$7,false,null)
             on conflict (id) do update set text_native = excluded.text_native, text_reading = excluded.text_reading, text_vi = excluded.text_vi`,
            [
              nid,
              chapId,
              nIdx + 1,
              n.speaker,
              n.line,
              n.reading ?? n.pinyin ?? null,
              n.translation_vi,
            ]
          );

          for (const choice of n.choices) {
            const targetNodeId =
              choice.next_node === "end"
                ? endNodeId
                : `${chapId}-${choice.next_node}`;
            await client.query(
              `insert into dialogue_choices (id, node_id, choice_text_native, choice_text_reading, choice_text_vi, next_node_id, is_optimal, feedback_vi)
               values ($1,$2,$3,$4,$5,$6,$7,$8)
               on conflict (id) do update set choice_text_native = excluded.choice_text_native, choice_text_reading = excluded.choice_text_reading, feedback_vi = excluded.feedback_vi, is_optimal = excluded.is_optimal`,
              [
                `${nid}-${choice.choice_id}`,
                nid,
                choice.text,
                choice.reading ?? choice.pinyin ?? null,
                choice.translation_vi,
                targetNodeId,
                choice.score >= 80,
                choice.feedback_vi,
              ]
            );
          }
        }

        await client.query(
          `insert into dialogue_nodes (id, chapter_id, order_index, speaker_name, speaker_role, text_native, text_reading, text_vi, is_ending, next_node_id)
           values ($1,$2,$3,'Bạn','player',$4,$5,$6,true,null)
           on conflict (id) do nothing`,
          [
            endNodeId,
            chapId,
            ch.nodes.length + 1,
            ch.language === "ja"
              ? "ありがとうございました！失礼します。"
              : "非常感谢！再见！",
            ch.language === "ja"
              ? "arigatou gozaimashita! shitsurei shimasu."
              : "Fēicháng gǎnxiè! Zàijiàn!",
            ch.language === "ja"
              ? "Em xin cảm ơn rất nhiều! Em xin phép ạ."
              : "Cảm ơn bạn rất nhiều! Tạm biệt!",
          ]
        );
      }
    }

    await client.query("COMMIT");
    console.log("PostgreSQL seed completed successfully!");
  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  } finally {
    client.release();
    await pool.end();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
