/**
 * 词境 CET-6 · 浏览器独立运行引擎（在线体验版 / 离线单文件体验版专用）
 *
 * 设计亮点：
 * 1. 首屏仅同步打包 60 词高频精讲核心包（~80 KB gzip 秒开），2,887 词完整六级大纲异步分包后台水合；
 * 2. 采用稀疏 progressById 存储，2,900+ 词库下 localStorage 依然极小极快，各设备访问互不串库；
 * 3. 在本地运行 npm run dev / npm start 时仍自动连接真实 Express + SQLite + MCP 后端。
 */
import { CORE_SEED_WORDS, CORE_WORD_COUNT, FULL_SYLLABUS_COUNT } from '../server/coreSeedWords.js';
import { hydrateSyllabusRows } from '../server/syllabusHydrator.js';
import { EXTENDED_DICT_WORDS } from '../server/vocab/extendedDict.js';
import {
  VALID_RATINGS,
  computeSm2Review,
  formatLocalDate,
  formatLocalDateTime,
  previewSm2Options,
} from '../server/sm2.js';
import { PASSAGE_THEMES, generateMicroPassage } from '../server/passageEngine.js';

const STORAGE_KEY = 'cijing_cet6_browser_store_v1';
const ALLOWED_TOPICS = [
  '心理与生活',
  '校园与规划',
  '科技与创新',
  '学术与社会',
  '环境与生态',
  '经济与管理',
];

const CORE_WORDS = CORE_SEED_WORDS.map((item, idx) => ({
  id: idx + 1,
  ...item,
  is_core: 1,
  is_custom: 0,
  confusable: Array.isArray(item.confusable) ? item.confusable : [],
  confusable_json: JSON.stringify(item.confusable || []),
}));

let WORDS = [...CORE_WORDS];
let WORD_BY_ID = new Map(WORDS.map((w) => [w.id, w]));
let syllabusLoaded = false;
let syllabusLoadPromise = null;
const CUSTOM_ID_BASE = 100001;

export function ensureSyllabusLoaded() {
  if (syllabusLoaded) return Promise.resolve();
  if (!syllabusLoadPromise) {
    syllabusLoadPromise = import('../server/vocab/cet6SyllabusData.js')
      .then((mod) => {
        const hydrated = hydrateSyllabusRows(
          mod.CET6_SYLLABUS_ROWS,
          mod.SYLLABUS_TOPICS,
          CORE_SEED_WORDS
        ).map((item, idx) => ({
          id: CORE_WORDS.length + idx + 1,
          ...item,
          is_core: 0,
          is_custom: 0,
          confusable: Array.isArray(item.confusable) ? item.confusable : [],
          confusable_json: JSON.stringify(item.confusable || []),
        }));
        WORDS = [...CORE_WORDS, ...hydrated];
        WORD_BY_ID = new Map(WORDS.map((w) => [w.id, w]));
        syllabusLoaded = true;
        if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function') {
          window.dispatchEvent(new CustomEvent('cijing:syllabus-ready'));
        }
      })
      .catch(() => {
        syllabusLoadPromise = null;
      });
  }
  return syllabusLoadPromise;
}

// 首屏渲染后自动在浏览器空闲时静默预载完整 2,887 词大纲分包，绝不阻塞首屏打开速度
if (typeof window !== 'undefined') {
  const scheduleBgLoad = () => {
    ensureSyllabusLoaded();
  };
  if (typeof window.requestIdleCallback === 'function') {
    window.requestIdleCallback(scheduleBgLoad, { timeout: 1200 });
  } else {
    setTimeout(scheduleBgLoad, 150);
  }
}

function getWordList(store) {
  const custom = Array.isArray(store.customWords) ? store.customWords : [];
  return [...WORDS, ...custom];
}

function getActiveBookWordList(store, bookOverride = null) {
  const book = bookOverride || (store.settings?.word_book === 'core' ? 'core' : 'full');
  const custom = Array.isArray(store.customWords) ? store.customWords : [];
  if (book === 'core') {
    return [...CORE_WORDS, ...custom];
  }
  return [...WORDS, ...custom];
}

function findWordById(store, id) {
  const numId = Number(id);
  if (WORD_BY_ID.has(numId)) return WORD_BY_ID.get(numId);
  const custom = Array.isArray(store.customWords) ? store.customWords : [];
  return custom.find((w) => Number(w.id) === numId) || null;
}

function mapExtendedPreviewDto(item) {
  return {
    word: item.word,
    phoneticUs: item.phonetic_us,
    phoneticUk: item.phonetic_uk,
    pos: item.pos,
    meaningZh: item.meaning_zh,
    cefrTag: item.cefr_tag || '超纲高频',
    rootBreakdown: item.root_breakdown,
    mnemonic: item.mnemonic,
    exampleEn: item.example_en,
    exampleZh: item.example_zh,
    topic: item.topic || '学术与社会',
    confusable: item.confusable || [],
    source: 'extended_dict',
  };
}

function buildBlankSentenceFromExample(exampleEn, targetWord) {
  const escaped = targetWord.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const regex = new RegExp(`\\b${escaped}(?:s|es|ed|d|ing)?\\b`, 'i');
  if (regex.test(exampleEn)) {
    return exampleEn.replace(regex, '____');
  }
  return `In advanced academic reading, mastering the concept of ____ helps clarify the author's core argument.`;
}

let memoryFallbackStore = null;

function isSparsePrunableProgress(p) {
  if (!p) return true;
  return (
    (p.status === 'new' || !p.status) &&
    Number(p.familiarity || 0) === 0 &&
    Number(p.review_count || 0) === 0 &&
    Number(p.mistake_count || 0) === 0 &&
    !p.last_reviewed_at &&
    !p.next_review_at &&
    !p.pinned_at
  );
}

function createDefaultStore() {
  const nowStr = formatLocalDateTime(new Date());
  return {
    schemaVersion: 2,
    progressById: {},
    customWords: [],
    nextCustomWordId: CUSTOM_ID_BASE,
    sessions: [],
    nextSessionId: 1,
    settings: {
      learner_name: '六级备考同学',
      daily_goal: 10,
      accent: 'us',
      word_book: 'full',
      ai_mode: 'builtin',
      llm_base_url: '',
      llm_model: '',
      llm_api_key: '',
      updated_at: nowStr,
    },
  };
}

function loadStore() {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        const base = createDefaultStore();
        const rawProgress = parsed.progressById || {};
        const sparseProgress = {};
        for (const [k, v] of Object.entries(rawProgress)) {
          if (!isSparsePrunableProgress(v)) {
            sparseProgress[k] = v;
          }
        }

        // 平滑迁移旧版 v1.x 中 id < 100001 的自选词，避免与新增 2,887 个大纲词 ID 冲突
        let nextCustomId = Math.max(CUSTOM_ID_BASE, Number(parsed.nextCustomWordId || CUSTOM_ID_BASE));
        const customWords = [];
        const idRemap = new Map();
        for (const cw of Array.isArray(parsed.customWords) ? parsed.customWords : []) {
          const oldId = Number(cw.id);
          if (oldId < CUSTOM_ID_BASE) {
            const newId = nextCustomId++;
            idRemap.set(oldId, newId);
            customWords.push({ ...cw, id: newId, is_core: 0, is_custom: 1 });
            if (sparseProgress[oldId]) {
              sparseProgress[newId] = sparseProgress[oldId];
              delete sparseProgress[oldId];
            }
          } else {
            customWords.push({ ...cw, is_core: 0, is_custom: 1 });
          }
        }

        const sessions = (Array.isArray(parsed.sessions) ? parsed.sessions : []).map((s) => {
          if (idRemap.size === 0 || !s.word_ids_json) return s;
          try {
            const ids = JSON.parse(s.word_ids_json);
            if (Array.isArray(ids)) {
              const remapped = ids.map((id) => idRemap.get(Number(id)) || Number(id));
              return { ...s, word_ids_json: JSON.stringify(remapped) };
            }
          } catch {
            // ignore
          }
          return s;
        });

        return {
          ...base,
          ...parsed,
          schemaVersion: 2,
          progressById: sparseProgress,
          customWords,
          nextCustomWordId: nextCustomId,
          settings: { ...base.settings, ...(parsed.settings || {}) },
          sessions,
          nextSessionId: Number(parsed.nextSessionId || 1),
        };
      }
    }
  } catch {
    // 隐私模式或 Node 单测回退到内存态
  }
  if (!memoryFallbackStore) {
    memoryFallbackStore = createDefaultStore();
  }
  return memoryFallbackStore;
}

