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
  { key: 'auto', label: '自动匹配主题' },
  { key: '校园与学术成长', label: '校园与学术成长' },
  { key: '科技与理性创新', label: '科技与理性创新' },
  { key: '生态与可持续发展', label: '生态与可持续发展' },
  { key: '经济与社会治理', label: '经济与社会治理' },
];

const OPTION_LETTERS = ['A', 'B', 'C', 'D'];

export default function PracticePage({
  summary,
  seedWordIds = [],
  onImmersiveChange,
  onSummaryUpdate,
  onNavigate,
}) {
  const accent = summary?.accent || 'us';
  const browserMode = isBrowserStandaloneMode();

  // 子页视图：hub（一屏主页） | quiz（沉浸一题一屏填空） | passage_compose（组词页） | passage_reader（精读页） | history（练习记录）
  const [view, setView] = useState('hub');
  const [readerReturnView, setReaderReturnView] = useState('passage_compose');

  // ===== 语境填空配置与答题状态 =====
  const [quizSource, setQuizSource] = useState('studied');
  const [quizTopic, setQuizTopic] = useState('全部');
  const [quizCount, setQuizCount] = useState(5);
  const [quizMode, setQuizMode] = useState('choice'); // 'choice' | 'spell'
  const [showOptionMeaning, setShowOptionMeaning] = useState(false);
  const [quizFilterOpen, setQuizFilterOpen] = useState(false);

  const [loadingQuiz, setLoadingQuiz] = useState(false);
  const [quizError, setQuizError] = useState('');
  const [questions, setQuestions] = useState([]);
  const [quizIndex, setQuizIndex] = useState(0);
  const [answers, setAnswers] = useState({});
  const [quizValidationMsg, setQuizValidationMsg] = useState('');
  const [submittingQuiz, setSubmittingQuiz] = useState(false);
  const [quizReport, setQuizReport] = useState(null);

  // ===== AI 串词微短文状态 =====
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
  const [inspectSheetWordId, setInspectSheetWordId] = useState(null);
  const [readingAloud, setReadingAloud] = useState(false);
  const nativeTtsReady = hasNativeEnglishTTS();

  // 可选外部大模型接口（仅本地全栈模式折叠展示）
  const [llmBaseUrl, setLlmBaseUrl] = useState('');
  const [llmModel, setLlmModel] = useState('');
  const [llmApiKeyInput, setLlmApiKeyInput] = useState('');
  const [hasSavedApiKey, setHasSavedApiKey] = useState(Boolean(summary?.hasApiKey));
  const [savingLlmConfig, setSavingLlmConfig] = useState(false);
  const [llmConfigMsg, setLlmConfigMsg] = useState('');
  const [llmConfigErr, setLlmConfigErr] = useState('');

  // ===== 练习记录状态 =====
  const [historyFilter, setHistoryFilter] = useState('all');
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [historyError, setHistoryError] = useState('');
  const [sessions, setSessions] = useState([]);
  const [sessionsTotal, setSessionsTotal] = useState(0);

  // 同步沉浸全屏态（答题时隐藏顶部/底部栏）
  useEffect(() => {
    if (onImmersiveChange) {
      onImmersiveChange(view === 'quiz');
    }
  }, [view, onImmersiveChange]);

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
      if (onImmersiveChange) onImmersiveChange(false);
    };
  }, [onImmersiveChange]);

  const pickDefaultPassageIds = useCallback((pool, preferredSeedIds = []) => {
    if (!Array.isArray(pool) || pool.length === 0) return [];
    const poolIdSet = new Set(pool.map((w) => w.id));
    const validSeeds = preferredSeedIds.filter((id) => poolIdSet.has(id)).slice(0, 8);
    if (validSeeds.length >= 3) return validSeeds;

    const studied = pool
      .filter((w) => w.status !== 'new' || w.isPinned || w.isCustom)
      .sort(
        (a, b) =>
          Number(Boolean(b.isPinned)) - Number(Boolean(a.isPinned)) ||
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
      setQuizIndex(0);
      setAnswers({});
      try {
        const data = await fetchPracticeCandidates({ count, source, topic });
        setQuestions(data.questions || []);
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
        return data.questions || [];
      } catch (err) {
        setQuizError(err.message || '加载语境实战题库失败');
        return [];
      } finally {
        setLoadingQuiz(false);
      }
    },
    [pickDefaultPassageIds, quizCount, quizSource, quizTopic, seedWordIds]
  );

  // 初始化预载词池与默认题组（保证点击「开始语境填空」秒进）
  useEffect(() => {
    loadCandidates({
      count: quizCount,
      source: quizSource,
      topic: quizTopic,
      preservePassageSelection: false,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [seedWordIds]);

  const loadSessions = useCallback(
    async (typeFilter = historyFilter) => {
      setLoadingHistory(true);
      setHistoryError('');
      try {
        const data = await fetchStudySessions({ type: typeFilter, limit: 25 });
        setSessions(data.items || []);
        setSessionsTotal(Number(data.totalCount || 0));
      } catch (err) {
        setHistoryError(err.message || '加载练习记录失败');
      } finally {
        setLoadingHistory(false);
      }
    },
    [historyFilter]
  );

  useEffect(() => {
    if (view === 'history') {
      loadSessions(historyFilter);
    }
  }, [view, historyFilter, loadSessions]);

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
    if (kw && remoteSearchPool.length > 0) return remoteSearchPool;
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

  function goView(nextView) {
    stopSpeaking();
    setReadingAloud(false);
    setInspectSheetWordId(null);
    setView(nextView);
    window.scrollTo({ top: 0, behavior: 'auto' });
  }

  async function startImmersiveQuiz() {
    goView('quiz');
    await loadCandidates({
      count: quizCount,
      source: quizSource,
      topic: quizTopic,
      preservePassageSelection: true,
    });
  }

  function handleAnswerChange(wordId, val) {
    setAnswers((prev) => ({ ...prev, [wordId]: val }));
    if (quizValidationMsg) setQuizValidationMsg('');
  }

  async function handleQuizSubmit(e) {
    if (e) e.preventDefault();
    if (submittingQuiz || questions.length === 0) return;

    const firstUnansweredIdx = questions.findIndex(
      (q) => !String(answers[q.wordId] || '').trim()
    );
    if (firstUnansweredIdx !== -1) {
      setQuizIndex(firstUnansweredIdx);
      setQuizValidationMsg(`第 ${firstUnansweredIdx + 1} 题尚未作答，请先完成本题`);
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
      window.scrollTo({ top: 0, behavior: 'auto' });
      if (payload.summary && onSummaryUpdate) {
        onSummaryUpdate(payload.summary);
      }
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
    setQuizIndex(0);
    setAnswers({});
    setQuizReport(null);
    setQuizValidationMsg('');
    window.scrollTo({ top: 0, behavior: 'auto' });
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
    setPassageError('');
    setReaderReturnView('passage_compose');
    goView('passage_compose');
    if (autoGenerate && finalIds.length >= 3) {
      triggerPassageGeneration(finalIds);
    }
  }

  function toggleWordSelection(wordId) {
    setPassageError('');
    setSelectedWordIds((prev) => {
      if (prev.includes(wordId)) return prev.filter((id) => id !== wordId);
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
      setPassageError('请选择 3 到 8 个六级词汇后再生成微短文');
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
        engine: browserMode ? 'builtin' : passageEngine,
      });
      setCurrentPassage(data.session);
      setInspectSheetWordId(null);
      setReaderReturnView('passage_compose');
      setView('passage_reader');
      window.scrollTo({ top: 0, behavior: 'auto' });
      if (data.summary && onSummaryUpdate) {
        onSummaryUpdate(data.summary);
      }
    } catch (err) {
      setPassageError(err.message || '生成串词微短文失败');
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
      setLlmConfigMsg(clearKey ? '已清除已保存密钥' : '接口配置已保存至本地');
      if (data.summary && onSummaryUpdate) onSummaryUpdate(data.summary);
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
    const ok = speakText(currentPassage.passageEn.replace(/\n+/g, ' '), accent, 0.94);
    if (ok) setReadingAloud(true);
  }

  const inspectSheetWord = useMemo(() => {
    if (!inspectSheetWordId || !currentPassage?.words?.length) return null;
    return currentPassage.words.find((w) => w.id === inspectSheetWordId) || null;
  }, [currentPassage, inspectSheetWordId]);

  useEffect(() => {
    if (currentPassage?.words?.length) {
      preloadWordAudioBatch(
        currentPassage.words.map((w) => w.word),
        accent
      );
    }
  }, [currentPassage, accent]);

  useEffect(() => {
    if (inspectSheetWord?.word) {
      preloadWordAudio(inspectSheetWord.word, accent, { highPriority: true });
    }
  }, [inspectSheetWord?.word, accent]);

  const passageParagraphs = useMemo(() => {
    if (!currentPassage?.passageEn) return [];
    const enParts = String(currentPassage.passageEn).split(/\n\n+/).filter(Boolean);
    const zhParts = String(currentPassage.passageZh || '').split(/\n\n+/).filter(Boolean);
    return enParts.map((enText, idx) => ({
      index: idx,
      enText,
      zhText: zhParts[idx] || '',
      tokens: tokenizePassageWithWords(enText, currentPassage.words || []),
    }));
  }, [currentPassage]);

  const studiedWords = summary?.studiedWords ?? 0;
  const totalWords = summary?.totalWords ?? 2947;
  const mistakeCount = summary?.activeMistakeCount ?? summary?.mistakeCount ?? 0;
  const sessionsCount = summary?.sessionsCount ?? 0;
  const currentQ = questions[quizIndex] || null;
  const currentSourceLabel =
    SOURCE_OPTIONS.find((s) => s.key === quizSource)?.label || '优先已学词';

  // ==================== 视图 1：全屏沉浸语境填空（一题一屏 + 结算页） ====================
  if (view === 'quiz') {
    if (loadingQuiz) {
      return (
        <div className="immersive-quiz-stage">
          <div className="subpage-topbar">
            <button type="button" className="btn btn--sm btn--ghost" onClick={() => goView('hub')}>
              ← 返回实战
            </button>
            <h2 className="subpage-topbar__title">语境填空</h2>
            <span style={{ width: 64 }} />
          </div>
          <div className="card state-card">
            <div className="spinner" />
            <p>正在抽取六级语境题组...</p>
          </div>
        </div>
      );
    }

    if (quizError) {
      return (
        <div className="immersive-quiz-stage">
          <div className="subpage-topbar">
            <button type="button" className="btn btn--sm btn--ghost" onClick={() => goView('hub')}>
              ← 返回实战
            </button>
            <h2 className="subpage-topbar__title">语境填空</h2>
            <span style={{ width: 64 }} />
          </div>
          <div className="card state-card state-card--error">
            <h3>题库加载失败</h3>
            <p>{quizError}</p>
            <button type="button" className="btn btn--primary" onClick={startImmersiveQuiz}>
              重新抽取
            </button>
          </div>
        </div>
      );
    }

    // 判分报告独立页
    if (quizReport) {
      return (
        <div className="immersive-quiz-stage">
          <div className="subpage-topbar">
            <button type="button" className="btn btn--sm btn--ghost" onClick={() => goView('hub')}>
              ← 返回实战
            </button>
            <h2 className="subpage-topbar__title">语境填空报告</h2>
            <span style={{ width: 64 }} />
          </div>

          <div className="card quiz-report-banner">
            <div>
              <div className="hero-badges">
                <span className="pill pill--sage">
                  {quizReport.mode === 'spell' ? '拼写盲填' : '语境四选一'}
                </span>
                <span className="pill pill--neutral">{quizReport.topic}</span>
              </div>
              <h2 className="quiz-report-score">
                本次得分 {quizReport.score} / {quizReport.total}（正确率 {quizReport.accuracy}%）
              </h2>
              <p className="muted-text">
                {quizReport.wrongCount === 0
                  ? '全对通关！所有答对的单词已按记忆曲线延长下次复习间隔。'
                  : `共 ${quizReport.wrongCount} 个错词已自动汇入「错词教练」，建议趁热巩固或串成微短文。`}
              </p>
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
                用本套词生成 AI 微短文 →
              </button>
              {quizReport.wrongCount > 0 ? (
                <button
                  type="button"
                  className="btn btn--danger-soft"
                  onClick={handleRetryWrongOnly}
                >
                  仅重测 {quizReport.wrongCount} 道错题
                </button>
              ) : null}
              <button type="button" className="btn btn--subtle" onClick={startImmersiveQuiz}>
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
                    <div className="quiz-result-card__title">
                      <span className={`pill ${item.isCorrect ? 'pill--sage' : 'pill--danger'}`}>
                        第 {idx + 1} 题 · {item.isCorrect ? '答对' : '答错'}
                      </span>
                      <strong>{item.word}</strong>
                      <span className="muted-text">
                        {item.pos} {item.meaningZh}
                      </span>
                      <button
                        type="button"
                        className="btn btn--sm btn--ghost"
                        onClick={() => speakText(item.word, accent)}
                      >
                        发音
                      </button>
                    </div>
                    <div className="quiz-result-card__sm2">
                      <span className={`status-tag status-tag--${st.tone}`}>
                        {st.label} {item.familiarity}%
                      </span>
                      <span className="muted-text">下次复习：{item.nextReviewLabel}</span>
                    </div>
                  </div>
                  <p className="quiz-filled-sentence">{item.filledSentence}</p>
                  <p className="muted-text" style={{ margin: '4px 0 0' }}>
                    {item.exampleZh}
                  </p>
                  {!item.isCorrect ? (
                    <p className="quiz-wrong-note">
                      你的作答：<strong>{item.userAnswer}</strong> · 正确答案：
                      <strong>{item.word}</strong>
                    </p>
                  ) : null}
                </article>
              );
            })}
          </div>
        </div>
      );
    }

    // 单题沉浸作答（一题一屏）
    const currentVal = currentQ ? answers[currentQ.wordId] || '' : '';
    const parts = currentQ ? String(currentQ.blankSentence || '').split('____') : [''];
    const isLast = quizIndex >= questions.length - 1;
    const progressPct = questions.length
      ? Math.round(((quizIndex + 1) / questions.length) * 100)
      : 0;

    return (
      <form className="immersive-quiz-stage" onSubmit={handleQuizSubmit} noValidate>
        <div className="subpage-topbar">
          <button type="button" className="btn btn--sm btn--ghost" onClick={() => goView('hub')}>
            ← 退出
          </button>
          <span className="pill pill--sage">
            第 {Math.min(quizIndex + 1, questions.length)} / {questions.length} 题
          </span>
          {quizMode === 'choice' ? (
            <button
              type="button"
              className={`btn btn--sm ${showOptionMeaning ? 'btn--subtle' : 'btn--ghost'}`}
              onClick={() => setShowOptionMeaning((v) => !v)}
            >
              {showOptionMeaning ? '隐译义' : '译义提示'}
            </button>
          ) : (
            <span style={{ width: 64 }} />
          )}
        </div>

        <div className="progress-track" aria-hidden="true">
          <div className="progress-track__fill" style={{ width: `${progressPct}%` }} />
        </div>

        {currentQ ? (
          <div className="immersive-quiz-card">
            <div className="hero-badges">
              <span className="pill pill--neutral">{currentQ.topic}</span>
              <span className="pill pill--amber">{currentQ.pos}</span>
              <span className="muted-text" style={{ fontSize: 12.5 }}>
                已答 {answeredCount}/{questions.length}
              </span>
            </div>

            <p className="immersive-quiz-sentence">
              {parts[0]}
              <span className={`quiz-blank-slot ${currentVal ? 'quiz-blank-slot--filled' : ''}`}>
                {currentVal || '______'}
              </span>
              {parts.slice(1).join('____')}
            </p>

            {quizMode === 'choice' ? (
              <div className="quiz-options-grid">
                {(currentQ.options || []).map((opt, idx) => {
                  const selected = currentVal.toLowerCase() === opt.word.toLowerCase();
                  return (
                    <button
                      key={`${currentQ.wordId}-${opt.word}`}
                      type="button"
                      className={`quiz-option-btn ${selected ? 'quiz-option-btn--selected' : ''}`}
                      onClick={() => handleAnswerChange(currentQ.wordId, opt.word)}
                    >
                      <span className="quiz-option-btn__letter">{OPTION_LETTERS[idx] || idx + 1}</span>
                      <span className="quiz-option-btn__body">
                        <strong>{opt.word}</strong>
                        <small>
                          {opt.pos}
                          {showOptionMeaning ? ` · ${opt.meaningZh}` : ''}
                        </small>
                      </span>
                    </button>
                  );
                })}
              </div>
            ) : (
              <div className="quiz-spell-box">
                <div className="quiz-spell-hint">
                  拼写骨架提示：<code>{currentQ.spellingHint}</code>
                </div>
                <input
                  type="text"
                  className="text-input quiz-spell-input"
                  placeholder="输入英文单词"
                  value={currentVal}
                  autoComplete="off"
                  spellCheck="false"
                  onChange={(e) => handleAnswerChange(currentQ.wordId, e.target.value)}
                />
              </div>
            )}

            {quizValidationMsg ? <p className="form-error-text">{quizValidationMsg}</p> : null}

            <div className="immersive-quiz-footer">
              <button
                type="button"
                className="btn btn--ghost"
                disabled={quizIndex <= 0}
                onClick={() => {
                  setQuizValidationMsg('');
                  setQuizIndex((i) => Math.max(0, i - 1));
                }}
              >
                ‹ 上一题
              </button>

              {!isLast ? (
                <button
                  type="button"
                  className="btn btn--primary"
                  onClick={() => {
                    setQuizValidationMsg('');
                    setQuizIndex((i) => Math.min(questions.length - 1, i + 1));
                  }}
                >
                  下一题 ›
                </button>
              ) : (
                <button
                  type="submit"
                  className="btn btn--primary"
                  disabled={submittingQuiz}
                >
                  {submittingQuiz ? '判分中...' : '交卷判分 ✓'}
                </button>
              )}
            </div>
          </div>
        ) : null}
      </form>
    );
  }

  // ==================== 视图 2：AI 串词组词独立页 ====================
  if (view === 'passage_compose') {
    return (
      <section className="subpage-shell">
        <div className="subpage-topbar">
          <button type="button" className="btn btn--sm btn--ghost" onClick={() => goView('hub')}>
            ← 返回实战
          </button>
          <h2 className="subpage-topbar__title">AI 串词微短文</h2>
          {currentPassage ? (
            <button
              type="button"
              className="btn btn--sm btn--subtle"
              onClick={() => goView('passage_reader')}
            >
              查看当前篇
            </button>
          ) : (
            <span style={{ width: 64 }} />
          )}
        </div>

        <div className="card passage-composer-card">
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

          <div className="selected-words-box">
            <div className="selected-words-box__head">
              <strong>已选串联词汇（{selectedWords.length} / 8 词，至少 3 词）</strong>
              <div className="selected-words-presets">
                <button type="button" className="btn btn--sm btn--ghost" onClick={() => applyQuickPreset('studied')}>
                  已学 5 词
                </button>
                <button type="button" className="btn btn--sm btn--ghost" onClick={() => applyQuickPreset('mistakes')}>
                  错词 5 词
                </button>
                <button type="button" className="btn btn--sm btn--ghost" onClick={() => applyQuickPreset('random')}>
                  随机 5 词
                </button>
                <button
                  type="button"
                  className="btn btn--sm btn--subtle"
                  onClick={() => setPickerOpen((v) => !v)}
                >
                  {pickerOpen ? '收起自选' : '词库自选'}
                </button>
              </div>
            </div>

            {selectedWords.length === 0 ? (
              <p className="muted-text">尚未选词，可点上方快捷选词或从词库勾选。</p>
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
                    const checked = selectedWordIds.includes(w.id);
                    return (
                      <button
                        key={w.id}
                        type="button"
                        className={`word-picker-item ${checked ? 'word-picker-item--checked' : ''}`}
                        onClick={() => toggleWordSelection(w.id)}
                      >
                        <div className="word-picker-item__top">
                          <strong>{w.word}</strong>
                          <span>{checked ? '已选 ✓' : w.pos}</span>
                        </div>
                        <small>{w.meaningZh}</small>
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : null}
          </div>

          {passageError ? <p className="form-error-text">{passageError}</p> : null}

          <button
            type="button"
            className="btn btn--primary btn--lg"
            style={{ width: '100%' }}
            disabled={generatingPassage || selectedWordIds.length < 3}
            onClick={() => triggerPassageGeneration()}
          >
            {generatingPassage
              ? '正在编织六级语境微短文...'
              : `生成六级微短文（${selectedWordIds.length} 词） →`}
          </button>

          {/* 仅本地全栈模式提供折叠式可选兼容接口 */}
          {!browserMode ? (
            <details className="dev-ext-drawer" style={{ border: '1px solid var(--border-subtle)', borderRadius: 12 }}>
              <summary className="dev-ext-drawer__summary" style={{ padding: '10px 14px' }}>
                <div>
                  <strong style={{ fontSize: 13 }}>可选：切换外部大模型兼容接口</strong>
                </div>
                <span className="pill pill--neutral">{passageEngine === 'custom_llm' ? '外部接口' : '内置引擎'}</span>
              </summary>
              <form className="dev-ext-drawer__body" style={{ padding: '12px 14px 14px' }} onSubmit={(e) => handleSaveLlmSettings(e, false)}>
                <div className="goal-picker" role="group" aria-label="串词引擎选择">
                  <button
                    type="button"
                    className={`goal-chip ${passageEngine === 'builtin' ? 'goal-chip--active' : ''}`}
                    onClick={() => setPassageEngine('builtin')}
                  >
                    内置引擎
                  </button>
                  <button
                    type="button"
                    className={`goal-chip ${passageEngine === 'custom_llm' ? 'goal-chip--active' : ''}`}
                    onClick={() => setPassageEngine('custom_llm')}
                  >
                    标准大模型兼容接口
                  </button>
                </div>
                <div className="llm-config-grid">
                  <label className="plan-field">
                    <span>接口地址（Base URL）</span>
                    <input
                      type="url"
                      className="text-input"
                      placeholder="https://api.example.com/v1"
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
                      placeholder={hasSavedApiKey ? '已保存密钥，留空不变' : '输入密钥（仅存本地）'}
                      value={llmApiKeyInput}
                      onChange={(e) => setLlmApiKeyInput(e.target.value)}
                    />
                  </label>
                </div>
                {llmConfigErr ? <p className="form-error-text">{llmConfigErr}</p> : null}
                {llmConfigMsg ? <p className="form-ok-text">{llmConfigMsg}</p> : null}
                <div className="llm-config-actions">
                  <button type="submit" className="btn btn--sm btn--primary" disabled={savingLlmConfig}>
                    {savingLlmConfig ? '保存中...' : '保存配置'}
                  </button>
                  {hasSavedApiKey ? (
                    <button
                      type="button"
                      className="btn btn--sm btn--danger-soft"
                      disabled={savingLlmConfig}
                      onClick={(e) => handleSaveLlmSettings(e, true)}
                    >
                      清除密钥
                    </button>
                  ) : null}
                </div>
              </form>
            </details>
          ) : null}
        </div>
      </section>
    );
  }

  // ==================== 视图 3：独立微短文精读页（点击高亮词弹窗精读） ====================
  if (view === 'passage_reader' && currentPassage) {
    return (
      <section className="subpage-shell">
        <div className="subpage-topbar">
          <button
            type="button"
            className="btn btn--sm btn--ghost"
            onClick={() => goView(readerReturnView)}
          >
            {readerReturnView === 'history' ? '← 返回记录' : '← 重新选词'}
          </button>
          <div style={{ display: 'flex', gap: 6 }}>
            <button
              type="button"
              className="btn btn--sm btn--ghost"
              onClick={() => setBilingualView((v) => !v)}
            >
              {bilingualView ? '纯英文' : '中英对照'}
            </button>
            {nativeTtsReady ? (
              <button
                type="button"
                className={`btn btn--sm ${readingAloud ? 'btn--danger-soft' : 'btn--subtle'}`}
                onClick={handleReadPassageAloud}
              >
                {readingAloud ? '停止' : '朗读全文'}
              </button>
            ) : null}
          </div>
        </div>

        <article className="card passage-article-card">
          <div className="hero-badges">
            <span className="pill pill--sage">{currentPassage.topic}</span>
            <span className="pill pill--amber">
              {currentPassage.aiSource === 'mcp'
                ? 'MCP 智能体生成'
                : currentPassage.aiSource === 'llm'
                  ? '外部大模型生成'
                  : 'AI 语境编织'}
            </span>
          </div>
          <h2 className="passage-article-title" style={{ marginTop: 6 }}>
            六级语境微短文
          </h2>
          <p className="muted-text" style={{ margin: '0 0 10px', fontSize: 12.5 }}>
            轻点文内任意高亮目标词，立即弹出划词精读与原生发音。
          </p>

          <div className="passage-paragraphs">
            {passageParagraphs.map((para) => (
              <div key={para.index} className="passage-paragraph">
                <p className="passage-paragraph__en">
                  {para.tokens.map((tok, i) =>
                    tok.matchedWord ? (
                      <button
                        key={`${para.index}-${i}`}
                        type="button"
                        className={`passage-word-token ${
                          inspectSheetWordId === tok.matchedWord.id
                            ? 'passage-word-token--active'
                            : ''
                        }`}
                        onClick={() => {
                          setInspectSheetWordId(tok.matchedWord.id);
                          speakText(tok.matchedWord.word, accent);
                        }}
                      >
                        {tok.text}
                      </button>
                    ) : (
                      <React.Fragment key={`${para.index}-${i}`}>{tok.text}</React.Fragment>
                    )
                  )}
                </p>
                {bilingualView && para.zhText ? (
                  <p className="passage-paragraph__zh">{para.zhText}</p>
                ) : null}
              </div>
            ))}
          </div>

          <div className="passage-target-chips">
            <span className="muted-text">本篇词汇（点词精读）：</span>
            {(currentPassage.words || []).map((w) => (
              <button
                key={w.id}
                type="button"
                className={`chip ${inspectSheetWordId === w.id ? 'chip--active' : ''}`}
                onClick={() => {
                  setInspectSheetWordId(w.id);
                  speakText(w.word, accent);
                }}
              >
                {w.word}
              </button>
            ))}
          </div>
        </article>

        {/* 划词精读底部弹层（不占页面长度，点击即看、点外即关） */}
        {inspectSheetWord ? (
          <div
            className="word-sheet-backdrop"
            role="dialog"
            aria-modal="true"
            aria-label="划词精读卡片"
            onClick={() => setInspectSheetWordId(null)}
          >
            <div className="word-sheet-card" onClick={(e) => e.stopPropagation()}>
              <div className="compact-hub-head">
                <div>
                  <span className="pill pill--sage">划词精读</span>
                  <h3 style={{ margin: '6px 0 0', fontSize: 24 }}>{inspectSheetWord.word}</h3>
                  <div className="muted-text" style={{ fontSize: 13 }}>
                    {accent === 'uk' ? inspectSheetWord.phoneticUk : inspectSheetWord.phoneticUs} ·{' '}
                    {inspectSheetWord.pos}
                  </div>
                </div>
                <div style={{ display: 'flex', gap: 6 }}>
                  <button
                    type="button"
                    className="btn btn--sm btn--subtle"
                    onClick={() => speakText(inspectSheetWord.word, accent)}
                  >
                    清晰发音
                  </button>
                  <button
                    type="button"
                    className="btn btn--sm btn--ghost"
                    onClick={() => setInspectSheetWordId(null)}
                  >
                    关闭
                  </button>
                </div>
              </div>

              <div className="meaning-box">
                <span className="pos-badge">{inspectSheetWord.pos}</span>
                <span className="meaning-text">{inspectSheetWord.meaningZh}</span>
              </div>

              <div className="info-block">
                <h3>词根与助记</h3>
                <p>{inspectSheetWord.rootBreakdown}</p>
                {inspectSheetWord.memoryTip ? (
                  <p className="muted-text" style={{ marginTop: 4 }}>
                    {inspectSheetWord.memoryTip}
                  </p>
                ) : null}
              </div>

              <div className="info-block">
                <h3>六级语境例句</h3>
                <p>{inspectSheetWord.exampleEn}</p>
                <p className="muted-text" style={{ marginTop: 4 }}>
                  {inspectSheetWord.exampleZh}
                </p>
              </div>
            </div>
          </div>
        ) : null}
      </section>
    );
  }

  // ==================== 视图 4：独立练习记录页 ====================
  if (view === 'history') {
    return (
      <section className="subpage-shell">
        <div className="subpage-topbar">
          <button type="button" className="btn btn--sm btn--ghost" onClick={() => goView('hub')}>
            ← 返回实战
          </button>
          <h2 className="subpage-topbar__title">练习记录（{sessionsTotal}）</h2>
          <button
            type="button"
            className="btn btn--sm btn--ghost"
            onClick={() => loadSessions(historyFilter)}
          >
            刷新
          </button>
        </div>

        <div className="filter-chips" role="group" aria-label="记录类型筛选">
          {[
            { key: 'all', label: '全部记录' },
            { key: 'passage', label: 'AI 串词' },
            { key: 'quiz', label: '语境填空' },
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

        {loadingHistory ? (
          <div className="card state-card">
            <div className="spinner" />
            <p>正在读取练习记录...</p>
          </div>
        ) : historyError ? (
          <div className="card state-card state-card--error">
            <h3>记录加载失败</h3>
            <p>{historyError}</p>
            <button
              type="button"
              className="btn btn--primary"
              onClick={() => loadSessions(historyFilter)}
            >
              重试
            </button>
          </div>
        ) : sessions.length === 0 ? (
          <div className="card state-card">
            <h3>暂无练习记录</h3>
            <p className="muted-text">完成一次语境填空或生成一篇六级微短文，记录就会自动保存在这里。</p>
            <div className="empty-actions">
              <button type="button" className="btn btn--primary" onClick={startImmersiveQuiz}>
                去做语境填空
              </button>
              <button
                type="button"
                className="btn btn--subtle"
                onClick={() => goView('passage_compose')}
              >
                生成微短文
              </button>
            </div>
          </div>
        ) : (
          <div className="history-session-list">
            {sessions.map((s) => {
              const isPassage = s.sessionType === 'passage';
              const accuracy = s.total > 0 ? Math.round((s.score / s.total) * 100) : 0;
              return (
                <article key={s.id} className="card history-session-card">
                  <div className="history-session-card__head">
                    <div className="hero-badges">
                      <span className={`pill ${isPassage ? 'pill--amber' : 'pill--sage'}`}>
                        {isPassage ? 'AI 串词' : '语境填空'}
                      </span>
                      <strong>{s.topic}</strong>
                      <span className="muted-text">{formatShortTime(s.createdAt)}</span>
                    </div>
                    {isPassage ? (
                      <span className="pill pill--neutral">
                        {s.aiSource === 'mcp'
                          ? 'MCP 智能体生成'
                          : s.aiSource === 'llm'
                            ? '外部大模型'
                            : 'AI 语境编织'}{' '}
                        · {s.total} 词
                      </span>
                    ) : (
                      <span className={`pill ${accuracy >= 80 ? 'pill--sage' : 'pill--amber'}`}>
                        {s.score}/{s.total}（{accuracy}%）
                      </span>
                    )}
                  </div>

                  {s.words?.length > 0 ? (
                    <div className="history-word-tags">
                      {s.words.map((w) => (
                        <span key={`${s.id}-${w.id}`} className="tag-mini">
                          {w.word}
                        </span>
                      ))}
                    </div>
                  ) : null}

                  {isPassage ? (
                    <button
                      type="button"
                      className="btn btn--sm btn--subtle"
                      style={{ alignSelf: 'flex-start' }}
                      onClick={() => {
                        setCurrentPassage(s);
                        setInspectSheetWordId(null);
                        setReaderReturnView('history');
                        goView('passage_reader');
                      }}
                    >
                      打开划词精读 →
                    </button>
                  ) : null}
                </article>
              );
            })}
          </div>
        )}
      </section>
    );
  }

  // ==================== 视图 0：一屏极简实战主页（与背词主页同款手机比例） ====================
  return (
    <section className="page-hub-stack">
      <div className="compact-hub-card">
        <div className="compact-hub-head">
          <div>
            <h1 className="compact-hub-title">六级语境实战</h1>
            <p className="compact-hub-sub">一题一屏纯语境检测，答错自动进入错词本</p>
          </div>
          <span className="pill pill--sage">纯语境</span>
        </div>

        <div className="compact-mini-stats">
          <div className="compact-mini-stat">
            <span>已学词库</span>
            <strong>
              {studiedWords}/{totalWords}
            </strong>
          </div>
          <div className="compact-mini-stat">
            <span>待攻克错词</span>
            <strong style={{ color: mistakeCount > 0 ? 'var(--amber)' : undefined }}>
              {mistakeCount} 词
            </strong>
          </div>
          <div className="compact-mini-stat">
            <span>练习记录</span>
            <strong>{sessionsCount} 次</strong>
          </div>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
          <div className="goal-picker" role="group" aria-label="作答模式">
            <button
              type="button"
              className={`goal-chip ${quizMode === 'choice' ? 'goal-chip--active' : ''}`}
              onClick={() => setQuizMode('choice')}
            >
              语境四选一
            </button>
            <button
              type="button"
              className={`goal-chip ${quizMode === 'spell' ? 'goal-chip--active' : ''}`}
              onClick={() => setQuizMode('spell')}
            >
              拼写盲填
            </button>
          </div>

          <div className="goal-picker" role="group" aria-label="题量">
            {COUNT_OPTIONS.map((cnt) => (
              <button
                key={cnt}
                type="button"
                className={`goal-chip ${quizCount === cnt ? 'goal-chip--active' : ''}`}
                onClick={() => setQuizCount(cnt)}
              >
                {cnt} 题
              </button>
            ))}
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
          <span className="muted-text" style={{ fontSize: 12.5 }}>
            抽题范围：{currentSourceLabel} · {quizTopic === '全部' ? '全部分类' : quizTopic}
          </span>
          <button
            type="button"
            className="btn btn--sm btn--ghost"
            onClick={() => setQuizFilterOpen((v) => !v)}
          >
            {quizFilterOpen ? '收起 ▴' : '切换范围 ▾'}
          </button>
        </div>

        {quizFilterOpen ? (
          <div className="filter-drawer-panel">
            <div className="filter-group-block">
              <span className="filter-group-label">抽题来源</span>
              <div className="filter-chips">
                {SOURCE_OPTIONS.map((opt) => (
                  <button
                    key={opt.key}
                    type="button"
                    className={`chip ${quizSource === opt.key ? 'chip--active' : ''}`}
                    onClick={() => setQuizSource(opt.key)}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
            <div className="filter-group-block">
              <span className="filter-group-label">话题分类</span>
              <div className="filter-chips">
                {TOPICS.map((t) => (
                  <button
                    key={t}
                    type="button"
                    className={`chip ${quizTopic === t ? 'chip--active' : ''}`}
                    onClick={() => setQuizTopic(t)}
                  >
                    {t === '全部' ? '全部分类' : t}
                  </button>
                ))}
              </div>
            </div>
          </div>
        ) : null}

        <button
          type="button"
          className="btn btn--primary btn--lg"
          style={{ width: '100%' }}
          onClick={startImmersiveQuiz}
        >
          开始语境填空（{quizCount} 题） →
        </button>
      </div>

      <div className="hub-entry-list">
        <button
          type="button"
          className="hub-entry-row"
          onClick={() => goView('passage_compose')}
        >
          <div className="hub-entry-row__left">
            <strong>AI 串词微短文</strong>
            <span>将 3–8 个六级词编织成两段式阅读短文，点击生词划词精读</span>
          </div>
          <div className="hub-entry-row__right">
            <span>去生成</span>
            <span className="hub-entry-chevron">›</span>
          </div>
        </button>

        <button
          type="button"
          className="hub-entry-row"
          onClick={() => goView('history')}
        >
          <div className="hub-entry-row__left">
            <strong>练习记录</strong>
            <span>查看历次语境填空得分，重温已保存的 AI 微短文</span>
          </div>
          <div className="hub-entry-row__right">
            <span>{sessionsCount} 条</span>
            <span className="hub-entry-chevron">›</span>
          </div>
        </button>
      </div>
    </section>
  );
}
