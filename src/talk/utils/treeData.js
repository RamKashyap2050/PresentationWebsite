import { createRng } from './threeHelpers.js'

export const TREE_FEATURES = {
  glucose: {
    id: 'glucose',
    label: 'Glucose',
    unit: 'mg/dL',
    min: 85,
    max: 175,
    step: 1,
    defaultCut: 127,
  },
  bmi: {
    id: 'bmi',
    label: 'BMI',
    unit: 'kg/m²',
    min: 22,
    max: 44,
    step: 1,
    defaultCut: 32,
  },
  age: {
    id: 'age',
    label: 'Age',
    unit: 'yrs',
    min: 23,
    max: 58,
    step: 1,
    defaultCut: 36,
  },
}

/**
 * 40 deterministic Pima patients (24 Negative / Teal, 16 Positive / Amber -> Parent Gini = 0.480).
 * Glucose separates them cleanly (~127 mg/dL), BMI separates moderately, Age is noisier —
 * letting students see WHY CART picks Glucose over BMI or Age!
 */
export const TREE_PATIENTS = (() => {
  const rng = createRng(9099)
  const randn = () => {
    const u1 = Math.max(1e-6, rng())
    const u2 = rng()
    return Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2)
  }

  const pts = []
  for (let i = 0; i < 40; i++) {
    const outcome = i < 16 ? 1 : 0 // 16 positive, 24 negative -> G_parent = 0.480
    const glucose = Math.round(
      Math.max(76, Math.min(188, (outcome ? 150 : 104) + randn() * 17)),
    )
    const bmi = Number(
      Math.max(20, Math.min(46, (outcome ? 35.5 : 29.5) + randn() * 4.8)).toFixed(1),
    )
    const age = Math.round(
      Math.max(21, Math.min(64, (outcome ? 39 : 33) + randn() * 10)),
    )
    pts.push({ id: i + 1, outcome, glucose, bmi, age })
  }
  return pts
})()

export function giniImpurity(neg, pos) {
  const n = neg + pos
  if (n === 0) return 0
  const p0 = neg / n
  const p1 = pos / n
  return 1 - p0 * p0 - p1 * p1
}

export const PARENT_STATS = (() => {
  let neg = 0
  let pos = 0
  for (const p of TREE_PATIENTS) {
    if (p.outcome === 1) pos++
    else neg++
  }
  return { n: TREE_PATIENTS.length, neg, pos, gini: giniImpurity(neg, pos) }
})()

export function evaluateSplit(featureId, threshold) {
  let leftNeg = 0
  let leftPos = 0
  let rightNeg = 0
  let rightPos = 0

  for (const p of TREE_PATIENTS) {
    const goLeft = p[featureId] <= threshold
    if (goLeft) {
      if (p.outcome === 1) leftPos++
      else leftNeg++
    } else {
      if (p.outcome === 1) rightPos++
      else rightNeg++
    }
  }

  const leftN = leftNeg + leftPos
  const rightN = rightNeg + rightPos
  const total = TREE_PATIENTS.length
  const leftGini = giniImpurity(leftNeg, leftPos)
  const rightGini = giniImpurity(rightNeg, rightPos)
  const wLeft = leftN / total
  const wRight = rightN / total
  const weightedGini = wLeft * leftGini + wRight * rightGini
  const gain = Math.max(0, PARENT_STATS.gini - weightedGini)

  return {
    left: { n: leftN, neg: leftNeg, pos: leftPos, gini: leftGini, weight: wLeft },
    right: { n: rightN, neg: rightNeg, pos: rightPos, gini: rightGini, weight: wRight },
    weightedGini,
    gain,
  }
}

/** Precompute exact optimal split across all 3 features for the "Find Best Split" button. */
export const OPTIMAL_TREE_SPLIT = (() => {
  let best = { feature: 'glucose', threshold: 127, gain: -1 }
  for (const f of Object.values(TREE_FEATURES)) {
    for (let t = f.min; t <= f.max; t += f.step) {
      const res = evaluateSplit(f.id, t)
      if (res.gain > best.gain) {
        best = { feature: f.id, threshold: t, gain: res.gain }
      }
    }
  }
  return best
})()
