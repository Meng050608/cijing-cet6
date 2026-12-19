import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  fetchStudyQueue,
  isBrowserStandaloneMode,
  restoreWordReview,
  submitWordReview,
  updateSettings,
} from '../api.js';
import WordCatalogPanel from '../components/WordCatalogPanel.jsx';
import WordLookupPanel from '../components/WordLookupPanel.jsx';
import {
  STATUS_META,
  formatShortTime,
  getWordSyllables,
  hasBuiltInWordAudio,
  hasNativeEnglishTTS,
  highlightWordParts,
  preloadWordAudio,
  speakText,
  stopSpeaking,
} from '../utils/speech.js';

const QUEUE_MODES = [
  { key: 'mixed', label: '智能混合（计划优先）' },
  { key: 'plan', label: '仅计划优先词' },
  { key: 'due', label: '仅到期复习' },
  { key: 'new', label: '仅未学新词' },
  { key: 'ahead', label: '提前巩固' },
];

const GOAL_OPTIONS = [5, 10, 15, 20];

const REASON_BADGE = {
  plan: { label: '计划优先', className: 'pill pill--danger' },
  due: { label: '到期复习', className: 'pill pill--amber' },
  new: { label: '新词首学', className: 'pill pill--sage' },
  requeue: { label: '本轮回炉', className: 'pill pill--danger' },
  ahead: { label: '提前巩固', className: 'pill pill--neutral' },
};

function SoundWaveIcon({ playing }) {
  return (
    <span className={`sound-wave ${playing ? 'sound-wave--active' : ''}`} aria-hidden="true">
      <i />
      <i />
      <i />
    </span>
  );
}