function saveStore(store) {
  // 写入前剔除纯空初始态记录，保持 localStorage 轻量极速
  const compactProgress = {};
  for (const [k, v] of Object.entries(store.progressById || {})) {
    if (!isSparsePrunableProgress(v)) {
      compactProgress[k] = v;
    }
  }
  store.progressById = compactProgress;
  memoryFallbackStore = store;
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
    }
  } catch {
    // 忽略配额或隐私模式异常
  }
}

export function resetBrowserDemoStore() {
  const fresh = createDefaultStore();
  saveStore(fresh);
  return getStatsSummary(fresh);
}

function getRow(store, wordObj) {
  const p = store.progressById[wordObj.id] || {
    status: 'new',
    familiarity: 0,
    review_count: 0,
    mistake_count: 0,
    interval_days: 0,
    ease_factor: 2.5,
    last_reviewed_at: null,
    next_review_at: null,
    pinned_at: null,
  };
  return { ...wordObj, ...p };
}

function getAllRows(store) {
  return getWordList(store).map((w) => getRow(store, w));
}

function mapWordDto(row, { now = new Date(), queueReason = null } = {}) {
  const nowStr = formatLocalDateTime(now);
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
    sceneKey: row.scene_key,
    sceneCaption: row.scene_caption,
    topic: row.topic,
    isCore: Boolean(row.is_core),
    isCustom: Boolean(row.is_custom),
    confusable: row.confusable || [],
    ...(queueReason ? { queueReason } : {}),
    progress: {
      status,
      familiarity: Number(row.familiarity || 0),
      reviewCount: Number(row.review_count || 0),
      mistakeCount: Number(row.mistake_count || 0),
      intervalDays: Number(row.interval_days || 0),
      easeFactor: Number(row.ease_factor || 2.5),
      lastReviewedAt: row.last_reviewed_at || null,
      nextReviewAt,
      pinnedAt: row.pinned_at || null,
      isPinned: Boolean(row.pinned_at),
      isDue,
    },
    reviewPreview: previewSm2Options(row, now),
  };
}

