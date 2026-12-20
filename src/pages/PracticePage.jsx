import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  fetchPracticeCandidates,
  fetchSettings,
  fetchStudySessions,
  fetchWords,
  generatePracticePassage,
  isBrowserStandaloneMode,
  submitPracticeQuiz,
  updateSettings,
} from '../api.js';
import {
  STATUS_META,
  formatShortTime,
  hasNativeEnglishTTS,
  preloadWordAudio,
  preloadWordAudioBatch,
  speakText,
  stopSpeaking,
  tokenizePassageWithWords,
} from '../utils/speech.js';

const TOPICS = [
  '全部',
  '心理与生活',
  '校园与规划',
  '科技与创新',
  '学术与社会',
  '环境与生态',
  '经济与管理',
];

const SOURCE_OPTIONS = [
  { key: 'studied', label: '优先已学词' },
  { key: 'mistakes', label: '错词与模糊词' },
  { key: 'all', label: '全库随机抽测' },
];

const COUNT_OPTIONS = [5, 8, 10];

const DEFAULT_THEMES = [
  { key: 'auto', label: '自动匹配六级主题' },
  { key: '校园与学术成长', label: '校园与学术成长' },
  { key: '科技与理性创新', label: '科技与理性创新' },
  { key: '生态与可持续发展', label: '生态与可持续发展' },
  { key: '经济与社会治理', label: '经济与社会治理' },
];

const OPTION_LETTERS = ['A', 'B', 'C', 'D'];

