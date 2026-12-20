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

export default function MistakesPage({ summary, onSummaryUpdate, onNavigate }) {
  const accent = summary?.accent || 'us';
  const browserMode = isBrowserStandaloneMode();
  const nativeTtsReady = hasNativeEnglishTTS();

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

  // 教练面板内的单题「易混词秒辨微测验」
  const [drillPicked, setDrillPicked] = useState('');
  const [drillSubmitted, setDrillSubmitted] = useState(false);
  const [resolvingSingle, setResolvingSingle] = useState(false);
  const [actionNotice, setActionNotice] = useState('');

  // 批量错词专项重练模式
  const [retryMode, setRetryMode] = useState(false);
  const [retryItems, setRetryItems] = useState([]);
  const [retryAnswers, setRetryAnswers] = useState({});
  const [submittingRetry, setSubmittingRetry] = useState(false);
  const [retryReport, setRetryReport] = useState(null);
  const [retryError, setRetryError] = useState('');

  const onSummaryUpdateRef = useRef(onSummaryUpdate);
  useEffect(() => {
    onSummaryUpdateRef.current = onSummaryUpdate;
  }, [onSummaryUpdate]);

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
      } catch (err) {
        setError(err.message || '加载错词本失败');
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

  const selectedWord = useMemo(
    () => items.find((w) => w.id === selectedId) || null,
    [items, selectedId]
  );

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
        const data = await fetchMistakeCoach(wordId, { engine });
        setCoachCard(data);
      } catch (err) {
        setCoachError(err.message || '加载易混词辨析失败');
        setCoachCard(null);
      } finally {
        setLoadingCoach(false);
      }
    },
    [coachEngine]
  );

  useEffect(() => {
    if (selectedId && !retryMode) {
      loadCoach(selectedId, coachEngine);
    } else if (!selectedId) {
      setCoachCard(null);
    }
  }, [selectedId, coachEngine, retryMode, loadCoach]);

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
      const data = await submitMistakeRetry({
        topic: `易混词辨析巩固 · ${selectedWord.word}`,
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
          ? `已将「${selectedWord.word}」标记为攻克掌握（移出待攻克队列，并写入本地重练记录 #${data.sessionId}）`
          : `已完成「${selectedWord.word}」一轮辨析巩固，SM-2 下次复习间隔已延长`
      );
      await loadMistakes({ nextScope: scope, nextSort: sort, nextTopic: topic, nextSearch: search });
    } catch (err) {
      setCoachError(err.message || '同步巩固结果失败');
    } finally {
      setResolvingSingle(false);
    }
  }

  function startBatchRetry() {
    const batch = items.slice(0, 8).map((item, idx) => {
      const rawOpts = [
        { word: item.word, hint: `${item.pos} ${item.meaningZh}` },
        ...(item.confusable || []).map((c) => ({ word: c.word, hint: c.meaning })),
      ];
      const deduped = [];
      const seen = new Set();
      for (const opt of rawOpts) {
        const key = String(opt.word || '').toLowerCase();
        if (!key || seen.has(key)) continue;
        seen.add(key);
        deduped.push(opt);
      }
      // 按固定打乱顺序排列选项
      const shuffled = [...deduped].sort((a, b) =>
        ((a.word.charCodeAt(0) + idx * 7) % 13) - ((b.word.charCodeAt(0) + idx * 7) % 13)
      );
      return {
        ...item,
        index: idx + 1,
        options: shuffled,
      };
    });

    setRetryItems(batch);
    setRetryAnswers({});
    setRetryReport(null);
    setRetryError('');
    setRetryMode(true);
  }

  async function handleBatchRetrySubmit(e) {
    e.preventDefault();
    if (submittingRetry || retryItems.length === 0) return;

    const unanswered = retryItems.filter((item) => !retryAnswers[item.id]);
    if (unanswered.length > 0) {
      setRetryError(
        `还有 ${unanswered.length} 道错词题未选择（第 ${unanswered.map((i) => i.index).join('、')} 题），完成后再提交。`
      );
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
      setRetryReport({
        ...data,
        details: retryItems.map((item) => ({
          wordId: item.id,
          word: item.word,
          meaningZh: item.meaningZh,
          blankSentence: item.blankSentence,
          picked: retryAnswers[item.id],
          passed: String(retryAnswers[item.id] || '').toLowerCase() === item.word.toLowerCase(),
        })),
      });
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

  return (
    <section className="page-section">
      {/* 顶部横幅 */}
      <div className="hero-banner">
        <div>
          <div className="hero-badges">
            <span className="pill pill--danger">易错词攻克</span>
            <span className="pill pill--sage">形近 / 意近对比辨析</span>
          </div>
          <h1 className="hero-title">错词本与易混词教练</h1>
          <p className="hero-desc">
            自动汇总背词模糊/忘记与测验答错词，用结构化对照表与秒辨微测验精准切断记忆混淆。
          </p>
        </div>

        <div className="metric-strip">
          <div className="metric-box">
            <span className="metric-box__label">待攻克错词</span>
            <strong className="metric-box__value metric-box__value--amber">
              {counts.activeTotal} 词
            </strong>
          </div>
          <div className="metric-box">
            <span className="metric-box__label">已攻克回流</span>
            <strong className="metric-box__value">{counts.conqueredTotal} 词</strong>
          </div>
          <div className="metric-box">
            <span className="metric-box__label">累计错词触发</span>
            <strong className="metric-box__value">{counts.totalMistakeHits} 次</strong>
          </div>
        </div>
      </div>

      {/* 子视图切换与快捷动作 */}
      <div className="subtab-bar">
        <div className="segmented-control" role="tablist" aria-label="错词范围切换">
          <button
            type="button"
            role="tab"
            aria-selected={scope === 'active' && !retryMode}
            className={`segmented-btn ${scope === 'active' && !retryMode ? 'segmented-btn--active' : ''}`}
            onClick={() => {
              setRetryMode(false);
              setScope('active');
            }}
          >
            待攻克
            <span className="segmented-count">{counts.activeTotal}</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={scope === 'all' && !retryMode}
            className={`segmented-btn ${scope === 'all' && !retryMode ? 'segmented-btn--active' : ''}`}
            onClick={() => {
              setRetryMode(false);
              setScope('all');
            }}
          >
            历史错词
          </button>
        </div>

        <div className="goal-picker">
          {items.length > 0 && !retryMode ? (
            <>
              <button
                type="button"
                className="btn btn--sm btn--primary"
                onClick={startBatchRetry}
              >
                专项重练（{Math.min(8, items.length)}）
              </button>
              <button
                type="button"
                className="btn btn--sm btn--subtle"
                onClick={() =>
                  onNavigate &&
                  onNavigate('practice', {
                    seedWordIds: items.slice(0, 8).map((w) => w.id),
                  })
                }
              >
                错词串词 →
              </button>
            </>
          ) : null}
          {retryMode ? (
            <button
              type="button"
              className="btn btn--sm btn--ghost"
              onClick={() => setRetryMode(false)}
            >
              ← 返回错词本列表
            </button>
          ) : null}
        </div>
      </div>

      {actionNotice ? (
        <div className="feedback-banner">
          <div className="feedback-banner__main">
            <span className="pill pill--sage">巩固同步成功</span>
            <span>{actionNotice}</span>
          </div>
          <button
            type="button"
            className="undo-link-btn"
            onClick={() => setActionNotice('')}
          >
            知道了
          </button>
        </div>
      ) : null}

      {/* ===== 模式 A：批量错词专项重练 ===== */}
      {retryMode ? (
        <div className="practice-stack">
          {retryReport ? (
            <div className="card quiz-report-hero">
              <div className="quiz-report-hero__top">
                <div>
                  <span className="pill pill--sage">
                    专项重练记录 #{retryReport.sessionId}
                  </span>
                  <h2 className="quiz-report-hero__title">
                    本轮重练过关 {retryReport.score} / {retryReport.total} 词
                  </h2>
                  <p className="hero-desc">
                    答对的错词已提升熟练度并标记为「已掌握」移出待攻克队列；仍选错的词将继续留在错词本中提醒重点复习。
                  </p>
                </div>
                <div className="quiz-score-badge">
                  <strong>
                    {retryReport.total > 0
                      ? Math.round((retryReport.score / retryReport.total) * 100)
                      : 0}
                    %
                  </strong>
                  <span>重练通过率</span>
                </div>
              </div>

              <div className="quiz-result-list" style={{ marginTop: 16 }}>
                {retryReport.details.map((d, i) => (
                  <div
                    key={d.wordId}
                    className={`quiz-result-card card ${
                      d.passed ? 'quiz-result-card--ok' : 'quiz-result-card--err'
                    }`}
                  >
                    <div className="quiz-result-card__head">
                      <div className="quiz-result-card__title-group">
                        <span className={`pill ${d.passed ? 'pill--sage' : 'pill--danger'}`}>
                          {d.passed ? `第 ${i + 1} 题 · 已攻克` : `第 ${i + 1} 题 · 仍需巩固`}
                        </span>
                        <strong>{d.word}</strong>
                        <span className="muted-text">{d.meaningZh}</span>
                      </div>
                      {!d.passed ? (
                        <span className="muted-text">
                          你的选择：{d.picked} → 正确答案：{d.word}
                        </span>
                      ) : null}
                    </div>
                    <p className="quiz-filled-sentence">
                      {d.blankSentence.replace('____', d.word)}
                    </p>
                  </div>
                ))}
              </div>

              <div className="quiz-report-actions">
                <button
                  type="button"
                  className="btn btn--primary"
                  onClick={() => setRetryMode(false)}
                >
                  返回错词本查看最新状态
                </button>
              </div>
            </div>
          ) : (
            <form className="practice-stack" onSubmit={handleBatchRetrySubmit}>
              <div className="card toolbar-card toolbar-card--compact">
                <strong>错词易混辨析专项重练（共 {retryItems.length} 题）</strong>
                <p className="muted-text" style={{ margin: '4px 0 0' }}>
                  每道题将目标错词与其高频易混词放在同一六级语境中对比辨析，全部答对即可一键攻克并推进 SM-2 记忆曲线。
                </p>
              </div>

              {retryItems.map((item) => {
                const picked = retryAnswers[item.id] || '';
                const parts = String(item.blankSentence || '').split('____');
                return (
                  <article key={item.id} className="card quiz-card">
                    <div className="quiz-card__meta">
                      <div className="quiz-card__badges">
                        <span className="pill pill--danger">错词重练 · 第 {item.index} 题</span>
                        <span className="pill pill--neutral">累计错 {item.progress.mistakeCount} 次</span>
                        <span className="muted-text">{item.topic} · {item.pos}</span>
                      </div>
                    </div>
                    <p className="quiz-sentence">
                      {parts[0]}
                      <span className={`quiz-blank-slot ${picked ? 'quiz-blank-slot--filled' : ''}`}>
                        {picked || '________'}
                      </span>
                      {parts.slice(1).join('____')}
                    </p>
                    <div className="quiz-options-grid">
                      {item.options.map((opt) => (
                        <button
                          key={opt.word}
                          type="button"
                          className={`quiz-option-btn ${
                            picked === opt.word ? 'quiz-option-btn--selected' : ''
                          }`}
                          onClick={() => {
                            setRetryAnswers((prev) => ({ ...prev, [item.id]: opt.word }));
                            if (retryError) setRetryError('');
                          }}
                        >
                          <span className="quiz-option-body">
                            <strong>{opt.word}</strong>
                          </span>
                        </button>
                      ))}
                    </div>
                  </article>
                );
              })}

              <div className="card quiz-submit-bar">
                <div>
                  <strong>
                    已作答 {Object.keys(retryAnswers).length} / {retryItems.length} 题
                  </strong>
                  {retryError ? <p className="form-error-text">{retryError}</p> : null}
                </div>
                <button
                  type="submit"
                  className="btn btn--primary"
                  disabled={submittingRetry}
                >
                  {submittingRetry ? '正在判分并更新错词状态...' : '提交专项重练结果'}
                </button>
              </div>
            </form>
          )}
        </div>
      ) : (
        /* ===== 模式 B：错词本筛选 + 左列表右 AI 易混词教练 ===== */
        <div className="practice-stack">
          <div className="card toolbar-card toolbar-card--compact">
            <form className="search-row" onSubmit={handleSearchSubmit}>
              <input
                type="search"
                className="text-input"
                placeholder="搜错词英文或中文"
                value={search}
                maxLength={50}
                onChange={(e) => setSearch(e.target.value)}
              />
              <button type="submit" className="btn btn--primary">
                检索
              </button>
              {search ? (
                <button
                  type="button"
                  className="btn btn--ghost"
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
                className={`btn ${mistakeFilterOpen || topic !== '全部' ? 'btn--subtle' : 'btn--ghost'}`}
                onClick={() => setMistakeFilterOpen((v) => !v)}
              >
                筛选 {mistakeFilterOpen ? '▴' : '▾'}
              </button>
            </form>

            {mistakeFilterOpen ? (
              <div className="hub-drawer" style={{ marginTop: 8 }}>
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
            ) : null}
          </div>

          {loading ? (
            <div className="card state-card">
              <div className="spinner" />
              <p>正在加载错词本...</p>
            </div>
          ) : error ? (
            <div className="card state-card state-card--error">
              <h3>错词本加载失败</h3>
              <p>{error}</p>
              <button
                type="button"
                className="btn btn--primary"
                onClick={() => loadMistakes()}
              >
                重试加载
              </button>
            </div>
          ) : items.length === 0 ? (
            <div className="card state-card">
              <span className="pill pill--sage">状态清爽</span>
              <h3>
                {scope === 'active'
                  ? '当前没有待攻克的错词或模糊词'
                  : '当前筛选条件下暂无历史错词记录'}
              </h3>
              <p className="muted-text">
                当你在「今日背词」点击模糊/忘记，或在「语境实战」中答错题目时，对应单词会自动收录到这里并生成易混词对比辨析。
              </p>
              <div className="empty-actions">
                <button
                  type="button"
                  className="btn btn--primary"
                  onClick={() => onNavigate && onNavigate('learn')}
                >
                  去今日背词
                </button>
                <button
                  type="button"
                  className="btn btn--subtle"
                  onClick={() => onNavigate && onNavigate('practice')}
                >
                  去做语境实战自测
                </button>
              </div>
            </div>
          ) : (
            <div className="mistakes-workspace">
              {/* 左侧错词列表 */}
              <div className="card mistakes-list-card">
                <div className="mistakes-list-head">
                  <strong>共 {items.length} 个词汇</strong>
                  <span className="muted-text">点击右侧展开易混辨析</span>
                </div>
                <div className="mistakes-list-scroll">
                  {items.map((item) => {
                    const active = item.id === selectedId;
                    const st = STATUS_META[item.progress.status] || STATUS_META.fuzzy;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        className={`mistake-item-btn ${active ? 'mistake-item-btn--active' : ''}`}
                        onClick={() => setSelectedId(item.id)}
                      >
                        <div className="mistake-item-btn__top">
                          <strong>{item.word}</strong>
                          <span className="pill pill--danger">
                            错 {item.progress.mistakeCount} 次
                          </span>
                        </div>
                        <div className="mistake-item-btn__meaning">
                          {item.pos} {item.meaningZh}
                        </div>
                        <div className="mistake-item-btn__foot">
                          <span className={`status-tag status-tag--${st.tone}`}>
                            {st.label} {item.progress.familiarity}%
                          </span>
                          <span className="muted-text">{item.topic}</span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 右侧 AI 易混词对比教练面板 */}
              <div className="card coach-panel-card">
                {selectedWord ? (
                  <>
                    <div className="coach-panel-head">
                      <div>
                        <div className="hero-badges">
                          <span className="pill pill--sage">AI 易混词对比教练</span>
                          <span className="pill pill--neutral">{selectedWord.topic}</span>
                          {!browserMode && coachCard ? (
                            <span className="pill pill--amber">
                              {coachCard.aiSource === 'llm'
                                ? '标准大模型兼容接口'
                                : '内置免 Key 辨析引擎'}
                            </span>
                          ) : null}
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

                      {!browserMode ? (
                        <div className="goal-picker" aria-label="教练引擎切换">
                          <button
                            type="button"
                            className={`goal-chip ${coachEngine === 'builtin' ? 'goal-chip--active' : ''}`}
                            onClick={() => setCoachEngine('builtin')}
                          >
                            内置免 Key
                          </button>
                          <button
                            type="button"
                            className={`goal-chip ${coachEngine === 'custom_llm' ? 'goal-chip--active' : ''}`}
                            onClick={() => setCoachEngine('custom_llm')}
                          >
                            兼容大模型
                          </button>
                        </div>
                      ) : null}
                    </div>

                    {loadingCoach ? (
                      <div className="state-card">
                        <div className="spinner" />
                        <p>正在生成易混词对比辨析卡片...</p>
                      </div>
                    ) : coachError ? (
                      <div className="state-card state-card--error">
                        <p>{coachError}</p>
                        <div className="empty-actions">
                          <button
                            type="button"
                            className="btn btn--sm btn--primary"
                            onClick={() => {
                              setCoachEngine('builtin');
                              loadCoach(selectedWord.id, 'builtin');
                            }}
                          >
                            切回内置免 Key 教练
                          </button>
                        </div>
                      </div>
                    ) : coachCard ? (
                      <div className="coach-body">
                        {/* 错因诊断与核心锚点 */}
                        <div className="coach-diagnosis-box">
                          <strong>错因诊断</strong>
                          <p>{coachCard.diagnosis}</p>
                          <div className="coach-anchor-line">
                            <span>核心记忆锚点：</span>
                            {coachCard.coreAnchor}
                          </div>
                        </div>

                        {/* 结构化易混词对照表 */}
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

                        {/* 易混词秒辨微测验 */}
                        {coachCard.microDrill ? (
                          <div className="coach-drill-box">
                            <div className="coach-drill-head">
                              <strong>易混词秒辨微测验（即学即验）</strong>
                              <span className="muted-text">
                                上次复习：{formatShortTime(selectedWord.progress.lastReviewedAt)}
                              </span>
                            </div>
                            <p className="coach-drill-sentence">
                              {coachCard.microDrill.sentence}
                            </p>
                            <div className="coach-drill-options">
                              {coachCard.microDrill.options.map((opt) => {
                                const isPicked = drillPicked === opt.word;
                                return (
                                  <button
                                    key={opt.word}
                                    type="button"
                                    className={`goal-chip ${
                                      isPicked ? 'goal-chip--active' : ''
                                    }`}
                                    onClick={() => {
                                      setDrillPicked(opt.word);
                                      setDrillSubmitted(true);
                                    }}
                                  >
                                    {opt.word}
                                  </button>
                                );
                              })}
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
                                      : `✗ 选成易混词「${drillPicked}」啦，再对照上方词根看看：`}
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
                                      {resolvingSingle
                                        ? '同步中...'
                                        : '标记攻克掌握（移出待攻克错词）'}
                                    </button>
                                    <button
                                      type="button"
                                      className="btn btn--sm btn--subtle"
                                      disabled={resolvingSingle}
                                      onClick={() => handleSingleResolve(false)}
                                    >
                                      仅推进一轮 SM-2 复习
                                    </button>
                                  </div>
                                ) : null}
                              </div>
                            ) : null}
                          </div>
                        ) : null}
                      </div>
                    ) : null}
                  </>
                ) : null}
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
