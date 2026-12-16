import { createRng, sigmoid } from './threeHelpers.js'

/**
 * Simple, transparent Pima Logistic Regression model (holding BMI=33, Age=36 fixed):
 *   z = w0 + w1 * Glucose   where w0 = -5.20, w1 = 0.040
 * At Glucose = 130 mg/dL -> z = 0.00 -> P = 0.50 (exact midpoint!).
 * Range: Glucose 70 -> z = -2.40 (P = 8.3%), Glucose 200 -> z = +2.80 (P = 94.3%).
 */
export const LOGISTIC_MODEL = {
  w0: -5.2,
  w1: 0.04,
  minGlucose: 70,
  maxGlucose: 200,
}

export function glucoseToLogit(glucose) {
  return LOGISTIC_MODEL.w0 + LOGISTIC_MODEL.w1 * glucose
}

export function logitToGlucose(z) {
  return (z - LOGISTIC_MODEL.w0) / LOGISTIC_MODEL.w1
}

export function thresholdToGlucose(threshold) {
  const safeT = Math.max(0.02, Math.min(0.98, threshold))
  const z = Math.log(safeT / (1 - safeT))
  return logitToGlucose(z)
}

export function glucoseToPlotX(glucose) {
  const t = (glucose - LOGISTIC_MODEL.minGlucose) / (LOGISTIC_MODEL.maxGlucose - LOGISTIC_MODEL.minGlucose)
  return -3.8 + t * 7.6
}

export function probToPlotY(prob) {
  return -2.1 + prob * 4.2
}

export const PIMA_LOGISTIC_PRESETS = [
  { label: 'Low (95)', glucose: 95 },
  { label: 'Borderline (132)', glucose: 132 },
  { label: 'High (168)', glucose: 168 },
]

/** 48 deterministic Pima patients plotted across Glucose 74..196 mg/dL. */
export const PIMA_SIGMOID_PATIENTS = (() => {
  const rng = createRng(8088)
  const pts = []
  for (let i = 0; i < 48; i++) {
    const glucose = Math.round(74 + (i / 47) * 122 + (rng() - 0.5) * 4)
    const clampedG = Math.max(72, Math.min(198, glucose))
    const z = glucoseToLogit(clampedG)
    const prob = sigmoid(z)
    const actual = rng() < prob ? 1 : 0
    // Place actual class dots cleanly near top/bottom bands or along curve with slight depth
    const jitterZ = (rng() - 0.5) * 0.65
    pts.push({
      id: i + 1,
      glucose: clampedG,
      z,
      prob,
      actual,
      x: glucoseToPlotX(clampedG),
      y: probToPlotY(prob),
      jitterZ,
    })
  }
  return pts
})()
