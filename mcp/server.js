#!/usr/bin/env node
/**
 * 词境 CET-6 · 本地 MCP Server（v0.5，加分项 B1）
 * 与 Web 端共享同一份本地 SQLite 数据库（data/cijing.db，WAL 模式并发安全）。
 * 权限边界：仅暴露 5 个受控六级学习业务工具与 2 个只读资源，绝不开放任意 SQL 执行，绝不暴露明文 API Key。
 */
import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import {
  CallToolRequestSchema,
  ListResourcesRequestSchema,
  ListToolsRequestSchema,
  ReadResourceRequestSchema,
} from '@modelcontextprotocol/sdk/types.js';
import { db, getDbFilePath, initDatabase } from '../server/db.js';
import {
  VALID_RATINGS,
  computeSm2Review,
  formatLocalDate,
  formatLocalDateTime,
} from '../server/sm2.js';
import { buildBuiltinPassage } from '../server/passageEngine.js';

initDatabase();

function getSafeLearningStats() {
  const now = new Date();
  const nowStr = formatLocalDateTime(now);
  const todayStr = formatLocalDate(now);

  const statusRows = db
    .prepare('SELECT status, COUNT(*) AS count FROM word_progress GROUP BY status')
    .all();
  const counts = { new: 0, learning: 0, fuzzy: 0, mastered: 0 };
  for (const row of statusRows) {
    if (row.status in counts) counts[row.status] = Number(row.count);
  }

  const totalWords = counts.new + counts.learning + counts.fuzzy + counts.mastered;
  const studiedWords = counts.learning + counts.fuzzy + counts.mastered;

  const reviewedToday = Number(
    db
      .prepare(`
        SELECT COUNT(*) AS count
        FROM word_progress
        WHERE last_reviewed_at IS NOT NULL AND substr(last_reviewed_at, 1, 10) = ?
      `)
      .get(todayStr)?.count || 0
  );
  const dueCount = Number(
    db
      .prepare(`
        SELECT COUNT(*) AS count
        FROM word_progress
        WHERE status != 'new' AND next_review_at IS NOT NULL AND next_review_at <= ?
      `)
      .get(nowStr)?.count || 0
  );
  const activeMistakeCount = Number(
    db
      .prepare(`
        SELECT COUNT(*) AS count
        FROM word_progress
        WHERE (mistake_count > 0 OR status = 'fuzzy') AND status != 'mastered'
      `)
      .get()?.count || 0
  );
  const avgFamRow = db
    .prepare("SELECT AVG(familiarity) AS avg_fam FROM word_progress WHERE status != 'new'")
    .get();
  const avgFamiliarity = studiedWords > 0 ? Math.round(Number(avgFamRow?.avg_fam || 0)) : 0;

  const mcpSessionsCount = Number(
    db.prepare("SELECT COUNT(*) AS count FROM study_sessions WHERE ai_source = 'mcp'").get()
      ?.count || 0
  );
  const totalSessions = Number(
    db.prepare('SELECT COUNT(*) AS count FROM study_sessions').get()?.count || 0
  );

  // 注意：绝不读取或暴露 llm_api_key 明文
  const settings = db
    .prepare('SELECT learner_name, daily_goal, accent, ai_mode FROM app_settings WHERE id = 1')
    .get();

  const topicRows = db
    .prepare(`
      SELECT
        w.topic,
        COUNT(*) AS total,
        SUM(CASE WHEN p.status = 'mastered' THEN 1 ELSE 0 END) AS mastered,
        SUM(CASE WHEN p.status != 'new' THEN 1 ELSE 0 END) AS studied,
        SUM(CASE WHEN (p.mistake_count > 0 OR p.status = 'fuzzy') AND p.status != 'mastered' THEN 1 ELSE 0 END) AS active_mistakes
      FROM words w
      JOIN word_progress p ON p.word_id = w.id
      GROUP BY w.topic
      ORDER BY MIN(w.id) ASC
    `)
    .all();

  return {
    learnerName: settings?.learner_name || '六级备考同学',
    dailyGoal: Number(settings?.daily_goal || 10),
    accent: settings?.accent || 'us',
    aiMode: settings?.ai_mode || 'builtin',
    dbFile: getDbFilePath().split(/[\\/]/).slice(-2).join('/'),
    totalWords,
    studiedWords,
    ...counts,
    reviewedToday,
    dueCount,
    activeMistakeCount,
    avgFamiliarity,
    totalSessions,
    mcpSessionsCount,
    topicBreakdown: topicRows.map((r) => ({
      topic: r.topic,
      total: Number(r.total || 0),
      studied: Number(r.studied || 0),
      mastered: Number(r.mastered || 0),
      activeMistakes: Number(r.active_mistakes || 0),
    })),
  };
}

