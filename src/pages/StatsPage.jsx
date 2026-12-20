import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  fetchDashboardStats,
  fetchSettings,
  isBrowserStandaloneMode,
  resetBrowserDemoData,
  updateSettings,
} from '../api.js';
import { STATUS_META, formatShortTime } from '../utils/speech.js';

const SESSION_TYPE_META = {
  quiz: { label: '语境填空', pill: 'pill--sage' },
  passage: { label: 'AI 串词微短文', pill: 'pill--amber' },
  mistake_retry: { label: '错词重练', pill: 'pill--danger' },
};

export default function StatsPage({ summary, onSummaryUpdate, onNavigate }) {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [dashboard, setDashboard] = useState(null);

  // 本地偏好与可选标准大模型兼容接口表单
  const [learnerName, setLearnerName] = useState(summary?.learnerName || '六级备考同学');
  const [dailyGoal, setDailyGoal] = useState(String(summary?.dailyGoal || 10));
  const [accent, setAccent] = useState(summary?.accent || 'us');
  const [aiMode, setAiMode] = useState(summary?.aiMode || 'builtin');
  const [llmBaseUrl, setLlmBaseUrl] = useState('');
  const [llmModel, setLlmModel] = useState('');
  const [llmApiKey, setLlmApiKey] = useState('');
  const [hasApiKey, setHasApiKey] = useState(Boolean(summary?.hasApiKey));

  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState('');
  const [saveSuccess, setSaveSuccess] = useState('');
  const [mcpCopied, setMcpCopied] = useState(false);
  const browserMode = isBrowserStandaloneMode();
  const onSummaryUpdateRef = useRef(onSummaryUpdate);
  useEffect(() => {
    onSummaryUpdateRef.current = onSummaryUpdate;
  }, [onSummaryUpdate]);

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [dashData, settingsData] = await Promise.all([
        fetchDashboardStats(),
        fetchSettings(),
      ]);
      setDashboard(dashData);
      if (dashData?.summary && onSummaryUpdateRef.current) {
        onSummaryUpdateRef.current(dashData.summary);
      }
      if (settingsData) {
        setLearnerName(settingsData.learnerName || '六级备考同学');
        setDailyGoal(String(settingsData.dailyGoal || 10));
        setAccent(settingsData.accent || 'us');
        setAiMode(settingsData.aiMode || 'builtin');
        setLlmBaseUrl(settingsData.llmBaseUrl || '');
        setLlmModel(settingsData.llmModel || '');
        setHasApiKey(Boolean(settingsData.hasApiKey));
      }
    } catch (err) {
      setError(err.message || '加载学习看板数据失败');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  async function handleSaveSettings(e, clearKey = false) {
    if (e) e.preventDefault();
    if (saving) return;

    setSaveError('');
    setSaveSuccess('');

    const trimmedName = learnerName.trim();
    if (!trimmedName) {
      setSaveError('学习称呼不能为空，请输入 1–20 个字符');
      return;
    }
    if (trimmedName.length > 20) {
      setSaveError('学习称呼长度请控制在 20 个字符以内');
      return;
    }
    const goalNum = Number(dailyGoal);
    if (!Number.isInteger(goalNum) || goalNum < 5 || goalNum > 30) {
      setSaveError('每日背词目标需为 5 到 30 之间的整数');
      return;
    }
    const trimmedUrl = llmBaseUrl.trim();
    if (trimmedUrl && !/^https?:\/\/.+/i.test(trimmedUrl)) {
      setSaveError('兼容接口地址需以 http:// 或 https:// 开头');
      return;
    }

    setSaving(true);
    try {
      const data = await updateSettings({
        learnerName: trimmedName,
        dailyGoal: goalNum,
        accent,
        aiMode,
        llmBaseUrl: trimmedUrl,
        llmModel: llmModel.trim(),
        ...(clearKey
          ? { clearApiKey: true }
          : llmApiKey.trim()
            ? { llmApiKey: llmApiKey.trim() }
            : {}),
      });
      setHasApiKey(Boolean(data.hasApiKey));
      setLlmApiKey('');
        setSaveSuccess(
          clearKey
            ? '已清除本地接口密钥并更新配置'
            : browserMode
              ? '学习偏好已保存至本机浏览器'
              : '学习偏好与接口配置已保存'
        );
      if (data.summary && onSummaryUpdate) {
        onSummaryUpdate(data.summary);
      }
      await loadAll();
    } catch (err) {
      setSaveError(err.message || '保存设置失败');
    } finally {
      setSaving(false);
    }
  }

  const s = dashboard?.summary || summary || {};
  const totalWords = s.totalWords ?? 2947;
  const studiedWords = s.studiedWords ?? 0;
  const masteredWords = s.mastered ?? 0;
  const avgFamiliarity = s.avgFamiliarity ?? 0;
  const sessionStats = dashboard?.sessionStats || {
    totalQuizzes: 0,
    totalPassages: 0,
    totalMistakeRetries: 0,
    avgQuizAccuracy: 0,
  };
  const studyPercent = totalWords > 0 ? Math.round((studiedWords / totalWords) * 100) : 0;

  return (
    <section className="page-section">
      {/* 顶部横幅 */}
      <div className="hero-banner">
        <div>
          <div className="hero-badges">
            <span className="pill pill--sage">{s.learnerName || '六级备考同学'} · 本地学习空间</span>
            <span className="pill pill--neutral">
              {browserMode
                ? '在线/离线独立体验版 · 浏览器本地存储（各人进度互不干扰）'
                : '零账号零广告 · SQLite 持久化'}
            </span>
          </div>
          <h1 className="hero-title">学习数据看板与本地偏好设置</h1>
          <p className="hero-desc">
            {browserMode
              ? `实时汇总六级大纲词库（${totalWords} 词）的掌握分布、SM-2 遗忘曲线复习排期与实战轨迹，随时调整每日背词目标与口音偏好。`
              : `实时汇总六级大纲词库（${totalWords} 词）的掌握分布、SM-2 遗忘曲线复习排期与实战轨迹，并统一管理本地偏好与开发者扩展。`}
          </p>
        </div>

        <div className="metric-strip">
          <div className="metric-box">
            <span className="metric-box__label">六级词库覆盖</span>
            <strong className="metric-box__value">
              {studiedWords} / {totalWords}（{studyPercent}%）
            </strong>
          </div>
          <div className="metric-box">
            <span className="metric-box__label">已稳固掌握</span>
            <strong className="metric-box__value">{masteredWords} 词</strong>
          </div>
          <div className="metric-box">
            <span className="metric-box__label">语境测验正确率</span>
            <strong className="metric-box__value metric-box__value--amber">
              {sessionStats.totalQuizzes > 0 ? `${sessionStats.avgQuizAccuracy}%` : '待首测'}
            </strong>
          </div>
        </div>
      </div>

      {loading ? (
        <div className="card state-card">
          <div className="spinner" />
          <p>正在汇总学习数据与话题掌握分布...</p>
        </div>
      ) : error ? (
        <div className="card state-card state-card--error">
          <h3>学习看板加载失败</h3>
          <p>{error}</p>
          <button type="button" className="btn btn--primary" onClick={loadAll}>
            重新加载看板
          </button>
        </div>
      ) : (
        <div className="practice-stack">
          {/* 4 项关键总览数字条 */}
          <div className="stats-kpi-grid">
            <div className="card stats-kpi-card">
              <span className="muted-text">今日打卡进度</span>
              <strong>
                {s.reviewedToday ?? 0} / {s.dailyGoal ?? 10} 词
              </strong>
              <small className="muted-text">到期复习待办：{s.dueCount ?? 0} 词</small>
            </div>
            <div className="card stats-kpi-card">
              <span className="muted-text">已学词平均熟练度</span>
              <strong className="text-sage">{avgFamiliarity}%</strong>
              <small className="muted-text">
                学习中 {s.learning ?? 0} · 模糊 {s.fuzzy ?? 0} · 已掌握 {s.mastered ?? 0}
              </small>
            </div>
            <div className="card stats-kpi-card">
              <span className="muted-text">实战与串词累计</span>
              <strong>
                {sessionStats.totalQuizzes + sessionStats.totalPassages + sessionStats.totalMistakeRetries} 次
              </strong>
              <small className="muted-text">
                填空 {sessionStats.totalQuizzes} · 短文 {sessionStats.totalPassages} · 错词重练 {sessionStats.totalMistakeRetries}
              </small>
            </div>
            <div className="card stats-kpi-card">
              <span className="muted-text">当前待攻克错词</span>
              <strong style={{ color: 'var(--danger)' }}>
                {s.activeMistakeCount ?? s.mistakeCount ?? 0} 词
              </strong>
              <button
                type="button"
                className="btn btn--sm btn--ghost"
                style={{ alignSelf: 'flex-start', marginTop: 4 }}
                onClick={() => onNavigate && onNavigate('mistakes')}
              >
                前往错词教练 →
              </button>
            </div>
          </div>

          {/* 六大六级话题掌握分布可视化 */}
          <div className="card stats-section-card">
            <div className="stats-section-head">
              <div>
                <h2 className="section-subtitle">六大话题掌握分布</h2>
                <p className="muted-text">已掌握 · 学习中 · 模糊 · 未学</p>
              </div>
              <button type="button" className="btn btn--sm btn--ghost" onClick={loadAll}>
                刷新数据
              </button>
            </div>

            <div className="topic-chart-list">
              {(dashboard?.topicBreakdown || []).map((row) => {
                const total = row.total || 1;
                const pMastered = (row.mastered / total) * 100;
                const pLearning = (row.learning / total) * 100;
                const pFuzzy = (row.fuzzy / total) * 100;
                return (
                  <div key={row.topic} className="topic-chart-row">
                    <div className="topic-chart-row__head">
                      <div>
                        <strong>{row.topic}</strong>
                        <span className="muted-text">
                          {' '}
                          · 已学 {row.studied}/{row.total} · 平均熟练度 {row.avgFamiliarity}%
                        </span>
                      </div>
                      <div className="topic-chart-row__tags">
                        {row.activeMistakes > 0 ? (
                          <span className="pill pill--danger">待攻克 {row.activeMistakes}</span>
                        ) : null}
                        <span className="muted-text">已掌握 {row.mastered}</span>
                      </div>
                    </div>
                    <div className="topic-stacked-bar" aria-hidden="true">
                      <span
                        className="topic-stacked-seg topic-stacked-seg--mastered"
                        style={{ width: `${pMastered}%` }}
                      />
                      <span
                        className="topic-stacked-seg topic-stacked-seg--learning"
                        style={{ width: `${pLearning}%` }}
                      />
                      <span
                        className="topic-stacked-seg topic-stacked-seg--fuzzy"
                        style={{ width: `${pFuzzy}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* 两栏：近期复习排期 + 最近学习轨迹 */}
          <div className="stats-two-col">
            <div className="card stats-section-card">
              <div className="stats-section-head">
                <div>
                  <h2 className="section-subtitle">遗忘曲线近期复习排期</h2>
                  <p className="muted-text">按 SM-2 下次复习时间从近到远排序</p>
                </div>
                <button
                  type="button"
                  className="btn btn--sm btn--subtle"
                  onClick={() => onNavigate && onNavigate('learn')}
                >
                  去背词 →
                </button>
              </div>

              {(dashboard?.upcomingReviews || []).length === 0 ? (
                <div className="stats-empty-inline">
                  <p className="muted-text">尚未产生已学单词排期，前往「今日背词」开启首轮记忆曲线吧。</p>
                </div>
              ) : (
                <div className="upcoming-list">
                  {dashboard.upcomingReviews.map((w) => {
                    const st = STATUS_META[w.status] || STATUS_META.learning;
                    return (
                      <div key={w.id} className="upcoming-item">
                        <div>
                          <strong>{w.word}</strong>
                          <span className="muted-text">
                            {' '}
                            {w.pos} {w.meaningZh}
                          </span>
                        </div>
                        <div className="upcoming-item__meta">
                          <span className={`status-tag status-tag--${st.tone}`}>
                            {st.label} {w.familiarity}%
                          </span>
                          <span className={w.isDue ? 'pill pill--amber' : 'muted-text'}>
                            {w.isDue ? '已到期' : formatShortTime(w.nextReviewAt)}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="card stats-section-card">
              <div className="stats-section-head">
                <div>
                  <h2 className="section-subtitle">最近练习轨迹</h2>
                  <p className="muted-text">语境填空、串词短文与错词重练记录</p>
                </div>
                <button
                  type="button"
                  className="btn btn--sm btn--subtle"
                  onClick={() => onNavigate && onNavigate('practice')}
                >
                  去实战 →
                </button>
              </div>

              {(dashboard?.recentSessions || []).length === 0 ? (
                <div className="stats-empty-inline">
                  <p className="muted-text">暂无实战、串词或错词重练记录，完成一次测验或生成一篇微短文即可在此追踪。</p>
                </div>
              ) : (
                <div className="upcoming-list">
                  {dashboard.recentSessions.map((item) => {
                    const meta = SESSION_TYPE_META[item.sessionType] || SESSION_TYPE_META.quiz;
                    return (
                      <div key={item.id} className="upcoming-item">
                        <div>
                          <div className="hero-badges">
                            <span className={`pill ${meta.pill}`}>{meta.label}</span>
                            <strong>{item.topic}</strong>
                          </div>
                          <p className="muted-text" style={{ margin: '4px 0 0', fontSize: 12.5 }}>
                            {item.words.slice(0, 5).join(' · ')}
                            {item.words.length > 5 ? ` 等 ${item.words.length} 词` : ''}
                          </p>
                        </div>
                        <div className="upcoming-item__meta">
                          <strong>
                            {item.sessionType === 'passage'
                              ? `${item.total} 词`
                              : `${item.score}/${item.total}`}
                          </strong>
                          <span className="muted-text">{formatShortTime(item.createdAt)}</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* 学习偏好设置（面向普通备考学生：清爽只留称呼、目标、口音） */}
          <form className="card stats-section-card" onSubmit={(e) => handleSaveSettings(e, false)}>
            <div className="stats-section-head">
              <div>
                <h2 className="section-subtitle">学习偏好设置</h2>
                <p className="muted-text">
                  免登录本地保存，调整后立即同步至背词队列与发音设置。
                </p>
              </div>
              <span className="pill pill--sage">免登录本地存储</span>
            </div>

            <div className="llm-config-grid">
              <label className="plan-field">
                <span>学习称呼（1–20 字符）</span>
                <input
                  type="text"
                  className="text-input"
                  maxLength={20}
                  value={learnerName}
                  onChange={(e) => setLearnerName(e.target.value)}
                />
              </label>

              <label className="plan-field">
                <span>每日背词目标（5–30 词）</span>
                <input
                  type="number"
                  className="text-input"
                  min={5}
                  max={30}
                  value={dailyGoal}
                  onChange={(e) => setDailyGoal(e.target.value)}
                />
              </label>

              <label className="plan-field">
                <span>默认朗读口音</span>
                <select
                  className="text-input"
                  value={accent}
                  onChange={(e) => setAccent(e.target.value)}
                >
                  <option value="us">美式发音（en-US）</option>
                  <option value="uk">英式发音（en-GB）</option>
                </select>
              </label>
            </div>

            {saveError ? <p className="form-error-text">{saveError}</p> : null}
            {saveSuccess ? <p className="form-ok-text">{saveSuccess}</p> : null}

            <div className="llm-config-actions" style={{ marginTop: 14 }}>
              <button type="submit" className="btn btn--primary" disabled={saving}>
                {saving ? '保存中...' : '保存学习偏好'}
              </button>
              {browserMode ? (
                <button
                  type="button"
                  className="btn btn--ghost"
                  onClick={() => {
                    const freshSummary = resetBrowserDemoData();
                    if (onSummaryUpdate) onSummaryUpdate(freshSummary);
                    setSaveSuccess('已重置本机浏览器演示进度，可重新体验首学流程');
                    loadAll();
                  }}
                >
                  重置本机演示进度
                </button>
              ) : null}
            </div>
          </form>

          {/* 开发者与 MCP 协议扩展抽屉（仅本地全栈模式可见且默认折叠，不干扰普通用户） */}
          {!browserMode ? (
            <details className="card stats-section-card dev-ext-drawer">
              <summary className="dev-ext-drawer__summary">
                <div>
                  <strong>开发者与 MCP 协议扩展</strong>
                  <span className="muted-text">本地联调 / 答辩演示 B1 加分项与可选外部接口时展开</span>
                </div>
                <span className="pill pill--sage">
                  {dashboard?.mcpStatus?.enabled ? 'MCP Server 已就绪' : 'MCP 检测中'}
                </span>
              </summary>

              <div className="dev-ext-drawer__body">
                {/* 1. MCP 智能体接入与一键配置（B1 加分项） */}
                <div className="dev-ext-section">
                  <div className="stats-section-head">
                    <div>
                      <div className="hero-badges">
                        <span className="pill pill--neutral">
                          共享数据库：{dashboard?.mcpStatus?.dbFile || 'data/cijing.db'}
                        </span>
                        <span className="pill pill--amber">
                          MCP 已写入短文：{dashboard?.mcpStatus?.mcpSessionsCount ?? 0} 篇
                        </span>
                      </div>
                      <h3 className="section-subtitle" style={{ marginTop: 8 }}>
                        MCP 智能体协议接入
                      </h3>
                      <p className="muted-text">
                        本地运行时通过 stdio MCP 暴露 5 个受控学习工具与 2 个只读资源，与网页端实时共享 SQLite 数据库（不开放任意 SQL，不暴露密钥）。
                      </p>
                    </div>
                    <button type="button" className="btn btn--sm btn--subtle" onClick={loadAll}>
                      同步智能体写入数据
                    </button>
                  </div>

                  <div className="mcp-two-col">
                    <div>
                      <strong className="mcp-col-title">受控业务工具（5 Tools）</strong>
                      <ul className="milestone-list">
                        {(dashboard?.mcpStatus?.readyTools || []).map((tool) => (
                          <li key={tool}>{tool}</li>
                        ))}
                      </ul>

                      {(dashboard?.mcpStatus?.resources || []).length > 0 ? (
                        <>
                          <strong className="mcp-col-title" style={{ marginTop: 12 }}>
                            只读资源（2 Resources）
                          </strong>
                          <ul className="milestone-list">
                            {dashboard.mcpStatus.resources.map((resItem) => (
                              <li key={resItem}>{resItem}</li>
                            ))}
                          </ul>
                        </>
                      ) : null}
                    </div>

                    <div className="mcp-config-box">
                      <div className="mcp-config-box__head">
                        <strong>标准 MCP 客户端接入配置（stdio）</strong>
                        <button
                          type="button"
                          className="btn btn--sm btn--primary"
                          onClick={() => {
                            const text = dashboard?.mcpStatus?.clientConfigJson || '';
                            if (text && navigator.clipboard?.writeText) {
                              navigator.clipboard.writeText(text).then(() => {
                                setMcpCopied(true);
                                setTimeout(() => setMcpCopied(false), 2200);
                              });
                            }
                          }}
                        >
                          {mcpCopied ? '已复制 JSON！' : '复制配置 JSON'}
                        </button>
                      </div>
                      <pre className="mcp-config-pre">
                        {dashboard?.mcpStatus?.clientConfigJson || ''}
                      </pre>
                      <p className="muted-text" style={{ margin: 0, fontSize: 12.5 }}>
                        终端一键实测命令：<code>{dashboard?.mcpStatus?.verifyCommand || 'npm run mcp:verify'}</code>
                      </p>
                    </div>
                  </div>
                </div>

                {/* 2. 可选外部标准大模型兼容接口配置 */}
                <form className="dev-ext-section" onSubmit={(e) => handleSaveSettings(e, false)}>
                  <div className="stats-section-head">
                    <div>
                      <h3 className="section-subtitle">可选外部大模型兼容接口</h3>
                      <p className="muted-text">
                        默认免 Key 离线运行；按需填写兼容接口地址与密钥后，密钥仅存本地 SQLite、绝不明文回传前端。
                      </p>
                    </div>
                    <span className={`pill ${hasApiKey ? 'pill--sage' : 'pill--neutral'}`}>
                      {hasApiKey ? '已保存本地密钥' : '默认免 Key 离线运行'}
                    </span>
                  </div>

                  <div className="llm-config-grid">
                    <label className="plan-field">
                      <span>默认 AI 串词与教练引擎</span>
                      <select
                        className="text-input"
                        value={aiMode}
                        onChange={(e) => setAiMode(e.target.value)}
                      >
                        <option value="builtin">内置免 Key 引擎（离线秒出，推荐）</option>
                        <option value="custom_llm">标准大模型兼容接口（需右侧配置）</option>
                      </select>
                    </label>

                    <label className="plan-field">
                      <span>兼容接口地址（Base URL）</span>
                      <input
                        type="url"
                        className="text-input"
                        placeholder="https://api.example.com/v1"
                        value={llmBaseUrl}
                        onChange={(e) => setLlmBaseUrl(e.target.value)}
                      />
                    </label>

                    <label className="plan-field">
                      <span>模型名称（Model）</span>
                      <input
                        type="text"
                        className="text-input"
                        placeholder="例如 chat-model"
                        value={llmModel}
                        onChange={(e) => setLlmModel(e.target.value)}
                      />
                    </label>
                  </div>

                  <div className="llm-config-grid" style={{ marginTop: 12 }}>
                    <label className="plan-field">
                      <span>接口密钥（API Key，只写不回显）</span>
                      <input
                        type="password"
                        className="text-input"
                        placeholder={hasApiKey ? '已保存密钥，留空不变' : '留空则用内置免 Key 引擎'}
                        value={llmApiKey}
                        onChange={(e) => setLlmApiKey(e.target.value)}
                      />
                    </label>
                  </div>

                  <div className="llm-config-actions" style={{ marginTop: 14 }}>
                    <button type="submit" className="btn btn--primary" disabled={saving}>
                      {saving ? '保存中...' : '保存接口配置'}
                    </button>
                    {hasApiKey ? (
                      <button
                        type="button"
                        className="btn btn--danger-soft"
                        disabled={saving}
                        onClick={(e) => handleSaveSettings(e, true)}
                      >
                        清除已保存密钥
                      </button>
                    ) : null}
                  </div>
                </form>
              </div>
            </details>
          ) : null}
        </div>
      )}
    </section>
  );
}
