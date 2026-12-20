import React, { useEffect, useRef, useState } from 'react';
import {
  addWordToStudyPlan,
  fetchWordDetail,
  fetchWords,
  isBrowserStandaloneMode,
  submitWordReview,
} from '../api.js';
import {
  STATUS_META,
  formatShortTime,
  getWordSyllables,
  hasBuiltInWordAudio,
  hasNativeEnglishTTS,
  highlightWordParts,
  preloadWordAudio,
  preloadWordAudioBatch,
  speakText,
} from '../utils/speech.js';

const PAGE_SIZE = 50;

const STATUS_FILTERS = [
  { key: 'all', label: '全部状态' },
  { key: 'plan', label: '计划自选' },
  { key: 'due', label: '已到期' },
  { key: 'new', label: '未学' },
  { key: 'learning', label: '学习中' },
  { key: 'fuzzy', label: '模糊' },
  { key: 'mastered', label: '已掌握' },
];

export default function WordCatalogPanel({
  accent,
  onToggleAccent,
  onReviewSuccess,
  onSpeechUnsupported,
}) {
  const [words, setWords] = useState([]);
  const [totalFiltered, setTotalFiltered] = useState(0);
  const [hasMore, setHasMore] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [topics, setTopics] = useState(['全部']);
  const [selectedTopic, setSelectedTopic] = useState('全部');
  const [statusFilter, setStatusFilter] = useState('all');
  const [filterOpen, setFilterOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [activeId, setActiveId] = useState(null);
  const [detailOpen, setDetailOpen] = useState(false);
  const [loadingDetailId, setLoadingDetailId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState('');
  const [speakingWord, setSpeakingWord] = useState(false);
  const listScrollRef = useRef(0);
  const nativeTtsReady = hasNativeEnglishTTS();
  const browserMode = isBrowserStandaloneMode();

  async function loadWords(
    nextSearch = search,
    nextTopic = selectedTopic,
    nextStatus = statusFilter,
    { append = false, offset = 0 } = {}
  ) {
    if (append) {
      setLoadingMore(true);
    } else {
      setLoading(true);
    }
    setError('');
    try {
      const data = await fetchWords({
        search: nextSearch,
        topic: nextTopic,
        status: nextStatus,
        limit: PAGE_SIZE,
        offset,
      });
      const fetched = data.items || [];
      setTotalFiltered(Number(data.totalFiltered ?? data.total ?? fetched.length));
      setHasMore(Boolean(data.hasMore));
      setTopics(['全部', ...(data.topics || [])]);
      if (append) {
        setWords((prev) => {
          const seen = new Set(prev.map((w) => w.id));
          return [...prev, ...fetched.filter((w) => !seen.has(w.id))];
        });
      } else {
        setWords(fetched);
        if (fetched.length) {
          setActiveId((prev) => (fetched.some((w) => w.id === prev) ? prev : fetched[0].id));
          preloadWordAudioBatch(
            fetched.slice(0, 4).map((w) => w.word),
            accent
          );
        } else {
          setActiveId(null);
          setDetailOpen(false);
        }
      }
    } catch (err) {
      setError(err.message || '加载词库失败，请确认后端服务已启动');
    } finally {
      setLoading(false);
      setLoadingMore(false);
    }
  }

  useEffect(() => {
    loadWords('', '全部', 'all');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const activeIndex = words.findIndex((item) => item.id === activeId);
  const activeWord = (activeIndex >= 0 ? words[activeIndex] : words[0]) || null;
  const activeFilterCount =
    (selectedTopic !== '全部' ? 1 : 0) + (statusFilter !== 'all' ? 1 : 0);
  const activeStatusLabel =
    STATUS_FILTERS.find((s) => s.key === statusFilter)?.label || '全部状态';

  // 进入详情页或切换词条时，立即预热当前词与下一词音频到内存 Blob 池，点击 0ms 秒响
  useEffect(() => {
    if (!detailOpen || !activeWord?.word) return;
    preloadWordAudio(activeWord.word, accent, { highPriority: true });
    const nextItem = activeIndex >= 0 ? words[activeIndex + 1] : null;
    if (nextItem?.word) {
      preloadWordAudio(nextItem.word, accent);
    }
  }, [detailOpen, activeWord?.word, activeIndex, words, accent]);

  // 按需水合单分片（~16 KB）语境例句与易混词详情
  useEffect(() => {
    if (!detailOpen || !activeWord || activeWord.detailLoaded !== false) return;
    let cancelled = false;
    setLoadingDetailId(activeWord.id);
    fetchWordDetail(activeWord.id)
      .then((res) => {
        if (cancelled || !res?.word) return;
        setWords((prev) => prev.map((w) => (w.id === res.word.id ? res.word : w)));
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) {
          setLoadingDetailId((prev) => (prev === activeWord.id ? null : prev));
        }
      });
    return () => {
      cancelled = true;
    };
  }, [detailOpen, activeWord?.id, activeWord?.detailLoaded]);

  function openWordDetail(item) {
    listScrollRef.current = typeof window !== 'undefined' ? window.scrollY : 0;
    setActiveId(item.id);
    setFeedback('');
    setSpeakingWord(false);
    setDetailOpen(true);
    preloadWordAudio(item.word, accent, { highPriority: true });
    if (typeof window !== 'undefined') {
      window.scrollTo(0, 0);
    }
  }

  function closeWordDetail() {
    setDetailOpen(false);
    setFeedback('');
    setSpeakingWord(false);
    if (typeof window !== 'undefined') {
      const savedY = listScrollRef.current || 0;
      requestAnimationFrame(() => window.scrollTo(0, savedY));
    }
  }

  function stepDetailWord(delta) {
    if (activeIndex < 0) return;
    const nextIdx = activeIndex + delta;
    if (nextIdx < 0 || nextIdx >= words.length) return;
    const nextItem = words[nextIdx];
    setActiveId(nextItem.id);
    setFeedback('');
    setSpeakingWord(false);
    preloadWordAudio(nextItem.word, accent, { highPriority: true });
    if (typeof window !== 'undefined') {
      window.scrollTo(0, 0);
    }
  }

  async function handleQuickReview(rating) {
    if (!activeWord || submitting) return;
    setSubmitting(true);
    setFeedback('');
    try {
      const result = await submitWordReview(activeWord.id, rating);
      setWords((prev) => prev.map((w) => (w.id === result.word.id ? result.word : w)));
      const ratingLabel = rating === 'know' ? '认识' : rating === 'fuzzy' ? '模糊' : '忘记';
      setFeedback(
        `${browserMode ? '已保存' : '已写入 SQLite'} · ${result.word.word}（${ratingLabel}）· 熟练度 ${result.sm2.previousFamiliarity}% → ${result.sm2.nextFamiliarity}% · 下次复习：${result.sm2.nextReviewLabel}`
      );
      if (onReviewSuccess) {
        onReviewSuccess(result.summary);
      }
    } catch (err) {
      setError(err.message || '保存记忆进度失败');
    } finally {
      setSubmitting(false);
    }
  }

  function handleSearchSubmit(event) {
    event.preventDefault();
    setDetailOpen(false);
    loadWords(search, selectedTopic, statusFilter);
  }

  /* ==================== 形态 B：独立单词详情页 ==================== */
  if (detailOpen && activeWord) {
    const canPrev = activeIndex > 0;
    const canNext = activeIndex >= 0 && activeIndex < words.length - 1;

    return (
      <div className="catalog-stack">
        <div className="catalog-detail-bar">
          <button
            type="button"
            className="immersive-back-btn"
            onClick={closeWordDetail}
          >
            ← 返回词库
          </button>

          <span className="muted-text">
            {activeIndex >= 0 ? `${activeIndex + 1} / ${words.length}` : ''}
          </span>

          <div className="catalog-detail-bar__nav">
            <button
              type="button"
              className="btn btn--ghost btn--sm"
              disabled={!canPrev}
              onClick={() => stepDetailWord(-1)}
            >
              ‹ 上一词
            </button>
            <button
              type="button"
              className="btn btn--ghost btn--sm"
              disabled={!canNext}
              onClick={() => stepDetailWord(1)}
            >
              下一词 ›
            </button>
          </div>
        </div>

        {feedback ? (
          <div className="feedback-banner" role="status">
            <span className="feedback-banner__dot" />
            <span>{feedback}</span>
          </div>
        ) : null}

        <article className="detail-card">
          <div className="detail-card__top">
            <div>
              <div className="detail-card__badges">
                <span className="pill pill--sage">{activeWord.cefrTag}</span>
                <span className="pill pill--amber">{activeWord.topic}</span>
                <span
                  className={`status-tag status-tag--${
                    (STATUS_META[activeWord.progress?.status] || STATUS_META.new).tone
                  }`}
                >
                  {(STATUS_META[activeWord.progress?.status] || STATUS_META.new).label} · 熟练度{' '}
                  {activeWord.progress?.familiarity ?? 0}%
                </span>
              </div>
              <h2 className="headword">{activeWord.word}</h2>
              <div className="phonetic-row">
                <span className="syllable-pill">{getWordSyllables(activeWord.word)}</span>
                <span className="phonetic">
                  {accent === 'us' ? `美 ${activeWord.phoneticUs}` : `英 ${activeWord.phoneticUk}`}
                </span>
                <button
                  type="button"
                  className={`btn btn--sm speak-btn ${speakingWord ? 'speak-btn--playing' : 'btn--subtle'}`}
                  onClick={() => {
                    const ok = speakText(activeWord.word, accent, {
                      onStart: () => setSpeakingWord(true),
                      onEnd: () => setSpeakingWord(false),
                      onError: () => {
                        setSpeakingWord(false);
                        if (onSpeechUnsupported) onSpeechUnsupported();
                      },
                    });
                    if (ok) setSpeakingWord(true);
                    else if (onSpeechUnsupported) onSpeechUnsupported();
                  }}
                >
                  {speakingWord
                    ? '正在发音...'
                    : hasBuiltInWordAudio(activeWord.word)
                      ? accent === 'us'
                        ? '清晰美音'
                        : '清晰英音'
                      : accent === 'us'
                        ? '朗读美音'
                        : '朗读英音'}
                </button>
                <button type="button" className="btn btn--ghost btn--sm" onClick={onToggleAccent}>
                  切{accent === 'us' ? '英音' : '美音'}
                </button>
                <button
                  type="button"
                  className="btn btn--primary btn--sm"
                  disabled={submitting || activeWord.progress?.isPinned}
                  onClick={async () => {
                    try {
                      const res = await addWordToStudyPlan({ wordId: activeWord.id });
                      setWords((prev) =>
                        prev.map((w) => (w.id === res.word.id ? res.word : w))
                      );
                      setFeedback(`已将 ${activeWord.word} 插队至今日背词计划第 1 位！`);
                      if (onReviewSuccess) onReviewSuccess(res.summary);
                    } catch (err) {
                      setError(err.message || '加入今日计划失败');
                    }
                  }}
                >
                  {activeWord.progress?.isPinned ? '已排今日首位' : '插队优先学'}
                </button>
              </div>
            </div>
          </div>

          <div className="meaning-box">
            <span className="pos-badge">{activeWord.pos}</span>
            <span>{activeWord.meaningZh}</span>
          </div>

          <div className="sm2-dossier">
            <div className="sm2-dossier__item">
              <span>熟练度</span>
              <strong>{activeWord.progress?.familiarity ?? 0}%</strong>
            </div>
            <div className="sm2-dossier__item">
              <span>复习 / 遗忘</span>
              <strong>
                {activeWord.progress?.reviewCount ?? 0} / {activeWord.progress?.mistakeCount ?? 0} 次
              </strong>
            </div>
            <div className="sm2-dossier__item">
              <span>间隔 / 系数 EF</span>
              <strong>
                {activeWord.progress?.intervalDays ?? 0} 天 · {(activeWord.progress?.easeFactor ?? 2.5).toFixed(2)}
              </strong>
            </div>
            <div className="sm2-dossier__item">
              <span>下次复习</span>
              <strong>{formatShortTime(activeWord.progress?.nextReviewAt)}</strong>
            </div>
          </div>

          <div className="info-blocks info-blocks--two">
            <div className="info-block">
              <h3>词根拆解</h3>
              <p>{activeWord.rootBreakdown}</p>
            </div>
            <div className="info-block">
              <h3>情景助记</h3>
              <p>{activeWord.mnemonic}</p>
            </div>
          </div>

          <div className="info-block">
            <div className="info-block__head">
              <h3>六级语境例句</h3>
              {nativeTtsReady && activeWord.exampleEn ? (
                <button
                  type="button"
                  className="btn btn--ghost btn--sm"
                  onClick={() => {
                    if (!speakText(activeWord.exampleEn, accent, 0.94) && onSpeechUnsupported) {
                      onSpeechUnsupported();
                    }
                  }}
                >
                  读例句
                </button>
              ) : null}
            </div>
            {loadingDetailId === activeWord.id && !activeWord.exampleEn ? (
              <p className="muted-text">正在加载语境例句...</p>
            ) : (
              <>
                <p className="example-en">
                  {highlightWordParts(activeWord.exampleEn, activeWord.word).map((part) =>
                    part.match ? (
                      <mark key={part.key} className="word-highlight">
                        {part.text}
                      </mark>
                    ) : (
                      <React.Fragment key={part.key}>{part.text}</React.Fragment>
                    )
                  )}
                </p>
                <p className="example-zh">{activeWord.exampleZh}</p>
              </>
            )}
          </div>

          {activeWord.confusable?.length ? (
            <div className="info-block">
              <h3>六级易混词辨析速览</h3>
              <div className="confusable-list">
                {activeWord.confusable.map((item) => (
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

          <div className="quick-rate-bar">
            <span className="muted-text">快捷打卡更新遗忘曲线：</span>
            <div className="quick-rate-bar__actions">
              <button
                type="button"
                className="rate-pill rate-pill--forget"
                disabled={submitting}
                onClick={() => handleQuickReview('forget')}
              >
                忘记（{activeWord.reviewPreview?.forget || '10分钟后'}）
              </button>
              <button
                type="button"
                className="rate-pill rate-pill--fuzzy"
                disabled={submitting}
                onClick={() => handleQuickReview('fuzzy')}
              >
                模糊（{activeWord.reviewPreview?.fuzzy || '12小时后'}）
              </button>
              <button
                type="button"
                className="rate-pill rate-pill--know"
                disabled={submitting}
                onClick={() => handleQuickReview('know')}
              >
                认识（{activeWord.reviewPreview?.know || '1天后'}）
              </button>
            </div>
          </div>
        </article>
      </div>
    );
  }

  /* ==================== 形态 A：精简词库分类与列表页 ==================== */
  return (
    <div className="catalog-stack">
      <div className="toolbar-card catalog-toolbar-compact">
        <form className="catalog-search-bar" onSubmit={handleSearchSubmit}>
          <input
            type="text"
            className="text-input catalog-search-input"
            maxLength={50}
            placeholder="搜索英文单词或中文释义..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <button type="submit" className="btn btn--primary btn--sm">
            搜索
          </button>
          <button
            type="button"
            className={`btn btn--sm ${filterOpen || activeFilterCount > 0 ? 'btn--subtle' : 'btn--ghost'}`}
            onClick={() => setFilterOpen((prev) => !prev)}
          >
            {filterOpen
              ? '收起 ▴'
              : activeFilterCount > 0
                ? `筛选(${activeFilterCount}) ▾`
                : '筛选 ▾'}
          </button>
        </form>

        {(search || activeFilterCount > 0) && !filterOpen ? (
          <div className="catalog-active-bar">
            <span className="muted-text">
              当前筛选：
              {selectedTopic !== '全部' ? ` ${selectedTopic}` : ''}
              {statusFilter !== 'all' ? ` · ${activeStatusLabel}` : ''}
              {search ? ` · “${search}”` : ''}
            </span>
            <button
              type="button"
              className="btn btn--ghost btn--sm"
              onClick={() => {
                setSearch('');
                setSelectedTopic('全部');
                setStatusFilter('all');
                loadWords('', '全部', 'all');
              }}
            >
              清空筛选
            </button>
          </div>
        ) : null}

        {filterOpen ? (
          <div className="filter-groups catalog-filter-drawer">
            <div className="topic-row" role="tablist" aria-label="六级话题筛选">
              {topics.map((topic) => (
                <button
                  key={topic}
                  type="button"
                  className={`chip ${selectedTopic === topic ? 'chip--active' : ''}`}
                  onClick={() => {
                    setSelectedTopic(topic);
                    loadWords(search, topic, statusFilter);
                  }}
                >
                  {topic}
                </button>
              ))}
            </div>

            <div className="topic-row" role="tablist" aria-label="掌握状态筛选">
              {STATUS_FILTERS.map((st) => (
                <button
                  key={st.key}
                  type="button"
                  className={`chip chip--soft ${statusFilter === st.key ? 'chip--active-amber' : ''}`}
                  onClick={() => {
                    setStatusFilter(st.key);
                    loadWords(search, selectedTopic, st.key);
                  }}
                >
                  {st.label}
                </button>
              ))}
            </div>
          </div>
        ) : null}
      </div>

      {loading ? (
        <div className="state-card">
          <div className="spinner" />
          <p>正在加载词库...</p>
        </div>
      ) : error ? (
        <div className="state-card state-card--error">
          <h3>词库加载失败</h3>
          <p>{error}</p>
          <button
            type="button"
            className="btn btn--primary"
            onClick={() => loadWords(search, selectedTopic, statusFilter)}
          >
            重新加载
          </button>
        </div>
      ) : words.length === 0 ? (
        <div className="state-card">
          <h3>没有找到符合筛选条件的单词</h3>
          <p>可以清空关键词，或切回“全部”话题与“全部状态”浏览全部大纲词条。</p>
          <button
            type="button"
            className="btn btn--ghost"
            onClick={() => {
              setSearch('');
              setSelectedTopic('全部');
              setStatusFilter('all');
              loadWords('', '全部', 'all');
            }}
          >
            重置筛选条件
          </button>
        </div>
      ) : (
        <div className="word-list-card">
          <div className="card-head">
            <h2>词库列表（{totalFiltered} 词）</h2>
            <span className="muted-text">点单词看详情 · 已展 {words.length}/{totalFiltered}</span>
          </div>
          <ul className="word-list word-list--page">
            {words.map((item) => {
              const stMeta = STATUS_META[item.progress?.status] || STATUS_META.new;
              return (
                <li key={item.id}>
                  <button
                    type="button"
                    className={`word-row ${activeWord?.id === item.id ? 'word-row--active' : ''}`}
                    onMouseEnter={() => preloadWordAudio(item.word, accent)}
                    onClick={() => openWordDetail(item)}
                  >
                    <div className="word-row__main">
                      <div className="word-row__title">
                        <strong>{item.word}</strong>
                        <span className="tag-mini">{item.pos}</span>
                        {item.progress?.isDue ? <span className="due-dot" title="已到期需复习" /> : null}
                      </div>
                      <p className="word-row__meaning">{item.meaningZh}</p>
                    </div>
                    <div className="word-row__right">
                      <span className={`status-tag status-tag--${stMeta.tone}`}>{stMeta.label}</span>
                      <span className="word-row__fam">{item.progress?.familiarity ?? 0}%</span>
                      <span className="word-row__chevron" aria-hidden="true">›</span>
                    </div>
                  </button>
                </li>
              );
            })}
          </ul>
          {hasMore ? (
            <div style={{ padding: '14px 4px 4px', textAlign: 'center' }}>
              <button
                type="button"
                className="btn btn--subtle btn--sm"
                disabled={loadingMore}
                onClick={() =>
                  loadWords(search, selectedTopic, statusFilter, {
                    append: true,
                    offset: words.length,
                  })
                }
              >
                {loadingMore
                  ? '正在加载...'
                  : `加载更多（剩余 ${Math.max(0, totalFiltered - words.length)} 词）`}
              </button>
            </div>
          ) : null}
        </div>
      )}
    </div>
  );
}
