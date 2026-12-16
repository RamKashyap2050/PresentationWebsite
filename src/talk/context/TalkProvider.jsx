import { useCallback, useEffect, useMemo, useState } from 'react'
import { TalkContext } from './talkStore.js'
import { useSlideNav } from '../hooks/useSlideNav.js'
import { SLIDES } from '../slides.js'
import { OLS_OPTIMAL } from '../utils/regressionData.js'
import { INITIAL_WEIGHTS, stepPerceptronWeights } from '../utils/perceptronData.js'
import { OPTIMAL_TREE_SPLIT, TREE_FEATURES } from '../utils/treeData.js'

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
  const [pimaView, setPimaView] = useState('metabolic') // 'metabolic' | 'vitals' | 'history'
  const [pimaFilter, setPimaFilter] = useState('all') // 'all' | 'neg' | 'pos'
  const [selectedPatientIdx, setSelectedPatientIdx] = useState(42)
  const [edaMode, setEdaMode] = useState('univariate') // 'univariate' | 'bivariate' | 'multivariate'
  const [edaCleaned, setEdaCleaned] = useState(false)
  const [edaBivariateSplit, setEdaBivariateSplit] = useState(true)
  const [edaCorrPair, setEdaCorrPair] = useState([1, 5])
  const [regSlope, setRegSlope] = useState(OLS_OPTIMAL.slope)
  const [regIntercept, setRegIntercept] = useState(OLS_OPTIMAL.intercept)
  const [regShowSquares, setRegShowSquares] = useState(true)
  const [metricE1, setMetricE1] = useState(10)
  const [metricE2, setMetricE2] = useState(20)
  const [metricFocus, setMetricFocus] = useState('all')
  const [sigmoidThreshold, setSigmoidThreshold] = useState(0.5)
  const [sigmoidGlucose, setSigmoidGlucose] = useState(152)
  const [treeFeature, setTreeFeature] = useState(OPTIMAL_TREE_SPLIT.feature)
  const [treeThreshold, setTreeThreshold] = useState(OPTIMAL_TREE_SPLIT.threshold)
  const [confusionLens, setConfusionLens] = useState('recall')
  const [selectedCell, setSelectedCell] = useState(null)
  const [nnView, setNnView] = useState('perceptron') // 'perceptron' | 'mlp'
  const [nnDirection, setNnDirection] = useState('forward') // 'forward' | 'backward'
  const [nnWeights, setNnWeights] = useState(INITIAL_WEIGHTS)
  const [learningRate, setLearningRate] = useState(1.2)
  const [gdReplayKey, setGdReplayKey] = useState(0)
  const [archTab, setArchTab] = useState('cnn') // 'cnn' | 'rnn' | 'lstm'
  const [archStep, setArchStep] = useState(4)
  const [archAutoPlay, setArchAutoPlay] = useState(true)
  const [transformerTab, setTransformerTab] = useState('encoder') // 'encoder' | 'decoder' | 'encdec'
  const [transformerFocus, setTransformerFocus] = useState(5)
  const [transformerAuto, setTransformerAuto] = useState(true)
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

  const snapRegressionToOls = useCallback(() => {
    setRegSlope(OLS_OPTIMAL.slope)
    setRegIntercept(OLS_OPTIMAL.intercept)
  }, [])

  const selectTreeFeature = useCallback((featId) => {
    const meta = TREE_FEATURES[featId]
    if (!meta) return
    setTreeFeature(featId)
    setTreeThreshold(meta.defaultCut)
  }, [])

  const applyOptimalTreeSplit = useCallback(() => {
    setTreeFeature(OPTIMAL_TREE_SPLIT.feature)
    setTreeThreshold(OPTIMAL_TREE_SPLIT.threshold)
  }, [])

  const stepNnWeights = useCallback(() => {
    setNnWeights((prev) => stepPerceptronWeights(prev))
  }, [])

  const resetNnWeights = useCallback(() => {
    setNnWeights(INITIAL_WEIGHTS)
  }, [])

  const selectArchTab = useCallback((tab) => {
    setArchTab(tab)
    setArchStep(tab === 'cnn' ? 4 : tab === 'rnn' ? 2 : 0)
  }, [])

  const selectTransformerTab = useCallback((tab) => {
    setTransformerTab(tab)
    setTransformerFocus(tab === 'encdec' ? 0 : 5)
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
      pimaView,
      setPimaView,
      pimaFilter,
      setPimaFilter,
      selectedPatientIdx,
      setSelectedPatientIdx,
      edaMode,
      setEdaMode,
      edaCleaned,
      setEdaCleaned,
      edaBivariateSplit,
      setEdaBivariateSplit,
      edaCorrPair,
      setEdaCorrPair,
      regSlope,
      setRegSlope,
      regIntercept,
      setRegIntercept,
      regShowSquares,
      setRegShowSquares,
      snapRegressionToOls,
      metricE1,
      setMetricE1,
      metricE2,
      setMetricE2,
      metricFocus,
      setMetricFocus,
      sigmoidThreshold,
      setSigmoidThreshold,
      sigmoidGlucose,
      setSigmoidGlucose,
      treeFeature,
      selectTreeFeature,
      treeThreshold,
      setTreeThreshold,
      applyOptimalTreeSplit,
      confusionLens,
      setConfusionLens,
      selectedCell,
      setSelectedCell,
      nnView,
      setNnView,
      nnDirection,
      setNnDirection,
      nnWeights,
      stepNnWeights,
      resetNnWeights,
      learningRate,
      setLearningRate: updateLearningRate,
      gdReplayKey,
      replayGradientDescent,
      archTab,
      selectArchTab,
      archStep,
      setArchStep,
      archAutoPlay,
      setArchAutoPlay,
      transformerTab,
      selectTransformerTab,
      transformerFocus,
      setTransformerFocus,
      transformerAuto,
      setTransformerAuto,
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
      pimaView,
      pimaFilter,
      selectedPatientIdx,
      edaMode,
      edaCleaned,
      edaBivariateSplit,
      edaCorrPair,
      regSlope,
      regIntercept,
      regShowSquares,
      snapRegressionToOls,
      metricE1,
      metricE2,
      metricFocus,
      sigmoidThreshold,
      sigmoidGlucose,
      treeFeature,
      selectTreeFeature,
      treeThreshold,
      applyOptimalTreeSplit,
      confusionLens,
      selectedCell,
      nnView,
      nnDirection,
      nnWeights,
      stepNnWeights,
      resetNnWeights,
      learningRate,
      updateLearningRate,
      gdReplayKey,
      replayGradientDescent,
      archTab,
      selectArchTab,
      archStep,
      setArchStep,
      archAutoPlay,
      setArchAutoPlay,
      transformerTab,
      selectTransformerTab,
      transformerFocus,
      setTransformerFocus,
      transformerAuto,
      setTransformerAuto,
      temperature,
      sampledWordIndex,
      designScenario,
      driftType,
      driftAutoCycle,
    ],
  )

  return <TalkContext.Provider value={value}>{children}</TalkContext.Provider>
}
