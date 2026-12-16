export const TRANSFORMER_WORDS = ['The', 'model', 'flagged', 'risk', 'before', 'it', 'drifted']

// Bidirectional self-attention (Encoder-only: every token sees BOTH left & right!)
export const ENCODER_WEIGHTS = [
  [0.36, 0.34, 0.14, 0.1, 0.03, 0.02, 0.01],
  [0.14, 0.28, 0.22, 0.14, 0.04, 0.12, 0.06],
  [0.05, 0.3, 0.24, 0.26, 0.06, 0.04, 0.05],
  [0.04, 0.18, 0.28, 0.24, 0.08, 0.08, 0.1],
  [0.02, 0.1, 0.22, 0.16, 0.22, 0.14, 0.14],
  [0.04, 0.48, 0.08, 0.1, 0.06, 0.1, 0.14], // "it" looks backward to "model" AND forward to "drifted"!
  [0.02, 0.28, 0.12, 0.16, 0.1, 0.2, 0.12],
]

// Causal / Masked self-attention (Decoder-only: strictly left-to-right, future = 0 / masked -∞!)
export const DECODER_WEIGHTS = [
  [1.0, 0, 0, 0, 0, 0, 0],
  [0.38, 0.62, 0, 0, 0, 0, 0],
  [0.12, 0.48, 0.4, 0, 0, 0, 0],
  [0.08, 0.28, 0.36, 0.28, 0, 0, 0],
  [0.05, 0.16, 0.28, 0.22, 0.29, 0, 0],
  [0.04, 0.56, 0.12, 0.12, 0.06, 0.1, 0], // "it" sees ONLY left tokens; "drifted" is hidden behind mask!
  [0.03, 0.34, 0.14, 0.16, 0.1, 0.15, 0.08],
]

// Encoder-Decoder seq2seq translation/summary example
export const ENC_DEC_INPUT = ['High', 'glucose', 'signals', 'risk']
export const ENC_DEC_OUTPUT = [
  {
    word: 'Diabetes',
    crossWeights: [0.18, 0.52, 0.12, 0.18],
    note: 'Decoder query "Diabetes" attends strongly to Encoder key "glucose" (0.52) via Cross-Attention.',
  },
  {
    word: 'alert:',
    crossWeights: [0.14, 0.16, 0.44, 0.26],
    note: 'Decoder query "alert:" attends to Encoder keys "signals" (0.44) and "risk" (0.26).',
  },
  {
    word: 'retest!',
    crossWeights: [0.22, 0.26, 0.14, 0.38],
    note: 'Decoder query "retest!" pulls context from "risk" (0.38) and "glucose" (0.26) while staying causal on the right.',
  },
]

export const TRANSFORMER_TABS = {
  encoder: {
    id: 'encoder',
    label: '1. Encoder-Only',
    examples: 'BERT · RoBERTa · Embeddings',
    mask: 'Full Bidirectional Attention (← & →)',
    summary:
      'Every word attends to BOTH left and right context at once—ideal for deep understanding, classification, search embeddings, and medical NER.',
  },
  decoder: {
    id: 'decoder',
    label: '2. Decoder-Only',
    examples: 'GPT · Gemini · Claude · LLaMA',
    mask: 'Causal / Masked Attention (← only, future = −∞)',
    summary:
      'Future words to the right are hidden behind a triangular mask so the model learns to predict the next token one word at a time—built for generation & chat.',
  },
  encdec: {
    id: 'encdec',
    label: '3. Encoder + Decoder',
    examples: '2017 Original Paper · T5 · Whisper',
    mask: 'Bidirectional Encoder + Cross-Attention + Causal Decoder',
    summary:
      'The Encoder reads the full source bidirectionally into memory (K, V); the Decoder queries that memory via Cross-Attention (Q) to generate a new target sequence.',
  },
}
