import { Router } from 'express';
import { db } from '../db.js';
import { computeSm2Review, formatLocalDateTime } from '../sm2.js';
import { getStatsSummary } from './health.js';

const router = Router();

function parseConfusable(rawJson) {
  try {
    const arr = JSON.parse(rawJson || '[]');
    return Array.isArray(arr) ? arr : [];
  } catch {
    return [];
  }
}

function mapMistakeWordDto(row, nowStr) {
  const status = row.status || 'new';
  const nextReviewAt = row.next_review_at || null;
  const isDue = status !== 'new' && Boolean(nextReviewAt && nextReviewAt <= nowStr);

  return {
    id: row.id,
    word: row.word,
    phoneticUs: row.phonetic_us,
    phoneticUk: row.phonetic_uk,
    pos: row.pos,
    meaningZh: row.meaning_zh,
    cefrTag: row.cefr_tag,
    rootBreakdown: row.root_breakdown,
    mnemonic: row.mnemonic,
    exampleEn: row.example_en,
    exampleZh: row.example_zh,
    blankSentence: row.blank_sentence,
    topic: row.topic,
    confusable: parseConfusable(row.confusable_json),
    progress: {
      status,
      familiarity: Number(row.familiarity || 0),
      reviewCount: Number(row.review_count || 0),
      mistakeCount: Number(row.mistake_count || 0),
      intervalDays: Number(row.interval_days || 0),
      easeFactor: Number(row.ease_factor || 2.5),
      lastReviewedAt: row.last_reviewed_at || null,
      nextReviewAt,
      isDue,
    },
  };
}