export default function PracticePage({
  summary,
  seedWordIds = [],
  onSummaryUpdate,
  onNavigate,
}) {
  const accent = summary?.accent || 'us';
  const browserMode = isBrowserStandaloneMode();

  const [activeTab, setActiveTab] = useState('quiz');

  // ===== Tab 1：脱图语境填空状态 =====
  const [quizSource, setQuizSource] = useState('studied');
  const [quizTopic, setQuizTopic] = useState('全部');
  const [quizCount, setQuizCount] = useState(5);
  const [quizMode, setQuizMode] = useState('choice'); // 'choice' | 'spell'
  const [showOptionMeaning, setShowOptionMeaning] = useState(false);
  const [quizFilterOpen, setQuizFilterOpen] = useState(false);

  const [loadingQuiz, setLoadingQuiz] = useState(true);
  const [quizError, setQuizError] = useState('');
  const [questions, setQuestions] = useState([]);
  const [filledWithNewCount, setFilledWithNewCount] = useState(0);
  const [answers, setAnswers] = useState({});
  const [quizValidationMsg, setQuizValidationMsg] = useState('');
  const [submittingQuiz, setSubmittingQuiz] = useState(false);
  const [quizReport, setQuizReport] = useState(null);

  // ===== Tab 2：AI 串词微短文状态 =====
  const [wordPool, setWordPool] = useState([]);
  const [themes, setThemes] = useState(DEFAULT_THEMES);
  const [selectedWordIds, setSelectedWordIds] = useState([]);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [pickerTopic, setPickerTopic] = useState('全部');
  const [pickerSearch, setPickerSearch] = useState('');
  const [remoteSearchPool, setRemoteSearchPool] = useState([]);
  const [extraSelectedWords, setExtraSelectedWords] = useState({});
  const [passageTheme, setPassageTheme] = useState('auto');
  const [passageEngine, setPassageEngine] = useState(summary?.aiMode || 'builtin');

  const [generatingPassage, setGeneratingPassage] = useState(false);
  const [passageError, setPassageError] = useState('');
  const [currentPassage, setCurrentPassage] = useState(null);
  const [bilingualView, setBilingualView] = useState(true);
  const [activeInspectWordId, setActiveInspectWordId] = useState(null);
  const [readingAloud, setReadingAloud] = useState(false);
  const nativeTtsReady = hasNativeEnglishTTS();

  // 可选标准大模型兼容接口配置抽屉
  const [llmConfigOpen, setLlmConfigOpen] = useState(false);
  const [llmBaseUrl, setLlmBaseUrl] = useState('');
  const [llmModel, setLlmModel] = useState('');
  const [llmApiKeyInput, setLlmApiKeyInput] = useState('');
  const [hasSavedApiKey, setHasSavedApiKey] = useState(Boolean(summary?.hasApiKey));
  const [savingLlmConfig, setSavingLlmConfig] = useState(false);
  const [llmConfigMsg, setLlmConfigMsg] = useState('');
  const [llmConfigErr, setLlmConfigErr] = useState('');

  // ===== Tab 3：历史记录状态 =====
  const [historyFilter, setHistoryFilter] = useState('all');
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [historyError, setHistoryError] = useState('');
  const [sessions, setSessions] = useState([]);
  const [sessionsTotal, setSessionsTotal] = useState(0);

  // 加载本地设置（回读兼容接口 URL / 模型名 / 是否已存密钥）
  useEffect(() => {
    let active = true;
    fetchSettings()
      .then((data) => {
        if (!active) return;
        setPassageEngine(data.aiMode || 'builtin');
        setLlmBaseUrl(data.llmBaseUrl || '');
        setLlmModel(data.llmModel || '');
        setHasSavedApiKey(Boolean(data.hasApiKey));
      })
      .catch(() => {});
    return () => {
      active = false;
      stopSpeaking();
    };
  }, []);

  const pickDefaultPassageIds = useCallback((pool, preferredSeedIds = []) => {
    if (!Array.isArray(pool) || pool.length === 0) return [];
    const poolIdSet = new Set(pool.map((w) => w.id));
    const validSeeds = preferredSeedIds.filter((id) => poolIdSet.has(id)).slice(0, 8);
    if (validSeeds.length >= 3) {
      return validSeeds;
    }

    const studied = pool
      .filter((w) => w.status !== 'new' || w.isPinned || w.isCustom)
      .sort(
        (a, b) =>
          Number(Boolean(b.isPinned)) - Number(Boolean(a.isPinned)) ||
          Number(Boolean(b.isCustom)) - Number(Boolean(a.isCustom)) ||
          b.mistakeCount - a.mistakeCount ||
          a.familiarity - b.familiarity
      );
    const chosen = [...validSeeds];
    const chosenSet = new Set(chosen);
    for (const item of [...studied, ...pool]) {
      if (chosen.length >= 5) break;
      if (!chosenSet.has(item.id)) {
        chosen.push(item.id);
        chosenSet.add(item.id);
      }
    }
    return chosen;
  }, []);

  const loadCandidates = useCallback(
    async ({
      count = quizCount,
      source = quizSource,
      topic = quizTopic,
      preservePassageSelection = false,
    } = {}) => {
      setLoadingQuiz(true);
      setQuizError('');
      setQuizValidationMsg('');
      setQuizReport(null);
      setAnswers({});
      try {
        const data = await fetchPracticeCandidates({ count, source, topic });
        setQuestions(data.questions || []);
        setFilledWithNewCount(Number(data.filledWithNewCount || 0));
        if (Array.isArray(data.themes) && data.themes.length > 0) {
          setThemes(data.themes);
        }
        if (Array.isArray(data.wordPool)) {
          setWordPool(data.wordPool);
          setSelectedWordIds((prev) => {
            if (preservePassageSelection && prev.length >= 3) return prev;
            return pickDefaultPassageIds(data.wordPool, seedWordIds);
          });
        }
      } catch (err) {
        setQuizError(err.message || '加载语境实战题库失败');
      } finally {
        setLoadingQuiz(false);
      }
    },
    [pickDefaultPassageIds, quizCount, quizSource, quizTopic, seedWordIds]
  );

  useEffect(() => {
    loadCandidates({
      count: quizCount,
      source: quizSource,
      topic: quizTopic,
      preservePassageSelection: false,
    });
    // 仅在初始化或外部传入新 seedWordIds 时触发首轮加载
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [seedWordIds]);

  const loadSessions = useCallback(async (typeFilter = historyFilter) => {
    setLoadingHistory(true);
    setHistoryError('');
    try {
      const data = await fetchStudySessions({ type: typeFilter, limit: 25 });
      setSessions(data.items || []);
      setSessionsTotal(Number(data.totalCount || 0));
    } catch (err) {
      setHistoryError(err.message || '加载练习与短文历史记录失败');
    } finally {
      setLoadingHistory(false);
    }
  }, [historyFilter]);

  useEffect(() => {
    if (activeTab === 'history') {
      loadSessions(historyFilter);
    }
  }, [activeTab, historyFilter, loadSessions]);

  useEffect(() => {
    const kw = pickerSearch.trim();
    if (!pickerOpen || !kw) {
      setRemoteSearchPool([]);
      return undefined;
    }
    let cancelled = false;
    const timer = setTimeout(() => {
      fetchWords({ search: kw, topic: pickerTopic, limit: 36, book: 'full' })
        .then((res) => {
          if (cancelled) return;
          const mapped = (res.items || []).map((w) => ({
            id: w.id,
            word: w.word,
            pos: w.pos,
            meaningZh: w.meaningZh,
            topic: w.topic,
            status: w.progress?.status || 'new',
            isCore: Boolean(w.isCore),
            isCustom: Boolean(w.isCustom),
            isPinned: Boolean(w.progress?.isPinned),
            familiarity: Number(w.progress?.familiarity || 0),
            mistakeCount: Number(w.progress?.mistakeCount || 0),
          }));
          setRemoteSearchPool(mapped);
          setExtraSelectedWords((prev) => {
            const next = { ...prev };
            for (const item of mapped) next[item.id] = item;
            return next;
          });
        })
        .catch(() => {
          if (!cancelled) setRemoteSearchPool([]);
        });
    }, 160);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [pickerOpen, pickerSearch, pickerTopic]);

  const wordPoolMap = useMemo(() => {
    const map = new Map(wordPool.map((w) => [w.id, w]));
    for (const item of Object.values(extraSelectedWords)) {
      if (!map.has(item.id)) map.set(item.id, item);
    }
    return map;
  }, [wordPool, extraSelectedWords]);

  const selectedWords = useMemo(
    () => selectedWordIds.map((id) => wordPoolMap.get(id)).filter(Boolean),
    [selectedWordIds, wordPoolMap]
  );

  const filteredPool = useMemo(() => {
    const kw = pickerSearch.trim().toLowerCase();
    if (kw && remoteSearchPool.length > 0) {
      return remoteSearchPool;
    }
    return wordPool.filter((w) => {
      if (pickerTopic !== '全部' && w.topic !== pickerTopic) return false;
      if (!kw) return true;
      return (
        w.word.toLowerCase().includes(kw) ||
        w.meaningZh.toLowerCase().includes(kw)
      );
    });
  }, [wordPool, remoteSearchPool, pickerTopic, pickerSearch]);

  const answeredCount = useMemo(
    () =>
      questions.filter((q) => String(answers[q.wordId] || '').trim().length > 0)
        .length,
    [questions, answers]
  );

  function handleAnswerChange(wordId, val) {
    setAnswers((prev) => ({ ...prev, [wordId]: val }));
    if (quizValidationMsg) setQuizValidationMsg('');
  }

  async function handleQuizSubmit(e) {
    if (e) e.preventDefault();
    if (submittingQuiz || questions.length === 0) return;

    const unanswered = questions.filter(
      (q) => !String(answers[q.wordId] || '').trim()
    );
    if (unanswered.length > 0) {
      setQuizValidationMsg(
        `还有 ${unanswered.length} 道题未作答（第 ${unanswered
          .map((q) => q.index)
          .join('、')} 题），请完成后交卷。`
      );
      return;
    }

    setSubmittingQuiz(true);
    setQuizValidationMsg('');
    try {
      const payload = await submitPracticeQuiz({
        mode: quizMode,
        topic: quizTopic,
        answers: questions.map((q) => ({
          wordId: q.wordId,
          answer: String(answers[q.wordId] || '').trim(),
        })),
      });
      setQuizReport(payload);
      if (payload.summary && onSummaryUpdate) {
        onSummaryUpdate(payload.summary);
      }
      // 同步刷新本地 wordPool 状态，让串词词池立刻反映最新掌握度
      if (Array.isArray(payload.results)) {
        const resultMap = new Map(payload.results.map((r) => [r.wordId, r]));
        setWordPool((prev) =>
          prev.map((w) => {
            const updated = resultMap.get(w.id);
            if (!updated) return w;
            return {
              ...w,
              status: updated.nextStatus,
              familiarity: updated.familiarity,
              mistakeCount: updated.mistakeCount,
            };
          })
        );
      }
    } catch (err) {
      setQuizValidationMsg(err.message || '交卷判分失败，请稍后重试');
    } finally {
      setSubmittingQuiz(false);
    }
  }

  function handleRetryWrongOnly() {
    if (!quizReport?.results) return;
    const wrongIds = new Set(
      quizReport.results.filter((r) => !r.isCorrect).map((r) => r.wordId)
    );
    const wrongQuestions = questions
      .filter((q) => wrongIds.has(q.wordId))
      .map((q, idx) => ({ ...q, index: idx + 1 }));
    if (wrongQuestions.length === 0) return;
    setQuestions(wrongQuestions);
    setAnswers({});
    setQuizReport(null);
    setQuizValidationMsg('');
  }

  function jumpToPassageWithIds(ids, autoGenerate = false) {
    const cleanIds = [...new Set(ids)].slice(0, 8);
    let finalIds = cleanIds;
    if (finalIds.length < 3 && wordPool.length > 0) {
      finalIds = pickDefaultPassageIds(wordPool, finalIds);
    }
    if (quizReport?.results?.length) {
      setExtraSelectedWords((prev) => {
        const next = { ...prev };
        for (const r of quizReport.results) {
          if (r.wordId && !next[r.wordId]) {
            next[r.wordId] = {
              id: r.wordId,
              word: r.word,
              pos: r.pos || '',
              meaningZh: r.meaningZh || '',
              topic: r.topic || '',
            };
          }
        }
        return next;
      });
    }
    setSelectedWordIds(finalIds);
    setActiveTab('passage');
    setPassageError('');
    if (autoGenerate && finalIds.length >= 3) {
      triggerPassageGeneration(finalIds);
    }
  }

  function toggleWordSelection(wordId) {
    setPassageError('');
    setSelectedWordIds((prev) => {
      if (prev.includes(wordId)) {
        return prev.filter((id) => id !== wordId);
      }
      if (prev.length >= 8) {
        setPassageError('单篇微短文最多串联 8 个单词，可先移除一个再添加');
        return prev;
      }
      return [...prev, wordId];
    });
  }

  function applyQuickPreset(presetType) {
    setPassageError('');
    if (wordPool.length === 0) return;
    if (presetType === 'studied') {
      const studied = wordPool
        .filter((w) => w.status !== 'new')
        .sort((a, b) => a.familiarity - b.familiarity);
      const ids = [...studied, ...wordPool].slice(0, 5).map((w) => w.id);
      setSelectedWordIds([...new Set(ids)]);
    } else if (presetType === 'mistakes') {
      const mistakes = wordPool
        .filter((w) => w.mistakeCount > 0 || w.status === 'fuzzy')
        .sort((a, b) => b.mistakeCount - a.mistakeCount);
      const ids = [...mistakes, ...wordPool].slice(0, 5).map((w) => w.id);
      setSelectedWordIds([...new Set(ids)]);
    } else {
      const shuffled = [...wordPool].sort(() => Math.random() - 0.5);
      setSelectedWordIds(shuffled.slice(0, 5).map((w) => w.id));
    }
  }

  async function triggerPassageGeneration(overrideIds) {
    const targetIds = Array.isArray(overrideIds) ? overrideIds : selectedWordIds;
    if (generatingPassage) return;

    if (targetIds.length < 3 || targetIds.length > 8) {
      setPassageError('请选择 3 到 8 个六级核心词后再生成微短文');
      return;
    }

    setGeneratingPassage(true);
    setPassageError('');
    stopSpeaking();
    setReadingAloud(false);

    try {
      const data = await generatePracticePassage({
        wordIds: targetIds,
        theme: passageTheme,
        engine: passageEngine,
      });
      setCurrentPassage(data.session);
      if (data.session?.words?.length > 0) {
        setActiveInspectWordId(data.session.words[0].id);
      }
      if (data.summary && onSummaryUpdate) {
        onSummaryUpdate(data.summary);
      }
    } catch (err) {
      setPassageError(err.message || '生成串词微短文失败');
      if (passageEngine === 'custom_llm') {
        setLlmConfigOpen(true);
      }
    } finally {
      setGeneratingPassage(false);
    }
  }

  async function handleSaveLlmSettings(e, clearKey = false) {
    if (e) e.preventDefault();
    if (savingLlmConfig) return;

    setLlmConfigErr('');
    setLlmConfigMsg('');

    const trimmedUrl = llmBaseUrl.trim();
    if (trimmedUrl && !/^https?:\/\/.+/i.test(trimmedUrl)) {
      setLlmConfigErr('接口地址需以 http:// 或 https:// 开头');
      return;
    }

    setSavingLlmConfig(true);
    try {
      const data = await updateSettings({
        aiMode: passageEngine,
        llmBaseUrl: trimmedUrl,
        llmModel: llmModel.trim(),
        ...(clearKey
          ? { clearApiKey: true }
          : llmApiKeyInput.trim()
            ? { llmApiKey: llmApiKeyInput.trim() }
            : {}),
      });
      setHasSavedApiKey(Boolean(data.hasApiKey));
      setLlmApiKeyInput('');
      setLlmConfigMsg(
        clearKey
          ? '已清除本地保存的接口密钥'
          : '兼容接口配置已加密级隔离保存至本地 SQLite（密钥不明文回显）'
      );
      if (data.summary && onSummaryUpdate) {
        onSummaryUpdate(data.summary);
      }
    } catch (err) {
      setLlmConfigErr(err.message || '保存配置失败');
    } finally {
      setSavingLlmConfig(false);
    }
  }

  function handleReadPassageAloud() {
    if (!currentPassage?.passageEn) return;
    if (readingAloud) {
      stopSpeaking();
      setReadingAloud(false);
      return;
    }
    const ok = speakText(
      currentPassage.passageEn.replace(/\n+/g, ' '),
      accent,
      0.94
    );
    if (ok) {
      setReadingAloud(true);
    }
  }

  const activeInspectWord = useMemo(() => {
    if (!currentPassage?.words?.length) return null;
    return (
      currentPassage.words.find((w) => w.id === activeInspectWordId) ||
      currentPassage.words[0]
    );
  }, [currentPassage, activeInspectWordId]);

  useEffect(() => {
    if (currentPassage?.words?.length) {
      preloadWordAudioBatch(
        currentPassage.words.map((w) => w.word),
        accent
      );
    }
  }, [currentPassage, accent]);

  useEffect(() => {
    if (activeInspectWord?.word) {
      preloadWordAudio(activeInspectWord.word, accent, { highPriority: true });
    }
  }, [activeInspectWord?.word, accent]);

  const passageParagraphs = useMemo(() => {
    if (!currentPassage?.passageEn) return [];
    const enParts = String(currentPassage.passageEn)
      .split(/\n\s*\n/)
      .map((p) => p.trim())
      .filter(Boolean);
    const zhParts = String(currentPassage.passageZh || '')
      .split(/\n\s*\n/)
      .map((p) => p.trim())
      .filter(Boolean);
    return enParts.map((en, idx) => ({
      idx,
      en,
      zh: zhParts[idx] || (idx === enParts.length - 1 ? zhParts.slice(idx).join(' ') : ''),
      tokens: tokenizePassageWithWords(en, currentPassage.words || []),
    }));
  }, [currentPassage]);

  const studiedWords = summary?.studiedWords ?? 0;
  const totalWords = summary?.totalWords ?? 60;
  const mistakeCount = summary?.activeMistakeCount ?? summary?.mistakeCount ?? 0;
  const sessionsCount = summary?.sessionsCount ?? 0;

  return (
    <section className="page-section">
      {/* 顶部横幅与三项实战指标 */}
      <div className="hero-banner">
        <div>
          <div className="hero-badges">
            <span className="pill pill--sage">六级语境检验</span>
            <span className="pill pill--amber">语境迁移阅读</span>
          </div>
          <h1 className="hero-title">语境实战与 AI 串词</h1>
          <p className="hero-desc">
            在纯文字六级语境中做选词或拼写盲填，答错自动归入错词本；再将 3–8 个目标词一键编织为可划词精读的六级微短文。
          </p>
        </div>

        <div className="metric-strip">
          <div className="metric-box">
            <span className="metric-box__label">已学待检验</span>
            <strong className="metric-box__value">
              {studiedWords} / {totalWords} 词
            </strong>
          </div>
          <div className="metric-box">
            <span className="metric-box__label">错词与模糊词</span>
            <strong className="metric-box__value metric-box__value--amber">
              {mistakeCount} 词
            </strong>
          </div>
          <div className="metric-box">
            <span className="metric-box__label">实战与短文记录</span>
            <strong className="metric-box__value">{sessionsCount} 次</strong>
          </div>
        </div>
      </div>

      {/* 三大功能子视图切换栏 */}
      <div className="subtab-bar">
        <div className="segmented-control" role="tablist" aria-label="语境实战模式切换">
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'quiz'}
            className={`segmented-btn ${activeTab === 'quiz' ? 'segmented-btn--active' : ''}`}
            onClick={() => setActiveTab('quiz')}
          >
            语境填空
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'passage'}
            className={`segmented-btn ${activeTab === 'passage' ? 'segmented-btn--active' : ''}`}
            onClick={() => setActiveTab('passage')}
          >
            AI 串词
            {selectedWordIds.length > 0 ? (
              <span className="segmented-count">{selectedWordIds.length}</span>
            ) : null}
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'history'}
            className={`segmented-btn ${activeTab === 'history' ? 'segmented-btn--active' : ''}`}
            onClick={() => setActiveTab('history')}
          >
            练习记录
            {sessionsCount > 0 ? (
              <span className="segmented-count">{sessionsCount}</span>
            ) : null}
          </button>
        </div>
      </div>

      {/* ==================== 子视图 1：脱图语境填空 ==================== */}
      {activeTab === 'quiz' ? (
        <div className="practice-stack">
          {/* 精简 1 行工具栏 + 可折叠筛选抽屉 */}
          <div className="card toolbar-card toolbar-card--compact">
            <div className="practice-toolbar-row">
              <div className="goal-picker" aria-label="答题题型">
                <button
                  type="button"
                  className={`goal-chip ${quizMode === 'choice' ? 'goal-chip--active' : ''}`}
                  onClick={() => setQuizMode('choice')}
                >
                  四选一
                </button>
                <button
                  type="button"
                  className={`goal-chip ${quizMode === 'spell' ? 'goal-chip--active' : ''}`}
                  onClick={() => setQuizMode('spell')}
                >
                  拼写盲填
                </button>
              </div>

              <div className="practice-toolbar-controls">
                <button
                  type="button"
                  className={`btn btn--sm ${quizFilterOpen || quizTopic !== '全部' ? 'btn--subtle' : 'btn--ghost'}`}
                  onClick={() => setQuizFilterOpen((v) => !v)}
                >
                  筛选{quizTopic !== '全部' ? ` · ${quizTopic}` : ''} {quizFilterOpen ? '▴' : '▾'}
                </button>
                <button
                  type="button"
                  className="btn btn--sm btn--subtle"
                  disabled={loadingQuiz}
                  onClick={() =>
                    loadCandidates({
                      count: quizCount,
                      source: quizSource,
                      topic: quizTopic,
                      preservePassageSelection: true,
                    })
                  }
                >
                  换一组
                </button>
              </div>
            </div>

            {quizFilterOpen ? (
              <div className="hub-drawer" style={{ marginTop: 8 }}>
                <div className="practice-toolbar-row">
                  <div className="filter-chips" role="group" aria-label="抽词来源">
                    {SOURCE_OPTIONS.map((opt) => (
                      <button
                        key={opt.key}
                        type="button"
                        className={`chip ${quizSource === opt.key ? 'chip--active' : ''}`}
                        onClick={() => {
                          setQuizSource(opt.key);
                          loadCandidates({
                            count: quizCount,
                            source: opt.key,
                            topic: quizTopic,
                            preservePassageSelection: true,
                          });
                        }}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>

                  <div className="goal-picker" aria-label="题目数量">
                    <span className="muted-text">题量：</span>
                    {COUNT_OPTIONS.map((num) => (
                      <button
                        key={num}
                        type="button"
                        className={`goal-chip ${quizCount === num ? 'goal-chip--active' : ''}`}
                        onClick={() => {
                          setQuizCount(num);
                          loadCandidates({
                            count: num,
                            source: quizSource,
                            topic: quizTopic,
                            preservePassageSelection: true,
                          });
                        }}
                      >
                        {num} 题
                      </button>
                    ))}
                    {quizMode === 'choice' ? (
                      <button
                        type="button"
                        className={`btn btn--sm ${showOptionMeaning ? 'btn--subtle' : 'btn--ghost'}`}
                        onClick={() => setShowOptionMeaning((v) => !v)}
                      >
                        {showOptionMeaning ? '隐藏释义' : '选项释义'}
                      </button>
                    ) : null}
                  </div>
                </div>

                <div className="filter-chips" role="group" aria-label="六级话题筛选">
                  {TOPICS.map((t) => (
                    <button
                      key={t}
                      type="button"
                      className={`chip ${quizTopic === t ? 'chip--active' : ''}`}
                      onClick={() => {
                        setQuizTopic(t);
                        loadCandidates({
                          count: quizCount,
                          source: quizSource,
                          topic: t,
                          preservePassageSelection: true,
                        });
                      }}
                    >
                      {t === '全部' ? '全部分类' : t}
                    </button>
                  ))}
                </div>
              </div>
            ) : null}
          </div>

          {filledWithNewCount > 0 && !quizReport && !loadingQuiz && !quizError ? (
            <div className="feedback-banner">
              <div className="feedback-banner__main">
                <span className="pill pill--amber">智能补齐提示</span>
                <span>
                  当前筛选范围内已学或错词不足 {quizCount} 个，已自动补充{' '}
                  <strong>{filledWithNewCount}</strong> 个高频新词组成完整语境测验卷。
                </span>
              </div>
            </div>
          ) : null}

          {/* 三态与测验主内容 */}
          {loadingQuiz ? (
            <div className="card state-card">
              <div className="spinner" />
              <p>正在抽取六级真题语境填空题并生成同词性干扰项...</p>
            </div>
          ) : quizError ? (
            <div className="card state-card state-card--error">
              <h3>语境题库加载失败</h3>
              <p>{quizError}</p>
              <button
                type="button"
                className="btn btn--primary"
                onClick={() =>
                  loadCandidates({
                    count: quizCount,
                    source: quizSource,
                    topic: quizTopic,
                    preservePassageSelection: true,
                  })
                }
              >
                重新加载测验
              </button>
            </div>
          ) : questions.length === 0 ? (
            <div className="card state-card">
              <span className="pill pill--neutral">暂无匹配题目</span>
              <h3>当前话题下没有可抽取的词汇</h3>
              <p className="muted-text">请切换回“全部”话题或前往今日背词开启新词学习。</p>
              <button
                type="button"
                className="btn btn--primary"
                onClick={() => {
                  setQuizTopic('全部');
                  loadCandidates({
                    count: quizCount,
                    source: 'all',
                    topic: '全部',
                    preservePassageSelection: true,
                  });
                }}
              >
                查看全部话题题目
              </button>
            </div>
          ) : quizReport ? (
            /* ===== 交卷后判分报告与记忆曲线联动反馈 ===== */
            <div className="practice-stack">
              <div className="card quiz-report-hero">
                <div className="quiz-report-hero__top">
                  <div>
                    <div className="hero-badges">
                      <span className="pill pill--sage">测验记录 #{quizReport.sessionId}</span>
                      <span className="pill pill--neutral">{quizReport.topic}</span>
                    </div>
                    <h2 className="quiz-report-hero__title">
                      本次得分 {quizReport.score} / {quizReport.total}（正确率 {quizReport.accuracy}%）
                    </h2>
                    <p className="hero-desc">
                      {quizReport.wrongCount === 0
                        ? '全对通关！所有答对的单词已按记忆曲线延长下次复习间隔。'
                        : `答对的 ${quizReport.score} 词已推进记忆曲线；答错的 ${quizReport.wrongCount} 词已自动记入错词本（错误次数 +1）并安排 10 分钟内回炉巩固。`}
                    </p>
                  </div>

                  <div className="quiz-score-badge">
                    <strong>{quizReport.accuracy}%</strong>
                    <span>语境测验正确率</span>
                  </div>
                </div>

                <div className="quiz-report-actions">
                  <button
                    type="button"
                    className="btn btn--primary"
                    onClick={() =>
                      jumpToPassageWithIds(
                        quizReport.results.map((r) => r.wordId),
                        true
                      )
                    }
                  >
                    用本套测验词生成 AI 六级微短文 →
                  </button>
                  {quizReport.wrongCount > 0 ? (
                    <button
                      type="button"
                      className="btn btn--danger-soft"
                      onClick={handleRetryWrongOnly}
                    >
                      仅拿 {quizReport.wrongCount} 道错题重测一遍
                    </button>
                  ) : null}
                  <button
                    type="button"
                    className="btn btn--subtle"
                    onClick={() =>
                      loadCandidates({
                        count: quizCount,
                        source: quizSource,
                        topic: quizTopic,
                        preservePassageSelection: true,
                      })
                    }
                  >
                    再抽一组新题
                  </button>
                </div>
              </div>

              <div className="quiz-result-list">
                {quizReport.results.map((item, idx) => {
                  const st = STATUS_META[item.nextStatus] || STATUS_META.learning;
                  return (
                    <article
                      key={item.wordId}
                      className={`card quiz-result-card ${
                        item.isCorrect ? 'quiz-result-card--ok' : 'quiz-result-card--err'
                      }`}
                    >
                      <div className="quiz-result-card__head">
                        <div className="quiz-result-card__title-group">
                          <span
                            className={`pill ${
                              item.isCorrect ? 'pill--sage' : 'pill--danger'
                            }`}
                          >
                            {item.isCorrect ? `第 ${idx + 1} 题 · 正确` : `第 ${idx + 1} 题 · 答错已入错词本`}
                          </span>
                          <strong className="quiz-result-word">{item.word}</strong>
                          <span className="muted-text">
                            {accent === 'uk' ? item.phoneticUk : item.phoneticUs} · {item.pos}
                          </span>
                          <button
                            type="button"
                            className="btn btn--sm btn--subtle"
                            onClick={() => speakText(item.word, accent)}
                          >
                            听单词
                          </button>
                          {nativeTtsReady ? (
                            <button
                              type="button"
                              className="btn btn--sm btn--ghost"
                              onClick={() => speakText(item.filledSentence, accent)}
                            >
                              读整句
                            </button>
                          ) : null}
                        </div>

                        <div className="quiz-result-card__sm2">
                          <span className={`status-tag status-tag--${st.tone}`}>
                            {st.label} {item.familiarity}%
                          </span>
                          <span className="muted-text">下次复习：{item.nextReviewLabel}</span>
                        </div>
                      </div>

                      <p className="quiz-filled-sentence">{item.filledSentence}</p>

                      {!item.isCorrect ? (
                        <p className="quiz-wrong-compare">
                          你的作答：<strong>{item.userAnswer || '（未填写）'}</strong> → 正确拼写：
                          <strong className="text-sage">{item.word}</strong>
                        </p>
                      ) : item.matchedInflection ? (
                        <p className="muted-text">
                          已识别词形变化「{item.userAnswer}」，对应词库词条原形为{' '}
                          <strong>{item.word}</strong>。
                        </p>
                      ) : null}

                      <div className="quiz-explain-grid">
                        <div>
                          <span className="quiz-explain-label">核心释义</span>
                          <p>{item.meaningZh}</p>
                        </div>
                        <div>
                          <span className="quiz-explain-label">词根与助记</span>
                          <p>
                            {item.rootBreakdown}（{item.mnemonic}）
                          </p>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            </div>
          ) : (
            /* ===== 交卷前无图答题卡 ===== */
            <form className="practice-stack" onSubmit={handleQuizSubmit}>
              <div className="quiz-question-list">
                {questions.map((q) => {
                  const currentVal = String(answers[q.wordId] || '');
                  const parts = String(q.blankSentence || '').split('____');
                  return (
                    <article key={q.wordId} className="card quiz-card">
                      <div className="quiz-card__meta">
                        <div className="quiz-card__badges">
                          <span className="pill pill--neutral">语境实战 · 第 {q.index} 题</span>
                          <span className="pill pill--sage">{q.topic}</span>
                          <span className="muted-text">
                            目标词性：{q.pos} · {q.cefrTag}
                          </span>
                        </div>
                        {currentVal.trim() ? (
                          <span className="text-sage quiz-answered-tag">已作答</span>
                        ) : (
                          <span className="muted-text">待作答</span>
                        )}
                      </div>

                      <p className="quiz-sentence">
                        {parts[0]}
                        <span
                          className={`quiz-blank-slot ${
                            currentVal.trim() ? 'quiz-blank-slot--filled' : ''
                          }`}
                        >
                          {currentVal.trim() || '________'}
                        </span>
                        {parts.slice(1).join('____')}
                      </p>

                      {quizMode === 'choice' ? (
                        <div className="quiz-options-grid" role="radiogroup" aria-label={`第 ${q.index} 题选项`}>
                          {q.options.map((opt, optIdx) => {
                            const selected = currentVal === opt.word;
                            return (
                              <button
                                key={opt.word}
                                type="button"
                                className={`quiz-option-btn ${
                                  selected ? 'quiz-option-btn--selected' : ''
                                }`}
                                onClick={() => handleAnswerChange(q.wordId, opt.word)}
                              >
                                <span className="quiz-option-letter">
                                  {OPTION_LETTERS[optIdx] || '•'}
                                </span>
                                <span className="quiz-option-body">
                                  <strong>
                                    {opt.word} <small>{opt.pos}</small>
                                  </strong>
                                  {showOptionMeaning ? (
                                    <span className="quiz-option-meaning">{opt.meaningZh}</span>
                                  ) : null}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      ) : (
                        <div className="quiz-spell-box">
                          <div className="quiz-spell-hint">
                            拼写骨架提示：<code>{q.spellingHint}</code>
                          </div>
                          <input
                            type="text"
                            className="text-input quiz-spell-input"
                            placeholder="输入英文单词"
                            value={currentVal}
                            autoComplete="off"
                            spellCheck="false"
                            onChange={(e) => handleAnswerChange(q.wordId, e.target.value)}
                          />
                        </div>
                      )}
                    </article>
                  );
                })}
              </div>

              <div className="card quiz-submit-bar">
                <div>
                  <strong>
                    答题进度：{answeredCount} / {questions.length} 题
                  </strong>
                  {quizValidationMsg ? (
                    <p className="form-error-text">{quizValidationMsg}</p>
                  ) : (
                    <p className="muted-text">交卷自动更新记忆曲线，错题自动归入错词本。</p>
                  )}
                </div>

                <div className="quiz-submit-bar__actions">
                  <button
                    type="button"
                    className="btn btn--ghost"
                    onClick={() =>
                      jumpToPassageWithIds(
                        questions.map((q) => q.wordId),
                        false
                      )
                    }
                  >
                    先去串词阅读
                  </button>
                  <button
                    type="submit"
                    className="btn btn--primary"
                    disabled={submittingQuiz}
                  >
                    {submittingQuiz ? '判分中...' : '交卷判分'}
                  </button>
                </div>
              </div>
            </form>
          )}
        </div>
      ) : null}

      {/* ==================== 子视图 2：AI 串词六级微短文 ==================== */}
      {activeTab === 'passage' ? (
        <div className="practice-stack">
          <div className="card passage-composer-card">
            <div className="passage-composer-head">
              <div>
                <h2 className="section-subtitle">选 3–8 词生成六级微短文</h2>
                <p className="muted-text">
                  {browserMode
                    ? '一键将所选六级词汇编织为两段式六级阅读短文，支持点击生词发音与划词精读。'
                    : '默认免 Key 离线秒出两段式六级阅读短文，也支持按需接入标准兼容接口定制。'}
                </p>
              </div>

              {!browserMode ? (
                <div className="passage-engine-controls">
                  <div className="goal-picker" role="group" aria-label="串词引擎选择">
                    <button
                      type="button"
                      className={`goal-chip ${
                        passageEngine === 'builtin' ? 'goal-chip--active' : ''
                      }`}
                      onClick={() => setPassageEngine('builtin')}
                    >
                      内置免 Key 引擎
                    </button>
                    <button
                      type="button"
                      className={`goal-chip ${
                        passageEngine === 'custom_llm' ? 'goal-chip--active' : ''
                      }`}
                      onClick={() => setPassageEngine('custom_llm')}
                    >
                      标准大模型兼容接口
                    </button>
                  </div>

                  <button
                    type="button"
                    className={`btn btn--sm ${llmConfigOpen ? 'btn--subtle' : 'btn--ghost'}`}
                    onClick={() => {
                      setLlmConfigOpen((v) => !v);
                      setLlmConfigErr('');
                      setLlmConfigMsg('');
                    }}
                  >
                    {llmConfigOpen ? '收起接口配置' : '配置兼容接口'}
                  </button>
                </div>
              ) : null}
            </div>

            {/* 可选标准大模型兼容接口配置面板（仅本地全栈模式开放） */}
            {!browserMode && llmConfigOpen ? (
              <form className="llm-config-drawer" onSubmit={(e) => handleSaveLlmSettings(e, false)}>
                <div className="llm-config-drawer__head">
                  <strong>可选外部标准大模型兼容接口配置（本地存储，零云端上传）</strong>
                  <span className={`pill ${hasSavedApiKey ? 'pill--sage' : 'pill--neutral'}`}>
                    {hasSavedApiKey ? '本地已存密钥（不明文回显）' : '当前未保存密钥'}
                  </span>
                </div>
                <div className="llm-config-grid">
                  <label className="plan-field">
                    <span>兼容接口地址（Base URL）</span>
                    <input
                      type="url"
                      className="text-input"
                      placeholder="例如 https://api.example.com/v1"
                      value={llmBaseUrl}
                      onChange={(e) => setLlmBaseUrl(e.target.value)}
                    />
                  </label>
                  <label className="plan-field">
                    <span>模型名称（Model）</span>
                    <input
                      type="text"
                      className="text-input"
                      placeholder="例如 chat-model"
                      value={llmModel}
                      onChange={(e) => setLlmModel(e.target.value)}
                    />
                  </label>
                  <label className="plan-field">
                    <span>接口密钥（API Key）</span>
                    <input
                      type="password"
                      className="text-input"
                      placeholder={
                        hasSavedApiKey
                          ? '已保存密钥，留空不变'
                          : '输入密钥（仅存本地）'
                      }
                      value={llmApiKeyInput}
                      onChange={(e) => setLlmApiKeyInput(e.target.value)}
                    />
                  </label>
                </div>

                {llmConfigErr ? <p className="form-error-text">{llmConfigErr}</p> : null}
                {llmConfigMsg ? <p className="form-ok-text">{llmConfigMsg}</p> : null}

                <div className="llm-config-actions">
                  <button
                    type="submit"
                    className="btn btn--sm btn--primary"
                    disabled={savingLlmConfig}
                  >
                    {savingLlmConfig ? '保存中...' : '保存接口配置'}
                  </button>
                  {hasSavedApiKey ? (
                    <button
                      type="button"
                      className="btn btn--sm btn--danger-soft"
                      disabled={savingLlmConfig}
                      onClick={(e) => handleSaveLlmSettings(e, true)}
                    >
                      清除已存密钥
                    </button>
                  ) : null}
                </div>
              </form>
            ) : null}

            {/* 主题选择 */}
            <div className="passage-theme-row">
              <span className="muted-text">短文主题：</span>
              <div className="filter-chips">
                {themes.map((t) => (
                  <button
                    key={t.key}
                    type="button"
                    className={`chip ${passageTheme === t.key ? 'chip--active' : ''}`}
                    onClick={() => setPassageTheme(t.key)}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
            </div>

            {/* 已选单词胶囊与快捷组词 */}
            <div className="selected-words-box">
              <div className="selected-words-box__head">
                <strong>
                  已选串联词汇（{selectedWords.length} / 8 词，至少 3 词）
                </strong>
                <div className="selected-words-presets">
                  <button
                    type="button"
                    className="btn btn--sm btn--ghost"
                    onClick={() => applyQuickPreset('studied')}
                  >
                    选最近已学 5 词
                  </button>
                  <button
                    type="button"
                    className="btn btn--sm btn--ghost"
                    onClick={() => applyQuickPreset('mistakes')}
                  >
                    选错词/模糊 5 词
                  </button>
                  <button
                    type="button"
                    className="btn btn--sm btn--ghost"
                    onClick={() => applyQuickPreset('random')}
                  >
                    随机抽 5 词
                  </button>
                    <button
                      type="button"
                      className="btn btn--sm btn--subtle"
                      onClick={() => setPickerOpen((v) => !v)}
                    >
                      {pickerOpen ? '收起自选' : '从词库自选'}
                    </button>
                  </div>
                </div>

                {selectedWords.length === 0 ? (
                  <p className="muted-text">尚未选词，可点击上方快捷组词或从词库勾选。</p>
                ) : (
                <div className="selected-word-pills">
                  {selectedWords.map((w) => (
                    <span key={w.id} className="selected-word-pill">
                      <strong>{w.word}</strong>
                      <small>{w.pos}</small>
                      <button
                        type="button"
                        aria-label={`移除 ${w.word}`}
                        onClick={() => toggleWordSelection(w.id)}
                      >
                        ×
                      </button>
                    </span>
                  ))}
                </div>
              )}

              {pickerOpen ? (
                <div className="word-picker-panel">
                  <div className="word-picker-panel__bar">
                    <input
                      type="search"
                      className="text-input"
                      placeholder="搜英文单词或中文释义"
                      value={pickerSearch}
                      onChange={(e) => setPickerSearch(e.target.value)}
                    />
                    <div className="filter-chips">
                      {TOPICS.map((t) => (
                        <button
                          key={t}
                          type="button"
                          className={`chip ${pickerTopic === t ? 'chip--active' : ''}`}
                          onClick={() => setPickerTopic(t)}
                        >
                          {t === '全部' ? '全部分类' : t}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="word-picker-grid">
                    {filteredPool.map((w) => {
                      const active = selectedWordIds.includes(w.id);
                      const st = STATUS_META[w.status] || STATUS_META.new;
                      return (
                        <button
                          key={w.id}
                          type="button"
                          className={`picker-word-btn ${
                            active ? 'picker-word-btn--active' : ''
                          }`}
                          onClick={() => toggleWordSelection(w.id)}
                        >
                          <div className="picker-word-btn__top">
                            <strong>{w.word}</strong>
                            <span className={`status-tag status-tag--${st.tone}`}>
                              {st.label}
                            </span>
                          </div>
                          <div className="picker-word-btn__meaning">
                            {w.pos} {w.meaningZh}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ) : null}
            </div>

            {passageError ? <p className="form-error-text">{passageError}</p> : null}

            <div className="passage-generate-bar">
              <span className="muted-text">生成后点击文内高亮目标词即可听音与精读。</span>
              <button
                type="button"
                className="btn btn--primary"
                disabled={generatingPassage || selectedWordIds.length < 3}
                onClick={() => triggerPassageGeneration()}
              >
                {generatingPassage ? '生成中...' : '生成六级微短文'}
              </button>
            </div>
          </div>

          {/* 微短文沉浸阅读与点击划词精读卡 */}
          {generatingPassage ? (
            <div className="card state-card">
              <div className="spinner" />
              <p>正在将 {selectedWordIds.length} 个目标词编织为六级阅读风格短文并生成中译...</p>
            </div>
          ) : currentPassage ? (
            <div className="passage-reader-layout">
              <article className="card passage-article-card">
                <div className="passage-article-head">
                  <div>
                    <div className="hero-badges">
                      <span className="pill pill--sage">{currentPassage.topic}</span>
                      <span className="pill pill--amber">
                        {currentPassage.aiSource === 'mcp'
                          ? 'MCP 智能体调用生成'
                          : currentPassage.aiSource === 'llm'
                            ? '标准大模型兼容接口生成'
                            : 'AI 语境编织'}
                      </span>
                      <span className="muted-text">
                        记录 #{currentPassage.id} · {formatShortTime(currentPassage.createdAt)}
                      </span>
                    </div>
                    <h3 className="passage-article-title">六级语境微短文</h3>
                  </div>

                  <div className="passage-article-tools">
                    <button
                      type="button"
                      className="btn btn--sm btn--subtle"
                      onClick={() => setBilingualView((v) => !v)}
                    >
                      {bilingualView ? '切换纯英文沉浸' : '显示中英分段对照'}
                    </button>
                    {nativeTtsReady ? (
                      <button
                        type="button"
                        className="btn btn--sm btn--ghost"
                        onClick={handleReadPassageAloud}
                      >
                        {readingAloud ? '停止朗读' : '朗读全文'}
                      </button>
                    ) : null}
                  </div>
                </div>

                <div className="passage-paragraphs">
                  {passageParagraphs.map((para) => (
                    <div key={para.idx} className="passage-para-block">
                      <p className="passage-en-para">
                        {para.tokens.map((tok) =>
                          tok.wordItem ? (
                            <button
                              key={tok.key}
                              type="button"
                              className={`passage-word-hit ${
                                activeInspectWord?.id === tok.wordItem.id
                                  ? 'passage-word-hit--active'
                                  : ''
                              }`}
                              onClick={() => {
                                setActiveInspectWordId(tok.wordItem.id);
                                speakText(tok.wordItem.word, accent);
                              }}
                            >
                              {tok.text}
                            </button>
                          ) : (
                            <React.Fragment key={tok.key}>{tok.text}</React.Fragment>
                          )
                        )}
                      </p>
                      {bilingualView && para.zh ? (
                        <p className="passage-zh-para">{para.zh}</p>
                      ) : null}
                    </div>
                  ))}
                </div>
              </article>

              {/* 右侧/下方：划词精读解析面板 */}
              {activeInspectWord ? (
                <aside className="card passage-inspect-card" aria-label="划词精读解析">
                  <div className="passage-inspect-head">
                    <span className="pill pill--sage">划词精读卡片</span>
                    <span className="muted-text">{activeInspectWord.topic}</span>
                  </div>

                  <div className="passage-inspect-word-row">
                    <div>
                      <h4 className="passage-inspect-word">{activeInspectWord.word}</h4>
                      <span className="muted-text">
                        {accent === 'uk'
                          ? activeInspectWord.phoneticUk
                          : activeInspectWord.phoneticUs}{' '}
                        · {activeInspectWord.pos}
                      </span>
                    </div>
                    <button
                      type="button"
                      className="btn btn--sm btn--subtle"
                      onClick={() => speakText(activeInspectWord.word, accent)}
                    >
                      发音
                    </button>
                  </div>

                  <p className="passage-inspect-meaning">{activeInspectWord.meaningZh}</p>

                  {activeInspectWord.rootBreakdown ? (
                    <div className="passage-inspect-block">
                      <span>词根拆解</span>
                      <p>{activeInspectWord.rootBreakdown}</p>
                    </div>
                  ) : null}

                  {activeInspectWord.mnemonic ? (
                    <div className="passage-inspect-block">
                      <span>助记锚点</span>
                      <p>{activeInspectWord.mnemonic}</p>
                    </div>
                  ) : null}

                  <div className="passage-inspect-chips">
                    <span className="muted-text">本篇串联词表（点击切换）：</span>
                    <div className="filter-chips">
                      {(currentPassage.words || []).map((w) => (
                        <button
                          key={w.id}
                          type="button"
                          className={`chip ${
                            activeInspectWord.id === w.id ? 'chip--active' : ''
                          }`}
                          onClick={() => setActiveInspectWordId(w.id)}
                        >
                          {w.word}
                        </button>
                      ))}
                    </div>
                  </div>
                </aside>
              ) : null}
            </div>
          ) : (
            <div className="card state-card">
              <span className="pill pill--amber">语境迁移阅读</span>
              <h3>点击上方「生成六级串词微短文」开启沉浸式阅读</h3>
              <p className="muted-text">
                系统已为你预填 {selectedWordIds.length} 个重点词；生成后点击文内任意高亮目标词即可实时听发音、看词根与释义。
              </p>
            </div>
          )}
        </div>
      ) : null}

      {/* ==================== 子视图 3：实战与短文历史记录 ==================== */}
      {activeTab === 'history' ? (
        <div className="practice-stack">
          <div className="card toolbar-card toolbar-card--compact">
            <div className="practice-toolbar-row">
              <div className="filter-chips" role="group" aria-label="记录类型筛选">
                {[
                  { key: 'all', label: '全部记录' },
                  { key: 'passage', label: 'AI 串词微短文' },
                  { key: 'quiz', label: '语境填空测验' },
                ].map((tab) => (
                  <button
                    key={tab.key}
                    type="button"
                    className={`chip ${historyFilter === tab.key ? 'chip--active' : ''}`}
                    onClick={() => setHistoryFilter(tab.key)}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              <div className="practice-toolbar-controls">
                <span className="muted-text">共 {sessionsTotal} 条本地持久化记录</span>
                <button
                  type="button"
                  className="btn btn--sm btn--ghost"
                  disabled={loadingHistory}
                  onClick={() => loadSessions(historyFilter)}
                >
                  刷新记录
                </button>
              </div>
            </div>
          </div>

          {loadingHistory ? (
            <div className="card state-card">
              <div className="spinner" />
              <p>正在加载练习与短文记录...</p>
            </div>
          ) : historyError ? (
            <div className="card state-card state-card--error">
              <h3>历史记录加载失败</h3>
              <p>{historyError}</p>
              <button
                type="button"
                className="btn btn--primary"
                onClick={() => loadSessions(historyFilter)}
              >
                重试读取
              </button>
            </div>
          ) : sessions.length === 0 ? (
            <div className="card state-card">
              <span className="pill pill--neutral">暂无历史记录</span>
              <h3>还没有保存过语境测验或串词短文</h3>
              <p className="muted-text">
                完成一次语境填空交卷或生成一篇六级微短文，记录就会自动保存在这里。
              </p>
              <div className="empty-actions">
                <button
                  type="button"
                  className="btn btn--primary"
                  onClick={() => setActiveTab('quiz')}
                >
                  去做六级语境填空
                </button>
                <button
                  type="button"
                  className="btn btn--subtle"
                  onClick={() => setActiveTab('passage')}
                >
                  生成第一篇串词微短文
                </button>
              </div>
            </div>
          ) : (
            <div className="history-session-list">
              {sessions.map((s) => {
                const isPassage = s.sessionType === 'passage';
                const accuracy =
                  s.total > 0 ? Math.round((s.score / s.total) * 100) : 0;
                return (
                  <article key={s.id} className="card history-session-card">
                    <div className="history-session-card__head">
                      <div className="hero-badges">
                        <span
                          className={`pill ${
                            isPassage ? 'pill--amber' : 'pill--sage'
                          }`}
                        >
                          {isPassage ? 'AI 串词微短文' : '语境填空测验'}
                        </span>
                        <strong>{s.topic}</strong>
                        <span className="muted-text">
                          #{s.id} · {formatShortTime(s.createdAt)}
                        </span>
                      </div>

                      {isPassage ? (
                        <span className="pill pill--neutral">
                          {s.aiSource === 'mcp'
                            ? 'MCP 智能体生成'
                            : s.aiSource === 'llm'
                              ? '兼容大模型'
                              : 'AI 语境编织'}{' '}
                          · {s.total} 词
                        </span>
                      ) : (
                        <span
                          className={`pill ${
                            accuracy >= 80 ? 'pill--sage' : 'pill--amber'
                          }`}
                        >
                          得分 {s.score}/{s.total}（{accuracy}%）
                        </span>
                      )}
                    </div>

                    <div className="history-word-chips">
                      {(s.words || []).map((w) => (
                        <span key={w.id} className="chip">
                          {w.word} <small>{w.pos}</small>
                        </span>
                      ))}
                    </div>

                    {isPassage && s.passageEn ? (
                      <p className="history-passage-preview">
                        {s.passageEn.replace(/\s+/g, ' ').slice(0, 180)}...
                      </p>
                    ) : null}

                    <div className="history-session-card__actions">
                      {isPassage ? (
                        <button
                          type="button"
                          className="btn btn--sm btn--primary"
                          onClick={() => {
                            setCurrentPassage(s);
                            if (s.words?.length > 0) {
                              setActiveInspectWordId(s.words[0].id);
                              setSelectedWordIds(s.words.map((w) => w.id));
                            }
                            setActiveTab('passage');
                          }}
                        >
                          打开划词精读与朗读 →
                        </button>
                      ) : (
                        <button
                          type="button"
                          className="btn btn--sm btn--subtle"
                          onClick={() =>
                            jumpToPassageWithIds(
                              (s.words || []).map((w) => w.id),
                              false
                            )
                          }
                        >
                          用本组测验词生成微短文 →
                        </button>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      ) : null}
    </section>
  );
}