function handleGetDueWords(args = {}) {
  const now = new Date();
  const nowStr = formatLocalDateTime(now);
  const rawLimit = args.limit !== undefined ? Number(args.limit) : 5;
  const limit = Number.isFinite(rawLimit) ? Math.max(1, Math.min(20, Math.round(rawLimit))) : 5;

  const rawMode = String(args.mode || 'mixed').trim();
  const mode = ['mixed', 'due', 'new', 'ahead'].includes(rawMode) ? rawMode : 'mixed';
  const topic = String(args.topic || '').trim();
  const hasTopic = Boolean(topic && topic !== '全部');

  const topicSql = hasTopic ? 'AND w.topic = ?' : '';
  const topicParams = hasTopic ? [topic] : [];

  const dueRows =
    mode === 'mixed' || mode === 'due'
      ? db
          .prepare(`
            SELECT w.*, p.status, p.familiarity, p.review_count, p.mistake_count,
                   p.interval_days, p.ease_factor, p.last_reviewed_at, p.next_review_at
            FROM words w
            JOIN word_progress p ON p.word_id = w.id
            WHERE p.status != 'new' AND p.next_review_at IS NOT NULL AND p.next_review_at <= ?
            ${topicSql}
            ORDER BY p.next_review_at ASC, p.familiarity ASC, w.id ASC
            LIMIT ?
          `)
          .all(nowStr, ...topicParams, limit)
      : [];

  const remainingForNew = mode === 'new' ? limit : Math.max(0, limit - dueRows.length);
  const newRows =
    (mode === 'mixed' || mode === 'new') && remainingForNew > 0
      ? db
          .prepare(`
            SELECT w.*, p.status, p.familiarity, p.review_count, p.mistake_count,
                   p.interval_days, p.ease_factor, p.last_reviewed_at, p.next_review_at
            FROM words w
            JOIN word_progress p ON p.word_id = w.id
            WHERE p.status = 'new'
            ${topicSql}
            ORDER BY w.id ASC
            LIMIT ?
          `)
          .all(...topicParams, remainingForNew)
      : [];

  const aheadRows =
    mode === 'ahead'
      ? db
          .prepare(`
            SELECT w.*, p.status, p.familiarity, p.review_count, p.mistake_count,
                   p.interval_days, p.ease_factor, p.last_reviewed_at, p.next_review_at
            FROM words w
            JOIN word_progress p ON p.word_id = w.id
            WHERE p.status != 'new'
            ${topicSql}
            ORDER BY p.familiarity ASC, p.next_review_at ASC, w.id ASC
            LIMIT ?
          `)
          .all(...topicParams, limit)
      : [];

  const combined =
    mode === 'ahead'
      ? aheadRows.map((r) => ({ ...r, _reason: 'ahead' }))
      : [
          ...dueRows.map((r) => ({ ...r, _reason: 'due' })),
          ...newRows.map((r) => ({ ...r, _reason: 'new' })),
        ];

  return {
    mode,
    topic: hasTopic ? topic : '全部',
    count: combined.length,
    words: combined.map((row) => ({
      id: row.id,
      word: row.word,
      phoneticUs: row.phonetic_us,
      pos: row.pos,
      meaningZh: row.meaning_zh,
      topic: row.topic,
      rootBreakdown: row.root_breakdown,
      mnemonic: row.mnemonic,
      exampleEn: row.example_en,
      exampleZh: row.example_zh,
      queueReason: row._reason,
      status: row.status,
      familiarity: Number(row.familiarity || 0),
      mistakeCount: Number(row.mistake_count || 0),
      nextReviewAt: row.next_review_at || null,
    })),
    summary: getSafeLearningStats(),
  };
}

