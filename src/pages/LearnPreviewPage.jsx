import React, { useEffect, useState } from 'react';
import { fetchWords } from '../api.js';
import SceneArt from '../components/SceneArt.jsx';

function speakWord(text, accent = 'us') {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  window.speechSynthesis.cancel();
  const utter = new SpeechSynthesisUtterance(text);
  utter.lang = accent === 'uk' ? 'en-GB' : 'en-US';
  utter.rate = 0.92;
  window.speechSynthesis.speak(utter);
}

export default function LearnPreviewPage({ summary }) {
  const [words, setWords] = useState([]);
  const [topics, setTopics] = useState([]);
  const [selectedTopic, setSelectedTopic] = useState('全部');
  const [search, setSearch] = useState('');
  const [activeId, setActiveId] = useState(null);
  const [accent, setAccent] = useState('us');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  async function loadWords(nextSearch = search, nextTopic = selectedTopic) {
    setLoading(true);
    setError('');
    try {
      const data = await fetchWords({ search: nextSearch, topic: nextTopic });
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
    loadWords('', '全部');
  }, []);

  const activeWord = words.find((item) => item.id === activeId) || words[0] || null;

  function handleSearchSubmit(event) {
    event.preventDefault();
    loadWords(search, selectedTopic);
  }

  function handleTopicChange(topic) {
    setSelectedTopic(topic);
    loadWords(search, topic);
  }

  return (
    <section className="page-section">
      <div className="hero-banner">
        <div>
          <span className="pill pill--sage">v0.1 骨架联调版 · 前后端 + SQLite 已贯通</span>
          <h1 className="hero-title">告别“记图不记词”，在六级语境里真正记住单词</h1>
          <p className="hero-desc">
            当前已打通 React 前端 → Express 接口 → 本地 SQLite 数据库。点击下方任意六级核心词，体验 0 额度消耗的原创 SVG 情景助记卡片与英/美音朗读。
          </p>
        </div>
        <div className="metric-strip">
          <div className="metric-box">
            <span className="metric-box__label">SQLite 词库</span>
            <strong className="metric-box__value">{summary?.totalWords ?? '--'} 词</strong>
          </div>
          <div className="metric-box">
            <span className="metric-box__label">每日目标</span>
            <strong className="metric-box__value">{summary?.dailyGoal ?? 10} 词</strong>
          </div>
          <div className="metric-box">
            <span className="metric-box__label">AI 引擎</span>
            <strong className="metric-box__value">免 Key 内置</strong>
          </div>
        </div>
      </div>

      <div className="toolbar-card">
        <form className="search-row" onSubmit={handleSearchSubmit}>
          <input
            type="text"
            className="text-input"
            placeholder="搜索六级单词或中文释义（如 alleviate / 缓解）..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <button type="submit" className="btn btn--primary">
            检索 SQLite
          </button>
          {search ? (
            <button
              type="button"
              className="btn btn--ghost"
              onClick={() => {
                setSearch('');
                loadWords('', selectedTopic);
              }}
            >
              清空
            </button>
          ) : null}
        </form>

        <div className="topic-row" role="tablist" aria-label="六级话题筛选">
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

      {loading ? (
        <div className="state-card">
          <div className="spinner" />
          <p>正在从本地 SQLite 数据库读取六级词库...</p>
        </div>
      ) : error ? (
        <div className="state-card state-card--error">
          <h3>数据加载失败</h3>
          <p>{error}</p>
          <button type="button" className="btn btn--primary" onClick={() => loadWords(search, selectedTopic)}>
            重新加载
          </button>
        </div>
      ) : words.length === 0 ? (
        <div className="state-card">
          <h3>没有找到匹配的六级单词</h3>
          <p>试试更换关键词，或者切回“全部”话题查看所有词条。</p>
          <button
            type="button"
            className="btn btn--ghost"
            onClick={() => {
              setSearch('');
              setSelectedTopic('全部');
              loadWords('', '全部');
            }}
          >
            重置筛选条件
          </button>
        </div>
      ) : (
        <div className="preview-grid">
          <div className="word-list-card">
            <div className="card-head">
              <h2>词库列表（{words.length}）</h2>
              <span className="muted-text">点击切换右侧助记卡</span>
            </div>
            <ul className="word-list">
              {words.map((item) => (
                <li key={item.id}>
                  <button
                    type="button"
                    className={`word-row ${activeWord?.id === item.id ? 'word-row--active' : ''}`}
                    onClick={() => setActiveId(item.id)}
                  >
                    <div>
                      <div className="word-row__title">
                        <strong>{item.word}</strong>
                        <span className="tag-mini">{item.pos}</span>
                      </div>
                      <p className="word-row__meaning">{item.meaningZh}</p>
                    </div>
                    <span className="tag-topic">{item.topic}</span>
                  </button>
                </li>
              ))}
            </ul>
          </div>

          {activeWord ? (
            <article className="detail-card">
              <div className="detail-card__top">
                <div>
                  <div className="detail-card__badges">
                    <span className="pill pill--sage">{activeWord.cefrTag}</span>
                    <span className="pill pill--amber">{activeWord.topic}</span>
                  </div>
                  <h2 className="headword">{activeWord.word}</h2>
                  <div className="phonetic-row">
                    <span className="phonetic">
                      {accent === 'us' ? `美 ${activeWord.phoneticUs}` : `英 ${activeWord.phoneticUk}`}
                    </span>
                    <button
                      type="button"
                      className="btn btn--subtle"
                      onClick={() => speakWord(activeWord.word, accent)}
                    >
                      朗读发音
                    </button>
                    <button
                      type="button"
                      className="btn btn--ghost btn--sm"
                      onClick={() => setAccent((prev) => (prev === 'us' ? 'uk' : 'us'))}
                    >
                      切至{accent === 'us' ? '英音' : '美音'}
                    </button>
                  </div>
                </div>
              </div>

              <SceneArt sceneKey={activeWord.sceneKey} caption={activeWord.sceneCaption} />

              <div className="meaning-box">
                <span className="pos-badge">{activeWord.pos}</span>
                <span>{activeWord.meaningZh}</span>
              </div>

              <div className="info-blocks">
                <div className="info-block">
                  <h3>词根拆解</h3>
                  <p>{activeWord.rootBreakdown}</p>
                </div>
                <div className="info-block">
                  <h3>情景助记</h3>
                  <p>{activeWord.mnemonic}</p>
                </div>
                <div className="info-block">
                  <h3>六级语境例句</h3>
                  <p className="example-en">{activeWord.exampleEn}</p>
                  <p className="example-zh">{activeWord.exampleZh}</p>
                </div>
              </div>

              <div className="roadmap-note">
                下一步 <strong>v0.2</strong> 将把这里升级为完整「今日背词队列」，接入「认识 / 模糊 / 忘记」遗忘曲线真实落库，并将词库扩充至 60+ 高频六级词。
              </div>
            </article>
          ) : null}
        </div>
      )}
    </section>
  );
}
