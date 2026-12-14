import { useCallback, useEffect, useState } from 'react'
import { useTalk } from '../context/talkStore.js'
import { SLIDES } from '../slides.js'

export function BottomBar() {
  const {
    index,
    total,
    next,
    prev,
    go,
    showNotes,
    toggleNotes,
    calmMode,
    toggleCalmMode,
  } = useTalk()

  const [isFullscreen, setIsFullscreen] = useState(false)

  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement))
    }
    document.addEventListener('fullscreenchange', onFsChange)
    return () => document.removeEventListener('fullscreenchange', onFsChange)
  }, [])

  const toggleFullscreen = useCallback(async () => {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen?.()
      } else {
        await document.exitFullscreen?.()
      }
    } catch {
      // Fullscreen may be blocked in embedded iframes; ignore safely
    }
  }, [])

  return (
    <nav className="talk-bottom-bar" aria-label="Slide controls">
      <div className="talk-bar-left">
        <button
          type="button"
          className="talk-bar-btn"
          onClick={prev}
          disabled={index === 0}
          aria-label="Previous slide"
        >
          ← Prev
        </button>
        <span className="talk-counter" aria-label={`Slide ${index + 1} of ${total}`}>
          {index + 1} / {total}
        </span>
        <button
          type="button"
          className="talk-bar-btn talk-bar-btn-primary"
          onClick={next}
          disabled={index === total - 1}
          aria-label="Next slide"
        >
          Next →
        </button>
      </div>

      {/* Clickable progress ticks across all 31 slides */}
      <div className="talk-ticks" role="group" aria-label="Slide progress">
        {SLIDES.map((s, i) => {
          const isCurrent = i === index
          const isPast = i < index
          return (
            <button
              key={s.id}
              type="button"
              className={`talk-tick tone-${s.accent} ${isCurrent ? 'is-current' : ''} ${isPast ? 'is-past' : ''}`}
              aria-label={`Go to slide ${i + 1}: ${s.title}`}
              aria-current={isCurrent ? 'step' : undefined}
              onClick={() => go(i)}
            />
          )
        })}
      </div>

      <div className="talk-bar-right">
        <button
          type="button"
          className={`talk-bar-btn ${showNotes ? 'is-active' : ''}`}
          aria-pressed={showNotes}
          onClick={toggleNotes}
        >
          Notes
        </button>
        <button
          type="button"
          className={`talk-bar-btn ${calmMode ? 'is-active' : ''}`}
          aria-pressed={calmMode}
          onClick={toggleCalmMode}
        >
          Calm
        </button>
        <button
          type="button"
          className={`talk-bar-btn ${isFullscreen ? 'is-active' : ''}`}
          aria-pressed={isFullscreen}
          onClick={toggleFullscreen}
          aria-label={isFullscreen ? 'Exit full screen' : 'Enter full screen'}
        >
          {isFullscreen ? 'Exit FS' : 'Full screen'}
        </button>
      </div>
    </nav>
  )
}
