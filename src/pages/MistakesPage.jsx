import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  fetchMistakeCoach,
  fetchMistakes,
  isBrowserStandaloneMode,
  submitMistakeRetry,
} from '../api.js';
import {
  STATUS_META,
  formatShortTime,
  hasBuiltInWordAudio,
  hasNativeEnglishTTS,
  preloadWordAudio,
  speakText,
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

const SORT_OPTIONS = [
  { key: 'mistakes', label: '按错误次数' },
  { key: 'familiarity', label: '按熟练度从低到高' },
  { key: 'recent', label: '按最近复习' },
];

export default function MistakesPage({
  summary,
  onImmersiveChange,
  onSummaryUpdate,
  onNavigate,
}) {
  const accent = summary?.accent || 'us';
  const browserMode = isBrowserStandaloneMode();
  const nativeTtsReady = hasNativeEnglishTTS();

  // 子页视图：list（紧凑主页与列表） | detail（独立易混词辨析页） | retry（全屏沉浸一题一屏重练）
  const [view, setView] = useState('list');
  const savedScrollYRef = useRef(0);

  const [scope, setScope] = useState('active');
  const [sort, setSort] = useState('mistakes');
  const [topic, setTopic] = useState('全部');
  const [search, setSearch] = useState('');
  const [mistakeFilterOpen, setMistakeFilterOpen] = useState(false);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [items, setItems] = useState([]);
  const [counts, setCounts] = useState({
    activeTotal: 0,
    conqueredTotal: 0,
    totalMistakeHits: 0,
  });

  const [selectedId, setSelectedId] = useState(null);
  const [coachEngine, setCoachEngine] = useState(summary?.aiMode || 'builtin');
  const [loadingCoach, setLoadingCoach] = useState(false);
  const [coachError, setCoachError] = useState('');
  const [coachCard, setCoachCard] = useState(null);

  // 单题「易混词秒辨微测验」
  const [drillPicked, setDrillPicked] = useState('');
  const [drillSubmitted, setDrillSubmitted] = useState(false);
  const [resolvingSingle, setResolvingSingle] = useState(false);
  const [actionNotice, setActionNotice] = useState('');

  // 全屏沉浸一题一屏专项重练
  const [retryItems, setRetryItems] = useState([]);
  const [retryIndex, setRetryIndex] = useState(0);
  const [retryAnswers, setRetryAnswers] = useState({});
  const [submittingRetry, setSubmittingRetry] = useState(false);
  const [retryReport, setRetryReport] = useState(null);
  const [retryError, setRetryError] = useState('');

  const onSummaryUpdateRef = useRef(onSummaryUpdate);
  useEffect(() => {
    onSummaryUpdateRef.current = onSummaryUpdate;
  }, [onSummaryUpdate]);

  useEffect(() => {
    if (onImmersiveChange) {
      onImmersiveChange(view === 'retry');
    }
  }, [view, onImmersiveChange]);

  useEffect(
    () => () => {
      if (onImmersiveChange) onImmersiveChange(false);
    },
    [onImmersiveChange]
  );

  const loadMistakes = useCallback(
    async ({
      nextScope = scope,
      nextSort = sort,
      nextTopic = topic,
      nextSearch = search,
    } = {}) => {
      setLoading(true);
      setError('');
      try {
        const data = await fetchMistakes({
          scope: nextScope,
          sort: nextSort,
          topic: nextTopic,
          search: nextSearch,
        });
        const list = data.items || [];
        setItems(list);
        setCounts(
          data.counts || { activeTotal: 0, conqueredTotal: 0, totalMistakeHits: 0 }
        );
        if (data.summary && onSummaryUpdateRef.current) {
          onSummaryUpdateRef.current(data.summary);
        }
        setSelectedId((prev) => {
          if (list.length === 0) return null;
          if (prev && list.some((w) => w.id === prev)) return prev;
          return list[0].id;
        });
        return list;
      } catch (err) {
        setError(err.message || '加载错词本失败');
        return [];
      } finally {
        setLoading(false);
      }
    },
    [scope, search, sort, topic]
  );

  useEffect(() => {
    loadMistakes({ nextScope: scope, nextSort: sort, nextTopic: topic, nextSearch: search });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scope, sort, topic]);

  const selectedIndex = useMemo(
    () => items.findIndex((w) => w.id === selectedId),
    [items, selectedId]
  );
  const selectedWord = selectedIndex >= 0 ? items[selectedIndex] : null;

  useEffect(() => {
    if (selectedWord?.word) {
      preloadWordAudio(selectedWord.word, accent, { highPriority: true });
    }
  }, [selectedWord?.word, accent]);

  const loadCoach = useCallback(
    async (wordId, engine = coachEngine) => {
      if (!wordId) {
        setCoachCard(null);
        return;
      }
      setLoadingCoach(true);
      setCoachError('');
      setDrillPicked('');
      setDrillSubmitted(false);
      try {
        const data = await fetchMistakeCoach(wordId, {
          engine: browserMode ? 'builtin' : engine,
        });
        setCoachCard(data);
      } catch (err) {
        setCoachError(err.message || '加载易混词辨析失败');
        setCoachCard(null);
      } finally {
        setLoadingCoach(false);
      }
    },
    [browserMode, coachEngine]
  );

  useEffect(() => {
    if (view === 'detail' && selectedId) {
      loadCoach(selectedId, coachEngine);
    }
  }, [view, selectedId, coachEngine, loadCoach]);

  function openDetail(item) {
    savedScrollYRef.current = window.scrollY || 0;
    setSelectedId(item.id);
    setActionNotice('');
    setView('detail');
    window.scrollTo({ top: 0, behavior: 'auto' });
  }

  function backToList() {
    setView('list');
    requestAnimationFrame(() => {
      window.scrollTo({ top: savedScrollYRef.current || 0, behavior: 'auto' });
    });
  }

  function handleSearchSubmit(e) {
    e.preventDefault();
    if (search.trim().length > 50) {
      setError('检索关键词长度请控制在 50 个字符以内');
      return;
    }
    loadMistakes({ nextScope: scope, nextSort: sort, nextTopic: topic, nextSearch: search });
  }

  async function handleSingleResolve(promoteMastered) {
    if (!selectedWord || resolvingSingle) return;
    setResolvingSingle(true);
    setActionNotice('');
    try {
      const targetWordText = selectedWord.word;
      const data = await submitMistakeRetry({
        topic: `易混词辨析巩固 · ${targetWordText}`,
        results: [
          {
            wordId: selectedWord.id,
            passed: true,
            promoteMastered,
          },
        ],
      });
      if (data.summary && onSummaryUpdate) {
        onSummaryUpdate(data.summary);
      }
      setActionNotice(
        promoteMastered
          ? `已将「${targetWordText}」标记为攻克掌握并移出待攻克队列`
          : `已完成「${targetWordText}」一轮辨析巩固，下次复习间隔已延长`
      );
      const nextList = await loadMistakes({
        nextScope: scope,
        nextSort: sort,
        nextTopic: topic,
        nextSearch: search,
      });
      if (nextList.length === 0) {
        setView('list');
      }
    } catch (err) {
      setCoachError(err.message || '同步巩固结果失败');
    } finally {
      setResolvingSingle(false);
    }
  }

  function startBatchRetry() {
    const fallbackDistractors = [
      { word: 'alleviate', hint: 'v. 缓和，减轻' },
      { word: 'mitigate', hint: 'v. 缓解，减轻' },
      { word: 'resilient', hint: 'adj. 有韧性的' },
      { word: 'empirical', hint: 'adj. 经验的，实证的' },
      { word: 'coherent', hint: 'adj. 连贯的' },
      { word: 'pragmatic', hint: 'adj. 务实的' },
    ];
    const batch = items.slice(0, 8).map((item, idx) => {
      const rawOpts = [
        { word: item.word, hint: `${item.pos} ${item.meaningZh}` },
        ...(item.confusable || []).map((c) => ({ word: c.word, hint: c.meaning })),
        ...items
          .filter((other) => other.id !== item.id)
          .map((other) => ({ word: other.word, hint: `${other.pos} ${other.meaningZh}` })),
        ...fallbackDistractors,
      ];
      const deduped = [];
      const seen = new Set();
      for (const opt of rawOpts) {
        if (deduped.length >= 4) break;
        const key = String(opt.word || '').toLowerCase();
        if (!key || seen.has(key)) continue;
        seen.add(key);
        deduped.push(opt);
      }
      const shuffled = [...deduped].sort(
        (a, b) =>
          ((a.word.charCodeAt(0) + idx * 7) % 13) -
          ((b.word.charCodeAt(0) + idx * 7) % 13)
      );
      return {
        ...item,
        index: idx + 1,
        options: shuffled,
      };
    });

    setRetryItems(batch);
    setRetryIndex(0);
    setRetryAnswers({});
    setRetryReport(null);
    setRetryError('');
    setView('retry');
    window.scrollTo({ top: 0, behavior: 'auto' });
  }

  async function handleBatchRetrySubmit(e) {
    e.preventDefault();
    if (submittingRetry || retryItems.length === 0) return;

    const firstUnanswered = retryItems.findIndex((item) => !retryAnswers[item.id]);
    if (firstUnanswered !== -1) {
      setRetryIndex(firstUnanswered);
      setRetryError(`第 ${firstUnanswered + 1} 题尚未选择，请先完成本题`);
      return;
    }

    setSubmittingRetry(true);
    setRetryError('');
    try {
      const payload = retryItems.map((item) => {
        const picked = String(retryAnswers[item.id] || '');
        const passed = picked.toLowerCase() === item.word.toLowerCase();
        return {
          wordId: item.id,
          passed,
          promoteMastered: passed,
        };
      });
      const data = await submitMistakeRetry({
        topic: `错词易混专项重练（${retryItems.length} 词）`,
        results: payload,
      });
      const details = retryItems.map((item) => ({
        wordId: item.id,
        word: item.word,
        meaningZh: item.meaningZh,
        blankSentence: item.blankSentence,
        picked: retryAnswers[item.id],
        passed: String(retryAnswers[item.id] || '').toLowerCase() === item.word.toLowerCase(),
      }));
      const totalCnt = Number(data.total ?? details.length);
      const passedCnt = Number(
        data.passedCount ?? data.score ?? details.filter((d) => d.passed).length
      );
      const acc = totalCnt > 0 ? Math.round((passedCnt / totalCnt) * 100) : 0;
      setRetryReport({
        ...data,
        total: totalCnt,
        passedCount: passedCnt,
        accuracy: acc,
        details,
      });
      window.scrollTo({ top: 0, behavior: 'auto' });
      if (data.summary && onSummaryUpdate) {
        onSummaryUpdate(data.summary);
      }
      await loadMistakes({ nextScope: scope, nextSort: sort, nextTopic: topic, nextSearch: search });
    } catch (err) {
      setRetryError(err.message || '错词专项重练提交失败');
    } finally {
      setSubmittingRetry(false);
    }
  }

  const drillIsCorrect =
    drillSubmitted &&
    coachCard?.microDrill?.answer &&
    drillPicked.toLowerCase() === coachCard.microDrill.answer.toLowerCase();

  // ==================== 视图 1：全屏沉浸一题一屏专项重练 ====================
  if (view === 'retry') {
    if (retryReport) {
      return (
        <div className="immersive-quiz-stage">
          <div className="subpage-topbar">
            <button type="button" className="btn btn--sm btn--ghost" onClick={backToList}>
              ← 返回错词本
            </button>
            <h2 className="subpage-topbar__title">重练结算</h2>
            <span style={{ width: 64 }} />
          </div>

          <div className="card quiz-report-banner">
            <div>
              <span className="pill pill--sage">专项重练完成</span>
              <h2 className="quiz-report-score">
                本轮攻克 {retryReport.passedCount} / {retryReport.total} 词（正确率 {retryReport.accuracy}%）
              </h2>
              <p className="muted-text">
                答对的错词已同步晋升为「已掌握」并移出待攻克队列。
              </p>
            </div>
            <div className="quiz-report-actions">
              <button type="button" className="btn btn--primary" onClick={backToList}>
                返回错词本
              </button>
              {items.length > 0 ? (
                <button type="button" className="btn btn--subtle" onClick={startBatchRetry}>
                  继续重练剩余错词
                </button>
              ) : null}
            </div>
          </div>

          <div className="quiz-result-list">
            {retryReport.details.map((d, idx) => (
              <article
                key={d.wordId}
                className={`card quiz-result-card ${
                  d.passed ? 'quiz-result-card--ok' : 'quiz-result-card--err'
                }`}
              >
                <div className="quiz-result-card__head">
                  <div className="quiz-result-card__title">
                    <span className={`pill ${d.passed ? 'pill--sage' : 'pill--danger'}`}>
                      第 {idx + 1} 题 · {d.passed ? '攻克' : '仍需巩固'}
                    </span>
                    <strong>{d.word}</strong>
                    <span className="muted-text">{d.meaningZh}</span>
                  </div>
                  <button
                    type="button"
                    className="btn btn--sm btn--ghost"
                    onClick={() => speakText(d.word, accent)}
                  >
                    发音
                  </button>
                </div>
                <p className="quiz-filled-sentence">
                  {String(d.blankSentence || '').replace('____', d.word)}
                </p>
                {!d.passed ? (
                  <p className="quiz-wrong-note">
                    你的选择：<strong>{d.picked}</strong> · 正确答案：<strong>{d.word}</strong>
                  </p>
                ) : null}
              </article>
            ))}
          </div>
        </div>
      );
    }

    const currentItem = retryItems[retryIndex] || null;
    const picked = currentItem ? retryAnswers[currentItem.id] || '' : '';
    const isLast = retryIndex >= retryItems.length - 1;
    const pct = retryItems.length ? Math.round(((retryIndex + 1) / retryItems.length) * 100) : 0;

    return (
      <form className="immersive-quiz-stage" onSubmit={handleBatchRetrySubmit} noValidate>
        <div className="subpage-topbar">
          <button type="button" className="btn btn--sm btn--ghost" onClick={backToList}>
            ← 退出
          </button>
          <span className="pill pill--danger">
            错词重练 · {Math.min(retryIndex + 1, retryItems.length)} / {retryItems.length}
          </span>
          <span style={{ width: 52 }} />
        </div>

        <div className="progress-track" aria-hidden="true">
          <div className="progress-track__fill" style={{ width: `${pct}%` }} />
        </div>

        {currentItem ? (
          <div className="immersive-quiz-card">
            <div className="hero-badges">
              <span className="pill pill--neutral">{currentItem.topic}</span>
              <span className="pill pill--amber">历史错 {currentItem.progress.mistakeCount} 次</span>
            </div>

            <p className="immersive-quiz-sentence">{currentItem.blankSentence}</p>

            <div className="quiz-options-grid">
              {currentItem.options.map((opt, idx) => {
                const isSelected = picked === opt.word;
                return (
                  <button
                    key={`${currentItem.id}-${opt.word}`}
                    type="button"
                    className={`quiz-option-btn ${isSelected ? 'quiz-option-btn--selected' : ''}`}
                    onClick={() => {
                      setRetryAnswers((prev) => ({ ...prev, [currentItem.id]: opt.word }));
                      if (retryError) setRetryError('');
                    }}
                  >
                    <span className="quiz-option-btn__letter">{['A', 'B', 'C', 'D'][idx] || idx + 1}</span>
                    <span className="quiz-option-btn__body">
                      <strong>{opt.word}</strong>
                    </span>
                  </button>
                );
              })}
            </div>

            {retryError ? <p className="form-error-text">{retryError}</p> : null}

            <div className="immersive-quiz-footer">
              <button
                type="button"
                className="btn btn--ghost"
                disabled={retryIndex <= 0}
                onClick={() => {
                  setRetryError('');
                  setRetryIndex((i) => Math.max(0, i - 1));
                }}
              >
                ‹ 上一题
              </button>
              {!isLast ? (
                <button
                  type="button"
                  className="btn btn--primary"
                  onClick={() => {
                    setRetryError('');
                    setRetryIndex((i) => Math.min(retryItems.length - 1, i + 1));
                  }}
                >
                  下一题 ›
                </button>
              ) : (
                <button type="submit" className="btn btn--primary" disabled={submittingRetry}>
                  {submittingRetry ? '提交中...' : '提交并攻克 ✓'}
                </button>
              )}
            </div>
          </div>
        ) : null}
      </form>
    );
  }

  // ==================== 视图 2：独立错词辨析详情页（点击任意错词进入） ====================
  if (view === 'detail' && selectedWord) {
    const canPrev = selectedIndex > 0;
    const canNext = selectedIndex >= 0 && selectedIndex < items.length - 1;
    return (
      <section className="subpage-shell">
        <div className="subpage-topbar">
          <button type="button" className="btn btn--sm btn--ghost" onClick={backToList}>
            ← 返回错词本
          </button>
          <div style={{ display: 'flex', gap: 6 }}>
            <button
              type="button"
              className="btn btn--sm btn--ghost"
              disabled={!canPrev}
              onClick={() => {
                if (canPrev) {
                  setSelectedId(items[selectedIndex - 1].id);
                  setActionNotice('');
                  window.scrollTo({ top: 0, behavior: 'auto' });
                }
              }}
            >
              ‹ 上一词
            </button>
            <button
              type="button"
              className="btn btn--sm btn--ghost"
              disabled={!canNext}
              onClick={() => {
                if (canNext) {
                  setSelectedId(items[selectedIndex + 1].id);
                  setActionNotice('');
                  window.scrollTo({ top: 0, behavior: 'auto' });
                }
              }}
            >
              下一词 ›
            </button>
          </div>
        </div>

        {actionNotice ? <div className="inline-toast inline-toast--ok">{actionNotice}</div> : null}

        <div className="card coach-panel-card">
          <div className="coach-panel-head">
            <div>
              <div className="hero-badges">
                <span className="pill pill--sage">AI 易混词教练</span>
                <span className="pill pill--neutral">{selectedWord.topic}</span>
                <span className="pill pill--danger">错 {selectedWord.progress.mistakeCount} 次</span>
              </div>
              <div className="coach-word-title-row">
                <h2 className="coach-word-title">{selectedWord.word}</h2>
                <span className="muted-text">
                  {accent === 'uk' ? selectedWord.phoneticUk : selectedWord.phoneticUs} ·{' '}
                  {selectedWord.pos}
                </span>
                <button
                  type="button"
                  className="btn btn--sm btn--subtle"
                  onClick={() => speakText(selectedWord.word, accent)}
                >
                  清晰发音
                </button>
              </div>
              <p className="coach-word-meaning">{selectedWord.meaningZh}</p>
            </div>
          </div>

          {loadingCoach ? (
            <div className="state-card">
              <div className="spinner" />
              <p>正在生成易混词对比辨析卡片...</p>
            </div>
          ) : coachError ? (
            <div className="state-card state-card--error">
              <p>{coachError}</p>
              <button
                type="button"
                className="btn btn--sm btn--primary"
                onClick={() => {
                  setCoachEngine('builtin');
                  loadCoach(selectedWord.id, 'builtin');
                }}
              >
                重新加载
              </button>
            </div>
          ) : coachCard ? (
            <div className="coach-body">
              <div className="coach-diagnosis-box">
                <strong>错因诊断</strong>
                <p>{coachCard.diagnosis}</p>
                <div className="coach-anchor-line">
                  <span>核心记忆锚点：</span>
                  {coachCard.coreAnchor}
                </div>
              </div>

              <div className="coach-section">
                <h3>易混词对比辨析</h3>
                <div className="coach-compare-list">
                  {coachCard.comparisonTable.map((row) => (
                    <div
                      key={row.word}
                      className={`coach-compare-row ${
                        row.role === '目标词' ? 'coach-compare-row--target' : ''
                      }`}
                    >
                      <div className="coach-compare-row__head">
                        <div className="coach-compare-row__word">
                          <span
                            className={`pill ${
                              row.role === '目标词' ? 'pill--sage' : 'pill--amber'
                            }`}
                          >
                            {row.role}
                          </span>
                          <strong>{row.word}</strong>
                          {hasBuiltInWordAudio(row.word) || nativeTtsReady ? (
                            <button
                              type="button"
                              className="btn btn--sm btn--ghost"
                              onClick={() => speakText(row.word, accent)}
                            >
                              听读音
                            </button>
                          ) : null}
                        </div>
                        <span className="coach-compare-row__meaning">{row.meaning}</span>
                      </div>
                      <p className="coach-compare-row__tip">{row.distinction}</p>
                      <p className="coach-compare-row__exam">{row.examTip}</p>
                    </div>
                  ))}
                </div>
              </div>

              {coachCard.microDrill ? (
                <div className="coach-drill-box">
                  <div className="coach-drill-head">
                    <strong>易混词秒辨微测验</strong>
                    <span className="muted-text">
                      上次复习：{formatShortTime(selectedWord.progress.lastReviewedAt)}
                    </span>
                  </div>
                  <p className="coach-drill-sentence">{coachCard.microDrill.sentence}</p>
                  <div className="coach-drill-options">
                    {coachCard.microDrill.options.map((opt) => (
                      <button
                        key={opt.word}
                        type="button"
                        className={`goal-chip ${drillPicked === opt.word ? 'goal-chip--active' : ''}`}
                        onClick={() => {
                          setDrillPicked(opt.word);
                          setDrillSubmitted(true);
                        }}
                      >
                        {opt.word}
                      </button>
                    ))}
                  </div>

                  {drillSubmitted ? (
                    <div
                      className={`coach-drill-feedback ${
                        drillIsCorrect
                          ? 'coach-drill-feedback--ok'
                          : 'coach-drill-feedback--err'
                      }`}
                    >
                      <p>
                        <strong>
                          {drillIsCorrect
                            ? '✓ 辨析准确！'
                            : `✗ 选成易混词「${drillPicked}」啦，再对照上方看看：`}
                        </strong>{' '}
                        {coachCard.microDrill.explanation}
                      </p>
                      {drillIsCorrect ? (
                        <div className="coach-resolve-actions">
                          <button
                            type="button"
                            className="btn btn--sm btn--primary"
                            disabled={resolvingSingle}
                            onClick={() => handleSingleResolve(true)}
                          >
                            {resolvingSingle ? '同步中...' : '标记攻克掌握'}
                          </button>
                          <button
                            type="button"
                            className="btn btn--sm btn--subtle"
                            disabled={resolvingSingle}
                            onClick={() => handleSingleResolve(false)}
                          >
                            继续按记忆曲线巩固
                          </button>
                        </div>
                      ) : null}
                    </div>
                  ) : null}
                </div>
              ) : null}
            </div>
          ) : null}
        </div>
      </section>
    );
  }

  // ==================== 视图 0：一屏极简错词主页 + 干净列表（点击词条进独立辨析页） ====================
  return (
    <section className="page-hub-stack">
      <div className="compact-hub-card">
        <div className="compact-hub-head">
          <div>
            <h1 className="compact-hub-title">错词本与易混辨析</h1>
            <p className="compact-hub-sub">点击任意错词进入易混词对比与秒辨微测验</p>
          </div>
          <div className="goal-picker" role="tablist" aria-label="错词视图">
            <button
              type="button"
              role="tab"
              aria-selected={scope === 'active'}
              className={`goal-chip ${scope === 'active' ? 'goal-chip--active' : ''}`}
              onClick={() => setScope('active')}
            >
              待攻克 {counts.activeTotal}
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={scope === 'all'}
              className={`goal-chip ${scope === 'all' ? 'goal-chip--active' : ''}`}
              onClick={() => setScope('all')}
            >
              全部 {counts.activeTotal + counts.conqueredTotal}
            </button>
          </div>
        </div>

        <div className="compact-mini-stats">
          <div className="compact-mini-stat">
            <span>待攻克错词</span>
            <strong style={{ color: counts.activeTotal > 0 ? 'var(--danger)' : undefined }}>
              {counts.activeTotal} 词
            </strong>
          </div>
          <div className="compact-mini-stat">
            <span>已攻克回流</span>
            <strong className="text-sage">{counts.conqueredTotal} 词</strong>
          </div>
          <div className="compact-mini-stat">
            <span>累计触发</span>
            <strong>{counts.totalMistakeHits} 次</strong>
          </div>
        </div>

        {items.length > 0 ? (
          <button
            type="button"
            className="btn btn--primary btn--lg"
            style={{ width: '100%' }}
            onClick={startBatchRetry}
          >
            开始错词专项重练（{Math.min(items.length, 8)} 词） →
          </button>
        ) : null}
      </div>

      {actionNotice ? <div className="inline-toast inline-toast--ok">{actionNotice}</div> : null}

      {/* 紧凑搜索与折叠筛选栏 */}
      <div className="toolbar-card catalog-toolbar-compact">
        <form className="catalog-search-bar" onSubmit={handleSearchSubmit}>
          <input
            type="search"
            className="text-input catalog-search-input"
            placeholder="搜错词英文或中文"
            value={search}
            maxLength={50}
            onChange={(e) => setSearch(e.target.value)}
          />
          {search ? (
            <button
              type="button"
              className="btn btn--sm btn--ghost"
              onClick={() => {
                setSearch('');
                loadMistakes({ nextScope: scope, nextSort: sort, nextTopic: topic, nextSearch: '' });
              }}
            >
              清空
            </button>
          ) : null}
          <button
            type="button"
            className={`btn btn--sm ${
              mistakeFilterOpen || topic !== '全部' || sort !== 'mistakes'
                ? 'btn--subtle'
                : 'btn--ghost'
            }`}
            onClick={() => setMistakeFilterOpen((v) => !v)}
          >
            {mistakeFilterOpen ? '收起 ▴' : '筛选 ▾'}
          </button>
        </form>

        {mistakeFilterOpen ? (
          <div className="filter-drawer-panel">
            <div className="filter-group-block">
              <span className="filter-group-label">排序方式</span>
              <div className="filter-chips">
                {SORT_OPTIONS.map((opt) => (
                  <button
                    key={opt.key}
                    type="button"
                    className={`chip ${sort === opt.key ? 'chip--active' : ''}`}
                    onClick={() => setSort(opt.key)}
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
                    className={`chip ${topic === t ? 'chip--active' : ''}`}
                    onClick={() => setTopic(t)}
                  >
                    {t === '全部' ? '全部分类' : t}
                  </button>
                ))}
              </div>
            </div>
          </div>
        ) : null}
      </div>

      {/* 错词列表（点任意词进入独立辨析页） */}
      {loading ? (
        <div className="card state-card">
          <div className="spinner" />
          <p>正在整理错词队列...</p>
        </div>
      ) : error ? (
        <div className="card state-card state-card--error">
          <h3>错词本加载失败</h3>
          <p>{error}</p>
          <button type="button" className="btn btn--primary" onClick={() => loadMistakes()}>
            重新加载
          </button>
        </div>
      ) : items.length === 0 ? (
        <div className="card state-card">
          <span className="pill pill--sage">状态很棒</span>
          <h3>{scope === 'active' ? '当前没有待攻克错词' : '暂无历史错词记录'}</h3>
          <p className="muted-text">
            背词标记「模糊/忘记」或语境填空答错的单词会自动汇入这里。
          </p>
          <div className="empty-actions">
            <button
              type="button"
              className="btn btn--primary"
              onClick={() => onNavigate && onNavigate('learn')}
            >
              前往今日背词
            </button>
            <button
              type="button"
              className="btn btn--subtle"
              onClick={() => onNavigate && onNavigate('practice')}
            >
              去做语境填空
            </button>
          </div>
        </div>
      ) : (
        <div className="word-list-card">
          <div className="card-head">
            <h2>{scope === 'active' ? `待攻克 (${items.length})` : `历史错词 (${items.length})`}</h2>
            <span className="muted-text">点击词条查看辨析</span>
          </div>
          <ul className="word-list word-list--page">
            {items.map((item) => {
              const st = STATUS_META[item.progress.status] || STATUS_META.fuzzy;
              return (
                <li key={item.id}>
                  <button
                    type="button"
                    className="word-row"
                    style={{ width: '100%', textAlign: 'left' }}
                    onMouseEnter={() => preloadWordAudio(item.word, accent)}
                    onClick={() => openDetail(item)}
                  >
                    <div className="word-row__main">
                      <div className="word-row__title">
                        <strong>{item.word}</strong>
                        <span className="tag-mini">{item.pos}</span>
                        <span className="pill pill--danger">错 {item.progress.mistakeCount} 次</span>
                      </div>
                      <p className="word-row__meaning">{item.meaningZh}</p>
                    </div>
                    <div className="word-row__right">
                      <span className={`status-tag status-tag--${st.tone}`}>{st.label}</span>
                      <span className="hub-entry-chevron">›</span>
                    </div>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </section>
  );
}