function deterministicShuffle(items, seedNum = 1) {
  const arr = [...items];
  let seed = (Number(seedNum) || 1) * 2654435761;
  for (let i = arr.length - 1; i > 0; i -= 1) {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    const j = seed % (i + 1);
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function buildBuiltinCoach(row) {
  const confusable = parseConfusable(row.confusable_json);
  const mistakeCount = Number(row.mistake_count || 0);
  const familiarity = Number(row.familiarity || 0);

  const diagnosis =
    mistakeCount >= 3
      ? `该词已累计触发 ${mistakeCount} 次遗忘或误选（当前熟练度 ${familiarity}%），属于高危顽固错词。建议先用下方“形近/意近对照表”切断混淆干扰，再完成语境辨析微测验。`
      : mistakeCount >= 1
        ? `该词已记录 ${mistakeCount} 次错误或模糊（当前熟练度 ${familiarity}%）。六级阅读中常因形近词干扰导致瞬间误判，建议重点锁定词根线索与固定搭配。`
        : `该词当前处于「模糊」状态（熟练度 ${familiarity}%），说明已有初步印象但提取速度不够稳固，通过与易混词对照可快速拉开记忆区分度。`;

  const comparisonTable = [
    {
      word: row.word,
      role: '目标词',
      meaning: `${row.pos} ${row.meaning_zh}`,
      distinction: row.root_breakdown,
      examTip: `核心助记：${row.mnemonic}`,
    },
    ...confusable.map((c) => ({
      word: c.word,
      role: '易混词',
      meaning: c.meaning,
      distinction: c.tip,
      examTip: `切勿与 ${row.word}（${row.meaning_zh}）混用`,
    })),
  ];

  // 构建 1 题“易混词秒辨微测验”：把目标词和它的易混词放在同一道六级填空题里辨析
  const rawOptions = [
    { word: row.word, hint: `${row.pos} ${row.meaning_zh}` },
    ...confusable.map((c) => ({ word: c.word, hint: c.meaning })),
  ];
  const deduped = [];
  const seen = new Set();
  for (const opt of rawOptions) {
    const key = String(opt.word || '').toLowerCase();
    if (!key || seen.has(key)) continue;
    seen.add(key);
    deduped.push(opt);
  }

  return {
    wordId: row.id,
    word: row.word,
    aiSource: 'builtin',
    diagnosis,
    coreAnchor: `${row.root_breakdown} ｜ ${row.mnemonic}`,
    comparisonTable,
    microDrill: {
      sentence: row.blank_sentence,
      options: deterministicShuffle(deduped, row.id * 17 + mistakeCount),
      answer: row.word,
      explanation: `空格处需要表达「${row.meaning_zh}」，因此应选 ${row.word}（${row.pos}）。完整例句：${row.blank_sentence.replace('____', row.word)}`,
    },
  };
}

function normalizeCompletionsEndpoint(baseUrl) {
  const trimmed = String(baseUrl || '').trim().replace(/\/+$/, '');
  if (!trimmed) return '';
  if (trimmed.endsWith('/chat/completions')) return trimmed;
  return `${trimmed}/chat/completions`;
}

function parseJsonFromContent(rawContent) {
  const stripped = String(rawContent || '')
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
  try {
    return JSON.parse(stripped);
  } catch {
    const start = stripped.indexOf('{');
    const end = stripped.lastIndexOf('}');
    if (start !== -1 && end > start) {
      return JSON.parse(stripped.slice(start, end + 1));
    }
    throw new Error('模型返回内容未能解析为有效 JSON');
  }
}

async function buildCustomLlmCoach(row, settings) {
  const endpoint = normalizeCompletionsEndpoint(settings?.llm_base_url);
  const model = String(settings?.llm_model || '').trim();
  const apiKey = String(settings?.llm_api_key || '').trim();

  if (!endpoint || !model || !apiKey) {
    const err = new Error(
      '尚未完成标准大模型兼容接口配置，请先在「看板与设置」或「脱图实战」中保存接口地址、模型名与密钥，或使用内置免 Key 易混词教练'
    );
    err.code = 'LLM_CONFIG_INCOMPLETE';
    err.status = 400;
    throw err;
  }

  const confusable = parseConfusable(row.confusable_json);
  const confText = confusable.map((c) => `${c.word}（${c.meaning}）`).join('、');

  const systemPrompt =
    '你是大学英语六级（CET-6）词汇辨析教练。请针对目标词及其易混词输出精炼、直击考点的对比诊断。仅输出严格 JSON：{"diagnosis":"一段中文错因与辨析建议","coreAnchor":"一句话核心记忆锚点","tips":[{"word":"易混词英文","distinction":"中文区分要点","examTip":"六级考场避坑提示"}]}。';
  const userPrompt = `目标词：${row.word}（${row.pos} ${row.meaning_zh}），词根：${row.root_breakdown}，易混词：${confText}，累计错次：${row.mistake_count || 0}。`;

  let response;
  try {
    response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        temperature: 0.4,
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt },
        ],
      }),
      signal: AbortSignal.timeout(18000),
    });
  } catch (networkErr) {
    const err = new Error(
      `连接自定义大模型兼容接口超时或失败（${networkErr.message || '网络异常'}），可切回内置免 Key 教练`
    );
    err.code = 'LLM_REQUEST_FAILED';
    err.status = 502;
    throw err;
  }

  if (!response.ok) {
    const err = new Error(
      `自定义大模型兼容接口返回 HTTP ${response.status}，请检查接口配置或切回内置免 Key 教练`
    );
    err.code = 'LLM_HTTP_ERROR';
    err.status = 502;
    throw err;
  }

  const payload = await response.json();
  const content = payload?.choices?.[0]?.message?.content;
  const parsed = parseJsonFromContent(content);
  const base = buildBuiltinCoach(row);

  const tipMap = new Map(
    (Array.isArray(parsed?.tips) ? parsed.tips : []).map((t) => [
      String(t?.word || '').toLowerCase(),
      t,
    ])
  );

  return {
    ...base,
    aiSource: 'llm',
    diagnosis: String(parsed?.diagnosis || base.diagnosis).trim(),
    coreAnchor: String(parsed?.coreAnchor || base.coreAnchor).trim(),
    comparisonTable: base.comparisonTable.map((item) => {
      const custom = tipMap.get(item.word.toLowerCase());
      if (!custom || item.role === '目标词') return item;
      return {
        ...item,
        distinction: String(custom.distinction || item.distinction).trim(),
        examTip: String(custom.examTip || item.examTip).trim(),
      };
    }),
  };
}