export default function LearnPage({
  summary,
  immersive = false,
  onImmersiveChange,
  onSummaryUpdate,
  onNavigate,
}) {
  const [activeTab, setActiveTab] = useState('study');
  const [queueMode, setQueueMode] = useState('mixed');
  const [selectedTopic, setSelectedTopic] = useState('全部');
  const [topics, setTopics] = useState(['全部']);
  const [dailyGoal, setDailyGoal] = useState(summary?.dailyGoal || 10);
  const [accent, setAccent] = useState(summary?.accent || 'us');
  const [wordBook, setWordBook] = useState(summary?.wordBook || 'full');
  const [switchingBook, setSwitchingBook] = useState(false);
  const [learnerName, setLearnerName] = useState(summary?.learnerName || '六级备考同学');

  const [filterOpen, setFilterOpen] = useState(false);
  const [planOpen, setPlanOpen] = useState(false);
  const [draftName, setDraftName] = useState(summary?.learnerName || '六级备考同学');
  const [draftGoal, setDraftGoal] = useState(String(summary?.dailyGoal || 10));
  const [draftAccent, setDraftAccent] = useState(summary?.accent || 'us');
  const [planError, setPlanError] = useState('');
  const [planNotice, setPlanNotice] = useState('');
  const [savingPlan, setSavingPlan] = useState(false);

  const [queue, setQueue] = useState([]);
  const [queueMeta, setQueueMeta] = useState(null);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [blindMode, setBlindMode] = useState(true);
  const [revealed, setRevealed] = useState(false);
  const [awaitingContinue, setAwaitingContinue] = useState(false);
  const [speakingKey, setSpeakingKey] = useState('');
  const [speechNotice, setSpeechNotice] = useState('');
  const [nativeTtsReady, setNativeTtsReady] = useState(() => hasNativeEnglishTTS());

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [undoing, setUndoing] = useState(false);
  const [lastFeedback, setLastFeedback] = useState(null);
  const [sessionLog, setSessionLog] = useState([]);
  const requeueCountRef = useRef({});
  const touchStartRef = useRef(null);
  const browserMode = isBrowserStandaloneMode();

  useEffect(() => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    const syncVoices = () => setNativeTtsReady(hasNativeEnglishTTS());
    syncVoices();
    window.speechSynthesis.addEventListener?.('voiceschanged', syncVoices);
    return () => {
      window.speechSynthesis.removeEventListener?.('voiceschanged', syncVoices);
      stopSpeaking();
    };
  }, []);

  useEffect(() => {
    if (summary?.dailyGoal) {
      setDailyGoal(summary.dailyGoal);
      if (!planOpen) setDraftGoal(String(summary.dailyGoal));
    }
    if (summary?.accent) {
      setAccent(summary.accent);
      if (!planOpen) setDraftAccent(summary.accent);
    }
    if (summary?.wordBook) {
      setWordBook(summary.wordBook);
    }
    if (summary?.learnerName) {
      setLearnerName(summary.learnerName);
      if (!planOpen) setDraftName(summary.learnerName);
    }
  }, [summary?.dailyGoal, summary?.accent, summary?.learnerName, planOpen]);

  const loadQueue = useCallback(
    async ({ mode = queueMode, topic = selectedTopic, limit = dailyGoal } = {}) => {
      setLoading(true);
      setError('');
      try {
        const data = await fetchStudyQueue({ mode, topic, limit });
        const items = (data.items || []).map((item, idx) => ({
          ...item,
          _slotKey: `${item.id}-init-${idx}`,
        }));
        setQueue(items);
        setQueueMeta(data.meta || null);
        setTopics(['全部', ...(data.topics || [])]);
        setCurrentIndex(0);
        setRevealed(false);
        setAwaitingContinue(false);
        setLastFeedback(null);
        setSessionLog([]);
        requeueCountRef.current = {};
      } catch (err) {
        setError(err.message || '加载今日背词队列失败，请检查服务是否正常运行');
      } finally {
        setLoading(false);
      }
    },
    [queueMode, selectedTopic, dailyGoal]
  );

  useEffect(() => {
    loadQueue({ mode: 'mixed', topic: '全部', limit: undefined });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const currentWord = queue[currentIndex] || null;
  const nextWord = queue[currentIndex + 1] || null;
  const isSessionComplete = !loading && !error && queue.length > 0 && currentIndex >= queue.length;
  const isRevealed = !blindMode || revealed;

  useEffect(() => {
    if (currentWord?.word) preloadWordAudio(currentWord.word, accent);
    if (nextWord?.word) preloadWordAudio(nextWord.word, accent);
  }, [currentWord?.word, nextWord?.word, accent]);

  const setImmersive = useCallback(
    (flag) => {
      stopSpeaking();
      setSpeakingKey('');
      if (onImmersiveChange) onImmersiveChange(flag);
      window.scrollTo(0, 0);
    },
    [onImmersiveChange]
  );

  const handleSpeak = useCallback(
    (text, key = 'word', rate = 0.92) => {
      if (!text) return;
      setSpeechNotice('');
      const ok = speakText(text, accent, {
        rate,
        onStart: () => setSpeakingKey(key),
        onEnd: () => setSpeakingKey((prev) => (prev === key ? '' : prev)),
        onError: (msg) => {
          setSpeakingKey('');
          setSpeechNotice(msg || '音频播放失败，请稍后重试');
        },
      });
      if (ok) {
        setSpeakingKey(key);
      } else {
        setSpeakingKey('');
        setSpeechNotice('当前浏览器暂不支持整句朗读，可点击单词听清晰原生发音');
      }
    },
    [accent]
  );

  async function handleToggleAccent() {
    const next = accent === 'us' ? 'uk' : 'us';
    setAccent(next);
    setDraftAccent(next);
    try {
      const updated = await updateSettings({ accent: next });
      if (updated?.summary && onSummaryUpdate) {
        onSummaryUpdate(updated.summary);
      }
    } catch {
      // ignore
    }
  }

  async function handleBookChange(nextBook) {
    if (nextBook === wordBook || switchingBook) return;
    setSwitchingBook(true);
    setWordBook(nextBook);
    try {
      const updated = await updateSettings({ wordBook: nextBook });
      if (updated?.summary && onSummaryUpdate) {
        onSummaryUpdate(updated.summary);
      }
      await loadQueue({ mode: queueMode, topic: selectedTopic, limit: dailyGoal });
    } catch (err) {
      setError(err.message || '切换词书失败，请重试');
    } finally {
      setSwitchingBook(false);
    }
  }

  async function handleGoalChange(nextGoal) {
    if (nextGoal === dailyGoal) return;
    setDailyGoal(nextGoal);
    setDraftGoal(String(nextGoal));
    try {
      const updated = await updateSettings({ dailyGoal: nextGoal });
      if (updated?.summary && onSummaryUpdate) {
        onSummaryUpdate(updated.summary);
      }
    } catch {
      // ignore
    }
    loadQueue({ mode: queueMode, topic: selectedTopic, limit: nextGoal });
  }

  async function handlePlanSubmit(event) {
    event.preventDefault();
    if (savingPlan) return;

    setPlanError('');
    setPlanNotice('');

    const trimmedName = draftName.trim();
    if (!trimmedName) {
      setPlanError('学习称呼不能为空，请输入 1–20 个字符');
      return;
    }
    if (trimmedName.length > 20) {
      setPlanError('学习称呼长度请控制在 20 个字符以内');
      return;
    }

    const parsedGoal = Number(draftGoal);
    if (!draftGoal.trim() || !Number.isInteger(parsedGoal) || parsedGoal < 5 || parsedGoal > 30) {
      setPlanError('每日背词目标需为 5 到 30 之间的整数');
      return;
    }

    setSavingPlan(true);
    try {
      const updated = await updateSettings({
        learnerName: trimmedName,
        dailyGoal: parsedGoal,
        accent: draftAccent,
      });
      setLearnerName(updated.learnerName);
      setDailyGoal(updated.dailyGoal);
      setAccent(updated.accent);
      if (updated?.summary && onSummaryUpdate) {
        onSummaryUpdate(updated.summary);
      }
      setPlanNotice(
        `${browserMode ? '已保存至本机浏览器' : '已保存至本地 SQLite'}：${updated.learnerName} · 每日目标 ${updated.dailyGoal} 词`
      );
      if (parsedGoal !== dailyGoal) {
        loadQueue({ mode: queueMode, topic: selectedTopic, limit: parsedGoal });
      }
    } catch (err) {
      setPlanError(err.message || '保存学习计划失败，请稍后重试');
    } finally {
      setSavingPlan(false);
    }
  }

  function handleModeChange(nextMode) {
    setQueueMode(nextMode);
    loadQueue({ mode: nextMode, topic: selectedTopic, limit: dailyGoal });
  }

  function handleTopicChange(nextTopic) {
    setSelectedTopic(nextTopic);
    loadQueue({ mode: queueMode, topic: nextTopic, limit: dailyGoal });
  }

  const advanceToNext = useCallback(() => {
    stopSpeaking();
    setSpeakingKey('');
    setCurrentIndex((prev) => prev + 1);
    setRevealed(false);
    setAwaitingContinue(false);
  }, []);

  const submitRating = useCallback(
    async (rating, { pauseToStudy = false } = {}) => {
      if (!currentWord || submitting || undoing) return;
      setSubmitting(true);
      setError('');

      try {
        const reviewedSlotIndex = currentIndex;
        const reviewedBeforeDto = currentWord;
        const result = await submitWordReview(currentWord.id, rating);
        const updatedWord = result.word;
        const sm2 = result.sm2;

        let requeuedSlotKey = null;
        if (rating === 'forget') {
          const prevTimes = requeueCountRef.current[currentWord.id] || 0;
          if (prevTimes < 2) {
            requeueCountRef.current[currentWord.id] = prevTimes + 1;
            requeuedSlotKey = `${updatedWord.id}-requeue-${prevTimes + 1}-${Date.now()}`;
            setQueue((prev) => [
              ...prev,
              {
                ...updatedWord,
                queueReason: 'requeue',
                _slotKey: requeuedSlotKey,
              },
            ]);
          }
        }

        setQueue((prev) =>
          prev.map((item, idx) =>
            idx === reviewedSlotIndex
              ? { ...updatedWord, queueReason: item.queueReason, _slotKey: item._slotKey }
              : item
          )
        );

        const logId = `${updatedWord.id}-${Date.now()}`;
        setSessionLog((prev) => [
          ...prev,
          {
            id: logId,
            wordId: updatedWord.id,
            word: updatedWord.word,
            pos: updatedWord.pos,
            meaningZh: updatedWord.meaningZh,
            rating,
            nextFamiliarity: sm2.nextFamiliarity,
            nextStatus: sm2.nextStatus,
            nextReviewLabel: sm2.nextReviewLabel,
          },
        ]);

        setLastFeedback({
          wordId: updatedWord.id,
          word: updatedWord.word,
          rating,
          sm2,
          requeued: Boolean(requeuedSlotKey),
          requeuedSlotKey,
          reviewedSlotIndex,
          reviewedBeforeDto,
          previousSnapshot: result.previousSnapshot || null,
          logId,
        });

        if (result.summary && onSummaryUpdate) {
          onSummaryUpdate(result.summary);
        }

        if (pauseToStudy) {
          setRevealed(true);
          setAwaitingContinue(true);
        } else {
          advanceToNext();
        }
      } catch (err) {
        setError(err.message || '提交记忆评分失败，请重试');
      } finally {
        setSubmitting(false);
      }
    },
    [currentWord, submitting, undoing, currentIndex, onSummaryUpdate, advanceToNext]
  );

  async function handleUndoLastReview() {
    if (!lastFeedback?.previousSnapshot || undoing || submitting) return;
    setUndoing(true);
    setError('');
    try {
      const target = lastFeedback;
      const result = await restoreWordReview(target.wordId, target.previousSnapshot);

      setQueue((prev) => {
        const filtered = target.requeuedSlotKey
          ? prev.filter((item) => item._slotKey !== target.requeuedSlotKey)
          : prev;
        return filtered.map((item, idx) =>
          idx === target.reviewedSlotIndex
            ? {
                ...result.word,
                queueReason: target.reviewedBeforeDto.queueReason,
                _slotKey: target.reviewedBeforeDto._slotKey,
              }
            : item
        );
      });

      if (target.requeued && requeueCountRef.current[target.wordId] > 0) {
        requeueCountRef.current[target.wordId] -= 1;
      }

      setSessionLog((prev) => prev.filter((item) => item.id !== target.logId));
      setCurrentIndex(target.reviewedSlotIndex);
      setRevealed(true);
      setAwaitingContinue(false);
      setLastFeedback(null);

      if (result.summary && onSummaryUpdate) {
        onSummaryUpdate(result.summary);
      }
    } catch (err) {
      setError(err.message || '撤销上次评分失败，请稍后重试');
    } finally {
      setUndoing(false);
    }
  }

  function handleCardTouchStart(event) {
    const touch = event.changedTouches?.[0];
    if (!touch) return;
    touchStartRef.current = { x: touch.clientX, y: touch.clientY };
  }

  function handleCardTouchEnd(event) {
    const start = touchStartRef.current;
    touchStartRef.current = null;
    if (!start || !currentWord || submitting || undoing) return;
    const touch = event.changedTouches?.[0];
    if (!touch) return;
    const dx = touch.clientX - start.x;
    const dy = touch.clientY - start.y;
    if (Math.abs(dx) < 58 || Math.abs(dx) < Math.abs(dy) * 1.25) return;

    if (dx > 0) {
      if (awaitingContinue) {
        advanceToNext();
      } else if (!isRevealed) {
        setRevealed(true);
      } else {
        submitRating('know');
      }
    } else if (awaitingContinue) {
      advanceToNext();
    } else if (!isRevealed) {
      submitRating('forget', { pauseToStudy: true });
    } else {
      submitRating('forget');
    }
  }

  useEffect(() => {
    if (!immersive) return;

    function onKeyDown(event) {
      const tag = event.target?.tagName?.toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select') return;
      if (event.key === 'Escape') {
        event.preventDefault();
        setImmersive(false);
        return;
      }
      if (loading || error || !currentWord || isSessionComplete) return;

      const key = event.key.toLowerCase();
      if (key === 'r') {
        event.preventDefault();
        handleSpeak(currentWord.word, 'word');
      } else if (event.code === 'Space') {
        event.preventDefault();
        if (awaitingContinue) {
          advanceToNext();
        } else if (!isRevealed) {
          setRevealed(true);
        }
      } else if (event.key === 'Enter' && awaitingContinue) {
        event.preventDefault();
        advanceToNext();
      } else if (key === '1') {
        event.preventDefault();
        if (!isRevealed) {
          submitRating('forget', { pauseToStudy: true });
        } else if (!awaitingContinue) {
          submitRating('forget');
        }
      } else if (key === '2' && isRevealed && !awaitingContinue) {
        event.preventDefault();
        submitRating('fuzzy');
      } else if (key === '3' && isRevealed && !awaitingContinue) {
        event.preventDefault();
        submitRating('know');
      }
    }

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    immersive,
    loading,
    error,
    currentWord,
    isSessionComplete,
    isRevealed,
    awaitingContinue,
    handleSpeak,
    advanceToNext,
    submitRating,
    setImmersive,
  ]);

  const reviewedToday = summary?.reviewedToday ?? queueMeta?.reviewedToday ?? 0;
  const totalWords = summary?.totalWords ?? 2947;
  const coreWordsCount = summary?.coreWordsCount ?? 60;
  const fullSyllabusCount = summary?.fullSyllabusCount ?? totalWords;
  const masteredCount = summary?.mastered ?? 0;
  const dueTotal = summary?.dueCount ?? queueMeta?.totalDue ?? 0;
  const pinnedTotal = summary?.pinnedPlanCount ?? queueMeta?.totalPinned ?? 0;
  const customWordsCount = summary?.customWordsCount ?? 0;
  const goalPercent = Math.min(100, Math.round((reviewedToday / Math.max(1, dailyGoal)) * 100));

  const roundCounts = useMemo(
    () =>
      sessionLog.reduce(
        (acc, item) => {
          acc[item.rating] += 1;
          return acc;
        },
        { know: 0, fuzzy: 0, forget: 0 }
      ),
    [sessionLog]
  );

  const uniqueRoundWords = useMemo(
    () =>
      Array.from(
        sessionLog.reduce((map, item) => map.set(item.wordId, item), new Map()).values()
      ),
    [sessionLog]
  );

  const progressPercent = queue.length
    ? Math.min(100, Math.round((Math.min(currentIndex, queue.length) / queue.length) * 100))
    : 0;

  const activeModeLabel = QUEUE_MODES.find((m) => m.key === queueMode)?.label || '智能混合';
  const pinnedPreviewWords = useMemo(
    () =>
      queue
        .filter((w) => w.queueReason === 'plan')
        .slice(0, 3)
        .map((w) => w.word),
    [queue]
  );

  const handlePlanUpdatedAndReload = useCallback(
    async (nextSummary) => {
      if (nextSummary && onSummaryUpdate) {
        onSummaryUpdate(nextSummary);
      }
      await loadQueue({ mode: 'mixed', topic: '全部', limit: dailyGoal });
    },
    [onSummaryUpdate, loadQueue, dailyGoal]
  );

  const handleStartPriorityStudy = useCallback(async () => {
    setQueueMode('mixed');
    setSelectedTopic('全部');
    setActiveTab('study');
    await loadQueue({ mode: 'mixed', topic: '全部', limit: dailyGoal });
    setImmersive(true);
  }, [loadQueue, dailyGoal, setImmersive]);

  /* ==================== 形态 B：全屏无栏纯沉浸背词页 ==================== */
  if (immersive) {
    return (
      <section className="immersive-screen" aria-label="沉浸背词模式">
        {/* 极简 1 行沉浸顶栏：无主导航栏、无底部任务栏干扰 */}
        <header className="immersive-header">
          <button
            type="button"
            className="immersive-back-btn"
            onClick={() => setImmersive(false)}
          >
            ← 返回主页
          </button>

          {!isSessionComplete && queue.length > 0 ? (
            <div className="immersive-header__center">
              <strong>
                {Math.min(currentIndex + 1, queue.length)} / {queue.length}
              </strong>
              {currentWord ? (
                <span className={(REASON_BADGE[currentWord.queueReason] || REASON_BADGE.new).className}>
                  {(REASON_BADGE[currentWord.queueReason] || REASON_BADGE.new).label}
                </span>
              ) : null}
            </div>
          ) : (
            <span className="pill pill--sage">本组已完成</span>
          )}

          <div className="immersive-header__right">
            {lastFeedback?.previousSnapshot ? (
              <button
                type="button"
                className="immersive-mini-btn immersive-mini-btn--undo"
                disabled={undoing || submitting}
                onClick={handleUndoLastReview}
                title={`撤销上一词 ${lastFeedback.word} 的评分`}
              >
                {undoing ? '...' : '撤销'}
              </button>
            ) : null}
            {!isSessionComplete && currentWord ? (
              <button
                type="button"
                className={`immersive-mini-btn ${blindMode ? 'immersive-mini-btn--active' : ''}`}
                onClick={() => setBlindMode((prev) => !prev)}
              >
                {blindMode ? '遮义' : '直显'}
              </button>
            ) : null}
          </div>
        </header>

        <div className="immersive-progress-line" aria-hidden="true">
          <span style={{ width: `${isSessionComplete ? 100 : progressPercent}%` }} />
        </div>

        {speechNotice ? (
          <div className="form-alert form-alert--warn" role="status">
            {speechNotice}
          </div>
        ) : null}

        {loading ? (
          <div className="state-card immersive-center-card">
            <div className="spinner" />
            <p>正在准备本组背词卡片...</p>
          </div>
        ) : error ? (
          <div className="state-card state-card--error immersive-center-card">
            <h3>加载失败</h3>
            <p>{error}</p>
            <button
              type="button"
              className="btn btn--primary"
              onClick={() => loadQueue({ mode: queueMode, topic: selectedTopic, limit: dailyGoal })}
            >
              重试
            </button>
          </div>
        ) : queue.length === 0 ? (
          <div className="state-card immersive-center-card">
            <span className="pill pill--sage">当前筛选队列已背完</span>
            <h3>没有更多待背单词</h3>
            <div className="empty-actions">
              <button type="button" className="btn btn--primary" onClick={() => handleModeChange('ahead')}>
                提前巩固低熟练度词
              </button>
              <button type="button" className="btn btn--ghost" onClick={() => setImmersive(false)}>
                返回学习主页
              </button>
            </div>
          </div>
        ) : isSessionComplete ? (
          <div className="complete-card immersive-complete-card">
            <span className="pill pill--sage">本轮沉浸背词完成</span>
            <h2 className="complete-card__title">
              已完成 {sessionLog.length} 次记忆打卡（今日 {reviewedToday}/{dailyGoal}）
            </h2>

            <div className="complete-stats">
              <div className="complete-stat complete-stat--know">
                <span>认识</span>
                <strong>{roundCounts.know}</strong>
              </div>
              <div className="complete-stat complete-stat--fuzzy">
                <span>模糊</span>
                <strong>{roundCounts.fuzzy}</strong>
              </div>
              <div className="complete-stat complete-stat--forget">
                <span>忘记 / 回炉</span>
                <strong>{roundCounts.forget}</strong>
              </div>
            </div>

            <div className="complete-actions">
              <button
                type="button"
                className="btn btn--primary btn--lg"
                onClick={() => {
                  setImmersive(false);
                  if (onNavigate) {
                    onNavigate('practice', {
                      seedWordIds: uniqueRoundWords.slice(0, 8).map((w) => w.wordId),
                    });
                  }
                }}
              >
                去脱图语境填空 / AI 串词 →
              </button>
              <button
                type="button"
                className="btn btn--subtle"
                onClick={() => loadQueue({ mode: 'mixed', topic: selectedTopic, limit: dailyGoal })}
              >
                再背一组
              </button>
              <button
                type="button"
                className="btn btn--ghost"
                onClick={() => setImmersive(false)}
              >
                返回主页
              </button>
            </div>
          </div>
        ) : currentWord ? (
          <article
            key={currentWord._slotKey}
            className="immersive-card card-slide-in"
            onTouchStart={handleCardTouchStart}
            onTouchEnd={handleCardTouchEnd}
          >
            {/* 中部弹性词卡区 */}
            <div className="immersive-card__body">
              <div className="study-headword-block study-headword-block--compact">
                <button
                  type="button"
                  className="study-headword-btn"
                  onClick={() => handleSpeak(currentWord.word, 'word')}
                >
                  <span className="study-headword">{currentWord.word}</span>
                </button>

                <div className="syllable-row">
                  <span className="syllable-pill">{getWordSyllables(currentWord.word)}</span>
                  <span className="phonetic">
                    {accent === 'us' ? `美 ${currentWord.phoneticUs}` : `英 ${currentWord.phoneticUk}`}
                  </span>
                </div>

                <div className="audio-control-row">
                  <button
                    type="button"
                    className={`btn btn--sm speak-btn ${
                      speakingKey === 'word' ? 'speak-btn--playing' : 'btn--subtle'
                    }`}
                    onClick={() => handleSpeak(currentWord.word, 'word')}
                  >
                    <SoundWaveIcon playing={speakingKey === 'word'} />
                    <span>
                      {speakingKey === 'word'
                        ? '正在发音...'
                        : hasBuiltInWordAudio(currentWord.word)
                          ? accent === 'us'
                            ? '清晰美音'
                            : '清晰英音'
                          : accent === 'us'
                            ? '朗读美音'
                            : '朗读英音'}
                    </span>
                  </button>
                  <button type="button" className="btn btn--ghost btn--sm" onClick={handleToggleAccent}>
                    切{accent === 'us' ? '英音' : '美音'}
                  </button>
                  <span className="study-fam-mini">
                    {currentWord.isCustom ? '超纲自选 · ' : ''}熟练 {currentWord.progress?.familiarity ?? 0}%
                  </span>
                </div>
              </div>

              {/* 100% 完整不截断的六级语境英文例句（点击未展开态即可揭晓释义） */}
              <div
                className={`immersive-sentence-box ${!isRevealed ? 'immersive-sentence-box--clickable' : ''}`}
                onClick={() => {
                  if (!isRevealed) setRevealed(true);
                }}
              >
                <div className="immersive-sentence-box__head">
                  <span className="pill pill--sage">六级完整语境例句</span>
                  {nativeTtsReady ? (
                    <button
                      type="button"
                      className={`btn btn--ghost btn--sm ${
                        speakingKey === 'example' ? 'speak-btn--playing' : ''
                      }`}
                      onClick={(e) => {
                        e.stopPropagation();
                        handleSpeak(currentWord.exampleEn, 'example', 0.94);
                      }}
                    >
                      {speakingKey === 'example' ? '朗读中...' : '读整句'}
                    </button>
                  ) : (
                    <span className="muted-text">{currentWord.topic}</span>
                  )}
                </div>

                <p className="immersive-sentence-en">
                  {highlightWordParts(currentWord.exampleEn, currentWord.word).map((part) =>
                    part.match ? (
                      <mark key={part.key} className="word-highlight">
                        {part.text}
                      </mark>
                    ) : (
                      <React.Fragment key={part.key}>{part.text}</React.Fragment>
                    )
                  )}
                </p>

                {isRevealed ? (
                  <p className="immersive-sentence-zh">{currentWord.exampleZh}</p>
                ) : (
                  <span className="context-cue-card__hint">
                    结合完整句子默想词义 · 轻点卡片揭晓答案
                  </span>
                )}
              </div>

              {/* 揭晓后的紧凑释义与词根助记 */}
              {isRevealed ? (
                <div className="immersive-reveal">
                  <div className="meaning-box meaning-box--study">
                    <span className="pos-badge">{currentWord.pos}</span>
                    <span>{currentWord.meaningZh}</span>
                  </div>

                  <div className="immersive-notes-card">
                    <p>
                      <strong>词根：</strong>
                      {currentWord.rootBreakdown}
                    </p>
                    <p>
                      <strong>助记：</strong>
                      {currentWord.mnemonic}
                    </p>
                  </div>

                  {currentWord.confusable?.length ? (
                    <details className="compact-details">
                      <summary>查看易混词辨析（{currentWord.confusable.length}）</summary>
                      <div className="confusable-list">
                        {currentWord.confusable.map((item) => (
                          <div key={item.word} className="confusable-item">
                            <div className="confusable-item__head">
                              <strong>{item.word}</strong>
                              <span>{item.meaning}</span>
                            </div>
                            <p>{item.tip}</p>
                          </div>
                        ))}
                      </div>
                    </details>
                  ) : null}
                </div>
              ) : null}
            </div>

            {/* 底部贴底大按钮操作坞 */}
            <footer className="immersive-dock">
              {!isRevealed ? (
                <div className="recall-prompt__actions--compact">
                  <button
                    type="button"
                    className="btn btn--primary btn--lg"
                    onClick={() => setRevealed(true)}
                  >
                    查看释义与词根
                  </button>
                  <button
                    type="button"
                    className="btn btn--danger-soft btn--lg"
                    disabled={submitting}
                    onClick={() => submitRating('forget', { pauseToStudy: true })}
                  >
                    不认识 · 回炉
                  </button>
                </div>
              ) : awaitingContinue ? (
                <button
                  type="button"
                  className="btn btn--primary btn--lg immersive-full-btn"
                  onClick={advanceToNext}
                >
                  记住了，进入下一词 →
                </button>
              ) : (
                <div className="rating-grid">
                  <button
                    type="button"
                    className="rate-btn rate-btn--forget"
                    disabled={submitting}
                    onClick={() => submitRating('forget')}
                  >
                    <span className="rate-btn__title">
                      忘记 <kbd>1</kbd>
                    </span>
                    <span className="rate-btn__sub">
                      {submitting ? '...' : currentWord.reviewPreview?.forget || '10 分钟后'}
                    </span>
                  </button>

                  <button
                    type="button"
                    className="rate-btn rate-btn--fuzzy"
                    disabled={submitting}
                    onClick={() => submitRating('fuzzy')}
                  >
                    <span className="rate-btn__title">
                      模糊 <kbd>2</kbd>
                    </span>
                    <span className="rate-btn__sub">
                      {submitting ? '...' : currentWord.reviewPreview?.fuzzy || '12 小时后'}
                    </span>
                  </button>

                  <button
                    type="button"
                    className="rate-btn rate-btn--know"
                    disabled={submitting}
                    onClick={() => submitRating('know')}
                  >
                    <span className="rate-btn__title">
                      认识 <kbd>3</kbd>
                    </span>
                    <span className="rate-btn__sub">
                      {submitting ? '...' : currentWord.reviewPreview?.know || '1 天后'}
                    </span>
                  </button>
                </div>
              )}
              <p className="swipe-tip">支持左右轻滑切词 · 点单词发清晰原生音</p>
            </footer>
          </article>
        ) : null}
      </section>
    );
  }

  /* ==================== 形态 A：清爽一屏学习主页 / 查词入计划 / 词库总览 ==================== */
  return (
    <section className="page-section page-section--study">
      {/* 顶部三段式简洁切换 */}
      <div className="hub-nav-row">
        <div className="segmented-control" role="tablist" aria-label="学习与查词切换">
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'study'}
            className={`segmented-btn ${activeTab === 'study' ? 'segmented-btn--active' : ''}`}
            onClick={() => setActiveTab('study')}
          >
            学习主页
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'lookup'}
            className={`segmented-btn ${activeTab === 'lookup' ? 'segmented-btn--active' : ''}`}
            onClick={() => setActiveTab('lookup')}
          >
            查词入计划
            {pinnedTotal > 0 ? <span className="segmented-count">{pinnedTotal}</span> : null}
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'catalog'}
            className={`segmented-btn ${activeTab === 'catalog' ? 'segmented-btn--active' : ''}`}
            onClick={() => setActiveTab('catalog')}
          >
            词库 ({totalWords})
          </button>
        </div>
      </div>

      {activeTab === 'lookup' ? (
        <WordLookupPanel
          accent={accent}
          onPlanChanged={handlePlanUpdatedAndReload}
          onStartPriorityStudy={handleStartPriorityStudy}
        />
      ) : activeTab === 'catalog' ? (
        <WordCatalogPanel
          accent={accent}
          wordBook={wordBook}
          onToggleAccent={handleToggleAccent}
          onReviewSuccess={handlePlanUpdatedAndReload}
          onSpeechUnsupported={() =>
            setSpeechNotice('当前浏览器暂不支持整句朗读，可点击单词听清晰原生发音')
          }
        />
      ) : (
        <div className="hub-stack">
          {/* 顶部醒目即点即查入口框 */}
          <button
            type="button"
            className="hub-search-trigger"
            onClick={() => setActiveTab('lookup')}
          >
            <span className="hub-search-trigger__placeholder">
              查单词 · 纲内词插队 / 超纲词入计划
            </span>
            <span className="hub-search-trigger__tag">查词</span>
          </button>

          {/* 核心背词学习主场卡片 */}
          <div className="hub-main-card">
            <div className="hub-main-card__top">
              <div>
                <span className="pill pill--sage">
                  {wordBook === 'core' ? '高频精讲核心包' : '六级完整大纲'} · {learnerName}
                </span>
                <h1 className="hub-goal-title">
                  今日已学 <strong>{reviewedToday}</strong> / {dailyGoal} 词
                </h1>
              </div>
              <button
                type="button"
                className={`btn btn--sm ${planOpen ? 'btn--primary' : 'btn--ghost'}`}
                onClick={() => {
                  setPlanOpen((prev) => !prev);
                  if (filterOpen) setFilterOpen(false);
                  setPlanError('');
                  setPlanNotice('');
                }}
              >
                {planOpen ? '收起设置' : '调整计划'}
              </button>
            </div>

            <div className="hub-book-switch" role="tablist" aria-label="双层词书切换">
              <button
                type="button"
                role="tab"
                aria-selected={wordBook === 'full'}
                disabled={switchingBook}
                className={`hub-book-pill ${wordBook === 'full' ? 'hub-book-pill--active' : ''}`}
                onClick={() => handleBookChange('full')}
              >
                <span>六级完整大纲</span>
                <strong>{fullSyllabusCount} 词</strong>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={wordBook === 'core'}
                disabled={switchingBook}
                className={`hub-book-pill ${wordBook === 'core' ? 'hub-book-pill--active' : ''}`}
                onClick={() => handleBookChange('core')}
              >
                <span>高频精讲核心包</span>
                <strong>{coreWordsCount} 词</strong>
              </button>
            </div>

            <div className="hub-goal-bar" aria-label="今日打卡进度">
              <span style={{ width: `${goalPercent}%` }} />
            </div>

            <div className="hub-kpi-grid">
              <div className="hub-kpi-item">
                <span>计划优先词</span>
                <strong className={pinnedTotal > 0 ? 'text-brand' : ''}>{pinnedTotal} 词</strong>
              </div>
              <div className="hub-kpi-item">
                <span>到期需复习</span>
                <strong>{dueTotal} 词</strong>
              </div>
              <div className="hub-kpi-item">
                <span>累计已掌握</span>
                <strong>
                  {masteredCount}/{totalWords}
                </strong>
              </div>
            </div>

            {/* 策略与话题轻量行 */}
            <div className="hub-filter-bar">
              <span className="muted-text">
                当前队列：<strong>{activeModeLabel}</strong>
                {selectedTopic !== '全部' ? ` · ${selectedTopic}` : ''}
                {customWordsCount > 0 ? ` · 含 +${customWordsCount} 超纲自选` : ''}
              </span>
              <button
                type="button"
                className="btn btn--ghost btn--sm"
                onClick={() => {
                  setFilterOpen((prev) => !prev);
                  if (planOpen) setPlanOpen(false);
                }}
              >
                {filterOpen ? '收起筛选 ▴' : '切换范围 ▾'}
              </button>
            </div>

            {filterOpen ? (
              <div className="hub-drawer">
                <div className="topic-row" role="tablist" aria-label="队列策略">
                  {QUEUE_MODES.map((m) => (
                    <button
                      key={m.key}
                      type="button"
                      className={`chip chip--soft ${queueMode === m.key ? 'chip--active-amber' : ''}`}
                      onClick={() => handleModeChange(m.key)}
                    >
                      {m.label}
                    </button>
                  ))}
                </div>
                <div className="topic-row" role="tablist" aria-label="话题筛选">
                  {topics.map((t) => (
                    <button
                      key={t}
                      type="button"
                      className={`chip ${selectedTopic === t ? 'chip--active' : ''}`}
                      onClick={() => handleTopicChange(t)}
                    >
                      {t}
                    </button>
                  ))}
                </div>
                <div className="goal-picker">
                  <span className="muted-text">每组词数：</span>
                  {GOAL_OPTIONS.map((num) => (
                    <button
                      key={num}
                      type="button"
                      className={`goal-chip ${dailyGoal === num ? 'goal-chip--active' : ''}`}
                      onClick={() => handleGoalChange(num)}
                    >
                      {num} 词
                    </button>
                  ))}
                </div>
              </div>
            ) : null}

            {pinnedPreviewWords.length > 0 ? (
              <div className="hub-priority-tip">
                已将 <strong>{pinnedPreviewWords.join('、')}</strong> 置顶排入本组第 1 位优先学习
              </div>
            ) : null}

            {/* 超大主行动按钮：一键进入无顶栏无底栏的纯沉浸背词页 */}
            <button
              type="button"
              className="btn btn--primary hub-start-btn"
              disabled={loading || queue.length === 0}
              onClick={() => {
                if (isSessionComplete) {
                  loadQueue({ mode: queueMode, topic: selectedTopic, limit: dailyGoal }).then(() =>
                    setImmersive(true)
                  );
                } else {
                  setImmersive(true);
                }
              }}
            >
              {loading
                ? '正在加载今日词表...'
                : queue.length === 0
                  ? '当前筛选已背完（点上方切换范围）'
                  : currentIndex > 0 && !isSessionComplete
                    ? `继续沉浸背词（剩余 ${queue.length - currentIndex} 词） →`
                    : `开始今日背词（本组 ${queue.length} 词） →`}
            </button>
          </div>

          {/* 调整学习计划折叠卡 */}
          {planOpen ? (
            <form className="plan-form-card" onSubmit={handlePlanSubmit} noValidate>
              <div className="plan-form-card__head">
                <div>
                  <h2>本地学习计划设置</h2>
                  <p className="muted-text">
                    {browserMode
                      ? '保存在本机浏览器本地存储，免登录零打扰'
                      : '保存在本地 SQLite 配置表，免登录零打扰'}
                  </p>
                </div>
              </div>

              <div className="plan-form-grid">
                <label className="form-field">
                  <span>学习称呼（1–20 字）</span>
                  <input
                    type="text"
                    className="text-input"
                    maxLength={24}
                    value={draftName}
                    onChange={(e) => setDraftName(e.target.value)}
                  />
                </label>

                <label className="form-field">
                  <span>每日目标词数（5–30 整数）</span>
                  <input
                    type="number"
                    min={5}
                    max={30}
                    step={1}
                    className="text-input"
                    value={draftGoal}
                    onChange={(e) => setDraftGoal(e.target.value)}
                  />
                </label>

                <div className="form-field">
                  <span>默认朗读口音</span>
                  <div className="accent-radio-group">
                    <button
                      type="button"
                      className={`chip ${draftAccent === 'us' ? 'chip--active' : ''}`}
                      onClick={() => setDraftAccent('us')}
                    >
                      美式发音 (US)
                    </button>
                    <button
                      type="button"
                      className={`chip ${draftAccent === 'uk' ? 'chip--active' : ''}`}
                      onClick={() => setDraftAccent('uk')}
                    >
                      英式发音 (UK)
                    </button>
                  </div>
                </div>
              </div>

              {planError ? (
                <div className="form-alert form-alert--error" role="alert">
                  {planError}
                </div>
              ) : null}

              {planNotice ? (
                <div className="form-alert form-alert--ok" role="status">
                  {planNotice}
                </div>
              ) : null}

              <div className="plan-form-actions">
                <button type="submit" className="btn btn--primary" disabled={savingPlan}>
                  {savingPlan ? '保存中...' : '保存学习计划'}
                </button>
              </div>
            </form>
          ) : null}

          {/* 底部两列轻量快捷功能卡 */}
          <div className="hub-quick-grid">
            <button
              type="button"
              className="hub-quick-card"
              onClick={() => setActiveTab('lookup')}
            >
              <strong>查词入计划</strong>
              <span>纲内词插队 · 超纲词扩充</span>
            </button>
            <button
              type="button"
              className="hub-quick-card"
              onClick={() => onNavigate && onNavigate('practice')}
            >
              <strong>脱图实战</strong>
              <span>无图填空 · AI 串词短文</span>
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