function getStatsSummary(store) {
  const now = new Date();
  const nowStr = formatLocalDateTime(now);
  const todayStr = formatLocalDate(now);
  const s = store.settings;
  const wordBook = s.word_book === 'core' ? 'core' : 'full';
  const bookWords = getActiveBookWordList(store, wordBook);
  const allWords = getWordList(store);

  const counts = { new: 0, learning: 0, fuzzy: 0, mastered: 0 };
  let mistakeCount = 0;
  let activeMistakeCount = 0;
  let reviewedToday = 0;
  let dueCount = 0;
  let famSum = 0;

  for (const w of bookWords) {
    const p = store.progressById[w.id];
    const st = p?.status || 'new';
    if (st in counts) counts[st] += 1;
    if (p) {
      if (p.mistake_count > 0 || st === 'fuzzy') {
        mistakeCount += 1;
        if (st !== 'mastered') activeMistakeCount += 1;
      }
      if (st !== 'new' && p.next_review_at && p.next_review_at <= nowStr) {
        dueCount += 1;
      }
      if (st !== 'new') {
        famSum += Number(p.familiarity || 0);
      }
    }
  }

  let pinnedPlanCount = 0;
  for (const p of Object.values(store.progressById || {})) {
    if (p?.last_reviewed_at && String(p.last_reviewed_at).slice(0, 10) === todayStr) {
      reviewedToday += 1;
    }
    if (p?.pinned_at) {
      pinnedPlanCount += 1;
    }
  }

  const customWordsCount = Array.isArray(store.customWords) ? store.customWords.length : 0;
  const fullCount = syllabusLoaded ? allWords.length : FULL_SYLLABUS_COUNT + customWordsCount;
  const totalWords = wordBook === 'core' ? CORE_WORD_COUNT + customWordsCount : fullCount;
  const studiedWords = counts.learning + counts.fuzzy + counts.mastered;
  if (!syllabusLoaded && wordBook === 'full') {
    counts.new = Math.max(0, totalWords - studiedWords);
  }
  const avgFamiliarity = studiedWords > 0 ? Math.round(famSum / studiedWords) : 0;
  const dailyGoal = Number(s.daily_goal || 10);

  return {
    totalWords,
    coreWordsCount: CORE_WORD_COUNT,
    fullSyllabusCount: fullCount,
    syllabusLoaded,
    wordBook,
    studiedWords,
    ...counts,
    mistakeCount,
    activeMistakeCount,
    sessionsCount: store.sessions.length,
    reviewedToday,
    dueCount,
    remainingDailyGoal: Math.max(0, dailyGoal - reviewedToday),
    avgFamiliarity,
    customWordsCount,
    pinnedPlanCount,
    learnerName: s.learner_name || '六级备考同学',
    dailyGoal,
    accent: s.accent || 'us',
    aiMode: s.ai_mode || 'builtin',
    hasApiKey: Boolean(s.llm_api_key && s.llm_api_key.trim()),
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

function buildSpellingHint(word, pos) {
  const text = String(word || '');
  if (text.length <= 2) return `${text[0] || '_'} _ (${text.length} 字母 · ${pos})`;
  return `${text[0]} ${'_ '.repeat(text.length - 2).trim()} ${text[text.length - 1]}（共 ${text.length} 个字母 · ${pos}）`;
}

function buildChoiceOptions(targetRow, allWords, seedOffset = 0) {
  const samePos = allWords.filter((w) => w.id !== targetRow.id && w.pos === targetRow.pos);
  const others = allWords.filter((w) => w.id !== targetRow.id && w.pos !== targetRow.pos);
  const distractors = deterministicShuffle(samePos, targetRow.id + seedOffset).slice(0, 3);
  if (distractors.length < 3) {
    distractors.push(
      ...deterministicShuffle(others, targetRow.id + seedOffset + 17).slice(
        0,
        3 - distractors.length
      )
    );
  }
  return deterministicShuffle(
    [
      { word: targetRow.word, pos: targetRow.pos, meaningZh: targetRow.meaning_zh },
      ...distractors.map((d) => ({ word: d.word, pos: d.pos, meaningZh: d.meaning_zh })),
    ],
    targetRow.id * 31 + seedOffset
  );
}

function isSpellingMatch(targetWord, rawUserAnswer, pos = '') {
  const cleanTarget = String(targetWord || '').trim().toLowerCase();
  const cleanInput = String(rawUserAnswer || '').trim().toLowerCase();
  if (!cleanInput) return { isCorrect: false, matchedInflection: false };
  if (cleanInput === cleanTarget) return { isCorrect: true, matchedInflection: false };
  const accepted = new Set([`${cleanTarget}s`, `${cleanTarget}es`]);
  if (cleanTarget.endsWith('y') && cleanTarget.length > 3) {
    accepted.add(`${cleanTarget.slice(0, -1)}ies`);
  }
  if (pos.startsWith('v')) {
    accepted.add(cleanTarget.endsWith('e') ? `${cleanTarget}d` : `${cleanTarget}ed`);
  }
  return { isCorrect: accepted.has(cleanInput), matchedInflection: accepted.has(cleanInput) };
}

function hydrateSession(store, row) {
  let wordIds = [];
  try {
    const parsed = JSON.parse(row.word_ids_json || '[]');
    if (Array.isArray(parsed)) wordIds = parsed.map(Number).filter((n) => n > 0);
  } catch {
    wordIds = [];
  }
  const words = wordIds
    .map((id) => findWordById(store, id))
    .filter(Boolean)
    .map((w) => {
      const r = getRow(store, w);
      return {
        id: r.id,
        word: r.word,
        phoneticUs: r.phonetic_us,
        phoneticUk: r.phonetic_uk,
        pos: r.pos,
        meaningZh: r.meaning_zh,
        topic: r.topic,
        rootBreakdown: r.root_breakdown,
        mnemonic: r.mnemonic,
        status: r.status,
        familiarity: Number(r.familiarity || 0),
        mistakeCount: Number(r.mistake_count || 0),
      };
    });

  return {
    id: row.id,
    sessionType: row.session_type,
    wordIds,
    words,
    topic: row.topic,
    passageEn: row.passage_en || null,
    passageZh: row.passage_zh || null,
    score: Number(row.score || 0),
    total: Number(row.total || 0),
    aiSource: row.ai_source || 'builtin',
    createdAt: row.created_at,
  };
}

function buildBuiltinCoach(row) {
  const confusable = row.confusable || [];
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

export async function handleBrowserApi(rawPath, options = {}) {
  const method = String(options.method || 'GET').toUpperCase();
  const parsedUrl = new URL(rawPath, 'http://local.cijing');
  const pathname = parsedUrl.pathname;
  const searchParams = parsedUrl.searchParams;
  const body = options.body ? JSON.parse(options.body) : {};

  const store = loadStore();
  const now = new Date();
  const nowStr = formatLocalDateTime(now);
  const isOfflineFile =
    typeof window !== 'undefined' && window.location?.protocol === 'file:';

  const hasNonCorePinned = Object.entries(store.progressById || {}).some(
    ([k, v]) => Number(k) > CORE_WORD_COUNT && Number(k) < CUSTOM_ID_BASE && Boolean(v?.pinned_at)
  );
  // 首屏轻量接口（/api/health、/api/stats/summary、/api/words/queue）零等待直接秒返；
  // 词库浏览、全库查词、看板分布、脱图实战与错词本按需等待异步 2,887 词大纲分包水合完成
  const needsFullSyllabus =
    (pathname === '/api/words/queue' && hasNonCorePinned) ||
    pathname === '/api/words' ||
    pathname === '/api/words/lookup' ||
    pathname === '/api/words/plan' ||
    pathname === '/api/stats/dashboard' ||
    pathname.startsWith('/api/practice') ||
    pathname.startsWith('/api/mistakes') ||
    pathname.startsWith('/api/sessions') ||
    /^\/api\/words\/(\d+)\//.test(pathname);
  if (needsFullSyllabus && !syllabusLoaded) {
    await ensureSyllabusLoaded();
  }

  // 1. /api/health
  if (method === 'GET' && pathname === '/api/health') {
    const summary = getStatsSummary(store);
    return {
      service: 'cijing-cet6-browser',
      version: '2.1.0',
      runtimeMode: isOfflineFile ? 'offline_file' : 'browser_demo',
      sqliteReady: false,
      storageLabel: isOfflineFile ? '离线单文件独立存储' : '在线体验版 · 浏览器独立存储',
      dbFile: 'localStorage（各设备独立隔离）',
      totalWords: summary.totalWords,
      coreWordsCount: summary.coreWordsCount,
      fullSyllabusCount: summary.fullSyllabusCount,
      wordBook: summary.wordBook,
      dueCount: summary.dueCount,
      reviewedToday: summary.reviewedToday,
      learnerName: summary.learnerName,
      dailyGoal: summary.dailyGoal,
      accent: summary.accent,
      aiMode: summary.aiMode,
      timestamp: now.toISOString(),
    };
  }

  // 2. /api/stats/summary
  if (method === 'GET' && pathname === '/api/stats/summary') {
    return getStatsSummary(store);
  }

  // 3. /api/stats/dashboard
  if (method === 'GET' && pathname === '/api/stats/dashboard') {
    const summary = getStatsSummary(store);
    const rows = getActiveBookWordList(store, summary.wordBook).map((w) => getRow(store, w));
    const topicOrder = [];
    const topicMap = new Map();
    for (const r of rows) {
      if (!topicMap.has(r.topic)) {
        topicOrder.push(r.topic);
        topicMap.set(r.topic, {
          topic: r.topic,
          total: 0,
          new: 0,
          learning: 0,
          fuzzy: 0,
          mastered: 0,
          studied: 0,
          activeMistakes: 0,
          famSum: 0,
        });
      }
      const b = topicMap.get(r.topic);
      b.total += 1;
      b[r.status] += 1;
      if (r.status !== 'new') {
        b.studied += 1;
        b.famSum += Number(r.familiarity || 0);
      }
      if ((r.mistake_count > 0 || r.status === 'fuzzy') && r.status !== 'mastered') {
        b.activeMistakes += 1;
      }
    }

    const topicBreakdown = topicOrder.map((t) => {
      const b = topicMap.get(t);
      return {
        topic: b.topic,
        total: b.total,
        new: b.new,
        learning: b.learning,
        fuzzy: b.fuzzy,
        mastered: b.mastered,
        studied: b.studied,
        activeMistakes: b.activeMistakes,
        avgFamiliarity: b.studied > 0 ? Math.round(b.famSum / b.studied) : 0,
      };
    });

    const sessionStats = {
      totalQuizzes: 0,
      totalPassages: 0,
      totalMistakeRetries: 0,
      avgQuizAccuracy: 0,
    };
    let quizScoreSum = 0;
    let quizTotalSum = 0;
    for (const s of store.sessions) {
      if (s.session_type === 'quiz') {
        sessionStats.totalQuizzes += 1;
        quizScoreSum += Number(s.score || 0);
        quizTotalSum += Number(s.total || 0);
      } else if (s.session_type === 'passage') {
        sessionStats.totalPassages += 1;
      } else if (s.session_type === 'mistake_retry') {
        sessionStats.totalMistakeRetries += 1;
      }
    }
    sessionStats.avgQuizAccuracy =
      quizTotalSum > 0 ? Math.round((quizScoreSum / quizTotalSum) * 100) : 0;

    const upcomingReviews = rows
      .filter((r) => r.status !== 'new' && r.next_review_at)
      .sort((a, b) => String(a.next_review_at).localeCompare(String(b.next_review_at)))
      .slice(0, 6)
      .map((r) => ({
        id: r.id,
        word: r.word,
        pos: r.pos,
        meaningZh: r.meaning_zh,
        topic: r.topic,
        status: r.status,
        familiarity: Number(r.familiarity || 0),
        mistakeCount: Number(r.mistake_count || 0),
        nextReviewAt: r.next_review_at,
        isDue: r.next_review_at <= nowStr,
      }));

    const recentSessions = [...store.sessions]
      .sort((a, b) => b.id - a.id)
      .slice(0, 8)
      .map((row) => {
        const hydrated = hydrateSession(store, row);
        return {
          id: hydrated.id,
          sessionType: hydrated.sessionType,
          topic: hydrated.topic,
          score: hydrated.score,
          total: hydrated.total,
          aiSource: hydrated.aiSource,
          words: hydrated.words.map((w) => w.word),
          createdAt: hydrated.createdAt,
        };
      });

    return {
      runtimeMode: isOfflineFile ? 'offline_file' : 'browser_demo',
      summary,
      topicBreakdown,
      sessionStats,
      upcomingReviews,
      recentSessions,
      mcpStatus: {
        enabled: true,
        localOnly: true,
        serverName: 'cijing-cet6-mcp',
        version: '2.1.0',
        entryFile: 'mcp/server.js',
        dbFile: '本地模式共享 data/cijing.db（当前为浏览器独立体验模式）',
        mcpSessionsCount: store.sessions.filter((s) => s.ai_source === 'mcp').length,
        verifyCommand: 'npm run mcp:verify',
        clientConfigJson: JSON.stringify(
          {
            mcpServers: {
              'cijing-cet6': {
                command: 'node',
                args: ['<本地仓库路径>/cijing-cet6/mcp/server.js'],
              },
            },
          },
          null,
          2
        ),
        readyTools: [
          'get_due_words（查询今日待复习与新词首学队列）',
          'record_word_review（按 SM-2 写入智能体抽考打卡结果）',
          'get_mistake_words（读取待攻克错词与易混词对照信息）',
          'generate_cet6_passage（生成六级串词微短文并标记 ai_source=mcp 入库）',
          'get_learning_stats（读取掌握分布与实时学习统计，绝不暴露密钥）',
        ],
        resources: [
          'cijing://stats/summary（本地 SQLite 学习统计摘要 JSON）',
          'cijing://words/catalog（完整六级大纲词库与掌握状态索引 JSON）',
        ],
      },
    };
  }

  // 4. GET /api/settings & PUT /api/settings
  if (method === 'GET' && pathname === '/api/settings') {
    const s = store.settings;
    return {
      learnerName: s.learner_name,
      dailyGoal: Number(s.daily_goal || 10),
      accent: s.accent || 'us',
      wordBook: s.word_book === 'core' ? 'core' : 'full',
      aiMode: s.ai_mode || 'builtin',
      llmBaseUrl: s.llm_base_url || '',
      llmModel: s.llm_model || '',
      hasApiKey: Boolean(s.llm_api_key && s.llm_api_key.trim()),
      updatedAt: s.updated_at || null,
    };
  }

  if (method === 'PUT' && pathname === '/api/settings') {
    const cur = store.settings;
    const nextDailyGoal =
      body.dailyGoal !== undefined ? Number(body.dailyGoal) : Number(cur.daily_goal || 10);
    if (!Number.isInteger(nextDailyGoal) || nextDailyGoal < 5 || nextDailyGoal > 30) {
      throw new Error('每日背词目标需为 5 到 30 之间的整数');
    }
    const nextAccent = body.accent !== undefined ? String(body.accent) : cur.accent || 'us';
    if (!['us', 'uk'].includes(nextAccent)) {
      throw new Error('发音偏好仅支持美音（us）或英音（uk）');
    }
    const nextWordBook =
      body.wordBook !== undefined
        ? String(body.wordBook).trim()
        : cur.word_book === 'core'
          ? 'core'
          : 'full';
    if (!['full', 'core'].includes(nextWordBook)) {
      throw new Error('词书仅支持 full（完整六级大纲）或 core（高频精讲核心包）');
    }
    let nextLearnerName = cur.learner_name || '六级备考同学';
    if (body.learnerName !== undefined) {
      const trimmed = String(body.learnerName).trim();
      if (!trimmed) throw new Error('学习称呼不能为空，请输入 1–20 个字符');
      if (trimmed.length > 20) throw new Error('学习称呼长度请控制在 20 个字符以内');
      nextLearnerName = trimmed;
    }
    const nextAiMode = body.aiMode !== undefined ? String(body.aiMode).trim() : cur.ai_mode || 'builtin';
    if (!['builtin', 'custom_llm'].includes(nextAiMode)) {
      throw new Error('AI 串词引擎模式仅支持 builtin 或 custom_llm');
    }
    let nextBaseUrl = cur.llm_base_url || '';
    if (body.llmBaseUrl !== undefined) {
      const trimmedUrl = String(body.llmBaseUrl).trim();
      if (trimmedUrl && !/^https?:\/\/.+/i.test(trimmedUrl)) {
        throw new Error('接口地址需以 http:// 或 https:// 开头');
      }
      if (trimmedUrl.length > 200) throw new Error('接口地址长度请控制在 200 个字符以内');
      nextBaseUrl = trimmedUrl;
    }
    let nextModel = cur.llm_model || '';
    if (body.llmModel !== undefined) {
      const trimmedModel = String(body.llmModel).trim();
      if (trimmedModel.length > 80) throw new Error('模型名称长度请控制在 80 个字符以内');
      nextModel = trimmedModel;
    }
    let nextApiKey = cur.llm_api_key || '';
    if (body.clearApiKey === true) {
      nextApiKey = '';
    } else if (typeof body.llmApiKey === 'string' && body.llmApiKey.trim()) {
      nextApiKey = body.llmApiKey.trim();
    }

    store.settings = {
      learner_name: nextLearnerName,
      daily_goal: nextDailyGoal,
      accent: nextAccent,
      word_book: nextWordBook,
      ai_mode: nextAiMode,
      llm_base_url: nextBaseUrl,
      llm_model: nextModel,
      llm_api_key: nextApiKey,
      updated_at: nowStr,
    };
    saveStore(store);

    return {
      learnerName: nextLearnerName,
      dailyGoal: nextDailyGoal,
      accent: nextAccent,
      wordBook: nextWordBook,
      aiMode: nextAiMode,
      llmBaseUrl: nextBaseUrl,
      llmModel: nextModel,
      hasApiKey: Boolean(nextApiKey),
      updatedAt: nowStr,
      summary: getStatsSummary(store),
    };
  }

  // 5. GET /api/words/queue
  if (method === 'GET' && pathname === '/api/words/queue') {
    const summary = getStatsSummary(store);
    const rawLimit = searchParams.get('limit');
    const limit = rawLimit
      ? Math.max(1, Math.min(30, Math.round(Number(rawLimit) || summary.dailyGoal)))
      : summary.dailyGoal;
    const topic = String(searchParams.get('topic') || '').trim();
    const hasTopic = Boolean(topic && topic !== '全部');
    const rawMode = String(searchParams.get('mode') || 'mixed').trim();
    const mode = ['mixed', 'plan', 'due', 'new', 'ahead'].includes(rawMode) ? rawMode : 'mixed';

    const allRows = getAllRows(store);
    const bookRows = getActiveBookWordList(store, summary.wordBook).map((w) => getRow(store, w));
    const scopedAll = hasTopic ? allRows.filter((r) => r.topic === topic) : allRows;
    const scoped = hasTopic ? bookRows.filter((r) => r.topic === topic) : bookRows;

    const pinnedAll = scopedAll
      .filter((r) => Boolean(r.pinned_at))
      .sort(
        (a, b) =>
          String(b.pinned_at || '').localeCompare(String(a.pinned_at || '')) || b.id - a.id
      );

    const dueAll = scoped
      .filter((r) => r.status !== 'new' && r.next_review_at && r.next_review_at <= nowStr)
      .sort(
        (a, b) =>
          String(a.next_review_at).localeCompare(String(b.next_review_at)) ||
          a.familiarity - b.familiarity ||
          a.id - b.id
      );
    const newAll = scoped
      .filter((r) => r.status === 'new')
      .sort(
        (a, b) =>
          Number(Boolean(b.is_custom)) - Number(Boolean(a.is_custom)) ||
          Number(Boolean(b.is_core)) - Number(Boolean(a.is_core)) ||
          a.id - b.id
      );
    const aheadAll = scoped
      .filter((r) => r.status !== 'new')
      .sort(
        (a, b) =>
          a.familiarity - b.familiarity ||
          String(a.next_review_at || '').localeCompare(String(b.next_review_at || '')) ||
          a.id - b.id
      );

    let items = [];
    if (mode === 'plan') {
      items = pinnedAll.slice(0, limit).map((r) => mapWordDto(r, { now, queueReason: 'plan' }));
    } else if (mode === 'due') {
      items = dueAll.slice(0, limit).map((r) => mapWordDto(r, { now, queueReason: 'due' }));
    } else if (mode === 'new') {
      items = newAll.slice(0, limit).map((r) => mapWordDto(r, { now, queueReason: 'new' }));
    } else if (mode === 'ahead') {
      items = aheadAll.slice(0, limit).map((r) => mapWordDto(r, { now, queueReason: 'ahead' }));
    } else {
      const pinnedSlice = pinnedAll.slice(0, limit);
      const used = new Set(pinnedSlice.map((r) => r.id));
      const dueSlice = dueAll
        .filter((r) => !used.has(r.id))
        .slice(0, Math.max(0, limit - pinnedSlice.length));
      for (const r of dueSlice) used.add(r.id);
      const newSlice = newAll
        .filter((r) => !used.has(r.id))
        .slice(0, Math.max(0, limit - pinnedSlice.length - dueSlice.length));
      items = [
        ...pinnedSlice.map((r) => mapWordDto(r, { now, queueReason: 'plan' })),
        ...dueSlice.map((r) => mapWordDto(r, { now, queueReason: 'due' })),
        ...newSlice.map((r) => mapWordDto(r, { now, queueReason: 'new' })),
      ];
    }

    const upcoming = scoped
      .filter((r) => r.status !== 'new' && r.next_review_at && r.next_review_at > nowStr)
      .sort((a, b) => String(a.next_review_at).localeCompare(String(b.next_review_at)))[0];

    const topics = [...new Set(getWordList(store).map((w) => w.topic))];

    return {
      mode,
      topic: hasTopic ? topic : '全部',
      limit,
      totalPinned: pinnedAll.length,
      totalDue: dueAll.length,
      totalNew: newAll.length,
      pinnedInQueue: items.filter((i) => i.queueReason === 'plan').length,
      dueInQueue: items.filter((i) => i.queueReason === 'due').length,
      newInQueue: items.filter((i) => i.queueReason === 'new').length,
      nextUpcomingReviewAt: upcoming?.next_review_at || null,
      topics,
      items,
      meta: {
        limit,
        mode,
        wordBook: summary.wordBook,
        topic: hasTopic ? topic : '全部',
        dailyGoal: summary.dailyGoal,
        reviewedToday: summary.reviewedToday,
        remainingDailyGoal: summary.remainingDailyGoal,
        pinnedInQueue: items.filter((i) => i.queueReason === 'plan').length,
        dueInQueue: items.filter((i) => i.queueReason === 'due').length,
        newInQueue: items.filter((i) => i.queueReason === 'new').length,
        totalPinned: pinnedAll.length,
        totalDue: dueAll.length,
        totalNew: newAll.length,
        nextUpcomingReviewAt: upcoming?.next_review_at || null,
      },
      summary,
    };
  }

  // 5b. GET /api/words/lookup
  if (method === 'GET' && pathname === '/api/words/lookup') {
    const rawQuery = String(searchParams.get('q') || '').trim();
    if (rawQuery.length > 50) throw new Error('查词输入请控制在 50 个字符以内');

    const allLibraryRows = getAllRows(store).sort(
      (a, b) =>
        String(b.pinned_at || '').localeCompare(String(a.pinned_at || '')) ||
        Number(Boolean(b.is_custom)) - Number(Boolean(a.is_custom)) ||
        a.id - b.id
    );
    const existingWordSet = new Set(allLibraryRows.map((r) => r.word.toLowerCase()));
    const myPlanWords = allLibraryRows
      .filter((r) => Boolean(r.pinned_at) || Boolean(r.is_custom))
      .map((r) => mapWordDto(r, { now }));

    const kw = rawQuery.toLowerCase();
    if (!kw) {
      return {
        query: '',
        inLibrary: [],
        extendedMatches: EXTENDED_DICT_WORDS.filter(
          (item) => !existingWordSet.has(item.word.toLowerCase())
        )
          .slice(0, 8)
          .map(mapExtendedPreviewDto),
        myPlanWords,
        canCreateCustom: false,
        normalizedWord: '',
      };
    }

    const inLibrary = allLibraryRows
      .filter(
        (r) => r.word.toLowerCase().includes(kw) || r.meaning_zh.toLowerCase().includes(kw)
      )
      .sort((a, b) => {
        const aExact = a.word.toLowerCase() === kw ? 0 : a.word.toLowerCase().startsWith(kw) ? 1 : 2;
        const bExact = b.word.toLowerCase() === kw ? 0 : b.word.toLowerCase().startsWith(kw) ? 1 : 2;
        return aExact - bExact || a.id - b.id;
      })
      .slice(0, 12)
      .map((r) => mapWordDto(r, { now }));

    const extendedMatches = EXTENDED_DICT_WORDS.filter(
      (item) =>
        !existingWordSet.has(item.word.toLowerCase()) &&
        (item.word.toLowerCase().includes(kw) || item.meaning_zh.toLowerCase().includes(kw))
    )
      .sort((a, b) => {
        const aExact = a.word.toLowerCase() === kw ? 0 : a.word.toLowerCase().startsWith(kw) ? 1 : 2;
        const bExact = b.word.toLowerCase() === kw ? 0 : b.word.toLowerCase().startsWith(kw) ? 1 : 2;
        return aExact - bExact;
      })
      .slice(0, 10)
      .map(mapExtendedPreviewDto);

    const isCleanEnglish = /^[a-zA-Z][a-zA-Z-]{1,30}$/.test(rawQuery);
    const exactExists =
      existingWordSet.has(kw) ||
      EXTENDED_DICT_WORDS.some((item) => item.word.toLowerCase() === kw);

    return {
      query: rawQuery,
      inLibrary,
      extendedMatches,
      myPlanWords,
      canCreateCustom: isCleanEnglish && !exactExists,
      normalizedWord: isCleanEnglish ? kw : '',
    };
  }

  // 5c. POST /api/words/plan
  if (method === 'POST' && pathname === '/api/words/plan') {
    const rawWordId = body.wordId !== undefined ? Number(body.wordId) : null;
    const rawWord = String(body.word || '').trim().toLowerCase();

    let existingObj = null;
    if (Number.isInteger(rawWordId) && rawWordId > 0) {
      existingObj = findWordById(store, rawWordId);
    } else if (rawWord) {
      existingObj = getWordList(store).find((w) => w.word.toLowerCase() === rawWord) || null;
    }

    if (existingObj) {
      const prev = getRow(store, existingObj);
      store.progressById[existingObj.id] = {
        status: prev.status,
        familiarity: prev.familiarity,
        review_count: prev.review_count,
        mistake_count: prev.mistake_count,
        interval_days: prev.interval_days,
        ease_factor: prev.ease_factor,
        last_reviewed_at: prev.last_reviewed_at,
        next_review_at: prev.next_review_at,
        pinned_at: nowStr,
      };
      saveStore(store);
      return {
        word: mapWordDto(getRow(store, existingObj), { now, queueReason: 'plan' }),
        addedNew: false,
        pinnedPriority: true,
        summary: getStatsSummary(store),
      };
    }

    if (!rawWord || !/^[a-zA-Z][a-zA-Z-]{1,30}$/.test(rawWord)) {
      throw new Error('请输入 2–31 位有效的英文单词');
    }

    const preset = EXTENDED_DICT_WORDS.find((item) => item.word.toLowerCase() === rawWord);
    const newId = Math.max(CUSTOM_ID_BASE, Number(store.nextCustomWordId || CUSTOM_ID_BASE));
    store.nextCustomWordId = newId + 1;

    let customWordObj = null;
    if (preset) {
      customWordObj = {
        id: newId,
        ...preset,
        is_custom: 1,
        confusable: Array.isArray(preset.confusable) ? preset.confusable : [],
        confusable_json: JSON.stringify(preset.confusable || []),
      };
    } else {
      const meaningZh = String(body.meaningZh || '').trim();
      if (!meaningZh || meaningZh.length > 80) {
        throw new Error('自建超纲词请填写 1–80 字的中文释义');
      }
      const pos = String(body.pos || 'n./v.').trim().slice(0, 16) || 'n./v.';
      const phonetic = String(body.phonetic || `/${rawWord}/`).trim().slice(0, 40);
      const topic = ALLOWED_TOPICS.includes(body.topic) ? body.topic : '学术与社会';
      const exampleEn =
        String(body.exampleEn || '').trim() ||
        `Careful readers pay special attention to how "${rawWord}" shapes the argument in academic articles.`;
      const exampleZh =
        String(body.exampleZh || '').trim() ||
        `细心的读者在阅读学术文章时会格外留意“${rawWord}（${meaningZh}）”在论证中的关键用法。`;

      customWordObj = {
        id: newId,
        word: rawWord,
        phonetic_us: phonetic,
        phonetic_uk: phonetic,
        pos,
        meaning_zh: meaningZh,
        cefr_tag: '超纲自选',
        root_breakdown:
          String(body.rootBreakdown || '').trim() ||
          `自选重点词汇：${rawWord}（${pos} ${meaningZh}），已并入六级 SM-2 记忆曲线`,
        mnemonic:
          String(body.mnemonic || '').trim() ||
          `阅读真题遇见的自选重点词：结合语境例句主动回忆「${meaningZh}」。`,
        example_en: exampleEn,
        example_zh: exampleZh,
        blank_sentence: buildBlankSentenceFromExample(exampleEn, rawWord),
        scene_key: 'academic',
        scene_caption: `${rawWord}：${meaningZh}`,
        topic,
        is_custom: 1,
        confusable: [],
        confusable_json: '[]',
      };
    }

    store.customWords = [...(store.customWords || []), customWordObj];
    store.progressById[newId] = {
      status: 'new',
      familiarity: 0,
      review_count: 0,
      mistake_count: 0,
      interval_days: 0,
      ease_factor: 2.5,
      last_reviewed_at: null,
      next_review_at: null,
      pinned_at: nowStr,
    };
    saveStore(store);

    return {
      word: mapWordDto(getRow(store, customWordObj), { now, queueReason: 'plan' }),
      addedNew: true,
      pinnedPriority: true,
      summary: getStatsSummary(store),
    };
  }

  // 5d. DELETE /api/words/:id/plan
  const unplanMatch = pathname.match(/^\/api\/words\/(\d+)\/plan$/);
  if (method === 'DELETE' && unplanMatch) {
    const wordId = Number(unplanMatch[1]);
    const existingObj = findWordById(store, wordId);
    if (!existingObj) throw new Error('未找到对应的单词记录');
    const removeCustom = searchParams.get('removeCustom') !== 'false' && Boolean(existingObj.is_custom);

    if (removeCustom) {
      store.customWords = (store.customWords || []).filter((w) => Number(w.id) !== wordId);
      delete store.progressById[wordId];
    } else if (store.progressById[wordId]) {
      store.progressById[wordId] = {
        ...store.progressById[wordId],
        pinned_at: null,
      };
    }
    saveStore(store);
    return {
      removedWordId: wordId,
      word: existingObj.word,
      deletedCustom: removeCustom,
      summary: getStatsSummary(store),
    };
  }

  // 6. GET /api/words（支持词书切换与分页懒加载）
  if (method === 'GET' && pathname === '/api/words') {
    const search = String(searchParams.get('search') || '').trim();
    if (search.length > 50) throw new Error('检索关键词长度请控制在 50 个字符以内');
    const topic = String(searchParams.get('topic') || '').trim();
    const status = String(searchParams.get('status') || '').trim();
    const rawBook = String(searchParams.get('book') || store.settings?.word_book || 'full').trim();
    const activeBook = rawBook === 'core' ? 'core' : 'full';
    const rawLimit = searchParams.get('limit');
    const limit = rawLimit ? Math.max(10, Math.min(200, Math.round(Number(rawLimit) || 60))) : 60;
    const rawOffset = searchParams.get('offset');
    const offset = rawOffset ? Math.max(0, Math.round(Number(rawOffset) || 0)) : 0;

    const kw = search.toLowerCase();
    const sourceList = getActiveBookWordList(store, activeBook);
    const filtered = [];
    for (const w of sourceList) {
      const r = getRow(store, w);
      if (topic && topic !== '全部' && r.topic !== topic) continue;
      if (status === 'due') {
        if (!(r.status !== 'new' && r.next_review_at && r.next_review_at <= nowStr)) continue;
      } else if (status === 'plan') {
        if (!r.pinned_at && !r.is_custom) continue;
      } else if (status && status !== 'all' && r.status !== status) {
        continue;
      }
      if (
        kw &&
        !r.word.toLowerCase().includes(kw) &&
        !r.meaning_zh.toLowerCase().includes(kw)
      ) {
        continue;
      }
      filtered.push(r);
    }

    filtered.sort(
      (a, b) =>
        String(b.pinned_at || '').localeCompare(String(a.pinned_at || '')) ||
        Number(Boolean(b.is_custom)) - Number(Boolean(a.is_custom)) ||
        Number(Boolean(b.is_core)) - Number(Boolean(a.is_core)) ||
        a.id - b.id
    );

    const sliced = filtered.slice(offset, offset + limit);

    return {
      total: filtered.length,
      totalFiltered: filtered.length,
      offset,
      limit,
      hasMore: offset + sliced.length < filtered.length,
      activeBook,
      topics: ALLOWED_TOPICS,
      items: sliced.map((r) => mapWordDto(r, { now })),
    };
  }

  // 7. POST /api/words/:id/review
  const reviewMatch = pathname.match(/^\/api\/words\/(\d+)\/review$/);
  if (method === 'POST' && reviewMatch) {
    const wordId = Number(reviewMatch[1]);
    const rating = String(body.rating || '').trim();
    if (!VALID_RATINGS.includes(rating)) {
      throw new Error('评分参数无效，仅支持 know / fuzzy / forget');
    }
    const wordObj = findWordById(store, wordId);
    if (!wordObj) throw new Error('未找到对应的词条');

    const existing = getRow(store, wordObj);
    const previousSnapshot = {
      status: existing.status,
      familiarity: Number(existing.familiarity || 0),
      reviewCount: Number(existing.review_count || 0),
      mistakeCount: Number(existing.mistake_count || 0),
      intervalDays: Number(existing.interval_days || 0),
      easeFactor: Number(existing.ease_factor || 2.5),
      lastReviewedAt: existing.last_reviewed_at || null,
      nextReviewAt: existing.next_review_at || null,
      pinnedAt: existing.pinned_at || null,
    };

    const computed = computeSm2Review(existing, rating, now);
    store.progressById[wordId] = {
      status: computed.status,
      familiarity: computed.familiarity,
      review_count: computed.review_count,
      mistake_count: computed.mistake_count,
      interval_days: computed.interval_days,
      ease_factor: computed.ease_factor,
      last_reviewed_at: computed.last_reviewed_at,
      next_review_at: computed.next_review_at,
      pinned_at: null,
    };
    saveStore(store);

    return {
      word: mapWordDto(getRow(store, wordObj), { now }),
      sm2: computed.meta,
      previousSnapshot,
      summary: getStatsSummary(store),
    };
  }

  // 8. POST /api/words/:id/restore
  const restoreMatch = pathname.match(/^\/api\/words\/(\d+)\/restore$/);
  if (method === 'POST' && restoreMatch) {
    const wordId = Number(restoreMatch[1]);
    const wordObj = findWordById(store, wordId);
    if (!wordObj) throw new Error('未找到对应的词条');
    const snap = body.snapshot;
    if (!snap || typeof snap !== 'object') throw new Error('缺少有效的进度回滚快照');

    store.progressById[wordId] = {
      status: ['new', 'learning', 'fuzzy', 'mastered'].includes(snap.status) ? snap.status : 'new',
      familiarity: Math.max(0, Math.min(100, Math.round(Number(snap.familiarity || 0)))),
      review_count: Math.max(0, Math.round(Number(snap.reviewCount || 0))),
      mistake_count: Math.max(0, Math.round(Number(snap.mistakeCount || 0))),
      interval_days: Math.max(0, Number(snap.intervalDays || 0)),
      ease_factor: Math.max(1.3, Math.min(3.0, Number(snap.easeFactor || 2.5))),
      last_reviewed_at: snap.lastReviewedAt || null,
      next_review_at: snap.nextReviewAt || null,
      pinned_at: snap.pinnedAt || null,
    };
    saveStore(store);

    return {
      word: mapWordDto(getRow(store, wordObj), { now }),
      summary: getStatsSummary(store),
    };
  }

  // 9. GET /api/practice/candidates
  if (method === 'GET' && pathname === '/api/practice/candidates') {
    const rawCount = searchParams.get('count');
    const count = rawCount ? Math.max(3, Math.min(15, Math.round(Number(rawCount) || 5))) : 5;
    const rawSource = String(searchParams.get('source') || 'studied').trim();
    const source = ['studied', 'mistakes', 'all'].includes(rawSource) ? rawSource : 'studied';
    const topic = String(searchParams.get('topic') || '').trim();
    const hasTopic = Boolean(topic && topic !== '全部');

    const allRows = getAllRows(store);
    const activeBook = store.settings?.word_book === 'core' ? 'core' : 'full';
    const bookRows =
      activeBook === 'core'
        ? allRows.filter((w) => Boolean(w.is_core) || Boolean(w.is_custom) || Boolean(w.pinned_at))
        : allRows;
    const scoped = hasTopic ? bookRows.filter((w) => w.topic === topic) : bookRows;
    const seedOffset = Date.now() % 997;

    let primaryPool = [];
    if (source === 'studied') {
      primaryPool = scoped
        .filter((w) => w.status !== 'new' || Boolean(w.pinned_at) || Boolean(w.is_custom))
        .sort(
          (a, b) =>
            Number(Boolean(b.pinned_at)) - Number(Boolean(a.pinned_at)) ||
            Number(Boolean(b.is_custom)) - Number(Boolean(a.is_custom)) ||
            b.mistake_count - a.mistake_count ||
            a.familiarity - b.familiarity ||
            a.id - b.id
        );
    } else if (source === 'mistakes') {
      primaryPool = scoped
        .filter((w) => w.mistake_count > 0 || w.status === 'fuzzy')
        .sort((a, b) => b.mistake_count - a.mistake_count || a.familiarity - b.familiarity);
    } else {
      primaryPool = deterministicShuffle(scoped, seedOffset);
    }

    const picked = primaryPool.slice(0, count);
    let filledWithNewCount = 0;
    if (picked.length < count) {
      const pickedIds = new Set(picked.map((w) => w.id));
      const extras = deterministicShuffle(
        scoped.filter((w) => !pickedIds.has(w.id)),
        seedOffset + 13
      ).slice(0, count - picked.length);
      filledWithNewCount = extras.length;
      picked.push(...extras);
    }

    const questions = deterministicShuffle(picked, seedOffset + 29).map((row, idx) => ({
      index: idx + 1,
      wordId: row.id,
      pos: row.pos,
      topic: row.topic,
      cefrTag: row.cefr_tag,
      status: row.status,
      blankSentence: row.blank_sentence,
      spellingHint: buildSpellingHint(row.word, row.pos),
      options: buildChoiceOptions(row, allRows, seedOffset + idx),
    }));

    const prioritizedPool = [...bookRows]
      .sort((a, b) => {
        const aPri =
          a.pinned_at ? 0 : a.is_custom ? 1 : a.mistake_count > 0 || a.status === 'fuzzy' ? 2 : a.status !== 'new' ? 3 : a.is_core ? 4 : 5;
        const bPri =
          b.pinned_at ? 0 : b.is_custom ? 1 : b.mistake_count > 0 || b.status === 'fuzzy' ? 2 : b.status !== 'new' ? 3 : b.is_core ? 4 : 5;
        if (aPri !== bPri) return aPri - bPri;
        return a.id - b.id;
      })
      .slice(0, 90);

    return {
      source,
      topic: hasTopic ? topic : '全部',
      requestedCount: count,
      totalMatchedPrimary: primaryPool.length,
      filledWithNewCount,
      questions,
      wordPool: prioritizedPool.map((w) => ({
        id: w.id,
        word: w.word,
        pos: w.pos,
        meaningZh: w.meaning_zh,
        topic: w.topic,
        status: w.status,
        isCore: Boolean(w.is_core),
        isCustom: Boolean(w.is_custom),
        isPinned: Boolean(w.pinned_at),
        familiarity: Number(w.familiarity || 0),
        mistakeCount: Number(w.mistake_count || 0),
      })),
      themes: PASSAGE_THEMES,
    };
  }

  // 10. POST /api/practice/quiz
  if (method === 'POST' && pathname === '/api/practice/quiz') {
    const mode = body.mode === 'spell' ? 'spell' : 'choice';
    const rawAnswers = body.answers;
    if (!Array.isArray(rawAnswers) || rawAnswers.length === 0 || rawAnswers.length > 20) {
      throw new Error('提交的答卷题目数量需在 1 到 20 题之间');
    }

    const topicLabel =
      String(body.topic || '').trim() && body.topic !== '全部'
        ? `${body.topic} · ${mode === 'spell' ? '脱图拼写盲填' : '脱图选词填空'}`
        : mode === 'spell'
          ? '六级脱图拼写盲填'
          : '六级脱图选词填空';

    const gradedResults = [];
    const seen = new Set();
    let correctCount = 0;

    for (const item of rawAnswers) {
      const wordId = Number(item?.wordId);
      const wordObj = findWordById(store, wordId);
      if (!wordObj) throw new Error('答卷中包含不存在的单词 ID');
      if (seen.has(wordId)) continue;
      seen.add(wordId);

      const userAnswer = String(item?.answer ?? '').trim();
      const row = getRow(store, wordObj);
      const matchInfo =
        mode === 'spell'
          ? isSpellingMatch(row.word, userAnswer, row.pos)
          : {
              isCorrect: userAnswer.toLowerCase() === row.word.toLowerCase(),
              matchedInflection: false,
            };
      if (matchInfo.isCorrect) correctCount += 1;

      const computed = computeSm2Review(row, matchInfo.isCorrect ? 'know' : 'forget', now);
      store.progressById[wordId] = {
        status: computed.status,
        familiarity: computed.familiarity,
        review_count: computed.review_count,
        mistake_count: computed.mistake_count,
        interval_days: computed.interval_days,
        ease_factor: computed.ease_factor,
        last_reviewed_at: computed.last_reviewed_at,
        next_review_at: computed.next_review_at,
      };

      gradedResults.push({
        wordId: row.id,
        word: row.word,
        phoneticUs: row.phonetic_us,
        phoneticUk: row.phonetic_uk,
        pos: row.pos,
        meaningZh: row.meaning_zh,
        topic: row.topic,
        blankSentence: row.blank_sentence,
        filledSentence: row.blank_sentence.replace('____', row.word),
        userAnswer,
        isCorrect: matchInfo.isCorrect,
        matchedInflection: matchInfo.matchedInflection,
        rootBreakdown: row.root_breakdown,
        mnemonic: row.mnemonic,
        exampleEn: row.example_en,
        exampleZh: row.example_zh,
        confusable: row.confusable || [],
        prevStatus: row.status,
        nextStatus: computed.status,
        familiarity: computed.familiarity,
        mistakeCount: computed.mistake_count,
        nextReviewLabel: computed.meta.nextIntervalLabel,
      });
    }

    const sessionId = store.nextSessionId++;
    store.sessions.push({
      id: sessionId,
      session_type: 'quiz',
      word_ids_json: JSON.stringify(gradedResults.map((r) => r.wordId)),
      topic: topicLabel,
      passage_en: null,
      passage_zh: null,
      score: correctCount,
      total: gradedResults.length,
      ai_source: 'builtin',
      created_at: nowStr,
    });
    saveStore(store);

    return {
      sessionId,
      mode,
      topic: topicLabel,
      score: correctCount,
      total: gradedResults.length,
      wrongCount: gradedResults.length - correctCount,
      accuracy: Math.round((correctCount / gradedResults.length) * 100),
      createdAt: nowStr,
      results: gradedResults,
      summary: getStatsSummary(store),
    };
  }

  // 11. POST /api/practice/passage
  if (method === 'POST' && pathname === '/api/practice/passage') {
    const uniqueIds = [
      ...new Set(
        (Array.isArray(body.wordIds) ? body.wordIds : [])
          .map(Number)
          .filter((id) => Number.isInteger(id) && id > 0)
      ),
    ];
    if (uniqueIds.length < 3 || uniqueIds.length > 8) {
      throw new Error('请选择 3 到 8 个六级单词来生成串词微短文');
    }
    const selectedWords = uniqueIds.map((id) => findWordById(store, id)).filter(Boolean);
    if (selectedWords.length !== uniqueIds.length) {
      throw new Error('所选单词中包含无效的词条 ID');
    }

    const generated = await generateMicroPassage({
      words: selectedWords,
      theme: String(body.theme || 'auto').trim(),
      engine: body.engine,
      settings: store.settings,
    });

    const sessionId = store.nextSessionId++;
    const savedRow = {
      id: sessionId,
      session_type: 'passage',
      word_ids_json: JSON.stringify(uniqueIds),
      topic: generated.topic,
      passage_en: generated.passageEn,
      passage_zh: generated.passageZh,
      score: uniqueIds.length,
      total: uniqueIds.length,
      ai_source: generated.aiSource,
      created_at: nowStr,
    };
    store.sessions.push(savedRow);
    saveStore(store);

    return {
      session: hydrateSession(store, savedRow),
      summary: getStatsSummary(store),
    };
  }

  // 12. GET /api/sessions & /api/practice/sessions
  if (method === 'GET' && (pathname === '/api/sessions' || pathname === '/api/practice/sessions')) {
    const rawType = String(searchParams.get('type') || 'all').trim();
    const type = ['all', 'quiz', 'passage', 'mistake_retry'].includes(rawType) ? rawType : 'all';
    const rawLimit = searchParams.get('limit');
    const limit = rawLimit ? Math.max(1, Math.min(50, Math.round(Number(rawLimit) || 20))) : 20;

    const filtered = store.sessions
      .filter((s) => type === 'all' || s.session_type === type)
      .sort((a, b) => b.id - a.id);

    return {
      type,
      totalCount: filtered.length,
      items: filtered.slice(0, limit).map((row) => hydrateSession(store, row)),
    };
  }

  // 13. GET /api/mistakes
  if (method === 'GET' && pathname === '/api/mistakes') {
    const scope = searchParams.get('scope') === 'all' ? 'all' : 'active';
    const sort = ['mistakes', 'familiarity', 'recent'].includes(String(searchParams.get('sort') || ''))
      ? String(searchParams.get('sort'))
      : 'mistakes';
    const topic = String(searchParams.get('topic') || '').trim();
    const hasTopic = Boolean(topic && topic !== '全部');
    const search = String(searchParams.get('search') || '').trim();
    if (search.length > 50) throw new Error('检索关键词长度请控制在 50 个字符以内');
    const kw = search.toLowerCase();

    const rows = getAllRows(store);
    let activeTotal = 0;
    let conqueredTotal = 0;
    let totalMistakeHits = 0;
    for (const r of rows) {
      totalMistakeHits += Number(r.mistake_count || 0);
      if ((r.mistake_count > 0 || r.status === 'fuzzy') && r.status !== 'mastered') {
        activeTotal += 1;
      }
      if (r.mistake_count > 0 && r.status === 'mastered') {
        conqueredTotal += 1;
      }
    }

    const filtered = rows
      .filter((r) => {
        const isMistake = r.mistake_count > 0 || r.status === 'fuzzy';
        if (!isMistake) return false;
        if (scope === 'active' && r.status === 'mastered') return false;
        if (hasTopic && r.topic !== topic) return false;
        if (kw && !r.word.toLowerCase().includes(kw) && !r.meaning_zh.toLowerCase().includes(kw)) {
          return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (sort === 'familiarity') {
          return a.familiarity - b.familiarity || b.mistake_count - a.mistake_count || a.id - b.id;
        }
        if (sort === 'recent') {
          return (
            String(b.last_reviewed_at || '').localeCompare(String(a.last_reviewed_at || '')) ||
            b.mistake_count - a.mistake_count ||
            a.id - b.id
          );
        }
        return b.mistake_count - a.mistake_count || a.familiarity - b.familiarity || a.id - b.id;
      });

    return {
      scope,
      sort,
      topic: hasTopic ? topic : '全部',
      totalCount: filtered.length,
      counts: { activeTotal, conqueredTotal, totalMistakeHits },
      items: filtered.map((r) => mapWordDto(r, { now })),
      summary: getStatsSummary(store),
    };
  }

  // 14. POST /api/mistakes/:id/coach
  const coachMatch = pathname.match(/^\/api\/mistakes\/(\d+)\/coach$/);
  if (method === 'POST' && coachMatch) {
    const wordId = Number(coachMatch[1]);
    const wordObj = findWordById(store, wordId);
    if (!wordObj) throw new Error('未找到对应的错词记录');
    const row = getRow(store, wordObj);
    const engine = body.engine || store.settings.ai_mode || 'builtin';
    if (engine === 'custom_llm') {
      const endpoint = String(store.settings.llm_base_url || '').trim();
      const model = String(store.settings.llm_model || '').trim();
      const apiKey = String(store.settings.llm_api_key || '').trim();
      if (!endpoint || !model || !apiKey) {
        throw new Error(
          '尚未完成标准大模型兼容接口配置，请先在「看板与设置」填写接口地址、模型名与密钥，或使用内置免 Key 教练'
        );
      }
    }
    return buildBuiltinCoach(row);
  }

  // 15. POST /api/mistakes/retry
  if (method === 'POST' && pathname === '/api/mistakes/retry') {
    const rawResults = Array.isArray(body.results) ? body.results : [];
    if (rawResults.length === 0 || rawResults.length > 20) {
      throw new Error('重练提交需包含 1 到 20 条单词结果');
    }

    const processed = [];
    const seen = new Set();
    let passedCount = 0;

    for (const item of rawResults) {
      const wordId = Number(item?.wordId);
      const targetObj = findWordById(store, wordId);
      if (!targetObj || seen.has(wordId)) continue;
      seen.add(wordId);
      const row = getRow(store, targetObj);
      const passed = Boolean(item?.passed);
      if (passed) passedCount += 1;

      const computed = computeSm2Review(row, passed ? 'know' : 'forget', now);
      let nextStatus = computed.status;
      let nextFamiliarity = computed.familiarity;
      if (passed && item?.promoteMastered === true && nextFamiliarity < 80) {
        nextFamiliarity = 82;
        nextStatus = 'mastered';
      }

      store.progressById[wordId] = {
        status: nextStatus,
        familiarity: nextFamiliarity,
        review_count: computed.review_count,
        mistake_count: computed.mistake_count,
        interval_days: computed.interval_days,
        ease_factor: computed.ease_factor,
        last_reviewed_at: computed.last_reviewed_at,
        next_review_at: computed.next_review_at,
      };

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

    const sessionId = store.nextSessionId++;
    store.sessions.push({
      id: sessionId,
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
    saveStore(store);

    return {
      sessionId,
      score: passedCount,
      total: processed.length,
      items: processed,
      summary: getStatsSummary(store),
    };
  }

  throw new Error(`浏览器体验引擎不支持该接口：${method} ${pathname}`);
}
