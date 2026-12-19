import React, { useEffect, useState } from 'react';
import {
  addWordToStudyPlan,
  fetchWords,
  isBrowserStandaloneMode,
  submitWordReview,
} from '../api.js';
import {
  STATUS_META,
  formatShortTime,
  getWordSyllables,
  hasNativeEnglishTTS,
  highlightWordParts,
  speakText,
} from '../utils/speech.js';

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
  const [topics, setTopics] = useState(['全部']);
  const [selectedTopic, setSelectedTopic] = useState('全部');
  const [statusFilter, setStatusFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [activeId, setActiveId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState('');
  const [speakingWord, setSpeakingWord] = useState(false);
  const nativeTtsReady = hasNativeEnglishTTS();
  const browserMode = isBrowserStandaloneMode();

  async function loadWords(nextSearch = search, nextTopic = selectedTopic, nextStatus = statusFilter) {
    setLoading(true);
    setError('');
    try {
      const data = await fetchWords({ search: nextSearch, topic: nextTopic, status: nextStatus });
      setWords(data.items || []);
      setTopics(['全部', ...(data.topics || [])]);
      if (data.items?.length) {
        setActiveId((prev) => (data.items.some((w) => w.id === prev) ? prev : data.items[0].id));
      } else {
        setActiveId(null);
      }
    } catch (err) {
      setError(err.message || '加载词库失败，请确认后端服务已启动');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadWords('', '全部', 'all');
  }, []);

  const activeWord = words.find((item) => item.id === activeId) || words[0] || null;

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
    loadWords(search, selectedTopic, statusFilter);
  }

  return (
    <div className="catalog-stack">
      <div className="toolbar-card">
        <form className="search-row" onSubmit={handleSearchSubmit}>
                  <input
            type="text"
            className="text-input"
            maxLength={50}
            placeholder="搜索 60 词库中的英文词或中文释义（如 procrastinate / 拖延 / 碳排放）..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <button type="submit" className="btn btn--primary">
            搜索词库
          </button>
          {search ? (
            <button
              type="button"
              className="btn btn--ghost"
              onClick={() => {
                setSearch('');
                loadWords('', selectedTopic, statusFilter);
              }}
            >
              清空
            </button>
          ) : null}
        </form>

        <div className="filter-groups">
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
      </div>

      {feedback ? (
        <div className="feedback-banner" role="status">
          <span className="feedback-banner__dot" />
          <span>{feedback}</span>
        </div>
      ) : null}

      {loading ? (
        <div className="state-card">
          <div className="spinner" />
          <p>正在从本地 SQLite 数据库读取 60 词六级核心词库...</p>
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
          <p>可以清空关键词，或切回“全部话题”与“全部状态”查看全部 60 个六级词条。</p>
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
        <div className="preview-grid">
          <div className="word-list-card">
            <div className="card-head">
              <h2>词库列表（{words.length} 词）</h2>
              <span className="muted-text">点击查看助记与曲线</span>
            </div>
            <ul className="word-list">
              {words.map((item) => {
                const stMeta = STATUS_META[item.progress?.status] || STATUS_META.new;
                return (
                  <li key={item.id}>
                    <button
                      type="button"
                      className={`word-row ${activeWord?.id === item.id ? 'word-row--active' : ''}`}
                      onClick={() => {
                        setActiveId(item.id);
                        setFeedback('');
                      }}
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
                      </div>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>

          {activeWord ? (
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
                      {speakingWord ? '正在发音...' : accent === 'us' ? '清晰美音' : '清晰英音'}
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
                      {activeWord.progress?.isPinned ? '✓ 已排今日首位' : '⚡ 插队今日计划'}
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
                  {nativeTtsReady ? (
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
          ) : null}
        </div>
      )}
    </div>
  );
}
