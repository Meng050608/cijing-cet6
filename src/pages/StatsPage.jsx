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
  passage: { label: 'AI 串词', pill: 'pill--amber' },
  mistake_retry: { label: '错词重练', pill: 'pill--danger' },
};

export default function StatsPage({ summary, onSummaryUpdate, onNavigate }) {
  // 子页视图：hub（一屏看板主页） | schedule（复习排期） | trail（最近练习轨迹） | settings（学习偏好设置） | dev（本地开发者与 MCP 扩展）
  const [view, setView] = useState('hub');

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [dashboard, setDashboard] = useState(null);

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

  function goView(nextView) {
    setSaveError('');
    setSaveSuccess('');
    setView(nextView);
    window.scrollTo({ top: 0, behavior: 'auto' });
  }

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
        clearKey ? '已清除本地接口密钥并更新配置' : '学习偏好已保存'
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
  const activeMistakes = s.activeMistakeCount ?? s.mistakeCount ?? 0;
  const sessionStats = dashboard?.sessionStats || {
    totalQuizzes: 0,
    totalPassages: 0,
    totalMistakeRetries: 0,
    avgQuizAccuracy: 0,
  };
  const totalPracticeCount =
    sessionStats.totalQuizzes + sessionStats.totalPassages + sessionStats.totalMistakeRetries;
  const studyPercent = totalWords > 0 ? Math.round((studiedWords / totalWords) * 100) : 0;
  const upcomingReviews = dashboard?.upcomingReviews || [];
  const recentSessions = dashboard?.recentSessions || [];

  // ==================== 子页 1：记忆曲线复习排期 ====================
  if (view === 'schedule') {
    return (
      <section className="subpage-shell">
        <div className="subpage-topbar">
          <button type="button" className="btn btn--sm btn--ghost" onClick={() => goView('hub')}>
            ← 返回看板
          </button>
          <h2 className="subpage-topbar__title">复习排期（{upcomingReviews.length}）</h2>
          <button
            type="button"
            className="btn btn--sm btn--subtle"
            onClick={() => onNavigate && onNavigate('learn')}
          >
            去背词 →
          </button>
        </div>

        <div className="card stats-section-card">
          <p className="muted-text" style={{ margin: '0 0 10px' }}>
            按记忆曲线下次复习时间从近到远排序
          </p>
          {upcomingReviews.length === 0 ? (
            <div className="stats-empty-inline">
              <p className="muted-text">尚未产生已学单词排期，前往「背词」开启首轮记忆曲线吧。</p>
            </div>
          ) : (
            <div className="upcoming-list">
              {upcomingReviews.map((item) => {
                const st = STATUS_META[item.status] || STATUS_META.learning;
                return (
                  <div key={item.id} className="upcoming-item">
                    <div>
                      <strong>{item.word}</strong>{' '}
                      <span className="muted-text">{item.meaningZh}</span>
                    </div>
                    <div className="upcoming-item__meta">
                      <span className={`status-tag status-tag--${st.tone}`}>
                        {st.label} {item.familiarity}%
                      </span>
                      <span className="muted-text" style={{ fontSize: 12 }}>
                        {item.isDue ? '已到期' : formatShortTime(item.nextReviewAt)}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>
    );
  }

  // ==================== 子页 2：最近练习轨迹 ====================
  if (view === 'trail') {
    return (
      <section className="subpage-shell">
        <div className="subpage-topbar">
          <button type="button" className="btn btn--sm btn--ghost" onClick={() => goView('hub')}>
            ← 返回看板
          </button>
          <h2 className="subpage-topbar__title">最近练习轨迹（{totalPracticeCount}）</h2>
          <button
            type="button"
            className="btn btn--sm btn--subtle"
            onClick={() => onNavigate && onNavigate('practice')}
          >
            去实战 →
          </button>
        </div>

        <div className="card stats-section-card">
          <div className="compact-mini-stats" style={{ marginBottom: 12 }}>
            <div className="compact-mini-stat">
              <span>语境填空</span>
              <strong>{sessionStats.totalQuizzes} 次</strong>
            </div>
            <div className="compact-mini-stat">
              <span>AI 串词</span>
              <strong>{sessionStats.totalPassages} 篇</strong>
            </div>
            <div className="compact-mini-stat">
              <span>错词重练</span>
              <strong>{sessionStats.totalMistakeRetries} 次</strong>
            </div>
          </div>

          {recentSessions.length === 0 ? (
            <div className="stats-empty-inline">
              <p className="muted-text">还没有练习记录，去完成一次语境填空或生成微短文吧。</p>
            </div>
          ) : (
            <div className="upcoming-list">
              {recentSessions.map((item) => {
                const meta = SESSION_TYPE_META[item.sessionType] || {
                  label: '练习',
                  pill: 'pill--neutral',
                };
                return (
                  <div key={item.id} className="upcoming-item">
                    <div>
                      <span className={`pill ${meta.pill}`} style={{ marginRight: 6 }}>
                        {meta.label}
                      </span>
                      <strong>{item.topic}</strong>
                    </div>
                    <div className="upcoming-item__meta">
                      <span>
                        {item.sessionType === 'passage'
                          ? `${item.total} 词`
                          : `${item.score}/${item.total}`}
                      </span>
                      <span className="muted-text" style={{ fontSize: 12 }}>
                        {formatShortTime(item.createdAt)}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>
    );
  }

  // ==================== 子页 3：学习偏好设置（干净只留 3 项学生设置） ====================
  if (view === 'settings') {
    return (
      <section className="subpage-shell">
        <div className="subpage-topbar">
          <button type="button" className="btn btn--sm btn--ghost" onClick={() => goView('hub')}>
            ← 返回看板
          </button>
          <h2 className="subpage-topbar__title">学习偏好设置</h2>
          <span style={{ width: 64 }} />
        </div>

        <form className="card stats-section-card" onSubmit={(e) => handleSaveSettings(e, false)}>
          <div className="stats-section-head">
            <div>
              <h3 className="section-subtitle">个人背词设置</h3>
              <p className="muted-text">修改后自动保存，立即同步至背词队列与发音设置。</p>
            </div>
            <span className="pill pill--sage">自动保存</span>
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
                  setSaveSuccess('已重置本机进度，可重新体验首学流程');
                  loadAll();
                }}
              >
                重置本机进度
              </button>
            ) : null}
          </div>
        </form>
      </section>
    );
  }

  // ==================== 子页 4：本地开发者与 MCP 协议扩展（仅本地全栈模式可进） ====================
  if (view === 'dev' && !browserMode) {
    return (
      <section className="subpage-shell">
        <div className="subpage-topbar">
          <button type="button" className="btn btn--sm btn--ghost" onClick={() => goView('hub')}>
            ← 返回看板
          </button>
          <h2 className="subpage-topbar__title">开发者与 MCP 扩展</h2>
          <button type="button" className="btn btn--sm btn--subtle" onClick={loadAll}>
            同步数据
          </button>
        </div>

        <div className="card stats-section-card">
          <div className="stats-section-head">
            <div>
              <div className="hero-badges">
                <span className="pill pill--sage">
                  {dashboard?.mcpStatus?.enabled ? 'MCP Server 已就绪' : 'MCP 检测中'}
                </span>
                <span className="pill pill--neutral">
                  共享库：{dashboard?.mcpStatus?.dbFile || 'data/cijing.db'}
                </span>
                <span className="pill pill--amber">
                  MCP 短文：{dashboard?.mcpStatus?.mcpSessionsCount ?? 0} 篇
                </span>
              </div>
              <h3 className="section-subtitle" style={{ marginTop: 8 }}>
                MCP 智能体协议接入
              </h3>
              <p className="muted-text">
                通过 stdio MCP 暴露 5 个受控学习工具与 2 个只读资源，与网页端共享同一 SQLite 数据库。
              </p>
            </div>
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
              <pre className="mcp-config-pre">{dashboard?.mcpStatus?.clientConfigJson || ''}</pre>
              <p className="muted-text" style={{ margin: 0, fontSize: 12.5 }}>
                终端一键实测：<code>{dashboard?.mcpStatus?.verifyCommand || 'npm run mcp:verify'}</code>
              </p>
            </div>
          </div>
        </div>

        <form className="card stats-section-card" onSubmit={(e) => handleSaveSettings(e, false)}>
          <div className="stats-section-head">
            <div>
              <h3 className="section-subtitle">可选外部大模型兼容接口</h3>
              <p className="muted-text">默认免 Key 离线运行；密钥仅存本机，绝不明文回传。</p>
            </div>
            <span className={`pill ${hasApiKey ? 'pill--sage' : 'pill--neutral'}`}>
              {hasApiKey ? '已存本地密钥' : '内置引擎'}
            </span>
          </div>

          <div className="llm-config-grid">
            <label className="plan-field">
              <span>默认 AI 引擎</span>
              <select
                className="text-input"
                value={aiMode}
                onChange={(e) => setAiMode(e.target.value)}
              >
                <option value="builtin">内置离线引擎（推荐）</option>
                <option value="custom_llm">标准大模型兼容接口</option>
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
              <span>接口密钥（API Key）</span>
              <input
                type="password"
                className="text-input"
                placeholder={hasApiKey ? '已保存密钥，留空不变' : '留空则用内置引擎'}
                value={llmApiKey}
                onChange={(e) => setLlmApiKey(e.target.value)}
              />
            </label>
          </div>

          {saveError ? <p className="form-error-text">{saveError}</p> : null}
          {saveSuccess ? <p className="form-ok-text">{saveSuccess}</p> : null}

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
                清除已存密钥
              </button>
            ) : null}
          </div>
        </form>
      </section>
    );
  }

  // ==================== 主页：一屏极简学习看板（核心总览 + 独立子页入口） ====================
  return (
    <section className="page-hub-stack">
      <div className="compact-hub-card">
        <div className="compact-hub-head">
          <div>
            <h1 className="compact-hub-title">{s.learnerName || '六级备考同学'} · 看板</h1>
            <p className="compact-hub-sub">
              {browserMode ? '独立进度 · 自动保存' : '本地持久化 · 免登录'}
            </p>
          </div>
          <button
            type="button"
            className="btn btn--sm btn--subtle"
            onClick={() => goView('settings')}
          >
            学习设置
          </button>
        </div>

        {loading ? (
          <div className="state-card" style={{ padding: 20 }}>
            <div className="spinner" />
            <p>正在汇总学习数据...</p>
          </div>
        ) : error ? (
          <div className="state-card state-card--error" style={{ padding: 20 }}>
            <p>{error}</p>
            <button type="button" className="btn btn--sm btn--primary" onClick={loadAll}>
              重试
            </button>
          </div>
        ) : (
          <>
            <div className="compact-kpi-2x2">
              <div className="compact-kpi-tile">
                <span>今日打卡</span>
                <strong>
                  {s.reviewedToday ?? 0} / {s.dailyGoal ?? 10}
                </strong>
                <small>到期复习 {s.dueCount ?? 0} 词</small>
              </div>
              <div className="compact-kpi-tile">
                <span>词库覆盖</span>
                <strong>
                  {studiedWords}/{totalWords}
                </strong>
                <small>已掌握 {masteredWords} 词 ({studyPercent}%)</small>
              </div>
              <div className="compact-kpi-tile">
                <span>平均熟练度</span>
                <strong className="text-sage">{avgFamiliarity}%</strong>
                <small>
                  测验正确率{' '}
                  {sessionStats.totalQuizzes > 0 ? `${sessionStats.avgQuizAccuracy}%` : '待首测'}
                </small>
              </div>
              <button
                type="button"
                className="compact-kpi-tile"
                style={{ textAlign: 'left', cursor: 'pointer' }}
                onClick={() => onNavigate && onNavigate('mistakes')}
              >
                <span>待攻克错词</span>
                <strong style={{ color: activeMistakes > 0 ? 'var(--danger)' : undefined }}>
                  {activeMistakes} 词
                </strong>
                <small style={{ color: 'var(--brand)' }}>前往错词教练 →</small>
              </button>
            </div>

            {/* 紧凑六大话题掌握进度 */}
            <div className="topic-compact-list" style={{ marginTop: 4 }}>
              {(dashboard?.topicBreakdown || []).map((row) => {
                const total = row.total || 1;
                const pMastered = (row.mastered / total) * 100;
                const pLearning = (row.learning / total) * 100;
                const pFuzzy = (row.fuzzy / total) * 100;
                return (
                  <div key={row.topic} className="topic-compact-row">
                    <div className="topic-compact-row__head">
                      <strong>{row.topic}</strong>
                      <span className="muted-text">
                        已学 {row.studied}/{row.total} · 掌握 {row.mastered}
                      </span>
                    </div>
                    <div className="topic-compact-bar" aria-hidden="true">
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
          </>
        )}
      </div>

      {/* 独立子页入口（点进去看长列表或设置，首页绝不臃肿） */}
      <div className="hub-entry-list">
        <button type="button" className="hub-entry-row" onClick={() => goView('schedule')}>
          <div className="hub-entry-row__left">
            <strong>记忆曲线复习排期</strong>
            <span>按到期时间查看即将复习的六级词汇</span>
          </div>
          <div className="hub-entry-row__right">
            <span>{upcomingReviews.length} 词</span>
            <span className="hub-entry-chevron">›</span>
          </div>
        </button>

        <button type="button" className="hub-entry-row" onClick={() => goView('trail')}>
          <div className="hub-entry-row__left">
            <strong>最近练习轨迹</strong>
            <span>语境填空、AI 串词与错词重练累计记录</span>
          </div>
          <div className="hub-entry-row__right">
            <span>{totalPracticeCount} 次</span>
            <span className="hub-entry-chevron">›</span>
          </div>
        </button>

        {!browserMode ? (
          <button type="button" className="hub-entry-row" onClick={() => goView('dev')}>
            <div className="hub-entry-row__left">
              <strong>开发者与 MCP 协议扩展</strong>
              <span>本地联调与答辩 B1 加分项演示入口</span>
            </div>
            <div className="hub-entry-row__right">
              <span>{dashboard?.mcpStatus?.enabled ? '已就绪' : '检测中'}</span>
              <span className="hub-entry-chevron">›</span>
            </div>
          </button>
        ) : null}
      </div>
    </section>
  );
}
