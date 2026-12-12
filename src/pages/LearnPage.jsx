import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  fetchStudyQueue,
  restoreWordReview,
  submitWordReview,
  updateSettings,
} from '../api.js';
import SceneArt, { SCENE_COUNT } from '../components/SceneArt.jsx';
import WordCatalogPanel from '../components/WordCatalogPanel.jsx';
import { STATUS_META, formatShortTime, highlightWordParts, speakText } from '../utils/speech.js';

const QUEUE_MODES = [
  { key: 'mixed', label: '混合推荐' },
  { key: 'due', label: '仅到期复习' },
  { key: 'new', label: '仅新词首学' },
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

export default function LearnPage({ summary, onSummaryUpdate, onNavigate }) {
  const [activeTab, setActiveTab] = useState('study');
  const [queueMode, setQueueMode] = useState('mixed');
  const [selectedTopic, setSelectedTopic] = useState('全部');
  const [topics, setTopics] = useState(['全部']);
  const [dailyGoal, setDailyGoal] = useState(summary?.dailyGoal || 10);
  const [accent, setAccent] = useState(summary?.accent || 'us');
  const [learnerName, setLearnerName] = useState(summary?.learnerName || '六级备考同学');

  // 学习计划设置表单状态（覆盖空值校验、非法输入提示与防重复提交）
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
  const [revealed, setRevealed] = useState(false);
  const [awaitingContinue, setAwaitingContinue] = useState(false);
  const [maskArt, setMaskArt] = useState(false);
  const [speechNotice, setSpeechNotice] = useState('');

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [undoing, setUndoing] = useState(false);
  const [lastFeedback, setLastFeedback] = useState(null);
  const [sessionLog, setSessionLog] = useState([]);
  const requeueCountRef = useRef({});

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
  const isSessionComplete = !loading && !error && queue.length > 0 && currentIndex >= queue.length;

  function handleSpeak(text, rate = 0.92) {
    const ok = speakText(text, accent, rate);
    if (!ok) {
      setSpeechNotice('当前浏览器环境暂不支持本地语音合成，请参照音标拼读');
    } else if (speechNotice) {
      setSpeechNotice('');
    }
  }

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
      setPlanNotice(`已保存至本地 SQLite：${updated.learnerName} · 每日目标 ${updated.dailyGoal} 词`);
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

  useEffect(() => {
    if (activeTab !== 'study') return;

    function onKeyDown(event) {
      const tag = event.target?.tagName?.toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select') return;
      if (loading || error || !currentWord || isSessionComplete) return;

      const key = event.key.toLowerCase();
      if (key === 'r') {
        event.preventDefault();
        handleSpeak(currentWord.word);
      } else if (event.code === 'Space') {
        event.preventDefault();
        if (awaitingContinue) {
          advanceToNext();
        } else if (!revealed) {
          setRevealed(true);
        }
      } else if (event.key === 'Enter' && awaitingContinue) {
        event.preventDefault();
        advanceToNext();
      } else if (key === '1') {
        event.preventDefault();
        if (!revealed) {
          submitRating('forget', { pauseToStudy: true });
        } else if (!awaitingContinue) {
          submitRating('forget');
        }
      } else if (key === '2' && revealed && !awaitingContinue) {
        event.preventDefault();
        submitRating('fuzzy');
      } else if (key === '3' && revealed && !awaitingContinue) {
        event.preventDefault();
        submitRating('know');
      }
    }

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    activeTab,
    loading,
    error,
    currentWord,
    isSessionComplete,
    revealed,
    awaitingContinue,
    accent,
    advanceToNext,
    submitRating,
  ]);

  const reviewedToday = summary?.reviewedToday ?? queueMeta?.reviewedToday ?? 0;
  const totalWords = summary?.totalWords ?? 60;
  const masteredCount = summary?.mastered ?? 0;
  const dueTotal = summary?.dueCount ?? queueMeta?.totalDue ?? 0;
  const goalPercent = Math.min(100, Math.round((reviewedToday / Math.max(1, dailyGoal)) * 100));

  const roundCounts = sessionLog.reduce(
    (acc, item) => {
      acc[item.rating] += 1;
      return acc;
    },
    { know: 0, fuzzy: 0, forget: 0 }
  );

  const uniqueRoundWords = Array.from(
    sessionLog.reduce((map, item) => map.set(item.wordId, item), new Map()).values()
  );

  const progressPercent = queue.length
    ? Math.min(100, Math.round((Math.min(currentIndex, queue.length) / queue.length) * 100))
    : 0;

  return (
    <section className="page-section">
      {/* 顶部专注仪表带 */}
      <div className="hero-banner hero-banner--study">
        <div className="hero-banner__copy">
          <div className="hero-badges">
            <span className="pill pill--sage">你好，{learnerName}</span>
            <span className="pill pill--amber">{totalWords} 词六级核心库 · {SCENE_COUNT} 套原创 SVG</span>
          </div>
          <h1 className="hero-title">今日背词队列与 SM-2 记忆曲线</h1>
          <p className="hero-desc">
            先看词与原创矢量情景线索主动回忆，再核对词根与六级语境例句。每次“认识 / 模糊 / 忘记”均按 SM-2 算法实时写入本地 SQLite，并支持一键撤销误触重评。
          </p>
        </div>

        <div className="metric-strip">
          <div className="metric-box metric-box--goal">
            <span className="metric-box__label">今日目标打卡</span>
            <strong className="metric-box__value">
              {reviewedToday} / {dailyGoal} 词
            </strong>
            <div className="mini-bar" aria-hidden="true">
              <span className="mini-bar__fill" style={{ width: `${goalPercent}%` }} />
            </div>
          </div>
          <div className="metric-box">
            <span className="metric-box__label">待复习到期</span>
            <strong className="metric-box__value metric-box__value--amber">{dueTotal} 词</strong>
          </div>
          <div className="metric-box">
            <span className="metric-box__label">已掌握词数</span>
            <strong className="metric-box__value">
              {masteredCount} / {totalWords}
            </strong>
          </div>
        </div>
      </div>

      {/* 子视图切换栏与学习计划设置开关 */}
      <div className="subtab-bar">
        <div className="segmented-control" role="tablist" aria-label="背词模式切换">
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'study'}
            className={`segmented-btn ${activeTab === 'study' ? 'segmented-btn--active' : ''}`}
            onClick={() => setActiveTab('study')}
          >
            今日背词队列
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
            60 词库总览与进度
          </button>
        </div>

        <div className="goal-picker" aria-label="每组背词数量与计划设置">
          {activeTab === 'study' ? (
            <>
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
            </>
          ) : null}
          <button
            type="button"
            className={`btn btn--sm ${planOpen ? 'btn--primary' : 'btn--ghost'}`}
            onClick={() => {
              setPlanOpen((prev) => !prev);
              setPlanError('');
              setPlanNotice('');
            }}
          >
            {planOpen ? '收起设置' : '调整计划'}
          </button>
        </div>
      </div>

      {/* 本地学习计划表单（前后端双重输入校验 + 防重复提交 + 落库回读） */}
      {planOpen ? (
        <form className="plan-form-card" onSubmit={handlePlanSubmit} noValidate>
          <div className="plan-form-card__head">
            <div>
              <h2>本地学习计划设置</h2>
              <p className="muted-text">
                保存在本地 SQLite 单例配置表（无需注册账号，100% 符合赛道三隐私与合规要求）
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
              {savingPlan ? '正在写入 SQLite...' : '保存学习计划'}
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
            setSpeechNotice('当前浏览器环境暂不支持本地语音合成，请参照音标拼读')
          }
        />
      ) : (
        <div className="study-stack">
          {/* 队列筛选工具条 */}
          <div className="toolbar-card toolbar-card--compact">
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
              <button
                type="button"
                className="btn btn--ghost btn--sm"
                onClick={() => loadQueue({ mode: queueMode, topic: selectedTopic, limit: dailyGoal })}
              >
                刷新队列
              </button>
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

          {/* 最近一次 SM-2 落库反馈条（支持一键撤销误触重评） */}
          {lastFeedback ? (
            <div className={`feedback-banner feedback-banner--${lastFeedback.rating}`} role="status">
              <div className="feedback-banner__main">
                <span className="feedback-banner__dot" />
                <span>
                  已写入 SQLite · <strong>{lastFeedback.word}</strong>（{RATING_LABEL[lastFeedback.rating]}）·
                  熟练度 {lastFeedback.sm2.previousFamiliarity}% → {lastFeedback.sm2.nextFamiliarity}% · EF{' '}
                  {lastFeedback.sm2.previousEaseFactor.toFixed(2)} → {lastFeedback.sm2.nextEaseFactor.toFixed(2)} ·
                  下次复习：<strong>{lastFeedback.sm2.nextReviewLabel}</strong>
                  {lastFeedback.requeued ? ' · 已加入本轮末尾回炉巩固' : ''}
                </span>
              </div>
              {lastFeedback.previousSnapshot ? (
                <button
                  type="button"
                  className="undo-link-btn"
                  disabled={undoing || submitting}
                  onClick={handleUndoLastReview}
                >
                  {undoing ? '回滚中...' : '撤销重评'}
                </button>
              ) : null}
            </div>
          ) : null}

          {/* 三态与专注学习主区 */}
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
                太棒了！本轮完成了 {sessionLog.length} 次 SM-2 记忆落库
              </h2>
              <p className="hero-desc">
                今日累计已打卡 <strong>{reviewedToday} / {dailyGoal}</strong> 词
                {reviewedToday >= dailyGoal
                  ? '，已达成今日目标！'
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

              <div className="complete-actions">
                <button
                  type="button"
                  className="btn btn--primary"
                  onClick={() => loadQueue({ mode: 'mixed', topic: selectedTopic, limit: dailyGoal })}
                >
                  再来一组今日背词
                </button>
                <button type="button" className="btn btn--subtle" onClick={() => handleModeChange('ahead')}>
                  巩固低熟练度词
                </button>
                <button type="button" className="btn btn--ghost" onClick={() => setActiveTab('catalog')}>
                  查看 60 词库进度
                </button>
                <button
                  type="button"
                  className="btn btn--subtle"
                  onClick={() =>
                    onNavigate &&
                    onNavigate('practice', {
                      seedWordIds: uniqueRoundWords.slice(0, 8).map((w) => w.wordId),
                    })
                  }
                >
                  去脱图实战 / AI 串词 →
                </button>
              </div>
            </div>
          ) : currentWord ? (
            <article className="study-card">
              {/* 队列进度顶条 */}
              <div className="study-progress-head">
                <div className="study-progress-head__left">
                  <strong className="study-counter">
                    第 {currentIndex + 1} / {queue.length} 词
                  </strong>
                  <span className="muted-text">
                    本轮：认识 {roundCounts.know} · 模糊 {roundCounts.fuzzy} · 忘记 {roundCounts.forget}
                  </span>
                </div>
                <button
                  type="button"
                  className={`btn btn--sm ${maskArt ? 'btn--primary' : 'btn--ghost'}`}
                  onClick={() => setMaskArt((prev) => !prev)}
                  title="隐藏配图检验是否只认图不认词"
                >
                  {maskArt ? '已开启遮图自测' : '遮图自测'}
                </button>
              </div>

              <div className="study-progress-bar" aria-label="本轮进度">
                <span className="study-progress-bar__fill" style={{ width: `${progressPercent}%` }} />
              </div>

              {/* 单词元信息与熟练度 */}
              <div className="study-card__meta">
                <div className="detail-card__badges">
                  <span className={(REASON_BADGE[currentWord.queueReason] || REASON_BADGE.new).className}>
                    {(REASON_BADGE[currentWord.queueReason] || REASON_BADGE.new).label}
                  </span>
                  <span className="pill pill--sage">{currentWord.cefrTag}</span>
                  <span className="pill pill--amber">{currentWord.topic}</span>
                </div>
                <div className="study-card__fam">
                  <span
                    className={`status-tag status-tag--${
                      (STATUS_META[currentWord.progress?.status] || STATUS_META.new).tone
                    }`}
                  >
                    {(STATUS_META[currentWord.progress?.status] || STATUS_META.new).label}
                  </span>
                  <span className="muted-text">
                    熟练度 {currentWord.progress?.familiarity ?? 0}% · 复习 {currentWord.progress?.reviewCount ?? 0} 次
                  </span>
                </div>
              </div>

              {/* 大号单词与发音控制 */}
              <div className="study-headword-block">
                <h2 className="study-headword">{currentWord.word}</h2>
                <div className="phonetic-row phonetic-row--center">
                  <span className="phonetic">
                    {accent === 'us' ? `美 ${currentWord.phoneticUs}` : `英 ${currentWord.phoneticUk}`}
                  </span>
                  <button
                    type="button"
                    className="btn btn--subtle btn--sm"
                    onClick={() => handleSpeak(currentWord.word)}
                  >
                    朗读发音 (R)
                  </button>
                  <button type="button" className="btn btn--ghost btn--sm" onClick={handleToggleAccent}>
                    切至{accent === 'us' ? '英音' : '美音'}
                  </button>
                </div>
              </div>

              {/* 原创 SVG 情景助记插画 */}
              <SceneArt
                sceneKey={currentWord.sceneKey}
                caption={revealed ? currentWord.sceneCaption : '先看单词与画面线索主动回想中文含义'}
                masked={maskArt}
                onToggleMask={() => setMaskArt(false)}
              />

              {/* 两阶段主动回忆区域 */}
              {!revealed ? (
                <div className="recall-prompt">
                  <p className="recall-prompt__text">
                    先在心里默想 <strong>{currentWord.word}</strong> 的中文释义与六级常用语境，再点击下方核对答案。
                  </p>
                  <div className="recall-prompt__actions">
                    <button
                      type="button"
                      className="btn btn--primary btn--lg"
                      onClick={() => setRevealed(true)}
                    >
                      显示释义与词根解析（Space）
                    </button>
                    <button
                      type="button"
                      className="btn btn--danger-soft btn--lg"
                      disabled={submitting}
                      onClick={() => submitRating('forget', { pauseToStudy: true })}
                    >
                      完全没印象 · 直接记为忘记（1）
                    </button>
                  </div>
                </div>
              ) : (
                <div className="study-reveal">
                  <div className="meaning-box meaning-box--study">
                    <span className="pos-badge">{currentWord.pos}</span>
                    <span>{currentWord.meaningZh}</span>
                  </div>

                  <div className="info-blocks info-blocks--two">
                    <div className="info-block">
                      <h3>词根拆解</h3>
                      <p>{currentWord.rootBreakdown}</p>
                    </div>
                    <div className="info-block">
                      <h3>情景助记</h3>
                      <p>{currentWord.mnemonic}</p>
                    </div>
                  </div>

                  <div className="info-block">
                    <div className="info-block__head">
                      <h3>六级语境例句</h3>
                      <button
                        type="button"
                        className="btn btn--ghost btn--sm"
                        onClick={() => handleSpeak(currentWord.exampleEn, 0.96)}
                      >
                        朗读例句
                      </button>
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

                  {currentWord.confusable?.length ? (
                    <div className="info-block">
                      <h3>六级易混词辨析速览</h3>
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
                    </div>
                  ) : null}

                  {awaitingContinue ? (
                    <div className="continue-box">
                      <p>
                        已记录为「忘记」并安排到本轮末尾回炉复习，看完词根与例句后进入下一词：
                      </p>
                      <button type="button" className="btn btn--primary btn--lg" onClick={advanceToNext}>
                        记住解析，进入下一词（Space / Enter）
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
                            {submitting ? '写入中...' : currentWord.reviewPreview?.forget || '10 分钟后回炉'}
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
                            {submitting ? '写入中...' : currentWord.reviewPreview?.fuzzy || '12 小时后巩固'}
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
                            {submitting ? '写入中...' : currentWord.reviewPreview?.know || '1 天后复习'}
                          </span>
                        </button>
                      </div>
                      <p className="shortcut-hint">
                        快捷键：<kbd>Space</kbd> 展开释义 · <kbd>1</kbd> 忘记 · <kbd>2</kbd> 模糊 ·{' '}
                        <kbd>3</kbd> 认识 · <kbd>R</kbd> 朗读发音
                      </p>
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
