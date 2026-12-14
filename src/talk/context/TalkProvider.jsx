import { useCallback, useEffect, useMemo, useState } from 'react'
import { TalkContext } from './talkStore.js'
import { useSlideNav } from '../hooks/useSlideNav.js'
import { SLIDES } from '../slides.js'

function prefersReducedMotion() {
  if (typeof window === 'undefined' || !window.matchMedia) return false
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

export function TalkProvider({ children }) {
  const nav = useSlideNav(SLIDES.length)

  // Presentation modes
  const [calmMode, setCalmMode] = useState(() => prefersReducedMotion())
  const [showNotes, setShowNotes] = useState(false)
  const [reducedMotionSystem, setReducedMotionSystem] = useState(() => prefersReducedMotion())

  // Interactive slide states
  const [sigmoidThreshold, setSigmoidThreshold] = useState(0.5)
  const [learningRate, setLearningRate] = useState(1.2)
  const [gdReplayKey, setGdReplayKey] = useState(0)
  const [temperature, setTemperature] = useState(0.8)
  const [sampledWordIndex, setSampledWordIndex] = useState(0)
  const [designScenario, setDesignScenario] = useState('sale') // 'sale' | 'fraud'
  const [driftType, setDriftType] = useState('sudden') // 'sudden' | 'gradual' | 'incremental' | 'recurring'
  const [driftAutoCycle, setDriftAutoCycle] = useState(true)

  // Listen to OS prefers-reduced-motion changes
  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    const onChange = (e) => {
      setReducedMotionSystem(e.matches)
      if (e.matches) setCalmMode(true)
    }
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [])

  const toggleCalmMode = useCallback(() => {
    setCalmMode((prev) => !prev)
  }, [])

  const toggleNotes = useCallback(() => {
    setShowNotes((prev) => !prev)
  }, [])

  const replayGradientDescent = useCallback(() => {
    setGdReplayKey((k) => k + 1)
  }, [])

  const updateLearningRate = useCallback((val) => {
    setLearningRate(val)
    setGdReplayKey((k) => k + 1)
  }, [])

  const value = useMemo(
    () => ({
      ...nav,
      slide: SLIDES[nav.index],
      total: SLIDES.length,
      calmMode,
      setCalmMode,
      toggleCalmMode,
      reducedMotionSystem,
      showNotes,
      setShowNotes,
      toggleNotes,
      // Interactive controls
      sigmoidThreshold,
      setSigmoidThreshold,
      learningRate,
      setLearningRate: updateLearningRate,
      gdReplayKey,
      replayGradientDescent,
      temperature,
      setTemperature,
      sampledWordIndex,
      setSampledWordIndex,
      designScenario,
      setDesignScenario,
      driftType,
      setDriftType,
      driftAutoCycle,
      setDriftAutoCycle,
    }),
    [
      nav,
      calmMode,
      toggleCalmMode,
      reducedMotionSystem,
      showNotes,
      toggleNotes,
      sigmoidThreshold,
      learningRate,
      updateLearningRate,
      gdReplayKey,
      replayGradientDescent,
      temperature,
      sampledWordIndex,
      designScenario,
      driftType,
      driftAutoCycle,
    ],
  )

  return <TalkContext.Provider value={value}>{children}</TalkContext.Provider>
}
