import React from 'react';

export default function ModulePlaceholderPage({ badge, title, subtitle, milestones }) {
  return (
    <section className="page-section">
      <div className="placeholder-card">
        <span className="pill pill--amber">{badge}</span>
        <h1 className="placeholder-title">{title}</h1>
        <p className="placeholder-desc">{subtitle}</p>
        <ul className="milestone-list">
          {milestones.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      </div>
    </section>
  );
}
