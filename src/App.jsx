import React, { useEffect, useState } from 'react';
import { fetchHealth, fetchStatsSummary, isBrowserStandaloneMode } from './api.js';
import LearnPage from './pages/LearnPage.jsx';
import PracticePage from './pages/PracticePage.jsx';
import MistakesPage from './pages/MistakesPage.jsx';
import StatsPage from './pages/StatsPage.jsx';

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
                <span>
                  {health?.runtimeMode === 'offline_file'
                    ? '离线体验版'
                    : isBrowserStandaloneMode() || health?.runtimeMode === 'browser_demo'
                      ? '在线体验版'
                      : 'SQLite'}{' '}
                  · {summary.totalWords} 词
                </span>
                <span className="status-pill__extra">
                  · 今日 {summary.reviewedToday}/{summary.dailyGoal}
                </span>
              </>
            ) : health ? (
              `${isBrowserStandaloneMode() ? '在线体验版' : 'SQLite'} · ${health.totalWords} 词`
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
          <MistakesPage
            summary={summary}
            onSummaryUpdate={handleSummaryUpdate}
            onNavigate={navigate}
          />
        ) : (
          <StatsPage
            summary={summary}
            onSummaryUpdate={handleSummaryUpdate}
            onNavigate={navigate}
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
