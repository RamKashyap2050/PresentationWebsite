export const EDA_CORR_FEATURES = ['Glucose', 'BMI', 'Age', 'Insulin', 'Preg', 'Skin']

// Realistic symmetric Pima correlation matrix (6x6)
export const EDA_CORR_MATRIX = [
  [1.0, 0.24, 0.27, 0.48, 0.13, 0.19],
  [0.24, 1.0, 0.04, 0.21, 0.02, 0.54],
  [0.27, 0.04, 1.0, -0.04, 0.54, 0.12],
  [0.48, 0.21, -0.04, 1.0, -0.07, 0.43],
  [0.13, 0.02, 0.54, -0.07, 1.0, 0.08],
  [0.19, 0.54, 0.12, 0.43, 0.08, 1.0],
]

export const EDA_CORR_PRESETS = [
  { pair: [1, 5], label: 'BMI ↔ Skin (+0.54)' },
  { pair: [2, 4], label: 'Age ↔ Preg (+0.54)' },
  { pair: [0, 3], label: 'Glucose ↔ Insulin (+0.48)' },
  { pair: [0, 1], label: 'Glucose ↔ BMI (+0.24)' },
]

export const EDA_CORR_NOTES = {
  '0-3': 'Strong metabolic link — higher blood glucose pairs with elevated insulin response.',
  '1-5': 'Collinear body-fat signals — BMI and triceps skinfold track tightly together (r = +0.54).',
  '2-4': 'Age and Pregnancies naturally rise together (r = +0.54) — watch collinearity in linear models.',
  '0-1': 'Glucose + BMI form the classic clinical risk pair for diabetes screening.',
  '0-2': 'Glucose tends to climb steadily with age across the cohort.',
  '3-5': 'Elevated insulin correlates moderately with higher skin-fold thickness.',
}

export function getCorrNote(r, c) {
  const key = `${Math.min(r, c)}-${Math.max(r, c)}`
  return (
    EDA_CORR_NOTES[key] ||
    `${EDA_CORR_FEATURES[r]} and ${EDA_CORR_FEATURES[c]} show weak linear correlation (r = ${EDA_CORR_MATRIX[r][c].toFixed(2)}), meaning they bring independent information.`
  )
}
