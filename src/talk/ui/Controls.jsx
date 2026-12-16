import { useId, useMemo } from 'react'
import { useTalk } from '../context/talkStore.js'
import {
  CNN_PATCH_LABELS,
  LSTM_STEPS,
  RNN_TOKENS,
} from '../utils/archData.js'
import { CONFUSION_CELL_INFO, CONFUSION_LENSES } from '../utils/confusionData.js'
import { EDA_CORR_FEATURES, EDA_CORR_MATRIX, EDA_CORR_PRESETS, getCorrNote } from '../utils/edaData.js'
import { computePerceptron, PERCEPTRON_INPUT } from '../utils/perceptronData.js'
import {
  glucoseToLogit,
  PIMA_LOGISTIC_PRESETS,
  PIMA_SIGMOID_PATIENTS,
} from '../utils/logisticData.js'
import { PIMA_PATIENTS, PIMA_VIEWS } from '../utils/pimaData.js'
import { evaluateRegression, OLS_OPTIMAL } from '../utils/regressionData.js'
import {
  evaluateSplit,
  OPTIMAL_TREE_SPLIT,
  PARENT_STATS,
  TREE_FEATURES,
} from '../utils/treeData.js'
import {
  ENC_DEC_OUTPUT,
  TRANSFORMER_TABS,
  TRANSFORMER_WORDS,
} from '../utils/transformerData.js'
import { DECODING_WORDS, sigmoid, softmax } from '../utils/threeHelpers.js'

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
    setLearningRate,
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
    for (const pt of PIMA_SIGMOID_PATIENTS) {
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

  if (interaction === 'pimaDataset') {
    const activeView = PIMA_VIEWS.find((v) => v.id === pimaView) || PIMA_VIEWS[0]
    const patient = PIMA_PATIENTS[selectedPatientIdx] || PIMA_PATIENTS[0]

    const pickNextPatient = () => {
      // Alternate between positive and negative interesting patients
      const step = 73
      setSelectedPatientIdx((idx) => (idx + step) % PIMA_PATIENTS.length)
    }

    return (
      <div className="talk-control-box" role="group" aria-label="Pima 8D dataset explorer controls">
        <div className="talk-control-label">3D Slice of 8 Features</div>
        <div className="talk-toggle-row talk-toggle-wrap">
          {PIMA_VIEWS.map((v) => (
            <button
              key={v.id}
              type="button"
              className={`talk-seg-btn ${pimaView === v.id ? 'is-active is-teal' : ''}`}
              aria-pressed={pimaView === v.id}
              onClick={() => setPimaView(v.id)}
            >
              {v.short}
            </button>
          ))}
        </div>

        <div className="talk-control-meta" style={{ marginTop: '10px' }}>
          <span>{activeView.note}</span>
        </div>

        <div className="talk-control-row-split">
          <div className="talk-pill-group" role="group" aria-label="Filter by outcome">
            <button
              type="button"
              className={`talk-mini-btn ${pimaFilter === 'all' ? 'is-on' : ''}`}
              aria-pressed={pimaFilter === 'all'}
              onClick={() => setPimaFilter('all')}
            >
              All (768)
            </button>
            <button
              type="button"
              className={`talk-mini-btn ${pimaFilter === 'neg' ? 'is-on' : ''}`}
              aria-pressed={pimaFilter === 'neg'}
              onClick={() => setPimaFilter('neg')}
            >
              Outcome 0
            </button>
            <button
              type="button"
              className={`talk-mini-btn ${pimaFilter === 'pos' ? 'is-on-amber' : ''}`}
              aria-pressed={pimaFilter === 'pos'}
              onClick={() => setPimaFilter('pos')}
            >
              Outcome 1
            </button>
          </div>
          <button type="button" className="talk-mini-btn" onClick={pickNextPatient}>
            Next patient →
          </button>
        </div>

        <div className="talk-patient-card">
          <div className="talk-patient-head">
            <span>Patient #{patient.id} (click any dot in 3D)</span>
            <span className={`talk-badge ${patient.outcome ? 'tone-amber' : 'tone-teal'}`}>
              Outcome = {patient.outcome}
            </span>
          </div>
          <div className="talk-patient-grid">
            <span>Glucose <strong>{patient.glucose}</strong></span>
            <span>BMI <strong>{patient.bmi}</strong></span>
            <span>Age <strong>{patient.age}</strong></span>
            <span>BP <strong>{patient.bp}</strong></span>
            <span>Insulin <strong>{patient.insulin}</strong></span>
            <span>Skin <strong>{patient.skin}</strong></span>
            <span>Preg <strong>{patient.pregnancies}</strong></span>
            <span>Pedigree <strong>{patient.pedigree}</strong></span>
          </div>
        </div>
      </div>
    )
  }

  if (interaction === 'edaPlots') {
    const [rIdx, cIdx] = edaCorrPair
    const rVal = EDA_CORR_MATRIX[rIdx][cIdx]

    return (
      <div className="talk-control-box" role="group" aria-label="Interactive EDA plot demos">
        <div className="talk-control-label">Interactive 3D Plot Demo</div>
        <div className="talk-toggle-row talk-toggle-wrap">
          <button
            type="button"
            className={`talk-seg-btn ${edaMode === 'univariate' ? 'is-active is-teal' : ''}`}
            aria-pressed={edaMode === 'univariate'}
            onClick={() => setEdaMode('univariate')}
          >
            Univariate
          </button>
          <button
            type="button"
            className={`talk-seg-btn ${edaMode === 'bivariate' ? 'is-active is-teal' : ''}`}
            aria-pressed={edaMode === 'bivariate'}
            onClick={() => setEdaMode('bivariate')}
          >
            Bivariate
          </button>
          <button
            type="button"
            className={`talk-seg-btn ${edaMode === 'multivariate' ? 'is-active is-amber' : ''}`}
            aria-pressed={edaMode === 'multivariate'}
            onClick={() => setEdaMode('multivariate')}
          >
            Multivariate
          </button>
        </div>

        {edaMode === 'univariate' && (
          <div className="talk-patient-card">
            <div className="talk-patient-head">
              <span>Glucose · Histogram + 3D Boxplot</span>
              <button
                type="button"
                className={`talk-mini-btn ${edaCleaned ? 'is-on' : 'is-on-amber'}`}
                aria-pressed={edaCleaned}
                onClick={() => setEdaCleaned((v) => !v)}
              >
                {edaCleaned ? 'Cleaned ✓ (Reset)' : 'Clean zeros & outliers'}
              </button>
            </div>
            <div className="talk-patient-grid">
              <span>Mean <strong>{edaCleaned ? '121.7' : '116.1'}</strong></span>
              <span>Median <strong>117.0</strong></span>
              <span>Zeros <strong>{edaCleaned ? '0' : '5 (NaN!)'}</strong></span>
              <span>Outliers <strong>{edaCleaned ? '0' : '3 (>IQR)'}</strong></span>
            </div>
          </div>
        )}

        {edaMode === 'bivariate' && (
          <div className="talk-patient-card">
            <div className="talk-patient-head">
              <span>Glucose × BMI · Jointplot (r = +0.47)</span>
              <button
                type="button"
                className={`talk-mini-btn ${edaBivariateSplit ? 'is-on-amber' : 'is-on'}`}
                aria-pressed={edaBivariateSplit}
                onClick={() => setEdaBivariateSplit((v) => !v)}
              >
                {edaBivariateSplit ? 'Outcome split: On' : 'Show outcome split'}
              </button>
            </div>
            <p className="talk-eda-note">
              {edaBivariateSplit
                ? 'Colouring by Outcome reveals the amber high-risk pocket clustering in the top-right (high Glucose + high BMI).'
                : 'Even without labels, the scatter + marginal histograms reveal a positive linear trend between Glucose and BMI.'}
            </p>
          </div>
        )}

        {edaMode === 'multivariate' && (
          <div className="talk-patient-card">
            <div className="talk-patient-head">
              <span>
                {EDA_CORR_FEATURES[rIdx]} ↔ {EDA_CORR_FEATURES[cIdx]}
              </span>
              <span className="talk-badge tone-amber">
                r = {rVal >= 0 ? '+' : ''}
                {rVal.toFixed(2)}
              </span>
            </div>
            <p className="talk-eda-note">{getCorrNote(rIdx, cIdx)}</p>
            <div className="talk-pill-group" style={{ marginTop: '8px' }}>
              {EDA_CORR_PRESETS.map((p) => {
                const isAct = p.pair[0] === rIdx && p.pair[1] === cIdx
                return (
                  <button
                    key={p.label}
                    type="button"
                    className={`talk-mini-btn ${isAct ? 'is-on-amber' : ''}`}
                    aria-pressed={isAct}
                    onClick={() => setEdaCorrPair(p.pair)}
                  >
                    {p.label}
                  </button>
                )
              })}
            </div>
          </div>
        )}
      </div>
    )
  }

  if (interaction === 'regression') {
    const metrics = evaluateRegression(regSlope, regIntercept)
    const isOptimal =
      Math.abs(regSlope - OLS_OPTIMAL.slope) < 0.03 &&
      Math.abs(regIntercept - OLS_OPTIMAL.intercept) < 0.05

    return (
      <div className="talk-control-box" role="group" aria-label="Interactive linear regression OLS controls">
        <RangeSlider
          label="Slope (w₁)"
          value={regSlope}
          min={-0.3}
          max={1.3}
          step={0.02}
          displayValue={regSlope.toFixed(2)}
          valueText={`Slope ${regSlope.toFixed(2)}, RMSE ${metrics.rmseGlucose} mg/dL, R squared ${metrics.r2}`}
          onChange={setRegSlope}
          tone="teal"
        />
        <RangeSlider
          label="Intercept (w₀)"
          value={regIntercept}
          min={-1.4}
          max={1.4}
          step={0.05}
          displayValue={`${regIntercept >= 0 ? '+' : ''}${regIntercept.toFixed(2)}`}
          valueText={`Intercept ${regIntercept.toFixed(2)}`}
          onChange={setRegIntercept}
          tone="indigo"
        />

        <div className="talk-control-row-split">
          <div className="talk-pill-group">
            <span className={`talk-badge ${isOptimal ? 'tone-teal' : 'tone-amber'}`}>
              {isOptimal ? 'OLS Optimal ✓' : `RMSE ${metrics.rmseGlucose} mg/dL`}
            </span>
            <span className="talk-badge tone-indigo">R² = {metrics.r2.toFixed(2)}</span>
          </div>
          <div className="talk-pill-group">
            <button
              type="button"
              className={`talk-mini-btn ${regShowSquares ? 'is-on-amber' : ''}`}
              aria-pressed={regShowSquares}
              onClick={() => setRegShowSquares((v) => !v)}
            >
              {regShowSquares ? 'e² Tiles: On' : 'e² Tiles: Off'}
            </button>
            <button
              type="button"
              className={`talk-mini-btn ${isOptimal ? '' : 'is-on'}`}
              onClick={snapRegressionToOls}
            >
              Snap to OLS
            </button>
          </div>
        </div>
      </div>
    )
  }

  if (interaction === 'metricsDemo') {
    const rawMean = (metricE1 + metricE2) / 2
    const mae = (Math.abs(metricE1) + Math.abs(metricE2)) / 2
    const mse = (metricE1 * metricE1 + metricE2 * metricE2) / 2
    const rmse = Math.sqrt(mse)
    const cancels = Math.abs(rawMean) < 0.01 && mae > 0

    const applyPreset = (e1, e2) => {
      setMetricE1(e1)
      setMetricE2(e2)
      setMetricFocus('all')
    }

    return (
      <div className="talk-control-box" role="group" aria-label="Interactive error metrics playground">
        <div className="talk-control-label">Test Error Scenarios (Actual = 100)</div>
        <div className="talk-toggle-row talk-toggle-wrap">
          <button
            type="button"
            className={`talk-seg-btn ${metricE1 === 5 && metricE2 === -5 ? 'is-active is-amber' : ''}`}
            aria-pressed={metricE1 === 5 && metricE2 === -5}
            onClick={() => applyPreset(5, -5)}
          >
            +5 & −5 (Cancel!)
          </button>
          <button
            type="button"
            className={`talk-seg-btn ${metricE1 === 10 && metricE2 === 20 ? 'is-active is-teal' : ''}`}
            aria-pressed={metricE1 === 10 && metricE2 === 20}
            onClick={() => applyPreset(10, 20)}
          >
            10 & 20 (Classic)
          </button>
          <button
            type="button"
            className={`talk-seg-btn ${metricE1 === 5 && metricE2 === 40 ? 'is-active is-amber' : ''}`}
            aria-pressed={metricE1 === 5 && metricE2 === 40}
            onClick={() => applyPreset(5, 40)}
          >
            5 & 40 (Outlier!)
          </button>
        </div>

        <div style={{ marginTop: '10px' }}>
          <RangeSlider
            label={`Error 2 (e₂) · while e₁ = ${metricE1 >= 0 ? '+' : ''}${metricE1}`}
            value={metricE2}
            min={-20}
            max={40}
            step={1}
            displayValue={`${metricE2 >= 0 ? '+' : ''}${metricE2}`}
            valueText={`Error 2 is ${metricE2}, MAE ${mae.toFixed(1)}, MSE ${mse.toFixed(0)}, RMSE ${rmse.toFixed(1)}, MAPE ${mae.toFixed(1)} percent`}
            onChange={setMetricE2}
            tone="amber"
          />
        </div>

        <div className="talk-patient-card">
          <div className="talk-patient-head">
            <span>
              {cancels
                ? 'Raw Mean Error = 0.0 (signs cancelled!)'
                : metricFocus === 'all'
                  ? 'Click any 3D station to spotlight'
                  : `Spotlight: ${metricFocus.toUpperCase()} (click again to show all)`}
            </span>
            {cancels && <span className="talk-badge tone-rose">Sign Trap!</span>}
          </div>
          <div className="talk-patient-grid">
            <span>MAE <strong>{mae.toFixed(1)}</strong></span>
            <span>MSE <strong>{mse.toFixed(0)}</strong></span>
            <span>RMSE <strong>{rmse.toFixed(1)}</strong></span>
            <span>MAPE <strong>{mae.toFixed(1)}%</strong></span>
          </div>
        </div>
      </div>
    )
  }

  if (interaction === 'sigmoid') {
    const zVal = glucoseToLogit(sigmoidGlucose)
    const prob = sigmoid(zVal)
    const isPos = prob >= sigmoidThreshold

    return (
      <div className="talk-control-box" role="group" aria-label="Interactive Pima logistic regression controls">
        <div className="talk-control-row-split" style={{ marginTop: 0, marginBottom: '8px' }}>
          <span className="talk-control-label" style={{ marginBottom: 0 }}>
            Live Pima Patient Walkthrough
          </span>
          <div className="talk-pill-group">
            {PIMA_LOGISTIC_PRESETS.map((p) => (
              <button
                key={p.label}
                type="button"
                className={`talk-mini-btn ${sigmoidGlucose === p.glucose ? 'is-on' : ''}`}
                aria-pressed={sigmoidGlucose === p.glucose}
                onClick={() => setSigmoidGlucose(p.glucose)}
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>

        <RangeSlider
          label="Patient Glucose (mg/dL)"
          value={sigmoidGlucose}
          min={70}
          max={200}
          step={1}
          displayValue={`${sigmoidGlucose} mg/dL`}
          valueText={`Glucose ${sigmoidGlucose}, logit ${zVal.toFixed(2)}, probability ${(prob * 100).toFixed(1)} percent`}
          onChange={setSigmoidGlucose}
          tone="teal"
        />

        <RangeSlider
          label="Decision Threshold (t)"
          value={sigmoidThreshold}
          min={0.1}
          max={0.9}
          step={0.01}
          displayValue={sigmoidThreshold.toFixed(2)}
          valueText={`Threshold ${sigmoidThreshold.toFixed(2)}, ${sigmoidStats.flagged} flagged positive, ${sigmoidStats.recall}% recall`}
          onChange={setSigmoidThreshold}
          tone="amber"
        />

        <div className="talk-patient-card">
          <div className="talk-patient-head">
            <span>
              <strong>z</strong> = −5.20 + 0.04×{sigmoidGlucose} ={' '}
              <strong>
                {zVal >= 0 ? '+' : ''}
                {zVal.toFixed(2)}
              </strong>{' '}
              → <strong>σ(z) = {(prob * 100).toFixed(1)}%</strong>
            </span>
            <span className={`talk-badge ${isPos ? 'tone-amber' : 'tone-teal'}`}>
              {isPos ? 'Predict 1 (Risk)' : 'Predict 0 (Low)'}
            </span>
          </div>
          <div className="talk-control-meta" style={{ marginTop: '4px', fontSize: '14.5px' }}>
            <span>
              Flagged: <strong>{sigmoidStats.flagged} / {PIMA_SIGMOID_PATIENTS.length}</strong>
            </span>
            <span>
              Cohort recall: <strong>{sigmoidStats.recall}%</strong>
            </span>
          </div>
        </div>
      </div>
    )
  }

  if (interaction === 'decisionTree') {
    const feat = TREE_FEATURES[treeFeature] || TREE_FEATURES.glucose
    const split = evaluateSplit(feat.id, treeThreshold)
    const isBest =
      treeFeature === OPTIMAL_TREE_SPLIT.feature &&
      treeThreshold === OPTIMAL_TREE_SPLIT.threshold

    return (
      <div className="talk-control-box" role="group" aria-label="Interactive Gini split quality simulator">
        <div className="talk-control-row-split" style={{ marginTop: 0, marginBottom: '8px' }}>
          <span className="talk-control-label" style={{ marginBottom: 0 }}>
            Compare Candidate Splits
          </span>
          <button
            type="button"
            className={`talk-mini-btn ${isBest ? 'is-on' : 'is-on-amber'}`}
            onClick={applyOptimalTreeSplit}
          >
            {isBest ? 'Best Split ★' : 'Find Best Split ★'}
          </button>
        </div>

        <div className="talk-toggle-row talk-toggle-wrap">
          {Object.values(TREE_FEATURES).map((f) => (
            <button
              key={f.id}
              type="button"
              className={`talk-seg-btn ${treeFeature === f.id ? 'is-active is-teal' : ''}`}
              aria-pressed={treeFeature === f.id}
              onClick={() => selectTreeFeature(f.id)}
            >
              {f.label}
            </button>
          ))}
        </div>

        <div style={{ marginTop: '8px' }}>
          <RangeSlider
            label={`Split Rule: ${feat.label} ≤ ${treeThreshold} ${feat.unit}`}
            value={treeThreshold}
            min={feat.min}
            max={feat.max}
            step={feat.step}
            displayValue={`${treeThreshold}`}
            valueText={`${feat.label} threshold ${treeThreshold}, weighted Gini ${split.weightedGini.toFixed(3)}, Gini gain ${split.gain.toFixed(3)}`}
            onChange={setTreeThreshold}
            tone="teal"
          />
        </div>

        <div className="talk-patient-card">
          <div className="talk-patient-head">
            <span>
              <strong>G_w</strong> = ({split.left.n}/40)×{split.left.gini.toFixed(2)} + ({split.right.n}/40)×{split.right.gini.toFixed(2)} ={' '}
              <strong>{split.weightedGini.toFixed(3)}</strong>
            </span>
            <span
              className={`talk-badge ${
                split.gain >= 0.2 ? 'tone-teal' : split.gain >= 0.1 ? 'tone-amber' : 'tone-rose'
              }`}
            >
              ΔG = +{split.gain.toFixed(3)}
            </span>
          </div>
          <div className="talk-control-meta" style={{ marginTop: '4px', fontSize: '14.5px' }}>
            <span>
              Parent Gini: <strong>{PARENT_STATS.gini.toFixed(3)}</strong>
            </span>
            <span>
              Left <strong>{split.left.neg}T/{split.left.pos}A</strong> · Right{' '}
              <strong>{split.right.neg}T/{split.right.pos}A</strong>
            </span>
          </div>
        </div>
      </div>
    )
  }

  if (interaction === 'confusionMatrix') {
    const lens = CONFUSION_LENSES[confusionLens] || CONFUSION_LENSES.all
    const cellInfo = selectedCell ? CONFUSION_CELL_INFO[selectedCell] : null

    const selectLens = (id) => {
      setSelectedCell(null)
      setConfusionLens(id)
    }

    return (
      <div className="talk-control-box" role="group" aria-label="Interactive confusion matrix metric lens">
        <div className="talk-control-label">Highlight Which Cells Each Metric Uses (154 Pima Test Patients)</div>
        <div className="talk-toggle-row talk-toggle-wrap">
          {Object.values(CONFUSION_LENSES).map((item) => (
            <button
              key={item.id}
              type="button"
              className={`talk-seg-btn ${!selectedCell && confusionLens === item.id ? 'is-active is-amber' : ''}`}
              aria-pressed={!selectedCell && confusionLens === item.id}
              onClick={() => selectLens(item.id)}
            >
              {item.label}
            </button>
          ))}
        </div>

        <div className="talk-patient-card">
          {cellInfo ? (
            <>
              <div className="talk-patient-head">
                <strong>{cellInfo.title}</strong>
                <button
                  type="button"
                  className="talk-mini-btn"
                  onClick={() => setSelectedCell(null)}
                >
                  Show metric lens
                </button>
              </div>
              <p className="talk-eda-note">{cellInfo.meaning}</p>
            </>
          ) : (
            <>
              <div className="talk-patient-head">
                <span>
                  <strong>{lens.label}:</strong> {lens.formula}
                </span>
                <span className="talk-badge tone-amber">{lens.value}</span>
              </div>
              <p className="talk-eda-note">{lens.note} (Click any 3D tower to inspect TN/FP/FN/TP.)</p>
            </>
          )}
        </div>
      </div>
    )
  }

  if (interaction === 'neuralNetwork') {
    const calc = computePerceptron(nnWeights)
    const isBack = nnDirection === 'backward'

    return (
      <div className="talk-control-box" role="group" aria-label="Interactive Perceptron and MLP controls">
        <div className="talk-control-row-split" style={{ marginTop: 0, marginBottom: '8px' }}>
          <div className="talk-pill-group">
            <button
              type="button"
              className={`talk-mini-btn ${nnView === 'perceptron' ? 'is-on' : ''}`}
              aria-pressed={nnView === 'perceptron'}
              onClick={() => setNnView('perceptron')}
            >
              1. Single Perceptron
            </button>
            <button
              type="button"
              className={`talk-mini-btn ${nnView === 'mlp' ? 'is-on' : ''}`}
              aria-pressed={nnView === 'mlp'}
              onClick={() => setNnView('mlp')}
            >
              2. 4-6-6-1 MLP
            </button>
          </div>
          {nnView === 'perceptron' && (
            <button type="button" className="talk-mini-btn" onClick={resetNnWeights}>
              Reset
            </button>
          )}
        </div>

        <div className="talk-toggle-row">
          <button
            type="button"
            className={`talk-seg-btn ${!isBack ? 'is-active is-teal' : ''}`}
            aria-pressed={!isBack}
            onClick={() => setNnDirection('forward')}
          >
            → Forward Pass
          </button>
          <button
            type="button"
            className={`talk-seg-btn ${isBack ? 'is-active is-amber' : ''}`}
            aria-pressed={isBack}
            onClick={() => setNnDirection('backward')}
          >
            ← Backprop (Chain Rule)
          </button>
        </div>

        {nnView === 'perceptron' ? (
          <div className="talk-patient-card">
            {!isBack ? (
              <>
                <div className="talk-patient-head">
                  <span>
                    <strong>z</strong> = {nnWeights.w1.toFixed(2)}({PERCEPTRON_INPUT.x1}) + {nnWeights.w2.toFixed(2)}({PERCEPTRON_INPUT.x2}) {nnWeights.b >= 0 ? '+' : '−'} {Math.abs(nnWeights.b).toFixed(2)} ={' '}
                    <strong>{calc.z.toFixed(2)}</strong>
                  </span>
                  <span className="talk-badge tone-teal">ŷ = {calc.yHat.toFixed(3)}</span>
                </div>
                <div className="talk-control-row-split" style={{ marginTop: '6px' }}>
                  <span style={{ fontSize: '14.5px', color: '#cbd8f2' }}>
                    Loss L = ½(ŷ − 1)² = <strong style={{ color: '#ff9cb0' }}>{calc.loss.toFixed(3)}</strong> (Step {nnWeights.step})
                  </span>
                  <button
                    type="button"
                    className="talk-mini-btn is-on-amber"
                    onClick={stepNnWeights}
                  >
                    Update Weights (Step +1)
                  </button>
                </div>
              </>
            ) : (
              <>
                <div className="talk-patient-head">
                  <span>
                    <strong>∂L/∂w₁</strong> = ({calc.dL_dyHat.toFixed(2)}) × ({calc.dyHat_dz.toFixed(2)}) × ({PERCEPTRON_INPUT.x1}) ={' '}
                    <strong className="talk-accent-amber">{calc.dL_dw1.toFixed(3)}</strong>
                  </span>
                  <span className="talk-badge tone-amber">Chain Rule</span>
                </div>
                <div className="talk-control-row-split" style={{ marginTop: '6px' }}>
                  <span style={{ fontSize: '14px', color: '#cbd8f2' }}>
                    w₁ ← {nnWeights.w1.toFixed(2)} − η·({calc.dL_dw1.toFixed(3)}) → increases w₁!
                  </span>
                  <button
                    type="button"
                    className="talk-mini-btn is-on"
                    onClick={stepNnWeights}
                  >
                    Apply Update (Step {nnWeights.step + 1})
                  </button>
                </div>
              </>
            )}
          </div>
        ) : (
          <div className="talk-patient-card">
            <p className="talk-eda-note">
              {isBack
                ? 'Backpropagation applies the exact same 3-link Chain Rule backward layer-by-layer from Output (1) → Hidden (6) → Hidden (6) → Input (4).'
                : 'Each sphere in the 4-6-6-1 MLP is one perceptron computing Σ+b and an activation, passing richer features forward.'}
            </p>
          </div>
        )}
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

  if (interaction === 'architectures') {
    const maxSteps = archTab === 'cnn' ? 9 : archTab === 'rnn' ? RNN_TOKENS.length : LSTM_STEPS.length
    const currStep = archStep % maxSteps

    const stepForward = () => {
      setArchAutoPlay(false)
      setArchStep((s) => (s + 1) % maxSteps)
    }

    return (
      <div className="talk-control-box" role="group" aria-label="Interactive CNN, RNN, and LSTM walkthrough">
        <div className="talk-control-label">Inspect One Architecture at a Time</div>
        <div className="talk-toggle-row talk-toggle-wrap">
          <button
            type="button"
            className={`talk-seg-btn ${archTab === 'cnn' ? 'is-active is-teal' : ''}`}
            aria-pressed={archTab === 'cnn'}
            onClick={() => selectArchTab('cnn')}
          >
            1. CNN (Images)
          </button>
          <button
            type="button"
            className={`talk-seg-btn ${archTab === 'rnn' ? 'is-active is-teal' : ''}`}
            aria-pressed={archTab === 'rnn'}
            onClick={() => selectArchTab('rnn')}
          >
            2. RNN (Vanilla)
          </button>
          <button
            type="button"
            className={`talk-seg-btn ${archTab === 'lstm' ? 'is-active is-amber' : ''}`}
            aria-pressed={archTab === 'lstm'}
            onClick={() => selectArchTab('lstm')}
          >
            3. LSTM (Gated RNN)
          </button>
        </div>

        <div className="talk-patient-card">
          {archTab === 'cnn' && (
            <>
              <div className="talk-patient-head">
                <strong>Example: 5×5 Scan → 3×3 Filter</strong>
                <span className="talk-badge tone-teal">Patch {currStep + 1} / 9</span>
              </div>
              <p className="talk-eda-note">{CNN_PATCH_LABELS[currStep]}</p>
            </>
          )}

          {archTab === 'rnn' && (
            <>
              <div className="talk-patient-head">
                <strong>Example: Clinical Note Sequence</strong>
                <span className={`talk-badge ${currStep === 4 ? 'tone-rose' : 'tone-indigo'}`}>
                  Clue strength: {Math.round(RNN_TOKENS[currStep].mem * 100)}%
                </span>
              </div>
              <p className="talk-eda-note">{RNN_TOKENS[currStep].note}</p>
            </>
          )}

          {archTab === 'lstm' && (
            <>
              <div className="talk-patient-head">
                <strong>{LSTM_STEPS[currStep].gate}</strong>
                <span className={`talk-badge tone-${LSTM_STEPS[currStep].tone}`}>
                  {LSTM_STEPS[currStep].formula}
                </span>
              </div>
              <p className="talk-eda-note">{LSTM_STEPS[currStep].note}</p>
            </>
          )}

          <div className="talk-control-row-split" style={{ marginTop: '8px' }}>
            <button
              type="button"
              className={`talk-mini-btn ${archAutoPlay ? 'is-on' : ''}`}
              aria-pressed={archAutoPlay}
              onClick={() => setArchAutoPlay((v) => !v)}
            >
              {archAutoPlay ? 'Auto-step: On' : 'Auto-step: Off'}
            </button>
            <button type="button" className="talk-mini-btn is-on-amber" onClick={stepForward}>
              {archTab === 'cnn' ? 'Next Patch →' : archTab === 'rnn' ? 'Next Word →' : 'Next Gate →'}
            </button>
          </div>
        </div>
      </div>
    )
  }

  if (interaction === 'transformers') {
    const tabMeta = TRANSFORMER_TABS[transformerTab] || TRANSFORMER_TABS.encoder
    const isEncDec = transformerTab === 'encdec'
    const outIdx = transformerFocus % ENC_DEC_OUTPUT.length

    return (
      <div className="talk-control-box" role="group" aria-label="Interactive Transformer architecture tabs">
        <div className="talk-control-label">Compare the 3 Transformer Architectures</div>
        <div className="talk-toggle-row talk-toggle-wrap">
          {Object.values(TRANSFORMER_TABS).map((tab) => (
            <button
              key={tab.id}
              type="button"
              className={`talk-seg-btn ${
                transformerTab === tab.id
                  ? tab.id === 'encoder'
                    ? 'is-active is-teal'
                    : 'is-active is-amber'
                  : ''
              }`}
              aria-pressed={transformerTab === tab.id}
              onClick={() => selectTransformerTab(tab.id)}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="talk-patient-card">
          <div className="talk-patient-head">
            <strong>{tabMeta.examples}</strong>
            <span className={`talk-badge ${transformerTab === 'encoder' ? 'tone-teal' : 'tone-amber'}`}>
              {transformerTab === 'encoder' ? 'Bidirectional' : transformerTab === 'decoder' ? 'Causal Mask' : 'Cross-Attention'}
            </span>
          </div>
          <p className="talk-eda-note">
            {isEncDec ? ENC_DEC_OUTPUT[outIdx].note : tabMeta.summary}
          </p>

          <div className="talk-control-row-split" style={{ marginTop: '8px' }}>
            <div className="talk-pill-group">
              {(isEncDec ? ENC_DEC_OUTPUT.map((o) => o.word) : TRANSFORMER_WORDS).map((word, idx) => {
                const isAct = isEncDec
                  ? idx === outIdx
                  : idx === (transformerTab === 'decoder' ? Math.max(1, transformerFocus % TRANSFORMER_WORDS.length) : transformerFocus % TRANSFORMER_WORDS.length)
                return (
                  <button
                    key={word}
                    type="button"
                    className={`talk-mini-btn ${isAct ? 'is-on-amber' : ''}`}
                    aria-pressed={isAct}
                    onClick={() => {
                      setTransformerAuto(false)
                      setTransformerFocus(idx)
                    }}
                  >
                    {word}
                  </button>
                )
              })}
            </div>
            <button
              type="button"
              className={`talk-mini-btn ${transformerAuto ? 'is-on' : ''}`}
              aria-pressed={transformerAuto}
              onClick={() => setTransformerAuto((v) => !v)}
            >
              {transformerAuto ? 'Auto: On' : 'Auto: Off'}
            </button>
          </div>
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