// 获取错词本列表：默认返回待攻克错词（mistake_count > 0 或 fuzzy 且尚未 mastered），支持 scope=all 查看历史全部错词
router.get('/', (req, res) => {
  const nowStr = formatLocalDateTime(new Date());
  const scope = req.query.scope === 'all' ? 'all' : 'active';
  const sort = ['mistakes', 'familiarity', 'recent'].includes(String(req.query.sort || ''))
    ? String(req.query.sort)
    : 'mistakes';
  const topic = String(req.query.topic || '').trim();
  const hasTopic = Boolean(topic && topic !== '全部');
  const search = String(req.query.search || '').trim();

  if (search.length > 50) {
    return res.status(400).json({
      ok: false,
      error: { code: 'SEARCH_TOO_LONG', message: '检索关键词长度请控制在 50 个字符以内' },
    });
  }

  const clauses = [
    scope === 'active'
      ? "(p.mistake_count > 0 OR p.status = 'fuzzy') AND p.status != 'mastered'"
      : "(p.mistake_count > 0 OR p.status = 'fuzzy')",
  ];
  const params = [];

  if (hasTopic) {
    clauses.push('w.topic = ?');
    params.push(topic);
  }
  if (search) {
    const escaped = search.replace(/[\\%_]/g, '\\$&');
    const likePattern = `%${escaped}%`;
    clauses.push("(w.word LIKE ? ESCAPE '\\' OR w.meaning_zh LIKE ? ESCAPE '\\')");
    params.push(likePattern, likePattern);
  }

  const orderSql =
    sort === 'familiarity'
      ? 'ORDER BY p.familiarity ASC, p.mistake_count DESC, w.id ASC'
      : sort === 'recent'
        ? 'ORDER BY COALESCE(p.last_reviewed_at, "") DESC, p.mistake_count DESC, w.id ASC'
        : 'ORDER BY p.mistake_count DESC, p.familiarity ASC, w.id ASC';

  const rows = db
    .prepare(`
      SELECT
        w.*,
        p.status, p.familiarity, p.review_count, p.mistake_count,
        p.interval_days, p.ease_factor, p.last_reviewed_at, p.next_review_at
      FROM words w
      JOIN word_progress p ON p.word_id = w.id
      WHERE ${clauses.join(' AND ')}
      ${orderSql}
    `)
    .all(...params);

  const activeTotal = Number(
    db
      .prepare(`
        SELECT COUNT(*) AS count
        FROM word_progress
        WHERE (mistake_count > 0 OR status = 'fuzzy') AND status != 'mastered'
      `)
      .get()?.count || 0
  );
  const conqueredTotal = Number(
    db
      .prepare(`
        SELECT COUNT(*) AS count
        FROM word_progress
        WHERE mistake_count > 0 AND status = 'mastered'
      `)
      .get()?.count || 0
  );
  const totalMistakeHits = Number(
    db
      .prepare('SELECT COALESCE(SUM(mistake_count), 0) AS total FROM word_progress')
      .get()?.total || 0
  );

  return res.json({
    ok: true,
    data: {
      scope,
      sort,
      topic: hasTopic ? topic : '全部',
      totalCount: rows.length,
      counts: {
        activeTotal,
        conqueredTotal,
        totalMistakeHits,
      },
      items: rows.map((row) => mapMistakeWordDto(row, nowStr)),
      summary: getStatsSummary(),
    },
  });
});

// 获取单题 AI 易混词对比教练分析（支持 builtin 免 Key 与 custom_llm 兼容接口）
router.post('/:id/coach', async (req, res, next) => {
  try {
    const wordId = Number(req.params.id);
    if (!Number.isInteger(wordId) || wordId <= 0) {
      return res.status(400).json({
        ok: false,
        error: { code: 'INVALID_WORD_ID', message: '单词 ID 格式不正确' },
      });
    }

    const row = db
      .prepare(`
        SELECT
          w.*,
          p.status, p.familiarity, p.review_count, p.mistake_count,
          p.interval_days, p.ease_factor, p.last_reviewed_at, p.next_review_at
        FROM words w
        JOIN word_progress p ON p.word_id = w.id
        WHERE w.id = ?
      `)
      .get(wordId);

    if (!row) {
      return res.status(404).json({
        ok: false,
        error: { code: 'WORD_NOT_FOUND', message: '未找到对应的错词记录' },
      });
    }

    const settings = db.prepare('SELECT * FROM app_settings WHERE id = 1').get();
    const engine =
      req.body?.engine === 'custom_llm'
        ? 'custom_llm'
        : req.body?.engine === 'builtin'
          ? 'builtin'
          : settings?.ai_mode || 'builtin';

    let coach;
    try {
      coach =
        engine === 'custom_llm'
          ? await buildCustomLlmCoach(row, settings)
          : buildBuiltinCoach(row);
    } catch (coachErr) {
      if (coachErr.status) {
        return res.status(coachErr.status).json({
          ok: false,
          error: {
            code: coachErr.code || 'COACH_FAILED',
            message: coachErr.message,
          },
        });
      }
      throw coachErr;
    }

    return res.json({
      ok: true,
      data: coach,
    });
  } catch (err) {
    return next(err);
  }
});

