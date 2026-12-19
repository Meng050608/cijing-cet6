import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  fetchStudyQueue,
  isBrowserStandaloneMode,
  restoreWordReview,
  submitWordReview,
  updateSettings,
} from '../api.js';
import WordCatalogPanel from '../components/WordCatalogPanel.jsx';
import {
  STATUS_META,
  extractContextPhrase,
  formatShortTime,
  getWordSyllables,
  hasNativeEnglishTTS,
  highlightWordParts,
  preloadWordAudio,
  speakText,
  stopSpeaking,
} from '../utils/speech.js';

const QUEUE_MODES = [
  { key: 'mixed', label: '混合推荐' },
  { key: 'due', label: '仅到期' },
  { key: 'new', label: '仅新词' },
  { key: 'ahead', label: '提前巩固' },
];

const GOAL_OPTIONS = [5, 10, 15, 20];

const REASON_BADGE = {
  due: { label: '到期复习', className: 'pill pill--amber' },
  new: { label: '新词首学', className: 'pill pill--sage' },
  requeue: { label: '本轮回炉', className: 'pill pill--danger' },
  ahead: { label: '提前巩固', className: 'pill pill--neutral' },
};

const RATING_LABEL = {
  know: '认识',
  fuzzy: '模糊',
  forget: '忘记',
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

export default function LearnPage({ summary, onSummaryUpdate, onNavigate }) {
  const [activeTab, setActiveTab] = useState('study');
  const [queueMode, setQueueMode] = useState('mixed');
  const [selectedTopic, setSelectedTopic] = useState('全部');
  const [topics, setTopics] = useState(['全部']);
  const [dailyGoal, setDailyGoal] = useState(summary?.dailyGoal || 10);
  const [accent, setAccent] = useState(summary?.accent || 'us');
  const [learnerName, setLearnerName] = useState(summary?.learnerName || '六级备考同学');

  // 轻量折叠面板：筛选与计划默认收起，保证手机首屏一打开即背词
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
        setError(err.message || '加载今日背词队列失败，请检查后端服务是否正常运行');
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

  // 预加载当前词与下一词的原生 MP3 音频，手机轻点零延迟播放
  useEffect(() => {
    if (currentWord?.word) preloadWordAudio(currentWord.word, accent);
    if (nextWord?.word) preloadWordAudio(nextWord.word, accent);
  }, [currentWord?.word, nextWord?.word, accent]);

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
      // 本地即时切换不阻塞背词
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
      // 回退继续拉取队列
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

  // 触控左右横滑切词手势（回应移动端同学“横翻比下滑舒服”反馈）
  function handleCardTouchStart(event) {
    const touch = event.changedTouches?.[0];
    if (!touch) return;
    touchStartRef.current = { x: touch.clientX, y: touch.clientY, time: Date.now() };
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
      // 右滑：未展开则展开释义；已展开则记为「认识」切下一词
      if (awaitingContinue) {
        advanceToNext();
      } else if (!isRevealed) {
        setRevealed(true);
      } else {
        submitRating('know');
      }
    } else {
      // 左滑：标记「忘记」回炉巩固
      if (awaitingContinue) {
        advanceToNext();
      } else if (!isRevealed) {
        submitRating('forget', { pauseToStudy: true });
      } else {
        submitRating('forget');
      }
    }
  }

  useEffect(() => {
    if (activeTab !== 'study') return;

    function onKeyDown(event) {
      const tag = event.target?.tagName?.toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select') return;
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
    activeTab,
    loading,
    error,
    currentWord,
    isSessionComplete,
    isRevealed,
    awaitingContinue,
    handleSpeak,
    advanceToNext,
    submitRating,
  ]);

  const reviewedToday = summary?.reviewedToday ?? queueMeta?.reviewedToday ?? 0;
  const totalWords = summary?.totalWords ?? 60;
  const masteredCount = summary?.mastered ?? 0;
  const dueTotal = summary?.dueCount ?? queueMeta?.totalDue ?? 0;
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

  const activeModeLabel = QUEUE_MODES.find((m) => m.key === queueMode)?.label || '混合推荐';
  const hasCustomFilter = queueMode !== 'mixed' || selectedTopic !== '全部';

  const contextPhrase = useMemo(() => {
    if (!currentWord) return '';
    return extractContextPhrase(currentWord.exampleEn, currentWord.word);
  }, [currentWord]);

  return (
    <section className="page-section page-section--study">
      {/* 极简专注顶条：手机端一屏无冗余横幅，直接直达词卡 */}
      <div className="study-topbar">
        <div className="segmented-control" role="tablist" aria-label="背词模式切换">
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'study'}
            className={`segmented-btn ${activeTab === 'study' ? 'segmented-btn--active' : ''}`}
            onClick={() => setActiveTab('study')}
          >
            今日背词
            {queue.length > 0 && !isSessionComplete ? (
              <span className="segmented-count">{Math.max(0, queue.length - currentIndex)}</span>
            ) : null}
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'catalog'}
            className={`segmented-btn ${activeTab === 'catalog' ? 'segmented-btn--active' : ''}`}
            onClick={() => setActiveTab('catalog')}
          >
            60 词库
          </button>
        </div>

        <div className="study-topbar__meta">
          <div className="study-kpi-inline" aria-label="今日学习概览">
            <span className="kpi-chip">
              今日 <strong>{reviewedToday}/{dailyGoal}</strong>
              <i className="kpi-chip__bar">
                <em style={{ width: `${goalPercent}%` }} />
              </i>
            </span>
            <span className="kpi-chip kpi-chip--desktop">
              到期 <strong>{dueTotal}</strong>
            </span>
            <span className="kpi-chip kpi-chip--desktop">
              已掌握 <strong>{masteredCount}/{totalWords}</strong>
            </span>
          </div>

          <div className="study-topbar__actions">
            {activeTab === 'study' ? (
              <button
                type="button"
                className={`btn btn--sm ${filterOpen || hasCustomFilter ? 'btn--subtle' : 'btn--ghost'}`}
                onClick={() => {
                  setFilterOpen((prev) => !prev);
                  if (planOpen) setPlanOpen(false);
                }}
              >
                筛选{hasCustomFilter ? ' · 已选' : ''}
              </button>
            ) : null}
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
              {planOpen ? '收起' : '调整计划'}
            </button>
          </div>
        </div>
      </div>

      {/* 折叠式队列筛选抽屉（默认收起，不挤占首屏） */}
      {activeTab === 'study' && filterOpen ? (
        <div className="toolbar-card toolbar-card--drawer">
          <div className="queue-controls">
            <div className="topic-row" role="tablist" aria-label="队列策略">
              {QUEUE_MODES.map((m) => (
                <button
                  key={m.key}
                  type="button"
                  className={`chip chip--soft ${queueMode === m.key ? 'chip--active-amber' : ''}`}
                  onClick={() => handleModeChange(m.key)}
                >
                  {m.label}
                  {m.key === 'due' && queueMeta ? ` (${queueMeta.totalDue})` : ''}
                  {m.key === 'new' && queueMeta ? ` (${queueMeta.totalNew})` : ''}
                </button>
              ))}
            </div>
            <div className="goal-picker" aria-label="每组背词数量">
              <span className="muted-text">每组：</span>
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

          <div className="topic-row" role="tablist" aria-label="按六级话题筛选队列">
            {topics.map((topic) => (
              <button
                key={topic}
                type="button"
                className={`chip ${selectedTopic === topic ? 'chip--active' : ''}`}
                onClick={() => handleTopicChange(topic)}
              >
                {topic}
              </button>
            ))}
          </div>
        </div>
      ) : null}

      {/* 本地学习计划表单（前后端双重输入校验 + 防重复提交 + 落库回读） */}
      {planOpen ? (
        <form className="plan-form-card" onSubmit={handlePlanSubmit} noValidate>
          <div className="plan-form-card__head">
            <div>
              <h2>本地学习计划设置</h2>
              <p className="muted-text">
                {browserMode
                  ? '保存在本机浏览器本地存储，无需注册账号，各人进度互不干扰'
                  : '保存在本地 SQLite 单例配置表，无需注册账号'}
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
                placeholder="例如：六级冲刺同学"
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
                placeholder="5–30"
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
              {savingPlan ? '正在保存...' : '保存学习计划'}
            </button>
            <button
              type="button"
              className="btn btn--ghost"
              disabled={savingPlan}
              onClick={() => {
                setDraftName(learnerName);
                setDraftGoal(String(dailyGoal));
                setDraftAccent(accent);
                setPlanError('');
                setPlanNotice('');
              }}
            >
              恢复当前值
            </button>
          </div>
        </form>
      ) : null}

      {speechNotice ? (
        <div className="form-alert form-alert--warn" role="status">
          {speechNotice}
        </div>
      ) : null}

      {activeTab === 'catalog' ? (
        <WordCatalogPanel
          accent={accent}
          onToggleAccent={handleToggleAccent}
          onReviewSuccess={onSummaryUpdate}
          onSpeechUnsupported={() =>
            setSpeechNotice('当前浏览器暂不支持整句朗读，可点击单词听清晰原生发音')
          }
        />
      ) : (
        <div className="study-stack">
          {/* 单行精简 SM-2 落库反馈条（支持一键撤销误触重评） */}
          {lastFeedback ? (
            <div className={`feedback-banner feedback-banner--compact feedback-banner--${lastFeedback.rating}`} role="status">
              <div className="feedback-banner__main">
                <span className="feedback-banner__dot" />
                <span>
                  <strong>{lastFeedback.word}</strong>（{RATING_LABEL[lastFeedback.rating]}）·{' '}
                  {lastFeedback.sm2.previousFamiliarity}% → {lastFeedback.sm2.nextFamiliarity}% · 下次{' '}
                  <strong>{lastFeedback.sm2.nextReviewLabel}</strong>
                  {lastFeedback.requeued ? ' · 已安排回炉' : ''}
                </span>
              </div>
              {lastFeedback.previousSnapshot ? (
                <button
                  type="button"
                  className="undo-link-btn"
                  disabled={undoing || submitting}
                  onClick={handleUndoLastReview}
                >
                  {undoing ? '回滚中...' : '撤销'}
                </button>
              ) : null}
            </div>
          ) : null}

          {/* 三态与专注一屏学习主卡 */}
          {loading ? (
            <div className="state-card">
              <div className="spinner" />
              <p>正在根据 SM-2 遗忘曲线生成今日背词队列...</p>
            </div>
          ) : error ? (
            <div className="state-card state-card--error">
              <h3>背词队列加载失败</h3>
              <p>{error}</p>
              <button
                type="button"
                className="btn btn--primary"
                onClick={() => loadQueue({ mode: queueMode, topic: selectedTopic, limit: dailyGoal })}
              >
                重新连接并加载
              </button>
            </div>
          ) : queue.length === 0 ? (
            <div className="state-card empty-queue-card">
              <span className="pill pill--sage">队列已清空</span>
              <h3>
                {queueMode === 'due'
                  ? '当前没有已到期的待复习词'
                  : queueMode === 'new'
                    ? '当前筛选话题的新词已全部开背'
                    : '当前筛选条件下暂无待背单词'}
              </h3>
              <p className="muted-text-lg">
                {queueMeta?.nextUpcomingReviewAt
                  ? `最近一次遗忘曲线到期复习预计在 ${formatShortTime(queueMeta.nextUpcomingReviewAt)}。`
                  : '可以切换到“混合推荐”开始新词首学，或使用“提前巩固”复习已有词汇。'}
              </p>
              <div className="empty-actions">
                {queueMode !== 'mixed' ? (
                  <button type="button" className="btn btn--primary" onClick={() => handleModeChange('mixed')}>
                    切换至混合推荐
                  </button>
                ) : null}
                <button type="button" className="btn btn--subtle" onClick={() => handleModeChange('ahead')}>
                  提前巩固低熟练度词
                </button>
                {selectedTopic !== '全部' ? (
                  <button type="button" className="btn btn--ghost" onClick={() => handleTopicChange('全部')}>
                    查看全部话题
                  </button>
                ) : null}
              </div>
            </div>
          ) : isSessionComplete ? (
            <div className="complete-card">
              <span className="pill pill--sage">本轮背词闭环已完成</span>
              <h2 className="complete-card__title">
                本轮已完成 {sessionLog.length} 次 SM-2 记忆打卡
              </h2>
              <p className="hero-desc">
                今日累计已背 <strong>{reviewedToday} / {dailyGoal}</strong> 词
                {reviewedToday >= dailyGoal
                  ? '，已达成今日目标！建议趁热打铁做一轮脱图填空检验。'
                  : `，再背 ${Math.max(0, dailyGoal - reviewedToday)} 词即可达成今日目标。`}
              </p>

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
                  className="btn btn--primary"
                  onClick={() =>
                    onNavigate &&
                    onNavigate('practice', {
                      seedWordIds: uniqueRoundWords.slice(0, 8).map((w) => w.wordId),
                    })
                  }
                >
                  去脱图填空 / AI 串词 →
                </button>
                <button
                  type="button"
                  className="btn btn--subtle"
                  onClick={() => loadQueue({ mode: 'mixed', topic: selectedTopic, limit: dailyGoal })}
                >
                  再来一组背词
                </button>
                <button type="button" className="btn btn--ghost" onClick={() => setActiveTab('catalog')}>
                  查看 60 词库
                </button>
              </div>

              <div className="round-summary-list">
                <h3>本轮记忆曲线更新明细</h3>
                <div className="round-word-grid">
                  {uniqueRoundWords.map((item) => {
                    const st = STATUS_META[item.nextStatus] || STATUS_META.learning;
                    return (
                      <div key={item.wordId} className="round-word-chip">
                        <div>
                          <strong>{item.word}</strong>
                          <span className="tag-mini"> {item.pos}</span>
                          <p>{item.meaningZh}</p>
                        </div>
                        <div className="round-word-chip__meta">
                          <span className={`status-tag status-tag--${st.tone}`}>
                            {st.label} {item.nextFamiliarity}%
                          </span>
                          <span className="muted-text">{item.nextReviewLabel}</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          ) : currentWord ? (
            <article
              key={currentWord._slotKey}
              className="study-card study-card--focus card-slide-in"
              onTouchStart={handleCardTouchStart}
              onTouchEnd={handleCardTouchEnd}
            >
              {/* 顶部极简进度与模式开关 */}
              <div className="study-progress-head">
                <div className="study-progress-head__left">
                  <strong className="study-counter">
                    {currentIndex + 1} / {queue.length}
                  </strong>
                  <span className={(REASON_BADGE[currentWord.queueReason] || REASON_BADGE.new).className}>
                    {(REASON_BADGE[currentWord.queueReason] || REASON_BADGE.new).label}
                  </span>
                  <span className="pill pill--neutral study-topic-pill">{currentWord.topic}</span>
                </div>

                <button
                  type="button"
                  className={`btn btn--sm ${blindMode ? 'btn--subtle' : 'btn--ghost'}`}
                  onClick={() => setBlindMode((prev) => !prev)}
                  title="遮义盲测：先看词与语境线索回想释义，彻底摆脱看图识词"
                >
                  {blindMode ? '遮义盲测：开' : '直显释义'}
                </button>
              </div>

              <div className="study-progress-bar" aria-label="本轮进度">
                <span className="study-progress-bar__fill" style={{ width: `${progressPercent}%` }} />
              </div>

              {/* 单词主体 + 音节拆解 + 清晰原生英语音频 */}
              <div className="study-headword-block study-headword-block--compact">
                <button
                  type="button"
                  className="study-headword-btn"
                  onClick={() => handleSpeak(currentWord.word, 'word')}
                  title="点击朗读标准原生发音"
                >
                  <span className="study-headword">{currentWord.word}</span>
                </button>

                <div className="syllable-row">
                  <span className="syllable-pill" title="音节拆分">
                    {getWordSyllables(currentWord.word)}
                  </span>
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
                        : accent === 'us'
                          ? '清晰美音'
                          : '清晰英音'}
                    </span>
                  </button>
                  <button type="button" className="btn btn--ghost btn--sm" onClick={handleToggleAccent}>
                    切{accent === 'us' ? '英音' : '美音'}
                  </button>
                  <span className="study-fam-mini">
                    熟练 {currentWord.progress?.familiarity ?? 0}%
                  </span>
                </div>
              </div>

              {/* 纯语境线索卡（替代原抽象配图：更清晰、零理解负担、省出一屏高度） */}
              {!isRevealed ? (
                <div className="context-cue-stage">
                  <button
                    type="button"
                    className="context-cue-card"
                    onClick={() => setRevealed(true)}
                  >
                    <div className="context-cue-card__head">
                      <span className="pill pill--sage">六级语境线索</span>
                      <span className="muted-text">{currentWord.cefrTag} · 轻点揭晓释义</span>
                    </div>
                    <p className="context-cue-card__phrase">
                      {highlightWordParts(contextPhrase, currentWord.word).map((part) =>
                        part.match ? (
                          <mark key={part.key} className="word-highlight">
                            {part.text}
                          </mark>
                        ) : (
                          <React.Fragment key={part.key}>{part.text}</React.Fragment>
                        )
                      )}
                    </p>
                    <span className="context-cue-card__hint">
                      先结合短语默想中文释义，再点下方核对
                    </span>
                  </button>

                  <div className="recall-prompt__actions recall-prompt__actions--compact">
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
                      不认识 · 记为忘记
                    </button>
                  </div>

                  <p className="swipe-tip">
                    右滑查看释义 · 左滑直接回炉 · {activeModeLabel}
                    {selectedTopic !== '全部' ? ` · ${selectedTopic}` : ''}
                  </p>
                </div>
              ) : (
                <div className="study-reveal study-reveal--compact">
                  <div className="meaning-box meaning-box--study">
                    <span className="pos-badge">{currentWord.pos}</span>
                    <span>{currentWord.meaningZh}</span>
                  </div>

                  {/* 紧凑一屏解析：词根 + 语境例句 */}
                  <div className="info-block info-block--tight">
                    <div className="info-block__head">
                      <h3>六级语境例句</h3>
                      {nativeTtsReady ? (
                        <button
                          type="button"
                          className={`btn btn--ghost btn--sm ${
                            speakingKey === 'example' ? 'speak-btn--playing' : ''
                          }`}
                          onClick={() => handleSpeak(currentWord.exampleEn, 'example', 0.94)}
                        >
                          {speakingKey === 'example' ? '朗读中...' : '读例句'}
                        </button>
                      ) : null}
                    </div>
                    <p className="example-en">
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
                    <p className="example-zh">{currentWord.exampleZh}</p>
                  </div>

                  <div className="info-blocks info-blocks--two info-blocks--tight">
                    <div className="info-block info-block--tight">
                      <h3>词根拆解</h3>
                      <p>{currentWord.rootBreakdown}</p>
                    </div>
                    <div className="info-block info-block--tight">
                      <h3>语境记忆点</h3>
                      <p>{currentWord.mnemonic}</p>
                    </div>
                  </div>

                  {currentWord.confusable?.length ? (
                    <details className="compact-details">
                      <summary>
                        展开 {currentWord.confusable.length} 个六级易混词辨析
                      </summary>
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

                  {awaitingContinue ? (
                    <div className="continue-box continue-box--compact">
                      <p>已记为「忘记」并加入本轮末尾回炉：</p>
                      <button type="button" className="btn btn--primary btn--lg" onClick={advanceToNext}>
                        记住了，下一词 →
                      </button>
                    </div>
                  ) : (
                    <div className="rating-dock">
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
                            {submitting ? '保存中...' : currentWord.reviewPreview?.forget || '10 分钟后'}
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
                            {submitting ? '保存中...' : currentWord.reviewPreview?.fuzzy || '12 小时后'}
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
                            {submitting ? '保存中...' : currentWord.reviewPreview?.know || '1 天后'}
                          </span>
                        </button>
                      </div>
                      <p className="swipe-tip">右滑认识 · 左滑忘记 · 键盘 1/2/3 与 R 朗读</p>
                    </div>
                  )}
                </div>
              )}
            </article>
          ) : null}
        </div>
      )}
    </section>
  );
}
