import { createRng } from './threeHelpers.js'

/**
 * Deterministic 26-patient BMI vs Glucose sample for Slide 6 (Linear Regression).
 * Normalized plot coordinates: x in [-3.4, 3.4] (BMI 20..48), y in [-2.2, 2.2] (Glucose 75..185).
 */
export const REGRESSION_POINTS = (() => {
  const rng = createRng(6062)
  const pts = []
  const trueSlope = 0.56
  const trueIntercept = 0.08

  for (let i = 0; i < 26; i++) {
    const x = -3.2 + (i / 25) * 6.4 + (rng() - 0.5) * 0.2
    const noise = (rng() - 0.5) * 1.45 + (i === 6 ? 0.55 : i === 19 ? -0.5 : 0)
    const y = Math.max(-2.15, Math.min(2.15, trueSlope * x + trueIntercept + noise))
    const bmi = Number((34 + x * 4.1).toFixed(1))
    const glucose = Math.round(130 + y * 24)
    pts.push({ id: i + 1, x, y, bmi, glucose })
  }
  return pts
})()

/** Exact closed-form Ordinary Least Squares (OLS) solution on REGRESSION_POINTS. */
export const OLS_OPTIMAL = (() => {
  const n = REGRESSION_POINTS.length
  let sumX = 0
  let sumY = 0
  for (const p of REGRESSION_POINTS) {
    sumX += p.x
    sumY += p.y
  }
  const meanX = sumX / n
  const meanY = sumY / n

  let num = 0
  let den = 0
  let ssTot = 0
  for (const p of REGRESSION_POINTS) {
    const dx = p.x - meanX
    const dy = p.y - meanY
    num += dx * dy
    den += dx * dx
    ssTot += dy * dy
  }

  const slope = Number((num / den).toFixed(2))
  const intercept = Number((meanY - slope * meanX).toFixed(2))
  return { slope, intercept, meanY, ssTot }
})()

/** Compute live MSE (in clinical Glucose² units) and R² for any (slope, intercept). */
export function evaluateRegression(slope, intercept) {
  let ssRes = 0
  for (const p of REGRESSION_POINTS) {
    const yHat = slope * p.x + intercept
    const err = p.y - yHat
    ssRes += err * err
  }
  const msePlot = ssRes / REGRESSION_POINTS.length
  // Convert plot units to Glucose (mg/dL) scale (1 plot unit = 24 mg/dL)
  const rmseGlucose = Math.sqrt(msePlot) * 24
  const r2 = 1 - ssRes / OLS_OPTIMAL.ssTot
  return {
    ssRes,
    rmseGlucose: Number(rmseGlucose.toFixed(1)),
    r2: Number(r2.toFixed(2)),
  }
}