function handleRecordWordReview(args = {}) {
  const rating = String(args.rating || '').trim();
  if (!VALID_RATINGS.includes(rating)) {
    throw new Error('rating 参数不合法，仅支持 know（认识）、fuzzy（模糊）或 forget（忘记）');
  }

  let row = null;
  if (args.wordId !== undefined && Number.isInteger(Number(args.wordId)) && Number(args.wordId) > 0) {
    row = db
      .prepare(`
        SELECT w.*, p.status, p.familiarity, p.review_count, p.mistake_count,
               p.interval_days, p.ease_factor, p.last_reviewed_at, p.next_review_at
        FROM words w
        JOIN word_progress p ON p.word_id = w.id
        WHERE w.id = ?
      `)
      .get(Number(args.wordId));
  } else if (typeof args.word === 'string' && args.word.trim()) {
    row = db
      .prepare(`
        SELECT w.*, p.status, p.familiarity, p.review_count, p.mistake_count,
               p.interval_days, p.ease_factor, p.last_reviewed_at, p.next_review_at
        FROM words w
        JOIN word_progress p ON p.word_id = w.id
        WHERE LOWER(w.word) = LOWER(?)
      `)
      .get(args.word.trim());
  } else {
    throw new Error('请提供要打卡的 word（英文单词）或 wordId（正整数）');
  }

  if (!row) {
    throw new Error('未在词境 CET-6 词库中找到该单词');
  }

  const now = new Date();
  const computed = computeSm2Review(row, rating, now);

  db.exec('BEGIN');
  try {
    db.prepare(`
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
    `).run({
      word_id: row.id,
      status: computed.status,
      familiarity: computed.familiarity,
      review_count: computed.review_count,
      mistake_count: computed.mistake_count,
      interval_days: computed.interval_days,
      ease_factor: computed.ease_factor,
      last_reviewed_at: computed.last_reviewed_at,
      next_review_at: computed.next_review_at,
    });
    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }

  return {
    wordId: row.id,
    word: row.word,
    meaningZh: row.meaning_zh,
    rating,
    prevStatus: row.status,
    nextStatus: computed.status,
    familiarity: computed.familiarity,
    mistakeCount: computed.mistake_count,
    nextReviewAt: computed.next_review_at,
    nextIntervalLabel: computed.meta.nextIntervalLabel,
    summary: getSafeLearningStats(),
  };
}

function handleGetMistakeWords(args = {}) {
  const scope = args.scope === 'all' ? 'all' : 'active';
  const rawLimit = args.limit !== undefined ? Number(args.limit) : 10;
  const limit = Number.isFinite(rawLimit) ? Math.max(1, Math.min(20, Math.round(rawLimit))) : 10;
  const topic = String(args.topic || '').trim();
  const hasTopic = Boolean(topic && topic !== '全部');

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

  const rows = db
    .prepare(`
      SELECT w.*, p.status, p.familiarity, p.review_count, p.mistake_count, p.next_review_at
      FROM words w
      JOIN word_progress p ON p.word_id = w.id
      WHERE ${clauses.join(' AND ')}
      ORDER BY p.mistake_count DESC, p.familiarity ASC, w.id ASC
      LIMIT ?
    `)
    .all(...params, limit);

  return {
    scope,
    topic: hasTopic ? topic : '全部',
    count: rows.length,
    items: rows.map((r) => {
      let confusable = [];
      try {
        confusable = JSON.parse(r.confusable_json || '[]');
      } catch {
        confusable = [];
      }
      return {
        id: r.id,
        word: r.word,
        pos: r.pos,
        meaningZh: r.meaning_zh,
        topic: r.topic,
        rootBreakdown: r.root_breakdown,
        blankSentence: r.blank_sentence,
        status: r.status,
        familiarity: Number(r.familiarity || 0),
        mistakeCount: Number(r.mistake_count || 0),
        confusable,
      };
    }),
  };
}

