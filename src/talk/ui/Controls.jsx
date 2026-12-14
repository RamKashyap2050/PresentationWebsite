import { useId, useMemo } from 'react'
import { useTalk } from '../context/talkStore.js'
import { DECODING_WORDS, SIGMOID_POINTS, softmax } from '../utils/threeHelpers.js'

const DRIFT_OPTIONS = [
  { id: 'sudden', label: 'Sudden' },
  { id: 'gradual', label: 'Gradual' },
  { id: 'incremental', label: 'Incremental' },
  { id: 'recurring', label: 'Recurring' },
]

function RangeSlider({ label, value, min, max, step, displayValue, valueText, onChange, tone = 'teal' }) {
  const id = useId()
  const style = {
    '--attr-min': min,
    '--attr-max': max,
    '--control-value': value,
  }

  return (
    <div className={`talk-slider-wrap talk-slider-${tone}`}>
      <div className="talk-slider-header">
        <label htmlFor={id} className="talk-slider-label">
          {label}
        </label>
        <output htmlFor={id} className="talk-slider-value">
          {displayValue}
        </output>
      </div>
      <input
        id={id}
        type="range"
        className="talk-range"
        min={min}
        max={max}
        step={step}
        value={value}
        aria-valuetext={valueText || String(displayValue)}
        style={style}
        onChange={(e) => onChange(Number(e.target.value))}
      />
    </div>
  )
}

export function Controls({ interaction }) {
  const {
    sigmoidThreshold,
    setSigmoidThreshold,
    learningRate,
    setLearningRate,
    replayGradientDescent,
    temperature,
    setTemperature,
    sampledWordIndex,
    designScenario,
    setDesignScenario,
    driftType,
    setDriftType,
    driftAutoCycle,
    setDriftAutoCycle,
  } = useTalk()

  const sigmoidStats = useMemo(() => {
    let tp = 0
    let fp = 0
    let fn = 0
    for (const pt of SIGMOID_POINTS) {
      const pred = pt.prob >= sigmoidThreshold ? 1 : 0
      if (pred === 1 && pt.actual === 1) tp++
      else if (pred === 1 && pt.actual === 0) fp++
      else if (pred === 0 && pt.actual === 1) fn++
    }
    const recall = tp + fn > 0 ? Math.round((tp / (tp + fn)) * 100) : 0
    return { flagged: tp + fp, recall }
  }, [sigmoidThreshold])

  const decodingProbs = useMemo(
    () => softmax(DECODING_WORDS.map((d) => d.logit), temperature),
    [temperature],
  )

  if (!interaction) return null

  if (interaction === 'sigmoid') {
    return (
      <div className="talk-control-box" role="group" aria-label="Sigmoid threshold control">
        <RangeSlider
          label="Decision threshold"
          value={sigmoidThreshold}
          min={0.05}
          max={0.95}
          step={0.01}
          displayValue={sigmoidThreshold.toFixed(2)}
          valueText={`Threshold ${sigmoidThreshold.toFixed(2)}, ${sigmoidStats.flagged} flagged positive, ${sigmoidStats.recall}% recall`}
          onChange={setSigmoidThreshold}
          tone="amber"
        />
        <div className="talk-control-meta">
          <span>
            Flagged high-risk: <strong>{sigmoidStats.flagged} / {SIGMOID_POINTS.length}</strong>
          </span>
          <span>
            Sample recall: <strong>{sigmoidStats.recall}%</strong>
          </span>
        </div>
      </div>
    )
  }

  if (interaction === 'learningRate') {
    const regime =
      learningRate < 0.8
        ? { label: 'Slow crawl', cls: 'tone-indigo' }
        : learningRate <= 3.4
          ? { label: 'Smooth convergence', cls: 'tone-teal' }
          : learningRate <= 5.2
            ? { label: 'Oscillating', cls: 'tone-amber' }
            : { label: 'Wild overshoot', cls: 'tone-rose' }

    return (
      <div className="talk-control-box" role="group" aria-label="Learning rate control">
        <RangeSlider
          label="Learning rate (η)"
          value={learningRate}
          min={0.3}
          max={10}
          step={0.1}
          displayValue={learningRate.toFixed(1)}
          valueText={`Learning rate ${learningRate.toFixed(1)}, ${regime.label}`}
          onChange={setLearningRate}
          tone="indigo"
        />
        <div className="talk-control-meta">
          <span className={`talk-badge ${regime.cls}`}>{regime.label}</span>
          <button type="button" className="talk-mini-btn" onClick={replayGradientDescent}>
            Replay descent
          </button>
        </div>
      </div>
    )
  }

  if (interaction === 'temperature') {
    const picked = DECODING_WORDS[sampledWordIndex]?.word ?? 'model'
    return (
      <div className="talk-control-box" role="group" aria-label="Sampling temperature control">
        <RangeSlider
          label="Temperature (T)"
          value={temperature}
          min={0.1}
          max={2.0}
          step={0.05}
          displayValue={temperature.toFixed(2)}
          valueText={`Temperature ${temperature.toFixed(2)}, top word probability ${Math.round(decodingProbs[0] * 100)}%`}
          onChange={setTemperature}
          tone="amber"
        />
        <div className="talk-control-meta">
          <span>
            Sampled next word: <strong className="talk-accent-amber">“{picked}”</strong>
          </span>
          <span>
            Top token: <strong>{Math.round(decodingProbs[0] * 100)}%</strong>
          </span>
        </div>
      </div>
    )
  }

  if (interaction === 'designScenario') {
    return (
      <div className="talk-control-box" role="group" aria-label="System design scenario selector">
        <div className="talk-toggle-row">
          <button
            type="button"
            className={`talk-seg-btn ${designScenario === 'sale' ? 'is-active is-teal' : ''}`}
            aria-pressed={designScenario === 'sale'}
            onClick={() => setDesignScenario('sale')}
          >
            Sale notifications
          </button>
          <button
            type="button"
            className={`talk-seg-btn ${designScenario === 'fraud' ? 'is-active is-amber' : ''}`}
            aria-pressed={designScenario === 'fraud'}
            onClick={() => setDesignScenario('fraud')}
          >
            Fraud check
          </button>
        </div>
        <div className="talk-control-meta">
          <span>
            Verdict:{' '}
            <strong className={designScenario === 'sale' ? 'talk-accent-teal' : 'talk-accent-amber'}>
              {designScenario === 'sale' ? 'Batch (nightly / scheduled)' : 'Streaming (sub-second real-time)'}
            </strong>
          </span>
        </div>
      </div>
    )
  }

  if (interaction === 'driftType') {
    return (
      <div className="talk-control-box" role="group" aria-label="Drift pattern selector">
        <div className="talk-toggle-row talk-toggle-wrap">
          {DRIFT_OPTIONS.map((opt) => (
            <button
              key={opt.id}
              type="button"
              className={`talk-seg-btn ${driftType === opt.id ? 'is-active is-amber' : ''}`}
              aria-pressed={driftType === opt.id}
              onClick={() => {
                setDriftAutoCycle(false)
                setDriftType(opt.id)
              }}
            >
              {opt.label}
            </button>
          ))}
        </div>
        <div className="talk-control-meta">
          <span>Compare training (teal) vs live (amber)</span>
          <button
            type="button"
            className={`talk-mini-btn ${driftAutoCycle ? 'is-on' : ''}`}
            aria-pressed={driftAutoCycle}
            onClick={() => setDriftAutoCycle((prev) => !prev)}
          >
            {driftAutoCycle ? 'Auto-cycle: On' : 'Auto-cycle: Off'}
          </button>
        </div>
      </div>
    )
  }

  return null
}
