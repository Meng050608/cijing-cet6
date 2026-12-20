import React, { useEffect, useRef, useState } from 'react';
import {
  addWordToStudyPlan,
  fetchWordDetail,
  fetchWords,
  isBrowserStandaloneMode,
  lookupDictionaryWords,
  removeWordFromStudyPlan,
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

const TOPIC_OPTIONS = [
  '学术与社会',
  '科技与创新',
  '校园与规划',
  '心理与生活',
  '环境与生态',
  '经济与管理',
];

const STATUS_FILTERS = [
  { key: 'all', label: '全部状态' },
  { key: 'plan', label: '计划优先' },
  { key: 'due', label: '已到期' },
  { key: 'new', label: '未学' },
  { key: 'learning', label: '学习中' },
  { key: 'fuzzy', label: '模糊' },
  { key: 'mastered', label: '已掌握' },
];

const POS_FILTERS = [
  { key: 'all', label: '全部词性' },
  { key: 'v.', label: '动词 v.' },
  { key: 'n.', label: '名词 n.' },
  { key: 'adj.', label: '形容词 adj.' },
  { key: 'adv.', label: '副词 adv.' },
];

const CEFR_FILTERS = [
  { key: 'all', label: '全部词频' },
  { key: '六级高频', label: '六级高频' },
  { key: '六级大纲', label: '六级大纲' },
  { key: '超纲自选', label: '超纲自选' },
];

export default function WordCatalogPanel({
  accent,
  onToggleAccent,
  onReviewSuccess,
  onStartPriorityStudy,
  onSpeechUnsupported,
}) {
  const [words, setWords] = useState([]);
  const [totalFiltered, setTotalFiltered] = useState(0);
  const [hasMore, setHasMore] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [topics, setTopics] = useState(['全部']);
  const [selectedTopic, setSelectedTopic] = useState('全部');
  const [statusFilter, setStatusFilter] = useState('all');
  const [posFilter, setPosFilter] = useState('all');
  const [cefrFilter, setCefrFilter] = useState('all');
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

  // 合并后的查词入计划状态（超纲拓展词 + 我的计划优先词 + 自建任意生词）
  const [lookupMeta, setLookupMeta] = useState({
    extendedMatches: [],
    myPlanWords: [],
    canCreateCustom: false,
    normalizedWord: '',
  });
  const [busyPlanKey, setBusyPlanKey] = useState('');
  const [customPos, setCustomPos] = useState('n.');
  const [customPhonetic, setCustomPhonetic] = useState('');
  const [customMeaning, setCustomMeaning] = useState('');
  const [customExampleEn, setCustomExampleEn] = useState('');
  const [customTopic, setCustomTopic] = useState('学术与社会');
  const [fetchingOpenDict, setFetchingOpenDict] = useState(false);
  const [openDictHint, setOpenDictHint] = useState('');

  const listScrollRef = useRef(0);
  const nativeTtsReady = hasNativeEnglishTTS();
  const browserMode = isBrowserStandaloneMode();

  async function loadWords(
    nextSearch = search,
    nextTopic = selectedTopic,
    nextStatus = statusFilter,
    { append = false, offset = 0, pos = posFilter, cefr = cefrFilter } = {}
  ) {
    if (append) {
      setLoadingMore(true);
    } else {
      setLoading(true);
    }
    setError('');
    try {
      const [data, lookupData] = await Promise.all([
        fetchWords({
          search: nextSearch,
          topic: nextTopic,
          status: nextStatus,
          pos,
          cefr,
          limit: PAGE_SIZE,
          offset,
        }),
        append ? Promise.resolve(null) : lookupDictionaryWords(nextSearch).catch(() => null),
      ]);

      const fetched = data.items || [];
      setTotalFiltered(Number(data.totalFiltered ?? data.total ?? fetched.length));
      setHasMore(Boolean(data.hasMore));
      setTopics(['全部', ...(data.topics || [])]);

      if (lookupData) {
        setLookupMeta({
          extendedMatches: lookupData.extendedMatches || [],
          myPlanWords: lookupData.myPlanWords || [],
          canCreateCustom: Boolean(lookupData.canCreateCustom),
          normalizedWord: lookupData.normalizedWord || '',
        });
      }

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
            [
              ...fetched.slice(0, 4).map((w) => w.word),
              ...(lookupData?.extendedMatches || []).slice(0, 2).map((w) => w.word),
            ],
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
    const timer = setTimeout(() => {
      loadWords(search, selectedTopic, statusFilter);
    }, search ? 180 : 0);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search]);

  useEffect(() => {
    setCustomMeaning('');
    setCustomPhonetic('');
    setCustomExampleEn('');
    setOpenDictHint('');
  }, [lookupMeta.normalizedWord]);

  const activeIndex = words.findIndex((item) => item.id === activeId);
  const activeWord = (activeIndex >= 0 ? words[activeIndex] : words[0]) || null;
  const activeFilterCount =
    (selectedTopic !== '全部' ? 1 : 0) +
    (posFilter !== 'all' ? 1 : 0) +
    (cefrFilter !== 'all' ? 1 : 0) +
    (statusFilter !== 'all' ? 1 : 0);
  const activeStatusLabel =
    STATUS_FILTERS.find((s) => s.key === statusFilter)?.label || '全部状态';
  const activePosLabel =
    POS_FILTERS.find((p) => p.key === posFilter)?.label || '全部词性';

  useEffect(() => {
    if (!detailOpen || !activeWord?.word) return;
    preloadWordAudio(activeWord.word, accent, { highPriority: true });
    const nextItem = activeIndex >= 0 ? words[activeIndex + 1] : null;
    if (nextItem?.word) {
      preloadWordAudio(nextItem.word, accent);
    }
  }, [detailOpen, activeWord?.word, activeIndex, words, accent]);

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

  async function handlePinWord(item, e) {
    if (e) e.stopPropagation();
    if (busyPlanKey) return;
    setBusyPlanKey(`pin-${item.id}`);
    setError('');
    try {
      const res = await addWordToStudyPlan({ wordId: item.id });
      setWords((prev) => prev.map((w) => (w.id === res.word.id ? res.word : w)));
      setFeedback(`已将「${item.word}」插队至今日背词第 1 位！`);
      if (onReviewSuccess) onReviewSuccess(res.summary);
      const refreshedLookup = await lookupDictionaryWords(search).catch(() => null);
      if (refreshedLookup) {
        setLookupMeta({
          extendedMatches: refreshedLookup.extendedMatches || [],
          myPlanWords: refreshedLookup.myPlanWords || [],
          canCreateCustom: Boolean(refreshedLookup.canCreateCustom),
          normalizedWord: refreshedLookup.normalizedWord || '',
        });
      }
    } catch (err) {
      setError(err.message || '加入今日计划失败');
    } finally {
      setBusyPlanKey('');
    }
  }

  async function handleAddExtended(item) {
    if (busyPlanKey) return;
    setBusyPlanKey(`ext-${item.word}`);
    setError('');
    try {
      const res = await addWordToStudyPlan({ word: item.word });
      setFeedback(`已将超纲词「${item.word}」并入六级学习计划与今日背词首位！`);
      if (onReviewSuccess) onReviewSuccess(res.summary);
      await loadWords(search, selectedTopic, statusFilter);
    } catch (err) {
      setError(err.message || '加入学习计划失败');
    } finally {
      setBusyPlanKey('');
    }
  }

  async function handleRemovePlan(item) {
    if (busyPlanKey) return;
    setBusyPlanKey(`rm-${item.id}`);
    setError('');
    try {
      const res = await removeWordFromStudyPlan(item.id, {
        removeCustom: Boolean(item.isCustom),
      });
      setFeedback(
        res.deletedCustom
          ? `已将自选超纲词「${item.word}」移出学习计划`
          : `已取消「${item.word}」的今日插队置顶`
      );
      if (onReviewSuccess) onReviewSuccess(res.summary);
      await loadWords(search, selectedTopic, statusFilter);
    } catch (err) {
      setError(err.message || '移出计划失败');
    } finally {
      setBusyPlanKey('');
    }
  }

  async function handleFetchOpenDictHint() {
    if (!lookupMeta.normalizedWord || fetchingOpenDict) return;
    setFetchingOpenDict(true);
    setOpenDictHint('');
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 4500);
      const resp = await fetch(
        `https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(lookupMeta.normalizedWord)}`,
        { signal: controller.signal }
      );
      clearTimeout(timer);
      if (!resp.ok) throw new Error('未检索到公开英文词条');
      const json = await resp.json();
      const first = Array.isArray(json) ? json[0] : null;
      const phoneticText =
        first?.phonetic || first?.phonetics?.find((p) => p?.text)?.text || '';
      const firstMeaning = first?.meanings?.[0];
      const posMap = { noun: 'n.', verb: 'v.', adjective: 'adj.', adverb: 'adv.' };
      if (phoneticText) setCustomPhonetic(phoneticText);
      if (firstMeaning?.partOfSpeech && posMap[firstMeaning.partOfSpeech]) {
        setCustomPos(posMap[firstMeaning.partOfSpeech]);
      }
      const def = firstMeaning?.definitions?.[0];
      if (def?.example && !customExampleEn) setCustomExampleEn(def.example);
      setOpenDictHint(
        def?.definition
          ? `英文释义参考：${def.definition}`
          : '已拉取音标与词性，请补充简短中文释义后加入计划'
      );
    } catch {
      setOpenDictHint('当前离线或未查到公开英文释义，可直接填写中文释义一键建卡入计划');
    } finally {
      setFetchingOpenDict(false);
    }
  }

  async function handleCreateCustomWord(event) {
    event.preventDefault();
    if (!lookupMeta.normalizedWord || busyPlanKey) return;
    if (!customMeaning.trim()) {
      setError('请填写简短中文释义（如：协同增效 / 意外机缘）');
      return;
    }
    setBusyPlanKey('create-custom');
    setError('');
    try {
      const res = await addWordToStudyPlan({
        word: lookupMeta.normalizedWord,
        pos: customPos,
        phonetic: customPhonetic.trim(),
        meaningZh: customMeaning.trim(),
        exampleEn: customExampleEn.trim(),
        topic: customTopic,
      });
      setFeedback(`已创建超纲词「${res.word.word}」并排入今日背词计划第 1 位！`);
      setSearch('');
      if (onReviewSuccess) onReviewSuccess(res.summary);
      await loadWords('', selectedTopic, statusFilter);
    } catch (err) {
      setError(err.message || '创建超纲词失败');
    } finally {
      setBusyPlanKey('');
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
                  disabled={Boolean(busyPlanKey) || activeWord.progress?.isPinned}
                  onClick={() => handlePinWord(activeWord)}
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

  /* ==================== 形态 A：查词入计划 + 精简词库列表页 ==================== */
  const hasSearch = Boolean(search.trim());
  const showExtendedSection = hasSearch && lookupMeta.extendedMatches.length > 0;

  return (
    <div className="catalog-stack">
      <div className="toolbar-card catalog-toolbar-compact">
        <form className="catalog-search-bar" onSubmit={handleSearchSubmit}>
          <input
            type="search"
            className="text-input catalog-search-input"
            maxLength={50}
            placeholder="查纲内词插队 / 搜超纲词加入计划..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          {hasSearch ? (
            <button
              type="button"
              className="btn btn--ghost btn--sm"
              onClick={() => {
                setSearch('');
                loadWords('', selectedTopic, statusFilter);
              }}
            >
              清空
            </button>
          ) : null}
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

        <p className="catalog-advantage-tip">
          支持<strong>「查词即入计划」</strong>：区别于传统应用查词仅能存入收藏夹，搜纲内词可一键插队提前背，搜超纲词可直接并入背词与语境测验。
        </p>

        {(activeFilterCount > 0) && !filterOpen ? (
          <div className="catalog-active-bar">
            <span className="muted-text">
              当前筛选：
              {selectedTopic !== '全部' ? ` ${selectedTopic}` : ''}
              {posFilter !== 'all' ? ` · ${activePosLabel}` : ''}
              {cefrFilter !== 'all' ? ` · ${cefrFilter}` : ''}
              {statusFilter !== 'all' ? ` · ${activeStatusLabel}` : ''}
            </span>
            <button
              type="button"
              className="btn btn--ghost btn--sm"
              onClick={() => {
                setSelectedTopic('全部');
                setPosFilter('all');
                setCefrFilter('all');
                setStatusFilter('all');
                loadWords(search, '全部', 'all', { pos: 'all', cefr: 'all' });
              }}
            >
              清空筛选
            </button>
          </div>
        ) : null}

        {filterOpen ? (
          <div className="filter-groups catalog-filter-drawer">
            <div className="filter-group-block">
              <span className="filter-group-label">话题分类</span>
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
                    {topic === '全部' ? '全部分类' : topic}
                  </button>
                ))}
              </div>
            </div>

            <div className="filter-group-block">
              <span className="filter-group-label">词性筛选</span>
              <div className="topic-row" role="tablist" aria-label="词性筛选">
                {POS_FILTERS.map((p) => (
                  <button
                    key={p.key}
                    type="button"
                    className={`chip ${posFilter === p.key ? 'chip--active' : ''}`}
                    onClick={() => {
                      setPosFilter(p.key);
                      loadWords(search, selectedTopic, statusFilter, { pos: p.key });
                    }}
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="filter-group-block">
              <span className="filter-group-label">大纲词频</span>
              <div className="topic-row" role="tablist" aria-label="大纲词频筛选">
                {CEFR_FILTERS.map((c) => (
                  <button
                    key={c.key}
                    type="button"
                    className={`chip ${cefrFilter === c.key ? 'chip--active' : ''}`}
                    onClick={() => {
                      setCefrFilter(c.key);
                      loadWords(search, selectedTopic, statusFilter, { cefr: c.key });
                    }}
                  >
                    {c.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="filter-group-block">
              <span className="filter-group-label">掌握状态</span>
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
          </div>
        ) : null}
      </div>

      {feedback ? (
        <div className="feedback-banner" role="status">
          <span className="feedback-banner__dot" />
          <span>{feedback}</span>
        </div>
      ) : null}

      {/* 我的计划优先词精简条（有插队或自选超纲词时显示，可一键立即优先背词） */}
      {lookupMeta.myPlanWords.length > 0 && !hasSearch ? (
        <div className="catalog-plan-strip">
          <div className="catalog-plan-strip__head">
            <span>
              已入今日优先计划（<strong>{lookupMeta.myPlanWords.length}</strong> 词）
            </span>
            {onStartPriorityStudy ? (
              <button
                type="button"
                className="btn btn--primary btn--sm"
                onClick={onStartPriorityStudy}
              >
                立即优先背词 →
              </button>
            ) : null}
          </div>
          <div className="catalog-plan-pills">
            {lookupMeta.myPlanWords.slice(0, 8).map((item) => (
              <span key={item.id} className="catalog-plan-pill">
                <button
                  type="button"
                  className="catalog-plan-pill__word"
                  onClick={() => openWordDetail(item)}
                >
                  {item.word}
                </button>
                <button
                  type="button"
                  className="catalog-plan-pill__rm"
                  title="移出优先计划"
                  disabled={busyPlanKey === `rm-${item.id}`}
                  onClick={() => handleRemovePlan(item)}
                >
                  ×
                </button>
              </span>
            ))}
          </div>
        </div>
      ) : null}

      {/* 搜索命中超纲拓展词时：一键并入六级学习计划 */}
      {showExtendedSection ? (
        <div className="word-list-card">
          <div className="card-head">
            <h2>超纲高频拓展词（一键加入学习计划）</h2>
            <span className="muted-text">{lookupMeta.extendedMatches.length} 词</span>
          </div>
          <ul className="word-list word-list--page">
            {lookupMeta.extendedMatches.slice(0, 6).map((item) => (
              <li key={item.word} className="word-row word-row--static">
                <div className="word-row__main">
                  <div className="word-row__title">
                    <strong>{item.word}</strong>
                    <span className="tag-mini">{item.pos}</span>
                    <span className="pill pill--amber">超纲高频</span>
                  </div>
                  <p className="word-row__meaning">{item.meaningZh}</p>
                </div>
                <div className="word-row__right">
                  <button
                    type="button"
                    className="btn btn--primary btn--sm"
                    disabled={busyPlanKey === `ext-${item.word}`}
                    onClick={() => handleAddExtended(item)}
                  >
                    {busyPlanKey === `ext-${item.word}` ? '加入中...' : '+ 加入计划'}
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      {/* 搜到词库未收录的任意英文生词时：支持直接建卡并入学习计划 */}
      {hasSearch && lookupMeta.canCreateCustom ? (
        <form className="word-list-card custom-word-inline" onSubmit={handleCreateCustomWord}>
          <div className="card-head">
            <h2>将生词「{lookupMeta.normalizedWord}」加入学习计划</h2>
            <button
              type="button"
              className="btn btn--ghost btn--sm"
              disabled={fetchingOpenDict}
              onClick={handleFetchOpenDictHint}
            >
              {fetchingOpenDict ? '补全中...' : '自动补全音标'}
            </button>
          </div>
          {openDictHint ? <p className="muted-text" style={{ margin: '0 0 8px' }}>{openDictHint}</p> : null}
          <div className="catalog-custom-grid">
            <input
              type="text"
              className="text-input"
              maxLength={80}
              placeholder="输入中文释义（必填，如：协同增效）"
              value={customMeaning}
              onChange={(e) => setCustomMeaning(e.target.value)}
            />
            <div className="catalog-custom-row">
              <select
                className="text-input"
                value={customPos}
                onChange={(e) => setCustomPos(e.target.value)}
              >
                <option value="n.">n.</option>
                <option value="v.">v.</option>
                <option value="adj.">adj.</option>
                <option value="adv.">adv.</option>
              </select>
              <select
                className="text-input"
                value={customTopic}
                onChange={(e) => setCustomTopic(e.target.value)}
              >
                {TOPIC_OPTIONS.map((t) => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>
              <button
                type="submit"
                className="btn btn--primary btn--sm"
                disabled={busyPlanKey === 'create-custom'}
              >
                {busyPlanKey === 'create-custom' ? '加入中...' : '+ 加入计划'}
              </button>
            </div>
          </div>
        </form>
      ) : null}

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
        !showExtendedSection && !lookupMeta.canCreateCustom ? (
          <div className="state-card">
            <h3>没有找到符合条件的六级词条</h3>
            <p>可直接输入完整英文单词将其作为超纲生词加入学习计划，或重置筛选条件。</p>
            <button
              type="button"
              className="btn btn--ghost"
              onClick={() => {
                setSearch('');
                setSelectedTopic('全部');
                setPosFilter('all');
                setCefrFilter('all');
                setStatusFilter('all');
                loadWords('', '全部', 'all', { pos: 'all', cefr: 'all' });
              }}
            >
              重置筛选条件
            </button>
          </div>
        ) : null
      ) : (
        <div className="word-list-card">
          <div className="card-head">
            <h2>{hasSearch ? `六级大纲匹配（${totalFiltered} 词）` : `六级大纲词库（${totalFiltered} 词）`}</h2>
            <span className="muted-text">点单词看详情 · {words.length}/{totalFiltered}</span>
          </div>
          <ul className="word-list word-list--page">
            {words.map((item) => {
              const stMeta = STATUS_META[item.progress?.status] || STATUS_META.new;
              return (
                <li key={item.id}>
                  <div
                    role="button"
                    tabIndex={0}
                    className={`word-row ${activeWord?.id === item.id ? 'word-row--active' : ''}`}
                    onMouseEnter={() => preloadWordAudio(item.word, accent)}
                    onClick={() => openWordDetail(item)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        openWordDetail(item);
                      }
                    }}
                  >
                    <div className="word-row__main">
                      <div className="word-row__title">
                        <strong>{item.word}</strong>
                        <span className="tag-mini">{item.pos}</span>
                        {item.progress?.isPinned ? <span className="pill pill--danger">已插队</span> : null}
                        {item.progress?.isDue ? <span className="due-dot" title="已到期需复习" /> : null}
                      </div>
                      <p className="word-row__meaning">{item.meaningZh}</p>
                    </div>
                    <div className="word-row__right">
                      {hasSearch && !item.progress?.isPinned ? (
                        <button
                          type="button"
                          className="btn btn--subtle btn--sm"
                          disabled={busyPlanKey === `pin-${item.id}`}
                          onClick={(e) => handlePinWord(item, e)}
                        >
                          插队
                        </button>
                      ) : (
                        <span className={`status-tag status-tag--${stMeta.tone}`}>{stMeta.label}</span>
                      )}
                      <span className="word-row__chevron" aria-hidden="true">›</span>
                    </div>
                  </div>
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