function handleGenerateCet6Passage(args = {}) {
  const theme = String(args.theme || 'auto').trim();
  const allRows = db
    .prepare(`
      SELECT w.*, p.status, p.familiarity, p.mistake_count
      FROM words w
      JOIN word_progress p ON p.word_id = w.id
      ORDER BY w.id ASC
    `)
    .all();

  const byId = new Map(allRows.map((w) => [w.id, w]));
  const byWord = new Map(allRows.map((w) => [w.word.toLowerCase(), w]));

  let selected = [];
  if (Array.isArray(args.words) && args.words.length > 0) {
    const seen = new Set();
    for (const token of args.words) {
      let match = null;
      if (typeof token === 'number' || /^\d+$/.test(String(token))) {
        match = byId.get(Number(token));
      } else if (typeof token === 'string') {
        match = byWord.get(token.trim().toLowerCase());
      }
      if (!match) {
        throw new Error(`单词「${token}」不在词境 CET-6 词库中`);
      }
      if (!seen.has(match.id)) {
        seen.add(match.id);
        selected.push(match);
      }
    }
    if (selected.length < 3 || selected.length > 8) {
      throw new Error('生成六级串词微短文需指定 3 到 8 个不重复的词库单词');
    }
  } else {
    // 若智能体未显式传词，自动优先挑取待攻克错词与近期已学/核心词共 5 个
    const prioritized = [...allRows].sort((a, b) => {
      const aPri = a.mistake_count > 0 || a.status === 'fuzzy' ? 0 : a.status !== 'new' ? 1 : 2;
      const bPri = b.mistake_count > 0 || b.status === 'fuzzy' ? 0 : b.status !== 'new' ? 1 : 2;
      if (aPri !== bPri) return aPri - bPri;
      return a.familiarity - b.familiarity || a.id - b.id;
    });
    selected = prioritized.slice(0, 5);
  }

  const generated = buildBuiltinPassage(selected, theme);
  const nowStr = formatLocalDateTime(new Date());

  const insertRes = db
    .prepare(`
      INSERT INTO study_sessions (
        session_type, word_ids_json, topic, passage_en, passage_zh, score, total, ai_source, created_at
      ) VALUES (
        @session_type, @word_ids_json, @topic, @passage_en, @passage_zh, @score, @total, @ai_source, @created_at
      )
    `)
    .run({
      session_type: 'passage',
      word_ids_json: JSON.stringify(selected.map((w) => w.id)),
      topic: generated.topic,
      passage_en: generated.passageEn,
      passage_zh: generated.passageZh,
      score: selected.length,
      total: selected.length,
      ai_source: 'mcp',
      created_at: nowStr,
    });

  return {
    sessionId: Number(insertRes.lastInsertRowid),
    aiSource: 'mcp',
    topic: generated.topic,
    words: selected.map((w) => ({
      id: w.id,
      word: w.word,
      pos: w.pos,
      meaningZh: w.meaning_zh,
    })),
    passageEn: generated.passageEn,
    passageZh: generated.passageZh,
    createdAt: nowStr,
    tip: '已持久化至本地 SQLite（ai_source = mcp），刷新 Web 端「脱图实战 → 实战与短文记录」或「看板与设置」即可实时看到本篇微短文。',
  };
}

const TOOL_DEFINITIONS = [
  {
    name: 'get_due_words',
    description:
      '查询「词境 CET-6」今日待复习与新词首学队列（共享本地 SQLite 数据库），支持按模式与六级话题筛选。',
    inputSchema: {
      type: 'object',
      properties: {
        limit: {
          type: 'integer',
          minimum: 1,
          maximum: 20,
          default: 5,
          description: '返回的单词数量（1-20，默认 5）',
        },
        mode: {
          type: 'string',
          enum: ['mixed', 'due', 'new', 'ahead'],
          default: 'mixed',
          description: '队列模式：mixed（到期优先+新词补齐）、due（仅到期）、new（仅新词）、ahead（提前巩固）',
        },
        topic: {
          type: 'string',
          description: '可选六级话题过滤（心理与生活 / 校园与规划 / 科技与创新 / 学术与社会 / 环境与生态 / 经济与管理）',
        },
      },
    },
  },
  {
    name: 'record_word_review',
    description:
      '记录一次智能体抽考或背词打卡评分，按 SM-2 遗忘曲线算法实时写入本地 SQLite（Web 端立即同步更新）。',
    inputSchema: {
      type: 'object',
      required: ['rating'],
      properties: {
        word: {
          type: 'string',
          description: '英文单词（与 wordId 二选一，例如 alleviate）',
        },
        wordId: {
          type: 'integer',
          minimum: 1,
          description: '词库词条 ID（与 word 二选一）',
        },
        rating: {
          type: 'string',
          enum: ['know', 'fuzzy', 'forget'],
          description: '掌握评分：know（认识）、fuzzy（模糊）、forget（忘记并记入错词本）',
        },
      },
    },
  },
  {
    name: 'get_mistake_words',
    description:
      '读取当前待攻克错词与模糊词列表（附带六级高频易混词对照信息与填空题干），适合智能体发起易混词抽考。',
    inputSchema: {
      type: 'object',
      properties: {
        scope: {
          type: 'string',
          enum: ['active', 'all'],
          default: 'active',
          description: 'active（待攻克错词，默认）或 all（含已攻克历史错词）',
        },
        limit: {
          type: 'integer',
          minimum: 1,
          maximum: 20,
          default: 10,
          description: '返回错词数量上限（1-20，默认 10）',
        },
        topic: {
          type: 'string',
          description: '可选六级话题过滤',
        },
      },
    },
  },
  {
    name: 'generate_cet6_passage',
    description:
      '将 3-8 个六级核心词（不传时自动选取错词与重点词）编织为两段式六级阅读微短文与中文译文，并持久化落库（标记 ai_source=mcp）。',
    inputSchema: {
      type: 'object',
      properties: {
        words: {
          type: 'array',
          minItems: 3,
          maxItems: 8,
          items: { type: 'string' },
          description: '可选：指定 3-8 个词库中的英文单词（如 ["alleviate","resilient","empirical"]）',
        },
        theme: {
          type: 'string',
          enum: ['auto', '校园与学术成长', '科技与理性创新', '生态与可持续发展', '经济与社会治理'],
          default: 'auto',
          description: '短文主题（默认 auto 自动匹配）',
        },
      },
    },
  },
  {
    name: 'get_learning_stats',
    description:
      '读取「词境 CET-6」当前学习统计总览、六大六级话题掌握分布与 MCP 调用记录数（不含任何密钥信息）。',
    inputSchema: {
      type: 'object',
      properties: {},
    },
  },
];

