import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { TalkProvider } from './context/TalkProvider.jsx'
import { useTalk } from './context/talkStore.js'
import { useKeyNav } from './hooks/useKeyNav.js'
import { Stage } from './Stage.jsx'
import { Panel } from './ui/Panel.jsx'
import { BottomBar } from './ui/BottomBar.jsx'
import { StageErrorBoundary } from './ui/ErrorBoundary.jsx'
import { detectWebGLSupport } from './utils/webgl.js'
import './talk.css'

function TalkShell() {
  const {
    index,
    total,
    slide,
    next,
    prev,
    first,
    last,
    calmMode,
    toggleCalmMode,
    toggleNotes,
    pimaView,
    pimaFilter,
    selectedPatientIdx,
    setSelectedPatientIdx,
    edaMode,
    edaCleaned,
    setEdaCleaned,
    edaBivariateSplit,
    edaCorrPair,
    setEdaCorrPair,
    regSlope,
    regIntercept,
    regShowSquares,
    metricE1,
    metricE2,
    metricFocus,
    setMetricFocus,
    sigmoidThreshold,
    sigmoidGlucose,
    setSigmoidGlucose,
    treeFeature,
    treeThreshold,
    confusionLens,
    selectedCell,
    setSelectedCell,
    nnView,
    nnDirection,
    nnWeights,
    learningRate,
    gdReplayKey,
    archTab,
    archStep,
    setArchStep,
    archAutoPlay,
    transformerTab,
    transformerFocus,
    setTransformerFocus,
    transformerAuto,
    setTransformerAuto,
    temperature,
    sampledWordIndex,
    setSampledWordIndex,
    designScenario,
    driftType,
    setDriftType,
    driftAutoCycle,
  } = useTalk()

  const [webglAvailable, setWebglAvailable] = useState(() => detectWebGLSupport())
  const touchStartRef = useRef(null)

  useKeyNav({ next, prev, first, last, toggleNotes, toggleCalmMode })

  // Update browser tab title cleanly for accessibility & context
  useEffect(() => {
    const prevTitle = document.title
    document.title = `${index + 1}/${total} · ${slide.title} | From Stats Class to Production`
    return () => {
      document.title = prevTitle
    }
  }, [index, total, slide.title])

  // Horizontal touch swipe navigation (preserves vertical scroll via touch-action: pan-y)
  const handleTouchStart = useCallback((e) => {
    if (e.touches.length !== 1) return
    const target = e.target
    if (target instanceof HTMLElement && target.closest('input[type="range"]')) return
    touchStartRef.current = {
      x: e.touches[0].clientX,
      y: e.touches[0].clientY,
      time: Date.now(),
    }
  }, [])

  const handleTouchEnd = useCallback(
    (e) => {
      const start = touchStartRef.current
      touchStartRef.current = null
      if (!start || e.changedTouches.length !== 1) return
      const dx = e.changedTouches[0].clientX - start.x
      const dy = e.changedTouches[0].clientY - start.y
      const elapsed = Date.now() - start.time
      if (elapsed > 800) return
      if (Math.abs(dx) > 52 && Math.abs(dx) > Math.abs(dy) * 1.35) {
        if (dx < 0) next()
        else prev()
      }
    },
    [next, prev],
  )

  const handleWebglFallback = useCallback(() => {
    setWebglAvailable(false)
  }, [])

  const interactiveProps = useMemo(
    () => ({
      pimaView,
      pimaFilter,
      selectedPatientIdx,
      setSelectedPatientIdx,
      edaMode,
      edaCleaned,
      setEdaCleaned,
      edaBivariateSplit,
      edaCorrPair,
      setEdaCorrPair,
      regSlope,
      regIntercept,
      regShowSquares,
      metricE1,
      metricE2,
      metricFocus,
      setMetricFocus,
      sigmoidThreshold,
      sigmoidGlucose,
      setSigmoidGlucose,
      treeFeature,
      treeThreshold,
      confusionLens,
      selectedCell,
      setSelectedCell,
      nnView,
      nnDirection,
      nnWeights,
      learningRate,
      gdReplayKey,
      archTab,
      archStep,
      setArchStep,
      archAutoPlay,
      transformerTab,
      transformerFocus,
      setTransformerFocus,
      transformerAuto,
      setTransformerAuto,
      temperature,
      sampledWordIndex,
      setSampledWordIndex,
      designScenario,
      driftType,
      setDriftType,
      driftAutoCycle,
    }),
    [
      pimaView,
      pimaFilter,
      selectedPatientIdx,
      setSelectedPatientIdx,
      edaMode,
      edaCleaned,
      setEdaCleaned,
      edaBivariateSplit,
      edaCorrPair,
      setEdaCorrPair,
      regSlope,
      regIntercept,
      regShowSquares,
      metricE1,
      metricE2,
      metricFocus,
      setMetricFocus,
      sigmoidThreshold,
      sigmoidGlucose,
      setSigmoidGlucose,
      treeFeature,
      treeThreshold,
      confusionLens,
      selectedCell,
      setSelectedCell,
      nnView,
      nnDirection,
      nnWeights,
      learningRate,
      gdReplayKey,
      archTab,
      archStep,
      setArchStep,
      archAutoPlay,
      transformerTab,
      transformerFocus,
      setTransformerFocus,
      transformerAuto,
      setTransformerAuto,
      temperature,
      sampledWordIndex,
      setSampledWordIndex,
      designScenario,
      driftType,
      setDriftType,
      driftAutoCycle,
    ],
  )

  return (
    <div
      className="talk-root"
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
    >
      {/* Polite live region for assistive tech announcing slide transitions */}
      <div className="talk-sr-only" aria-live="polite" aria-atomic="true">
        Slide {index + 1} of {total}: {slide.title}
      </div>

      {/* 3D Canvas Stage with ErrorBoundary and WebGL text-only fallback */}
      {webglAvailable ? (
        <StageErrorBoundary
          onError={handleWebglFallback}
          fallback={
            <div className="talk-fallback-bg">
              <span className="talk-fallback-pill">3D view unavailable · Text-only presentation mode</span>
            </div>
          }
        >
          <Stage
            index={index}
            calmMode={calmMode}
            interactiveProps={interactiveProps}
            onContextLost={handleWebglFallback}
          />
        </StageErrorBoundary>
      ) : (
        <div className="talk-fallback-bg">
          <span className="talk-fallback-pill">WebGL unavailable · Text-only presentation mode</span>
        </div>
      )}

      {/* Glass slide panel on the left (~45% desktop, bottom on <860px) */}
      <Panel fallbackMode={!webglAvailable} />

      {/* Slim navigation & mode bar */}
      <BottomBar />
    </div>
  )
}

export default function TalkPage() {
  return (
    <TalkProvider>
      <TalkShell />
    </TalkProvider>
  )
}
