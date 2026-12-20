import React, { Suspense, useCallback, useEffect, useState } from 'react';
import { fetchHealth, fetchStatsSummary, isBrowserStandaloneMode } from './api.js';
import LearnPage from './pages/LearnPage.jsx';

const loadPracticePage = () => import('./pages/PracticePage.jsx');
const loadMistakesPage = () => import('./pages/MistakesPage.jsx');
const loadStatsPage = () => import('./pages/StatsPage.jsx');

const PracticePage = React.lazy(loadPracticePage);
const MistakesPage = React.lazy(loadMistakesPage);
const StatsPage = React.lazy(loadStatsPage);

function preloadRouteChunk(routeKey) {
  if (routeKey === 'practice') loadPracticePage().catch(() => {});
  else if (routeKey === 'mistakes') loadMistakesPage().catch(() => {});
  else if (routeKey === 'stats') loadStatsPage().catch(() => {});
}

const NAV_ITEMS = [
  { key: 'learn', label: '今日背词', shortLabel: '背词' },
  { key: 'practice', label: '语境实战', shortLabel: '实战' },
  { key: 'mistakes', label: '错词教练', shortLabel: '错词' },
  { key: 'stats', label: '看板设置', shortLabel: '看板' },
];

function NavIcon({ name }) {
  if (name === 'learn') {
    return (
      <svg viewBox="0 0 24 24" className="mobile-nav__icon" aria-hidden="true">
        <path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v16H6.5A2.5 2.5 0 0 0 4 21.5V5.5Z" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
        <path d="M8 7h8M8 11h6" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      </svg>
    );
  }
  if (name === 'practice') {
    return (
      <svg viewBox="0 0 24 24" className="mobile-nav__icon" aria-hidden="true">
        <path d="M9 11l2.2 2.2L15.5 9" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
        <rect x="4" y="4" width="16" height="16" rx="3" fill="none" stroke="currentColor" strokeWidth="1.8" />
      </svg>
    );
  }
  if (name === 'mistakes') {
    return (
      <svg viewBox="0 0 24 24" className="mobile-nav__icon" aria-hidden="true">
        <circle cx="12" cy="12" r="8.5" fill="none" stroke="currentColor" strokeWidth="1.8" />
        <path d="M12 8v5M12 16h.01" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" className="mobile-nav__icon" aria-hidden="true">
      <path d="M5 19V11M12 19V6M19 19v-8" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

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
  const [immersiveStudy, setImmersiveStudy] = useState(false);

  useEffect(() => {
    const onHashChange = () => {
      const nextRoute = getRouteFromHash();
      setRoute(nextRoute);
      if (nextRoute !== 'learn') {
        setImmersiveStudy(false);
      }
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  useEffect(() => {
    let active = true;
    const loadInitial = () =>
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

    loadInitial();
    const onSyllabusReady = () => {
      fetchStatsSummary()
        .then((summaryData) => {
          if (active) setSummary(summaryData);
        })
        .catch(() => {});
    };
    window.addEventListener('cijing:syllabus-ready', onSyllabusReady);
    return () => {
      active = false;
      window.removeEventListener('cijing:syllabus-ready', onSyllabusReady);
    };
  }, []);

  const handleSummaryUpdate = useCallback((nextSummary) => {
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
  }, []);

  const navigate = useCallback((nextKey, options = {}) => {
    if (Array.isArray(options.seedWordIds) && options.seedWordIds.length > 0) {
      setPracticeSeedWordIds(options.seedWordIds);
    }
    if (nextKey !== 'learn') {
      setImmersiveStudy(false);
    }
    window.location.hash = `#/${nextKey}`;
    window.scrollTo(0, 0);
  }, []);

  const isImmersive = route === 'learn' && immersiveStudy;

  return (
    <div className={`app-shell ${isImmersive ? 'app-shell--immersive' : ''}`}>
      {!isImmersive ? (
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
                onMouseEnter={() => preloadRouteChunk(item.key)}
                onFocus={() => preloadRouteChunk(item.key)}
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
      ) : null}

      <main className={`main-content ${isImmersive ? 'main-content--immersive' : ''}`}>
        {route === 'learn' ? (
          <LearnPage
            summary={summary}
            immersive={isImmersive}
            onImmersiveChange={setImmersiveStudy}
            onSummaryUpdate={handleSummaryUpdate}
            onNavigate={navigate}
          />
        ) : (
          <Suspense
            fallback={
              <div className="state-card">
                <div className="spinner" />
                <p>正在加载页面...</p>
              </div>
            }
          >
            {route === 'practice' ? (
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
          </Suspense>
        )}
      </main>

      {!isImmersive ? (
        <nav className="mobile-nav" aria-label="移动端底部导航">
          {NAV_ITEMS.map((item) => (
            <button
              key={item.key}
              type="button"
              className={`mobile-nav__btn ${route === item.key ? 'mobile-nav__btn--active' : ''}`}
              onTouchStart={() => preloadRouteChunk(item.key)}
              onMouseEnter={() => preloadRouteChunk(item.key)}
              onClick={() => navigate(item.key)}
            >
              <NavIcon name={item.key} />
              <span>{item.shortLabel}</span>
            </button>
          ))}
        </nav>
      ) : null}
    </div>
  );
}