const server = new Server(
  {
    name: 'cijing-cet6-mcp',
    version: '2.0.0',
  },
  {
    capabilities: {
      tools: {},
      resources: {},
    },
  }
);

server.setRequestHandler(ListToolsRequestSchema, async () => ({
  tools: TOOL_DEFINITIONS,
}));

server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const { name, arguments: args = {} } = request.params;
  try {
    let result;
    if (name === 'get_due_words') {
      result = handleGetDueWords(args);
    } else if (name === 'record_word_review') {
      result = handleRecordWordReview(args);
    } else if (name === 'get_mistake_words') {
      result = handleGetMistakeWords(args);
    } else if (name === 'generate_cet6_passage') {
      result = handleGenerateCet6Passage(args);
    } else if (name === 'get_learning_stats') {
      result = getSafeLearningStats();
    } else {
      return {
        isError: true,
        content: [{ type: 'text', text: `未知的 MCP 工具名称：${name}` }],
      };
    }

    return {
      content: [
        {
          type: 'text',
          text: JSON.stringify(result, null, 2),
        },
      ],
    };
  } catch (err) {
    return {
      isError: true,
      content: [
        {
          type: 'text',
          text: err instanceof Error ? err.message : String(err),
        },
      ],
    };
  }
});

server.setRequestHandler(ListResourcesRequestSchema, async () => ({
  resources: [
    {
      uri: 'cijing://stats/summary',
      name: '词境 CET-6 学习统计总览',
      description: '实时读取本地 SQLite 中的六级词库掌握分布与今日打卡统计',
      mimeType: 'application/json',
    },
    {
      uri: 'cijing://words/catalog',
      name: '词境 CET-6 完整六级大纲词库索引',
      description: '完整六级大纲词库（含 60 词高频精讲核心包与完整六级大纲词条）及其当前掌握状态与熟练度',
      mimeType: 'application/json',
    },
  ],
}));

server.setRequestHandler(ReadResourceRequestSchema, async (request) => {
  const { uri } = request.params;
  if (uri === 'cijing://stats/summary') {
    return {
      contents: [
        {
          uri,
          mimeType: 'application/json',
          text: JSON.stringify(getSafeLearningStats(), null, 2),
        },
      ],
    };
  }

  if (uri === 'cijing://words/catalog') {
    const rows = db
      .prepare(`
        SELECT w.id, w.word, w.pos, w.meaning_zh, w.topic, p.status, p.familiarity, p.mistake_count
        FROM words w
        JOIN word_progress p ON p.word_id = w.id
        ORDER BY w.id ASC
      `)
      .all();
    return {
      contents: [
        {
          uri,
          mimeType: 'application/json',
          text: JSON.stringify(
            rows.map((r) => ({
              id: r.id,
              word: r.word,
              pos: r.pos,
              meaningZh: r.meaning_zh,
              topic: r.topic,
              status: r.status,
              familiarity: Number(r.familiarity || 0),
              mistakeCount: Number(r.mistake_count || 0),
            })),
            null,
            2
          ),
        },
      ],
    };
  }

  throw new Error(`不支持的资源 URI：${uri}`);
});

async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
}

main().catch((err) => {
  console.error('[cijing-cet6-mcp fatal]', err);
  process.exit(1);
});
