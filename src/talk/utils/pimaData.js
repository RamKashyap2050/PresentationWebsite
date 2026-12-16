import { createRng } from './threeHelpers.js'

/**
 * Curated 3D feature projections across all 8 Pima Indians Diabetes features.
 * Switching projections smoothly morphs all 768 patient spheres between 3D slices of 8D space.
 */
export const PIMA_VIEWS = [
  {
    id: 'metabolic',
    label: 'Glucose · BMI · Age',
    short: 'Metabolic',
    axes: ['glucose', 'bmi', 'age'],
    axisLabels: ['Glucose (mg/dL)', 'BMI (kg/m²)', 'Age (yrs)'],
    note: 'Strongest separation — high Glucose + BMI shift toward amber.',
  },
  {
    id: 'vitals',
    label: 'Glucose · Insulin · BP',
    short: 'Insulin & BP',
    axes: ['glucose', 'insulin', 'bp'],
    axisLabels: ['Glucose (mg/dL)', 'Insulin (µU/mL)', 'Blood Pressure'],
    note: 'Notice heavy overlap in Blood Pressure and wide Insulin spread.',
  },
  {
    id: 'history',
    label: 'Pregnancies · Pedigree · Skin',
    short: 'History & Risk',
    axes: ['pregnancies', 'pedigree', 'skin'],
    axisLabels: ['Pregnancies', 'Diabetes Pedigree', 'Skin Thickness'],
    note: 'Weaker individual features — why multi-feature models outperform single rules.',
  },
]

const FEATURE_RANGES = {
  glucose: [65, 198],
  bmi: [18, 52],
  age: [21, 74],
  bp: [48, 110],
  insulin: [18, 420],
  skin: [10, 56],
  pregnancies: [0, 14],
  pedigree: [0.08, 1.85],
}

function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v))
}

function normalizeToAxis(val, key, span = 2.65) {
  const [lo, hi] = FEATURE_RANGES[key]
  const t = (val - lo) / (hi - lo)
  return (t * 2 - 1) * span
}

/**
 * Deterministic, clinically realistic 768-patient 8-feature Pima dataset
 * (500 Outcome=0, 268 Outcome=1) with realistic feature correlations.
 */
export const PIMA_PATIENTS = (() => {
  const rng = createRng(768)
  const randn = () => {
    const u1 = Math.max(1e-6, rng())
    const u2 = rng()
    return Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2)
  }

  const list = []
  for (let i = 0; i < 768; i++) {
    const outcome = i < 268 ? 1 : 0
    // Latent metabolic risk factor creates realistic cross-feature correlation + realistic overlap
    const latent = (outcome ? 0.85 : -0.55) + randn() * 0.92

    const glucose = Math.round(clamp(120 + latent * 28 + randn() * 16, 65, 198))
    const bmi = Number(clamp(31.8 + latent * 4.8 + randn() * 4.6, 18.2, 52.0).toFixed(1))
    const age = Math.round(clamp(33 + latent * 6.5 + Math.abs(randn()) * 9.5, 21, 74))
    const bp = Math.round(clamp(72 + latent * 4.5 + randn() * 10.5, 48, 110))
    const insulin = Math.round(clamp(125 + latent * 62 + Math.abs(randn()) * 65, 18, 420))
    const skin = Math.round(clamp(28 + (bmi - 30) * 0.75 + randn() * 6.5, 10, 56))
    const pregnancies = Math.round(clamp(2.2 + (age - 22) * 0.14 + (outcome ? 1.1 : 0) + randn() * 1.8, 0, 14))
    const pedigree = Number(clamp(0.44 + (outcome ? 0.18 : 0) + Math.abs(randn()) * 0.28, 0.08, 1.85).toFixed(2))

    // Precompute normalized 3D positions for each view
    const raw = { glucose, bmi, age, bp, insulin, skin, pregnancies, pedigree }
    const coords = {}
    for (const v of PIMA_VIEWS) {
      coords[v.id] = [
        normalizeToAxis(raw[v.axes[0]], v.axes[0], 2.75),
        normalizeToAxis(raw[v.axes[1]], v.axes[1], 2.25),
        normalizeToAxis(raw[v.axes[2]], v.axes[2], 2.45),
      ]
    }

    // 4th visual dimension (radius scale) derived from normalized insulin/pedigree severity
    const riskRadius = 0.068 + clamp((glucose - 70) / 130, 0, 1) * 0.048

    list.push({
      id: i + 1,
      outcome,
      ...raw,
      coords,
      riskRadius,
    })
  }
  return list
})()

/** Precomputed class centroids for each 3D view. */
export const PIMA_CENTROIDS = (() => {
  const out = {}
  for (const v of PIMA_VIEWS) {
    const sum0 = [0, 0, 0]
    const sum1 = [0, 0, 0]
    let n0 = 0
    let n1 = 0
    for (const p of PIMA_PATIENTS) {
      const c = p.coords[v.id]
      if (p.outcome === 1) {
        sum1[0] += c[0]
        sum1[1] += c[1]
        sum1[2] += c[2]
        n1++
      } else {
        sum0[0] += c[0]
        sum0[1] += c[1]
        sum0[2] += c[2]
        n0++
      }
    }
    out[v.id] = {
      neg: [sum0[0] / n0, sum0[1] / n0, sum0[2] / n0],
      pos: [sum1[0] / n1, sum1[1] / n1, sum1[2] / n1],
    }
  }
  return out
})()
