export const CONFUSION_COUNTS = {
  tn: 80,
  fp: 19,
  fn: 19,
  tp: 36,
  total: 154,
}

export const CONFUSION_LENSES = {
  all: {
    id: 'all',
    label: 'All 4 Cells',
    formula: '2×2 Matrix: Actual rows × Predicted columns (154 Pima test patients)',
    value: '154 total',
    activeCells: ['tn', 'fp', 'fn', 'tp'],
    numeratorCells: ['tn', 'tp'],
    note: 'Diagonal cells (TN, TP) are correct predictions; off-diagonal cells (FP, FN) are the two kinds of mistakes.',
  },
  accuracy: {
    id: 'accuracy',
    label: 'Accuracy',
    formula: '(TP + TN) / Total = (36 + 80) / 154',
    value: '75.3%',
    activeCells: ['tn', 'fp', 'fn', 'tp'],
    numeratorCells: ['tn', 'tp'],
    note: 'Correct predictions overall—sounds decent at 75%, yet still misses 19 of 55 diabetic patients!',
  },
  precision: {
    id: 'precision',
    label: 'Precision',
    formula: 'TP / (TP + FP) = 36 / (36 + 19)',
    value: '65.5%',
    activeCells: ['tp', 'fp'],
    numeratorCells: ['tp'],
    note: 'Looks down the Predicted = 1 column: when the model flags diabetes, 65.5% truly have it (34.5% false alarms).',
  },
  recall: {
    id: 'recall',
    label: 'Recall',
    formula: 'TP / (TP + FN) = 36 / (36 + 19)',
    value: '65.5%',
    activeCells: ['tp', 'fn'],
    numeratorCells: ['tp'],
    note: 'Looks across the Actual = 1 row: we caught 36 of 55 sick patients and sent 19 home untreated (FN = costly miss!).',
  },
  f1: {
    id: 'f1',
    label: 'F1-Score',
    formula: '2 · (Precision × Recall) / (P + R)',
    value: '65.5%',
    activeCells: ['tp', 'fp', 'fn'],
    numeratorCells: ['tp'],
    note: 'Ignores easy True Negatives (TN = 80) and forces both Precision and Recall to be high at the same time.',
  },
}

export const CONFUSION_CELL_INFO = {
  tn: {
    title: 'TN · True Negative (80)',
    meaning: 'Actual Healthy (0), Predicted Healthy (0) — correctly cleared.',
  },
  fp: {
    title: 'FP · False Positive / Type I (19)',
    meaning: 'Actual Healthy (0), Predicted Diabetes (1) — false alarm (triggers an extra lab test).',
  },
  fn: {
    title: 'FN · False Negative / Type II (19)',
    meaning: 'Actual Diabetes (1), Predicted Healthy (0) — missed sick patient sent home untreated!',
  },
  tp: {
    title: 'TP · True Positive (36)',
    meaning: 'Actual Diabetes (1), Predicted Diabetes (1) — sick patient caught early for treatment.',
  },
}
