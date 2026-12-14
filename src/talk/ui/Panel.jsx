import { useTalk } from '../context/talkStore.js'
import { Controls } from './Controls.jsx'

export function Panel({ fallbackMode = false }) {
  const { slide, index, total, showNotes, toggleNotes } = useTalk()

  const accentClass = `talk-accent-${slide.accent || 'teal'}`

  return (
    <main className={`talk-panel ${accentClass} ${fallbackMode ? 'talk-panel-fallback' : ''}`}>
      <div className="talk-panel-scroll">
        <header className="talk-slide-header">
          <div className="talk-eyebrow-row">
            <span className="talk-eyebrow">{slide.eyebrow}</span>
            <span className="talk-slide-num" aria-hidden="true">
              {String(index + 1).padStart(2, '0')} / {String(total).padStart(2, '0')}
            </span>
          </div>
          <h1 className="talk-title">{slide.title}</h1>
          {slide.subtitle && <p className="talk-subtitle">{slide.subtitle}</p>}
          {slide.lead && <p className="talk-lead">{slide.lead}</p>}
          {slide.meta && <p className="talk-meta">{slide.meta}</p>}
        </header>

        {/* Cards grid (Speaker, Architectures, Prod Loop, Takeaways) */}
        {slide.cards && (
          <div className="talk-cards" role="list">
            {slide.cards.map((card) => (
              <article key={card.heading} className="talk-card" role="listitem">
                <span className="talk-card-period">{card.period}</span>
                <h2 className="talk-card-heading">{card.heading}</h2>
                <p className="talk-card-detail">{card.detail}</p>
              </article>
            ))}
          </div>
        )}

        {/* Pipeline steps (Plan, Case Study) */}
        {slide.pipeline && (
          <ol className="talk-pipeline">
            {slide.pipeline.map((item) => (
              <li
                key={item.step}
                className={`talk-pipe-pill ${item.group === 'part2' ? 'is-amber' : 'is-teal'}`}
              >
                {item.step}
              </li>
            ))}
          </ol>
        )}

        {slide.splitNote && (
          <div className="talk-split-notes">
            {slide.splitNote.map((s) => (
              <div key={s.label} className={`talk-split-item is-${s.tone}`}>
                <strong>{s.label}</strong>
                <span>{s.text}</span>
              </div>
            ))}
          </div>
        )}

        {/* Key numeric stats (Dataset, Confusion Matrix) */}
        {slide.stats && (
          <dl className="talk-stats-grid">
            {slide.stats.map((st) => (
              <div key={st.label} className="talk-stat-card">
                <dt>{st.label}</dt>
                <dd>{st.value}</dd>
              </div>
            ))}
          </dl>
        )}

        {/* Metrics list (Slide 7) */}
        {slide.metrics && (
          <ul className="talk-metrics-list" role="list">
            {slide.metrics.map((m) => (
              <li key={m.name} className="talk-metric-row">
                <div className="talk-metric-head">
                  <span className="talk-metric-name">{m.name}</span>
                  <span className="talk-metric-val">{m.value}</span>
                </div>
                <span className="talk-metric-formula">{m.formula}</span>
              </li>
            ))}
          </ul>
        )}

        {/* Standard bullets */}
        {slide.bullets && (
          <ul className="talk-bullets">
            {slide.bullets.map((b) => (
              <li key={b}>{b}</li>
            ))}
          </ul>
        )}

        {/* Code snippet (FastAPI) */}
        {slide.code && (
          <pre className="talk-code" tabIndex={0} aria-label="FastAPI deployment code snippet">
            <code>{slide.code}</code>
          </pre>
        )}

        {/* Contact details (Slide 31) */}
        {slide.contact && (
          <dl className="talk-contact-list">
            {slide.contact.map((c) => (
              <div key={c.label} className="talk-contact-row">
                <dt>{c.label}</dt>
                <dd>{c.value}</dd>
              </div>
            ))}
          </dl>
        )}

        {/* Callout banner */}
        {slide.callout && <p className="talk-callout">{slide.callout}</p>}

        {/* Chips (Cover, Closing) */}
        {slide.chips && (
          <div className="talk-chips">
            {slide.chips.map((ch) => (
              <span key={ch} className="talk-chip">
                {ch}
              </span>
            ))}
          </div>
        )}

        {/* Interactive slide controls */}
        {slide.interaction && <Controls interaction={slide.interaction} />}

        {/* Optional speaker notes drawer */}
        {showNotes && (
          <aside className="talk-notes" aria-label="Speaker notes">
            <div className="talk-notes-header">
              <span>Speaker Notes (N to hide)</span>
              <button type="button" className="talk-notes-close" onClick={toggleNotes}>
                Hide
              </button>
            </div>
            <p>{slide.notes}</p>
          </aside>
        )}
      </div>
    </main>
  )
}
