import React, { useCallback, useEffect, useState } from 'react';
import {
  addWordToStudyPlan,
  lookupDictionaryWords,
  removeWordFromStudyPlan,
} from '../api.js';
import {
  STATUS_META,
  getWordSyllables,
  hasBuiltInWordAudio,
  hasNativeEnglishTTS,
  highlightWordParts,
  speakText,
} from '../utils/speech.js';

const TOPIC_OPTIONS = [
  '学术与社会',
  '科技与创新',
  '校园与规划',
  '心理与生活',
  '环境与生态',
  '经济与管理',
];

export default function WordLookupPanel({
  accent = 'us',
  initialQuery = '',
  onPlanChanged,
  onStartPriorityStudy,
}) {
  const [query, setQuery] = useState(initialQuery);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [result, setResult] = useState({
    inLibrary: [],
    extendedMatches: [],
    myPlanWords: [],
    canCreateCustom: false,
    normalizedWord: '',
  });
  const [busyKey, setBusyKey] = useState('');
  const [notice, setNotice] = useState('');
  const [speakingWord, setSpeakingWord] = useState('');

  // 自建任意超纲词表单状态
  const [customPos, setCustomPos] = useState('n.');
  const [customPhonetic, setCustomPhonetic] = useState('');
  const [customMeaning, setCustomMeaning] = useState('');
  const [customExampleEn, setCustomExampleEn] = useState('');
  const [customTopic, setCustomTopic] = useState('学术与社会');
  const [fetchingOpenDict, setFetchingOpenDict] = useState(false);
  const [openDictHint, setOpenDictHint] = useState('');

  const nativeTtsReady = hasNativeEnglishTTS();

  const runLookup = useCallback(async (q) => {
    setLoading(true);
    setError('');
    try {
      const data = await lookupDictionaryWords(q);
      setResult(data);
    } catch (err) {
      setError(err.message || '查词失败，请稍后重试');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      runLookup(query);
    }, 160);
    return () => clearTimeout(timer);
  }, [query, runLookup]);

  useEffect(() => {
    setCustomMeaning('');
    setCustomPhonetic('');
    setCustomExampleEn('');
    setOpenDictHint('');
  }, [result.normalizedWord]);

  function handleSpeakWord(word) {
    setSpeakingWord(word);
    speakText(word, accent, {
      onStart: () => setSpeakingWord(word),
      onEnd: () => setSpeakingWord((prev) => (prev === word ? '' : prev)),
      onError: () => setSpeakingWord(''),
    });
  }

  async function handlePinExisting(item) {
    if (busyKey) return;
    setBusyKey(`lib-${item.id}`);
    setError('');
    setNotice('');
    try {
      const res = await addWordToStudyPlan({ wordId: item.id });
      setNotice(`已将纲内词「${item.word}」插队到今日背词第 1 位！`);
      if (onPlanChanged) onPlanChanged(res.summary);
      await runLookup(query);
    } catch (err) {
      setError(err.message || '加入今日计划失败');
    } finally {
      setBusyKey('');
    }
  }

  async function handleAddExtended(item) {
    if (busyKey) return;
    setBusyKey(`ext-${item.word}`);
    setError('');
    setNotice('');
    try {
      const res = await addWordToStudyPlan({ word: item.word });
      setNotice(
        `已将超纲词「${item.word}」并入六级学习计划（已进入今日背词首位、脱图测验与 AI 串词库）！`
      );
      if (onPlanChanged) onPlanChanged(res.summary);
      await runLookup(query);
    } catch (err) {
      setError(err.message || '并入学习计划失败');
    } finally {
      setBusyKey('');
    }
  }

  async function handleRemovePlan(item) {
    if (busyKey) return;
    setBusyKey(`rm-${item.id}`);
    setError('');
    setNotice('');
    try {
      const res = await removeWordFromStudyPlan(item.id, {
        removeCustom: Boolean(item.isCustom),
      });
      setNotice(
        res.deletedCustom
          ? `已将自选超纲词「${item.word}」移出学习计划`
          : `已取消「${item.word}」的今日插队置顶`
      );
      if (onPlanChanged) onPlanChanged(res.summary);
      await runLookup(query);
    } catch (err) {
      setError(err.message || '移出计划失败');
    } finally {
      setBusyKey('');
    }
  }

  async function handleFetchOpenDictHint() {
    if (!result.normalizedWord || fetchingOpenDict) return;
    setFetchingOpenDict(true);
    setOpenDictHint('');
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 4500);
      const resp = await fetch(
        `https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(result.normalizedWord)}`,
        { signal: controller.signal }
      );
      clearTimeout(timer);
      if (!resp.ok) throw new Error('未检索到公开英文词条');
      const json = await resp.json();
      const first = Array.isArray(json) ? json[0] : null;
      const phoneticText =
        first?.phonetic || first?.phonetics?.find((p) => p?.text)?.text || '';
      const firstMeaning = first?.meanings?.[0];
      const posMap = {
        noun: 'n.',
        verb: 'v.',
        adjective: 'adj.',
        adverb: 'adv.',
      };
      if (phoneticText) setCustomPhonetic(phoneticText);
      if (firstMeaning?.partOfSpeech && posMap[firstMeaning.partOfSpeech]) {
        setCustomPos(posMap[firstMeaning.partOfSpeech]);
      }
      const def = firstMeaning?.definitions?.[0];
      if (def?.example && !customExampleEn) {
        setCustomExampleEn(def.example);
      }
      if (def?.definition) {
        setOpenDictHint(`英文释义参考：${def.definition}`);
      } else {
        setOpenDictHint('已拉取音标与词性，请补充简短中文释义后加入计划');
      }
    } catch {
      setOpenDictHint('当前离线或未查到公开英文释义，可直接填写下方中文释义一键建卡入计划');
    } finally {
      setFetchingOpenDict(false);
    }
  }

  async function handleCreateCustomWord(event) {
    event.preventDefault();
    if (!result.normalizedWord || busyKey) return;
    if (!customMeaning.trim()) {
      setError('请填写简短中文释义（如：协同增效 / 意外机缘）');
      return;
    }
    setBusyKey('create-custom');
    setError('');
    setNotice('');
    try {
      const res = await addWordToStudyPlan({
        word: result.normalizedWord,
        pos: customPos,
        phonetic: customPhonetic.trim(),
        meaningZh: customMeaning.trim(),
        exampleEn: customExampleEn.trim(),
        topic: customTopic,
      });
      setNotice(`已创建超纲词「${res.word.word}」并排入今日背词计划第 1 位！`);
      setQuery('');
      if (onPlanChanged) onPlanChanged(res.summary);
      await runLookup('');
    } catch (err) {
      setError(err.message || '创建超纲词失败');
    } finally {
      setBusyKey('');
    }
  }

  return (
    <div className="lookup-stack">
      {/* 查词搜索主卡片 */}
      <div className="lookup-search-card">
        <div className="lookup-search-head">
          <div>
            <h2 className="lookup-title">查词并一键加入学习计划</h2>
            <p className="muted-text">
              突破传统应用“查词仅能躺进静态收藏夹”的局限：搜<strong>纲内六级词</strong>可一键插队到今日优先背诵；搜<strong>超纲重要词</strong>可直接并入 SM-2 背词队列、脱图填空与 AI 串词。
            </p>
          </div>
        </div>

        <div className="lookup-input-row">
          <input
            type="search"
            className="text-input lookup-input"
            maxLength={45}
            placeholder="输入英文或中文查词（试搜 empathy、exacerbate、meticulous 或任意英文词）..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          {query ? (
            <button
              type="button"
              className="btn btn--ghost"
              onClick={() => setQuery('')}
            >
              清空
            </button>
          ) : null}
        </div>

        {/* 快速试搜标签 */}
        {!query ? (
          <div className="lookup-quick-tags">
            <span className="muted-text">快速试搜：</span>
            {['exacerbate', 'meticulous', 'unprecedented', 'corroborate', 'ubiquitous', 'empathy'].map(
              (sample) => (
                <button
                  key={sample}
                  type="button"
                  className="goal-chip"
                  onClick={() => setQuery(sample)}
                >
                  {sample}
                </button>
              )
            )}
          </div>
        ) : null}
      </div>

      {notice ? (
        <div className="lookup-notice-bar" role="status">
          <span>{notice}</span>
          {onStartPriorityStudy ? (
            <button
              type="button"
              className="btn btn--primary btn--sm"
              onClick={onStartPriorityStudy}
            >
              立即开始背词 →
            </button>
          ) : null}
        </div>
      ) : null}

      {error ? (
        <div className="form-alert form-alert--error" role="alert">
          {error}
        </div>
      ) : null}

      {/* 我的当前优先计划 / 自选扩充词条带 */}
      {result.myPlanWords?.length > 0 ? (
        <div className="my-plan-card">
          <div className="my-plan-card__head">
            <div>
              <span className="pill pill--sage">已加入我的学习计划 · {result.myPlanWords.length} 词</span>
              <span className="muted-text my-plan-sub">
                带“今日优先”的词将在点击「开始背词」时排在第 1 位优先巩固
              </span>
            </div>
            {onStartPriorityStudy ? (
              <button
                type="button"
                className="btn btn--primary btn--sm"
                onClick={onStartPriorityStudy}
              >
                去背计划词 →
              </button>
            ) : null}
          </div>

          <div className="my-plan-chips">
            {result.myPlanWords.map((w) => (
              <div key={w.id} className="plan-word-pill">
                <button
                  type="button"
                  className="plan-word-pill__speak"
                  onClick={() => handleSpeakWord(w.word)}
                  title="点击听发音"
                >
                  <strong>{w.word}</strong>
                  <span>{w.meaningZh.slice(0, 10)}</span>
                </button>
                {w.progress?.isPinned ? (
                  <em className="plan-word-pill__tag">今日优先</em>
                ) : (
                  <em className="plan-word-pill__tag plan-word-pill__tag--custom">自选扩充</em>
                )}
                <button
                  type="button"
                  className="plan-word-pill__remove"
                  disabled={busyKey === `rm-${w.id}`}
                  onClick={() => handleRemovePlan(w)}
                  title={w.isCustom ? '移出学习计划' : '取消今日插队'}
                >
                  ×
                </button>
              </div>
            ))}
          </div>
        </div>
      ) : null}

      {loading ? (
        <div className="state-card">
          <div className="spinner" />
          <p>正在检索六级核心词库与超纲学术拓展词典...</p>
        </div>
      ) : (
        <>
          {/* 1. 纲内/已入库词汇命中 */}
          {result.inLibrary?.length > 0 ? (
            <div className="lookup-section">
              <h3 className="lookup-section__title">
                当前学习词库命中（{result.inLibrary.length} 词 · 支持插队到今日首位提前学）
              </h3>
              <div className="lookup-grid">
                {result.inLibrary.map((item) => {
                  const st = STATUS_META[item.progress?.status] || STATUS_META.new;
                  const canSpeak = hasBuiltInWordAudio(item.word) || nativeTtsReady;
                  return (
                    <article key={item.id} className="lookup-item-card">
                      <div className="lookup-item-card__top">
                        <div>
                          <div className="lookup-item-card__badges">
                            <span className={`pill ${item.isCustom ? 'pill--amber' : 'pill--sage'}`}>
                              {item.isCustom ? item.cefrTag || '超纲自选' : `纲内 · ${item.cefrTag}`}
                            </span>
                            <span className={`status-tag status-tag--${st.tone}`}>
                              {st.label} {item.progress?.familiarity ?? 0}%
                            </span>
                            {item.progress?.isPinned ? (
                              <span className="pill pill--danger">已排今日首位</span>
                            ) : null}
                          </div>
                          <div className="lookup-word-line">
                            <h4>{item.word}</h4>
                            <span className="syllable-pill">{getWordSyllables(item.word)}</span>
                            <span className="phonetic">
                              {accent === 'uk' ? item.phoneticUk : item.phoneticUs}
                            </span>
                            {canSpeak ? (
                              <button
                                type="button"
                                className={`btn btn--ghost btn--sm ${
                                  speakingWord === item.word ? 'speak-btn--playing' : ''
                                }`}
                                onClick={() => handleSpeakWord(item.word)}
                              >
                                {speakingWord === item.word ? '发音中' : '发音'}
                              </button>
                            ) : null}
                          </div>
                        </div>

                        <div className="lookup-item-card__action">
                          {item.progress?.isPinned ? (
                            <button
                              type="button"
                              className="btn btn--ghost btn--sm"
                              disabled={busyKey === `rm-${item.id}`}
                              onClick={() => handleRemovePlan(item)}
                            >
                              {item.isCustom ? '移出计划' : '取消插队'}
                            </button>
                          ) : (
                            <button
                              type="button"
                              className="btn btn--primary btn--sm"
                              disabled={busyKey === `lib-${item.id}`}
                              onClick={() => handlePinExisting(item)}
                            >
                              {busyKey === `lib-${item.id}` ? '安排中...' : '⚡ 插队今日优先学'}
                            </button>
                          )}
                        </div>
                      </div>

                      <p className="lookup-meaning">
                        <span className="pos-badge">{item.pos}</span> {item.meaningZh}
                      </p>

                      <p className="lookup-example">
                        {highlightWordParts(item.exampleEn, item.word).map((part) =>
                          part.match ? (
                            <mark key={part.key} className="word-highlight">
                              {part.text}
                            </mark>
                          ) : (
                            <React.Fragment key={part.key}>{part.text}</React.Fragment>
                          )
                        )}
                      </p>
                      <p className="lookup-example-zh">{item.exampleZh}</p>
                    </article>
                  );
                })}
              </div>
            </div>
          ) : null}

          {/* 2. 超纲高频拓展词典命中（或默认精选推荐） */}
          {result.extendedMatches?.length > 0 ? (
            <div className="lookup-section">
              <h3 className="lookup-section__title">
                {query
                  ? `六级阅读超纲拓展词命中（${result.extendedMatches.length} 词 · 可一键并入学习计划）`
                  : '精选六级阅读高频超纲词（一键并入每日 SM-2 背词、脱图填空与 AI 串词）'}
              </h3>
              <div className="lookup-grid">
                {result.extendedMatches.map((item) => (
                  <article key={item.word} className="lookup-item-card lookup-item-card--extended">
                    <div className="lookup-item-card__top">
                      <div>
                        <div className="lookup-item-card__badges">
                          <span className="pill pill--amber">{item.cefrTag} · 未入计划</span>
                          <span className="pill pill--neutral">{item.topic}</span>
                        </div>
                        <div className="lookup-word-line">
                          <h4>{item.word}</h4>
                          <span className="syllable-pill">{getWordSyllables(item.word)}</span>
                          <span className="phonetic">
                            {accent === 'uk' ? item.phoneticUk : item.phoneticUs}
                          </span>
                          <button
                            type="button"
                            className={`btn btn--ghost btn--sm ${
                              speakingWord === item.word ? 'speak-btn--playing' : ''
                            }`}
                            onClick={() => handleSpeakWord(item.word)}
                          >
                            {speakingWord === item.word ? '发音中' : '清晰发音'}
                          </button>
                        </div>
                      </div>

                      <div className="lookup-item-card__action">
                        <button
                          type="button"
                          className="btn btn--primary btn--sm"
                          disabled={busyKey === `ext-${item.word}`}
                          onClick={() => handleAddExtended(item)}
                        >
                          {busyKey === `ext-${item.word}` ? '加入中...' : '➕ 加入学习计划'}
                        </button>
                      </div>
                    </div>

                    <p className="lookup-meaning">
                      <span className="pos-badge">{item.pos}</span> {item.meaningZh}
                    </p>
                    <p className="lookup-root">{item.rootBreakdown}</p>
                    <p className="lookup-example">
                      {highlightWordParts(item.exampleEn, item.word).map((part) =>
                        part.match ? (
                          <mark key={part.key} className="word-highlight">
                            {part.text}
                          </mark>
                        ) : (
                          <React.Fragment key={part.key}>{part.text}</React.Fragment>
                        )
                      )}
                    </p>
                    <p className="lookup-example-zh">{item.exampleZh}</p>
                  </article>
                ))}
              </div>
            </div>
          ) : null}

          {/* 3. 任意未收录超纲英文词：3 秒自建词卡并入学习计划 */}
          {result.canCreateCustom ? (
            <form className="custom-word-card" onSubmit={handleCreateCustomWord}>
              <div className="custom-word-card__head">
                <div>
                  <span className="pill pill--amber">自定义扩充超纲词</span>
                  <h3>将「{result.normalizedWord}」创建词卡并加入学习计划</h3>
                  <p className="muted-text">
                    填写中文释义即可一键并入今日 SM-2 背词队列、脱图填空题库与 AI 微短文词池。
                  </p>
                </div>
                <button
                  type="button"
                  className="btn btn--subtle btn--sm"
                  disabled={fetchingOpenDict}
                  onClick={handleFetchOpenDictHint}
                >
                  {fetchingOpenDict ? '检索中...' : '自动拉取音标与英文提示'}
                </button>
              </div>

              {openDictHint ? (
                <div className="form-alert form-alert--ok">{openDictHint}</div>
              ) : null}

              <div className="plan-form-grid">
                <label className="form-field">
                  <span>中文核心释义（必填）</span>
                  <input
                    type="text"
                    className="text-input"
                    maxLength={80}
                    placeholder="例如：协同作用；增效"
                    value={customMeaning}
                    onChange={(e) => setCustomMeaning(e.target.value)}
                    required
                  />
                </label>

                <label className="form-field">
                  <span>词性</span>
                  <select
                    className="text-input"
                    value={customPos}
                    onChange={(e) => setCustomPos(e.target.value)}
                  >
                    <option value="n.">n. 名词</option>
                    <option value="v.">v. 动词</option>
                    <option value="adj.">adj. 形容词</option>
                    <option value="adv.">adv. 副词</option>
                    <option value="n./v.">n./v. 兼类词</option>
                  </select>
                </label>

                <label className="form-field">
                  <span>归入六级话题</span>
                  <select
                    className="text-input"
                    value={customTopic}
                    onChange={(e) => setCustomTopic(e.target.value)}
                  >
                    {TOPIC_OPTIONS.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              <label className="form-field">
                <span>自定义英文语境例句（选填，留空将自动生成学术例句与脱图填空题）</span>
                <input
                  type="text"
                  className="text-input"
                  maxLength={220}
                  placeholder={`例如：Cross-team ${result.normalizedWord} accelerated the research project.`}
                  value={customExampleEn}
                  onChange={(e) => setCustomExampleEn(e.target.value)}
                />
              </label>

              <div className="plan-form-actions">
                <button
                  type="submit"
                  className="btn btn--primary"
                  disabled={busyKey === 'create-custom'}
                >
                  {busyKey === 'create-custom'
                    ? '正在并入计划...'
                    : `➕ 将 ${result.normalizedWord} 加入今日学习计划`}
                </button>
              </div>
            </form>
          ) : null}

          {query &&
          result.inLibrary?.length === 0 &&
          result.extendedMatches?.length === 0 &&
          !result.canCreateCustom ? (
            <div className="state-card">
              <h3>未找到匹配的中文或英文词条</h3>
              <p className="muted-text">
                可直接输入任意英文单词（如 synergy、serendipity），即可一键自建超纲词并加入今日学习计划。
              </p>
            </div>
          ) : null}
        </>
      )}
    </div>
  );
}
