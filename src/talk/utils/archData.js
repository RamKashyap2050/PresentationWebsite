// Shared concrete examples & step narration for Slide 16 (CNN, RNN, LSTM)

export const CNN_INPUT_5X5 = [
  [0.15, 0.2, 0.9, 0.2, 0.15],
  [0.15, 0.25, 0.95, 0.3, 0.15],
  [0.2, 0.85, 1.0, 0.85, 0.2],
  [0.15, 0.25, 0.9, 0.3, 0.15],
  [0.1, 0.2, 0.85, 0.2, 0.1],
]

// 3x3 feature map activations resulting from scanning a cross/nodule detector across CNN_INPUT_5X5
export const CNN_FEATURE_3X3 = [
  [0.35, 0.72, 0.35],
  [0.74, 1.0, 0.74],
  [0.32, 0.68, 0.32],
]

export const CNN_PATCH_LABELS = [
  'Top-left corner: weak edge (0.35)',
  'Top-center: strong vertical ridge (0.72)',
  'Top-right corner: weak edge (0.35)',
  'Mid-left: horizontal arm detected (0.74)',
  'Center patch: PEAK nodule/cross match (1.00 ★)',
  'Mid-right: horizontal arm detected (0.74)',
  'Bottom-left: faint background (0.32)',
  'Bottom-center: vertical ridge (0.68)',
  'Bottom-right: faint background (0.32)',
]

export const RNN_TOKENS = [
  { word: '"Patient"', mem: 1.0, note: 't₁: Stores subject ("Patient") in hidden state h₁.' },
  { word: '"had"', mem: 0.82, note: 't₂: Combines "had" with h₁ into h₂.' },
  { word: '"SEVERE"', mem: 0.96, note: 't₃: Critical clue ("SEVERE") enters h₃ at full strength!' },
  { word: '"then..."', mem: 0.48, note: 't₄: Repeated matrix multiplies shrink the "SEVERE" signal by half.' },
  { word: '"predict"', mem: 0.19, note: 't₅: By step 5, "SEVERE" faded to 19% (vanishing gradient!).' },
]

export const LSTM_STEPS = [
  {
    gate: 'Forget Gate (fₜ)',
    tone: 'rose',
    formula: 'fₜ = σ(W_f · [hₜ₋₁, xₜ])',
    note: 'Decides what to erase vs keep on the Cell State highway Cₜ — keeps "SEVERE" at 0.95 while dropping filler words!',
  },
  {
    gate: 'Input Gate (iₜ)',
    tone: 'teal',
    formula: 'Cₜ = fₜ·Cₜ₋₁ + iₜ·C̃ₜ',
    note: 'Writes new important facts ("glucose 190") onto the highway Cₜ via addition—avoiding vanishing multiplications.',
  },
  {
    gate: 'Output Gate (oₜ)',
    tone: 'indigo',
    formula: 'hₜ = oₜ · tanh(Cₜ)',
    note: 'Reads the needed slice of long-term memory Cₜ into short-term state hₜ to emit an accurate prediction.',
  },
]