// 错词专项重练提交：支持单题“辨析过关”或批量错词填空重练，同步更新 SM-2 曲线并写入 study_sessions (mistake_retry)
router.post('/retry', (req, res) => {
  const body = req.body || {};
  const rawResults = Array.isArray(body.results) ? body.results : [];

  if (rawResults.length === 0 || rawResults.length > 20) {
    return res.status(400).json({
      ok: false,
      error: {
        code: 'INVALID_RETRY_PAYLOAD',
        message: '重练提交需包含 1 到 20 条单词结果',
      },
    });
  }

  const now = new Date();
  const nowStr = formatLocalDateTime(now);

  const selectWordStmt = db.prepare(`
    SELECT
      w.*,
      p.status, p.familiarity, p.review_count, p.mistake_count,
      p.interval_days, p.ease_factor, p.last_reviewed_at, p.next_review_at
    FROM words w
    JOIN word_progress p ON p.word_id = w.id
    WHERE w.id = ?
  `);

  const updateProgressStmt = db.prepare(`
    UPDATE word_progress
    SET status = @status,
        familiarity = @familiarity,
        review_count = @review_count,
        mistake_count = @mistake_count,
        interval_days = @interval_days,
        ease_factor = @ease_factor,
        last_reviewed_at = @last_reviewed_at,
        next_review_at = @next_review_at
    WHERE word_id = @word_id
  `);

  const insertSessionStmt = db.prepare(`
    INSERT INTO study_sessions (
      session_type, word_ids_json, topic, passage_en, passage_zh, score, total, ai_source, created_at
    ) VALUES (
      @session_type, @word_ids_json, @topic, @passage_en, @passage_zh, @score, @total, @ai_source, @created_at
    )
  `);

  const processed = [];
  let passedCount = 0;
  let sessionId = null;

  db.exec('BEGIN');
  try {
    const seen = new Set();
    for (const item of rawResults) {
      const wordId = Number(item?.wordId);
      if (!Number.isInteger(wordId) || wordId <= 0 || seen.has(wordId)) {
        continue;
      }
      seen.add(wordId);

      const row = selectWordStmt.get(wordId);
      if (!row) {
        db.exec('ROLLBACK');
        return res.status(400).json({
          ok: false,
          error: { code: 'WORD_NOT_FOUND', message: `单词 ID ${wordId} 不存在` },
        });
      }

      const passed = Boolean(item?.passed);
      if (passed) passedCount += 1;

      // 若答对且标记 promoteMastered=true（例如辨析微测验全对后确认攻克），将熟练度至少推进至 80（mastered）
      const computed = computeSm2Review(row, passed ? 'know' : 'forget', now);
      let nextStatus = computed.status;
      let nextFamiliarity = computed.familiarity;
      if (passed && item?.promoteMastered === true && nextFamiliarity < 80) {
        nextFamiliarity = 82;
        nextStatus = 'mastered';
      }

      updateProgressStmt.run({
        word_id: wordId,
        status: nextStatus,
        familiarity: nextFamiliarity,
        review_count: computed.review_count,
        mistake_count: computed.mistake_count,
        interval_days: computed.interval_days,
        ease_factor: computed.ease_factor,
        last_reviewed_at: computed.last_reviewed_at,
        next_review_at: computed.next_review_at,
      });

      processed.push({
        wordId,
        word: row.word,
        passed,
        prevStatus: row.status,
        nextStatus,
        familiarity: nextFamiliarity,
        mistakeCount: computed.mistake_count,
        nextReviewLabel: computed.meta.nextIntervalLabel,
      });
    }

    if (processed.length === 0) {
      db.exec('ROLLBACK');
      return res.status(400).json({
        ok: false,
        error: { code: 'EMPTY_RETRY_ITEMS', message: '未检测到有效的错词重练项' },
      });
    }

    const insertRes = insertSessionStmt.run({
      session_type: 'mistake_retry',
      word_ids_json: JSON.stringify(processed.map((p) => p.wordId)),
      topic: String(body.topic || '错词易混辨析重练').trim().slice(0, 40),
      passage_en: null,
      passage_zh: null,
      score: passedCount,
      total: processed.length,
      ai_source: 'builtin',
      created_at: nowStr,
    });
    sessionId = Number(insertRes.lastInsertRowid);

    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }

  return res.json({
    ok: true,
    data: {
      sessionId,
      score: passedCount,
      total: processed.length,
      items: processed,
      summary: getStatsSummary(),
    },
  });
});

export default router;
