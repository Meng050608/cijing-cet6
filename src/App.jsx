import React, { useEffect, useState } from 'react';
import { fetchHealth, fetchStatsSummary } from './api.js';
import LearnPage from './pages/LearnPage.jsx';
import PracticePage from './pages/PracticePage.jsx';
import ModulePlaceholderPage from './pages/ModulePlaceholderPage.jsx';

const NAV_ITEMS = [
  { key: 'learn', label: '今日背词', shortLabel: '背词' },
  { key: 'practice', label: '脱图实战', shortLabel: '实战' },
  { key: 'mistakes', label: '错词教练', shortLabel: '错词' },
  { key: 'stats', label: '看板与设置', shortLabel: '看板' },
];

function getRouteFromHash() {
  const raw = window.location.hash.replace(/^#\/?/, '').trim();
  return NAV_ITEMS.some((item) => item.key === raw) ? raw : 'learn';
}

export default function App() {
  const [route, setRoute] = useState(getRouteFromHash);
  const [health, setHealth] = useState(null);
  const [summary, setSummary] = useState(null);
  const [statusError, setStatusError] = useState('');
  const [practiceSeedWordIds, setPracticeSeedWordIds] = useState([]);

  useEffect(() => {
    const onHashChange = () => setRoute(getRouteFromHash());
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  useEffect(() => {
    let active = true;
    Promise.all([fetchHealth(), fetchStatsSummary()])
      .then(([healthData, summaryData]) => {
        if (!active) return;
        setHealth(healthData);
        setSummary(summaryData);
        setStatusError('');
      })
      .catch((err) => {
        if (!active) return;
        setStatusError(err.message || '后端连接异常');
      });
    return () => {
      active = false;
    };
  }, []);

  function handleSummaryUpdate(nextSummary) {
    if (!nextSummary) return;
    setSummary(nextSummary);
    setHealth((prev) =>
      prev
        ? {
            ...prev,
            totalWords: nextSummary.totalWords,
            dueCount: nextSummary.dueCount,
            reviewedToday: nextSummary.reviewedToday,
            dailyGoal: nextSummary.dailyGoal,
            accent: nextSummary.accent,
          }
        : prev
    );
  }

  function navigate(nextKey, options = {}) {
    if (Array.isArray(options.seedWordIds) && options.seedWordIds.length > 0) {
      setPracticeSeedWordIds(options.seedWordIds);
    }
    window.location.hash = `#/${nextKey}`;
  }

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="topbar__inner">
          <div className="brand">
            <span className="brand__mark" aria-hidden="true">词</span>
            <div>
              <div className="brand__name">词境 CET-6</div>
              <div className="brand__sub">六级 AI 语境背词 · 零广告原创版</div>
            </div>
          </div>

          <nav className="desktop-nav" aria-label="主导航">
            {NAV_ITEMS.map((item) => (
              <button
                key={item.key}
                type="button"
                className={`nav-btn ${route === item.key ? 'nav-btn--active' : ''}`}
                onClick={() => navigate(item.key)}
              >
                {item.label}
              </button>
            ))}
          </nav>

          <div className={`status-pill ${statusError ? 'status-pill--err' : 'status-pill--ok'}`}>
            <span className="status-dot" />
            {statusError ? (
              '后端未连接'
            ) : summary ? (
              <>
                <span>SQLite · {summary.totalWords} 词</span>
                <span className="status-pill__extra">
                  · 今日 {summary.reviewedToday}/{summary.dailyGoal}
                </span>
              </>
            ) : health ? (
              `SQLite · ${health.totalWords} 词`
            ) : (
              '连接中...'
            )}
          </div>
        </div>
      </header>

      <main className="main-content">
        {route === 'learn' ? (
          <LearnPage summary={summary} onSummaryUpdate={handleSummaryUpdate} onNavigate={navigate} />
        ) : route === 'practice' ? (
          <PracticePage
            summary={summary}
            seedWordIds={practiceSeedWordIds}
            onSummaryUpdate={handleSummaryUpdate}
            onNavigate={navigate}
          />
        ) : route === 'mistakes' ? (
          <ModulePlaceholderPage
            badge="计划于 v0.4 上线"
            title="错词本 & AI 易混词教练"
            subtitle="自动聚合标记“忘记/模糊”及实战答错的单词，针对六级高频易混词进行精准辨析。"
            milestones={[
              '按错误频次排序，一键发起错词专项重练',
              'AI 易混词对比卡片（如 alleviate / aggravate / elevate、empirical / imperial）',
              '重新掌握后自动更新 SQLite 遗忘曲线记忆状态',
            ]}
          />
        ) : (
          <ModulePlaceholderPage
            badge="计划于 v0.4–v0.5 上线"
            title="学习看板、本地配置与 MCP 智能体接入"
            subtitle="直观追踪六级背词进度，自由切换发音与 AI 引擎，并支持 MCP 协议接入外部 AI 智能体（加分项 B1）。"
            milestones={[
              '掌握分布统计、历史串词短文回看、每日目标词数调节',
              '本地偏好配置落库（不涉及真实账号体系与支付，100% 符合赛道三红线）',
              '内置 MCP Server 状态与接入配置指引，支持智能体直接调用查词、打卡与串词',
            ]}
          />
        )}
      </main>

      <nav className="mobile-nav" aria-label="移动端底部导航">
        {NAV_ITEMS.map((item) => (
          <button
            key={item.key}
            type="button"
            className={`mobile-nav__btn ${route === item.key ? 'mobile-nav__btn--active' : ''}`}
            onClick={() => navigate(item.key)}
          >
            {item.shortLabel}
          </button>
        ))}
      </nav>
    </div>
  );
}
