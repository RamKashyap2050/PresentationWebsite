/**
 * Complete 31-slide deck for "From Stats Class to Production"
 * 50-minute guest lecture (Part 1: ~25 min, Part 2: ~25 min)
 * Speaker: Ram Kashyap — GITAM B.Sc. Statistics & Mathematics (2017-2020)
 *
 * Each slide entry is pure data so copy, speaker notes, and timings are easy to edit.
 */

export const SLIDE_SPACING = 70

export const SECTIONS = [
  { id: 'opening', label: 'Opening', accent: 'teal' },
  { id: 'classic-ml', label: 'Part 1 · Classic ML', accent: 'teal' },
  { id: 'deep-learning', label: 'Part 1 · Deep Learning', accent: 'indigo' },
  { id: 'production', label: 'Part 2 · Production', accent: 'amber' },
  { id: 'closing', label: 'Closing', accent: 'teal' },
]

export const SLIDES = [
  // =========================================================================
  // OPENING (Slides 1 - 3)
  // =========================================================================
  {
    id: 'cover',
    section: 'opening',
    accent: 'teal',
    eyebrow: 'Guest Lecture · B.Sc. Data Science · 50 min',
    title: 'From Stats Class to Production',
    subtitle: 'Classic ML, deep learning, and how to ship them as real systems.',
    meta: 'Ram Kashyap · Alumnus (B.Sc. Statistics & Mathematics, 2017–2020)',
    chips: ['Part 1 · Classic ML & Deep Learning (25m)', 'Part 2 · Shipping to Production (25m)'],
    bounds: [9, 7, 7],
    notes:
      'Welcome everyone (~1 min). Thank the department for inviting me back. Set the promise for the next 50 minutes: we will trace the exact journey from a CSV file in a notebook to a live, monitored system serving real users—without skipping the statistics that hold it together.',
  },
  {
    id: 'speaker',
    section: 'opening',
    accent: 'teal',
    eyebrow: 'Who is speaking',
    title: 'Four chapters since sitting where you sit',
    cards: [
      {
        period: '2017–2020',
        heading: 'GITAM · B.Sc. Stats & Maths',
        detail: 'Probability, inference, linear algebra, and calculus—the foundation everything else builds on.',
      },
      {
        period: '2022–2023',
        heading: 'Junior Software Engineer',
        detail: 'Learned how real codebases survive: version control, APIs, tests, deployments, and on-call debugging.',
      },
      {
        period: '2024–Now',
        heading: 'Freelance Full-Stack & LLM Apps',
        detail: 'Shipping end-to-end web products and practical LLM workflows for real clients and real latency budgets.',
      },
      {
        period: '2025–2026',
        heading: 'AI/ML Programme, MedTech Research & Book',
        detail: 'Formalizing deep ML, researching AI in medical technology, and writing a book on decisions to deployment.',
      },
    ],
    bounds: [10, 7, 6],
    notes:
      'Keep this brief and relatable (~1.5 min). Emphasize that you do not have to know everything on day one—your B.Sc. statistics and maths courses are not abstract exams; they become your superpower once you pair them with software engineering.',
  },
  {
    id: 'plan',
    section: 'opening',
    accent: 'teal',
    eyebrow: 'The Plan · 50 Minutes',
    title: 'Two halves of one ML pipeline',
    lead: 'Most courses stop at step 5. Real impact only starts at step 6.',
    pipeline: [
      { step: '1. Collect', group: 'part1' },
      { step: '2. Clean', group: 'part1' },
      { step: '3. Explore', group: 'part1' },
      { step: '4. Model', group: 'part1' },
      { step: '5. Evaluate', group: 'part1' },
      { step: '6. Deploy', group: 'part2' },
      { step: '7. Monitor', group: 'part2' },
    ],
    splitNote: [
      { label: 'Part 1 (25 min)', text: 'Classic ML (~12m) + Deep Learning (~13m)', tone: 'teal' },
      { label: 'Part 2 (25 min)', text: 'Production APIs, scale, cost & drift', tone: 'amber' },
    ],
    bounds: [13, 6, 5],
    notes:
      'Orient the room (~1.5 min). Point at the 3D blocks: five teal stages live inside notebooks, two amber stages live in production. Tell students we will spend 25 minutes on Part 1 and 25 minutes on Part 2, using one concrete clinical dataset to anchor the concepts.',
  },

  // =========================================================================
  // PART 1: CLASSIC ML (~12 min, Slides 4 - 12)
  // =========================================================================
  {
    id: 'dataset',
    section: 'classic-ml',
    accent: 'teal',
    eyebrow: 'Part 1 · Classic ML · Running Example',
    title: 'Pima Indians Diabetes dataset',
    lead: '768 patients, 8 clinical measurements, one binary target: Outcome (1 = diabetes, 0 = no diabetes).',
    bullets: [
      'Features: Glucose, BMI, Age, Blood Pressure, Insulin, Skin Thickness, Pregnancies, Pedigree.',
      'Class balance: ~500 negative (teal) and ~268 positive (amber)—roughly 65 / 35.',
      'Small enough to inspect by hand, messy enough to teach real-world habits.',
    ],
    stats: [
      { label: 'Rows', value: '768' },
      { label: 'Features', value: '8' },
      { label: 'Target', value: '0 or 1' },
    ],
    interaction: 'pimaDataset',
    bounds: [9.5, 7.6, 8.2],
    notes:
      'Introduce the running dataset (~1 min). Point out the two overlapping clouds in 3D (Glucose, BMI, Age). Notice there is no neat wall separating teal from amber—that overlap is why we need probabilities and careful evaluation.',
  },
  {
    id: 'explore',
    section: 'classic-ml',
    accent: 'teal',
    eyebrow: 'Part 1 · Classic ML · Exploratory Data Analysis',
    title: 'Look before you model (EDA)',
    lead: 'Plot one column, pairs, and the whole matrix before fitting a single line of ML code.',
    cards: [
      {
        period: '1 Variable',
        heading: 'Univariate (Hist + Boxplot)',
        detail: 'Check one column’s shape, impossible zeros (hidden NaNs), median vs mean, and IQR outliers.',
      },
      {
        period: '2 Variables',
        heading: 'Bivariate (Scatter + Marginals)',
        detail: 'Plot pairs like Glucose vs BMI to expose trends, clusters, and how two features separate risk.',
      },
      {
        period: '3+ Variables',
        heading: 'Multivariate (Corr Matrix)',
        detail: 'Scan all features together to spot collinearity (Age ↔ Pregnancies, BMI ↔ Skin) and data leakage.',
      },
    ],
    interaction: 'edaPlots',
    bounds: [11, 7.6, 7.5],
    notes:
      'Spend ~2 min walking through the three EDA tiers live! Start in Univariate: click "Clean zeros & outliers" so students watch the impossible Glucose = 0 spike vanish and the mean snap back to the median. Switch to Bivariate to reveal the Glucose × BMI trend and class split. Finally switch to Multivariate and click a correlation pillar (like Age ↔ Pregnancies or Glucose ↔ Insulin) to show why checking collinearity matters.',
  },
  {
    id: 'regression',
    section: 'classic-ml',
    accent: 'teal',
    eyebrow: 'Part 1 · Classic ML · Linear Regression',
    title: 'Linear Regression: fitting the best line',
    lead: 'Predict a continuous value (like Glucose from BMI) by finding the line ŷ = w₀ + w₁x that shrinks every vertical error gap as much as possible.',
    cards: [
      {
        period: 'Model',
        heading: 'ŷ = w₀ + w₁x',
        detail: 'Intercept w₀ shifts the line up/down; slope w₁ controls how fast Glucose rises per unit BMI.',
      },
      {
        period: 'Error',
        heading: 'Residuals (eᵢ = yᵢ − ŷᵢ)',
        detail: 'Every amber bar connects an actual patient yᵢ directly to its predicted dot ŷᵢ on the line.',
      },
      {
        period: 'Objective',
        heading: 'Least Squares (Σ eᵢ²)',
        detail: 'Squaring each gap forms an area tile—OLS rotates and shifts the line until total squared area hits its minimum.',
      },
      {
        period: 'Fit Score',
        heading: 'R² (Variance Explained)',
        detail: 'Measures how much better your line is than simply guessing the average Glucose for everyone.',
      },
    ],
    interaction: 'regression',
    bounds: [10.5, 7.6, 5.5],
    notes:
      'Use the slope and intercept sliders live (~2 min)! Tilt the slope flat or steep and let students watch every amber residual bar stretch and the glowing squared-error tiles explode while RMSE climbs and R² drops. Then hit "Snap to Best Fit (OLS)"—the line glides right into the closed-form minimum. Click any white patient dot to inspect its exact residual.',
  },
  {
    id: 'metrics',
    section: 'classic-ml',
    accent: 'teal',
    eyebrow: 'Part 1 · Classic ML · Error Metrics',
    title: 'Same errors, four different stories',
    lead: 'Raw signed errors cancel out (+5 and −5 average to 0!). Each metric solves that differently—trading off outlier punishment vs readability.',
    metrics: [
      {
        name: 'MAE',
        value: 'mean(|e|)',
        formula: 'Takes absolute error so +5 & −5 don’t cancel to 0; linear penalty, same units.',
      },
      {
        name: 'MSE',
        value: 'mean(e²)',
        formula: 'Squares every error to remove signs smoothly—but explodes values dramatically (squared units!).',
      },
      {
        name: 'RMSE',
        value: '√MSE',
        formula: 'Roots MSE back into original units—still punishes big misses, hitting the sweet spot.',
      },
      {
        name: 'MAPE',
        value: 'mean(|e/y|)%',
        formula: 'Exact percentage of error—ideal for clear train/test evaluation reports across scales.',
      },
    ],
    interaction: 'metricsDemo',
    bounds: [11.8, 7.4, 6.2],
    notes:
      'Use the live preset buttons on stage (~2 min)! First click "+5 & −5 (Cancel Trap)" to show how raw average error falsely reads 0.0 while MAE, MSE, RMSE, and MAPE catch the real miss. Next click "10 & 20 (Classic)" and drag Error 2 up toward 35–40: watch MSE explode dramatically while RMSE roots it back to original units (the sweet spot) and MAPE updates the percentage ring for train/test reporting.',
  },
  {
    id: 'sigmoid',
    section: 'classic-ml',
    accent: 'teal',
    eyebrow: 'Part 1 · Classic ML · Logistic Regression & Sigmoid',
    title: 'Logistic Regression: from Glucose to Diabetes risk',
    lead: 'Linear regression shoots past 0 and 1. Logistic regression runs 4 clear steps—using the Sigmoid curve σ(z) = 1 / (1 + e⁻ᶻ)—to turn Pima patient features into a probability and decision.',
    cards: [
      {
        period: 'Step 1 · Inputs (x)',
        heading: 'Take a Pima patient',
        detail: 'Read clinical features—e.g. Glucose = 152 mg/dL (holding BMI ≈ 33, Age ≈ 36).',
      },
      {
        period: 'Step 2 · Linear Score (z)',
        heading: 'z = w₀ + w₁·Glucose',
        detail: 'Multiply by learned weights: z = −5.20 + 0.04 × 152 = +0.88 (any number from −∞ to +∞).',
      },
      {
        period: 'Step 3 · Sigmoid σ(z)',
        heading: 'Squeeze into (0, 1)',
        detail: 'σ(+0.88) = 1 / (1 + e⁻⁰·⁸⁸) = 0.707 → 70.7% chance of Diabetes along the S-curve.',
      },
      {
        period: 'Step 4 · Threshold (t)',
        heading: 'Turn risk into 0 or 1',
        detail: 'Compare P against cutoff t (0.50 default, or lower like 0.35 in screening to catch more cases).',
      },
    ],
    interaction: 'sigmoid',
    bounds: [10.8, 7.6, 5.5],
    notes:
      'Walk through the 4 steps live on the Pima example (~2.5 min)! First slide Patient Glucose from 95 → 132 → 168 mg/dL (or click any 3D dot) and watch the glowing orb ride the Sigmoid curve while z and σ(z) update live—pointing out the faint red linear line shooting illegally past 0 and 1. Next drag Threshold down from 0.50 to 0.35: the amber/teal split slides left along the S-curve, lowering the Glucose cutoff and boosting recall.',
  },
  {
    id: 'decision-trees',
    section: 'classic-ml',
    accent: 'teal',
    eyebrow: 'Part 1 · Classic ML · Decision Trees & Gini Split',
    title: 'Decision Trees: how a split is chosen',
    lead: 'At every node, CART tests candidate feature cutoffs and picks the split that drops impurity the most from Parent to Weighted Children.',
    cards: [
      {
        period: '1. Parent Gini',
        heading: 'G = 1 − Σ pₖ²',
        detail: '0.00 = completely pure, 0.50 = 50/50 mix. Our 40 mixed Pima patients start at G_parent = 0.480.',
      },
      {
        period: '2. Child Weighted Avg',
        heading: 'G_w = (n_L/N)·G_L + (n_R/N)·G_R',
        detail: 'Weight each child’s Gini by its share of patients—so a tiny pure group cannot cheat the score.',
      },
      {
        period: '3. Split Quality (ΔG)',
        heading: 'Gini Gain = G_parent − G_w',
        detail: 'Higher ΔG means cleaner separation. CART checks every feature & threshold and picks max ΔG.',
      },
      {
        period: 'Tree Families',
        heading: 'ID3 · CART · CHAID',
        detail: 'ID3 uses Entropy (Info Gain), CART uses Gini + pruning to prevent overfitting, CHAID uses Chi-Square.',
      },
    ],
    interaction: 'decisionTree',
    bounds: [10.4, 8.2, 5.8],
    notes:
      'Demo how CART actually chooses a split (~2.5 min)! Start on Age or BMI so students see mixed teal/amber chambers, high weighted child Gini, and a small ΔG bar. Then switch to Glucose (or hit "Find Best Split")—watch the 40 patient spheres fly apart into a clean Teal left chamber and Amber right chamber as G_weighted drops and the center ΔG pillar shoots up!',
  },
  {
    id: 'confusion-matrix',
    section: 'classic-ml',
    accent: 'amber',
    eyebrow: 'Part 1 · Classic ML · Classification Evaluation',
    title: 'Confusion Matrix & Classification Metrics',
    lead: 'A confusion matrix cross-tabulates Actual outcomes (rows) vs Model predictions (columns) into TN, FP, FN, and TP—then metrics score the specific mistakes that matter most.',
    cards: [
      {
        period: 'Accuracy · 75%',
        heading: '(TP + TN) / All',
        detail: '116 / 154 overall right—sounds good, yet hides the 19 sick patients sent home.',
      },
      {
        period: 'Precision · 65%',
        heading: 'TP / (TP + FP)',
        detail: 'When we predict Diabetes, how often are we right? Controls False Alarms (Type I).',
      },
      {
        period: 'Recall · 65%',
        heading: 'TP / (TP + FN)',
        detail: 'Of all 55 truly sick patients, we caught 36 and missed 19 (FN = Type II, most costly!).',
      },
      {
        period: 'F1-Score · 65%',
        heading: '2·P·R / (P + R)',
        detail: 'Harmonic mean of Precision & Recall—ignores easy True Negatives (80) and punishes imbalance.',
      },
    ],
    interaction: 'confusionMatrix',
    bounds: [11.2, 7.8, 8.2],
    notes:
      'First orient students to the 2×2 board (~2 min): rows = Actual outcome, columns = Predicted outcome. Click through Accuracy → Precision → Recall → F1 in the panel so the exact numerator/denominator towers light up on the 3D matrix! Point out how Precision scans the Predicted = 1 column while Recall scans the Actual = 1 row—and clicking the pulsing red FN (19) tower explains why missed sick patients hurt far more than a second blood test.',
  },
  {
    id: 'model-compare',
    section: 'classic-ml',
    accent: 'teal',
    eyebrow: 'Part 1 · Classic ML · Benchmarking',
    title: 'Same patients, three models',
    lead: 'Keep the train/test split and metric fixed—only change the algorithm.',
    bullets: [
      'AdaBoost — 65% recall: sensitive to noisy outliers in small clinical sets.',
      'Gradient Boosting — 76% recall: sequential residual correction lifts detection.',
      'Random Forest — 84% recall: averaging diverse decorrelated trees wins on this split.',
    ],
    callout: 'Never fall in love with one algorithm before benchmarking on the exact same validation split.',
    bounds: [10, 7, 5],
    notes:
      'Point to the three rising towers (~1 min). Same 768 patients, same preprocessing, same metric—almost a 20-point jump in recall just from disciplined model comparison.',
  },
  {
    id: 'ensembles',
    section: 'classic-ml',
    accent: 'teal',
    eyebrow: 'Part 1 · Classic ML · Ensembles',
    title: 'Bagging vs Boosting: two ways to team up',
    lead: 'Why one weak tree struggles—and why a committee dominates tabular data.',
    bullets: [
      'Bagging (Random Forest): train many trees in parallel on bootstrap samples; average or vote to slash variance.',
      'Boosting (AdaBoost, XGBoost, LightGBM): train trees one after another—each new tree focuses on the previous mistakes to slash bias.',
      'For structured/tabular datasets in production, gradient-boosted trees remain the baseline to beat.',
    ],
    bounds: [12, 7, 6],
    notes:
      'Compare left and right in the 3D scene (~1 min). Left side: parallel cones voting together (bagging). Right side: a growing chain where each block repairs the error of the block before it (boosting). That wraps Classic ML—now let’s cross into Deep Learning.',
  },

  // =========================================================================
  // PART 1: DEEP LEARNING (~13 min, Slides 13 - 18)
  // =========================================================================
  {
    id: 'neural-network',
    section: 'deep-learning',
    accent: 'indigo',
    eyebrow: 'Part 1 · Deep Learning · Perceptron → Backprop → MLP',
    title: 'From one perceptron to a deep network',
    lead: 'Start with a single neuron’s math—run one forward guess, send error backward via the chain rule, update weights, then stack layers into an MLP.',
    cards: [
      {
        period: '1. Perceptron (1957)',
        heading: 'z = w₁x₁ + w₂x₂ + b',
        detail: 'Multiplies each input by a weight, adds a bias, and passes z through a non-linear activation σ(z).',
      },
      {
        period: '2. Forward Pass →',
        heading: 'Guess ŷ & score Loss L',
        detail: 'Signals flow left-to-right: inputs → Σ+b → σ(z) = ŷ → Loss L = ½(ŷ − y)².',
      },
      {
        period: '3. Backward Pass ←',
        heading: 'Chain Rule: ∂L/∂w₁',
        detail: '(∂L/∂ŷ)·(∂ŷ/∂z)·(∂z/∂w₁) multiplies three local slopes right-to-left so each weight knows how to fix the error.',
      },
      {
        period: '4. Stack into MLP',
        heading: '4 → 6 → 6 → 1 Layers',
        detail: 'Stacking perceptrons with activations lets hidden layers learn curves and representations automatically.',
      },
    ],
    interaction: 'neuralNetwork',
    bounds: [11.2, 7.6, 5.5],
    notes:
      'Walk students step-by-step (~3 min): (1) Start on Single Perceptron + Forward Pass so they see exact numbers x₁=0.8, x₂=0.5 → z → σ(z) → Loss. (2) Click "← Backprop (Chain Rule)" so the amber waves reverse right-to-left and reveal the 3 multiplied derivatives ∂L/∂ŷ, ∂ŷ/∂z, and ∂z/∂w₁. (3) Click "Update Weights" 2–3 times and watch w₁/w₂ thicken, ŷ climb toward 1.0, and the red Loss sphere shrink! (4) Finally toggle "4-6-6-1 MLP" to show the exact same forward/backward pass running across an entire network.',
  },
  {
    id: 'gradient-descent',
    section: 'deep-learning',
    accent: 'indigo',
    eyebrow: 'Part 1 · Deep Learning · Optimization',
    title: 'Learning is walking downhill',
    lead: 'Backpropagation computes the slope ∂L/∂w for every weight; gradient descent takes a step downhill.',
    bullets: [
      'Update rule: w ← w − η · ∇L(w), where η is the learning rate.',
      'Too small: training crawls and stalls on plateaus.',
      'Too large: the ball overshoots the valley and oscillates wildly.',
    ],
    interaction: 'learningRate',
    bounds: [10, 7, 9],
    notes:
      'Demo the learning-rate slider live (~2.5 min)! Start around 1.2 (smooth path to the bottom). Slide down to 0.3 (barely moves). Then slide up to 6.0–9.0 so students visibly see the ball bounce back and forth across the valley walls. Backprop is just the chain rule from calculus 1 applied at scale.',
  },
  {
    id: 'training-tricks',
    section: 'deep-learning',
    accent: 'indigo',
    eyebrow: 'Part 1 · Deep Learning · Training Tricks',
    title: 'Making deep networks actually converge',
    lead: 'Raw gradient descent is slow and fragile. Five practical tricks make modern training work.',
    bullets: [
      'SGD: estimate gradients on mini-batches—noisy, fast, and escapes shallow traps.',
      'Momentum: remember past velocity so steps glide smoothly through ravines.',
      'Adam: adapts the step size per parameter using first and second moments.',
      'Dropout & Batch Normalization: randomly silence neurons to prevent co-adaptation; normalize layer activations to stabilize gradients.',
    ],
    bounds: [10, 7, 9],
    notes:
      'Watch the three labelled balls race on the same loss bowl (~2 min): SGD jitters, Momentum sweeps smoothly, and Adam adapts straight into the minimum. Add one line on Dropout (regularization) and BatchNorm (stable activations).',
  },
  {
    id: 'architectures',
    section: 'deep-learning',
    accent: 'indigo',
    eyebrow: 'Part 1 · Deep Learning · CNN vs RNN (and LSTM)',
    title: 'Matching the network to the data shape',
    lead: 'Inspect each architecture separately: CNNs scan spatial grids, while RNNs and LSTMs belong to the same recurrent sequence family—an LSTM is simply an RNN upgraded with a gated memory highway.',
    cards: [
      {
        period: 'Images · Grid',
        heading: 'CNN (Convolutional)',
        detail: 'Slides a shared 3×3 filter over pixels (e.g. medical scan) to build feature maps & pool peaks anywhere in the image.',
      },
      {
        period: 'Sequences · Vanilla',
        heading: 'RNN (Recurrent)',
        detail: 'Reads tokens step-by-step updating one hidden state hₜ—simple, but early words fade over long gaps (vanishing gradient).',
      },
      {
        period: 'Sequences · Gated RNN',
        heading: 'LSTM (= Upgraded RNN)',
        detail: 'Same recurrent loop as an RNN, plus a protected Cell State highway Cₜ and 3 gates (Forget, Input, Output) so key clues survive.',
      },
    ],
    interaction: 'architectures',
    bounds: [12, 7.6, 6.2],
    notes:
      'Step through the three tabs separately (~2.5 min): (1) CNN: show the 3×3 amber filter sliding across the 5×5 medical scan and lighting up the peak cell in the 3×3 feature map. (2) RNN: watch the word "SEVERE" at t₃ shrink from 96% → 48% → 19% by t₅ because one hidden state hₜ keeps getting overwritten. (3) LSTM: emphasize explicitly that an LSTM IS an RNN—the exact same recurrent loop sits at the bottom (hₜ), while the golden Cell State highway (Cₜ) at the top + Forget/Input/Output gates carry "SEVERE" intact at 95%!',
  },
  {
    id: 'transformers',
    section: 'deep-learning',
    accent: 'indigo',
    eyebrow: 'Part 1 · Deep Learning · Three Transformer Families',
    title: 'Not all Transformers look the same',
    lead: 'All Transformers use Positional Encoding + Multi-Head Self-Attention (Q, K, V)—but their wiring & attention masks split them into three distinct architectures.',
    cards: [
      {
        period: 'Encoder-Only',
        heading: 'Bidirectional (BERT)',
        detail: 'Every word sees BOTH left & right context. Built for embeddings, search, classification, and medical NER.',
      },
      {
        period: 'Decoder-Only',
        heading: 'Causal Mask (GPT / Gemini)',
        detail: 'Future tokens are masked (−∞) so each word sees only the past—built for next-token generation & chat.',
      },
      {
        period: 'Encoder + Decoder',
        heading: 'Cross-Attention (2017 / T5)',
        detail: 'Encoder reads full input into K & V memory; Decoder queries it via Cross-Attention for translation & speech (Whisper).',
      },
    ],
    interaction: 'transformers',
    bounds: [11.8, 7.6, 5.8],
    notes:
      'Use the 3 tabs live (~3 min)! Start on Encoder-Only: click "it" and show attention arcs reaching BOTH backward to "model" and forward to "drifted" (BERT-style understanding). Switch to Decoder-Only: point to the glowing red Causal Mask wall blocking future tokens so GPT/Gemini cannot cheat while predicting the next word. Switch to Encoder + Decoder: show the two separate towers bridged by Cross-Attention (Q from Decoder querying K, V from Encoder)—the original 2017 Attention Is All You Need architecture!',
  },
  {
    id: 'decoding',
    section: 'deep-learning',
    accent: 'indigo',
    eyebrow: 'Part 1 · Deep Learning · LLM Sampling',
    title: 'How ChatGPT picks its next word',
    lead: 'An LLM does not output a word—it outputs a score (logit) for every token in its vocabulary.',
    bullets: [
      'Softmax turns raw logits into probabilities summing to 100%.',
      'Temperature (T) scales logits before softmax: low T = sharp & deterministic, high T = flat & creative.',
      'Top-k keeps only the k best tokens; Top-p (nucleus) keeps the smallest set whose probability sums to p.',
    ],
    interaction: 'temperature',
    bounds: [11, 7, 6],
    notes:
      'Play with the temperature slider live (~2 min)! Watch the bars reshape and a sampled word light up every 1.5 seconds. At T=0.2 it picks "model" almost every time; at T=1.8 even "unicorn" gets sampled. This is literally the probability distribution from your stats class running at trillion-parameter scale. (End of Part 1 — ~25 min mark!)',
  },

  // =========================================================================
  // PART 2: PRODUCTION (~25 min, Slides 19 - 29)
  // =========================================================================
  {
    id: 'prod-loop',
    section: 'production',
    accent: 'amber',
    eyebrow: 'Part 2 · Production Systems',
    title: 'Training is only half the system',
    lead: 'A 94% model sitting in model_final_v3.ipynb serves zero users.',
    cards: [
      { period: '01', heading: 'Serialize', detail: 'Freeze weights & preprocessing into a reproducible, versioned artifact.' },
      { period: '02', heading: 'Serve', detail: 'Wrap inference in a typed, containerized API or scheduled batch job.' },
      { period: '03', heading: 'Optimize', detail: 'Meet real latency, throughput, and cloud cost budgets.' },
      { period: '04', heading: 'Monitor', detail: 'Detect silent data drift, latency spikes, and quality decay.' },
    ],
    bounds: [10, 7, 8],
    notes:
      'Pivot to Part 2 (~2 min). Ask the room: how many of you have finished a Kaggle notebook and closed the tab? In industry, that is the starting line. Walk around the four glowing platforms in the 3D ring—our roadmap for the next 25 minutes.',
  },
  {
    id: 'serialization',
    section: 'production',
    accent: 'amber',
    eyebrow: 'Part 2 · Production · Artifacts',
    title: 'Serialization: packaging the model safely',
    lead: 'Save the entire pipeline—imputers, scalers, encoders, AND model weights—together.',
    bullets: [
      '.pkl / .joblib: fast for scikit-learn, but tightly coupled to exact Python & library versions—pin requirements!',
      'Security warning: never load untrusted pickle files—unpickling can execute arbitrary code.',
      'ONNX / Safetensors: portable, cross-language runtimes (C++, Rust, Java, browser) with zero arbitrary code execution.',
    ],
    bounds: [12, 6, 6],
    notes:
      'Gesture to the 3D flow (~2 min): trained model orb -> packaged file cube -> server rack. Share a quick war story: saving only the model without the scaler causes silent garbage predictions in production. Pin versions and prefer ONNX or safetensors when crossing teams.',
  },
  {
    id: 'api-deploy',
    section: 'production',
    accent: 'amber',
    eyebrow: 'Part 2 · Production · Serving',
    title: 'Deploying the API with FastAPI & Docker',
    lead: 'Load the model once at startup, validate every request with types, and ship in a container.',
    code: `from fastapi import FastAPI
from pydantic import BaseModel
import joblib

app = FastAPI()
model = joblib.load("diabetes_pipe.joblib")  # load once!

class Patient(BaseModel):
    glucose: float
    bmi: float
    age: int

@app.post("/predict")
def predict(p: Patient):
    prob = model.predict_proba([[p.glucose, p.bmi, p.age]])[0, 1]
    return {"risk": round(float(prob), 4)}`,
    callout: 'Docker bundles Python, pinned wheels, and the model artifact so "works on my laptop" works identically in the cloud.',
    bounds: [11, 7, 6],
    notes:
      'Walk through the 14-line FastAPI snippet (~2.5 min). Point out three production habits: (1) load the model once at startup, NOT inside /predict; (2) Pydantic rejects bad types before they crash NumPy; (3) Docker freezes the OS and dependency layer.',
  },
  {
    id: 'optimize-api',
    section: 'production',
    accent: 'amber',
    eyebrow: 'Part 2 · Production · Performance',
    title: 'Optimizing the API: latency vs throughput',
    lead: 'Latency is how fast one request finishes; throughput is how many requests per second you survive.',
    bullets: [
      'Rate limiting & Pagination: protect servers from bursty clients and giant responses.',
      'Caching & Async processing: avoid recomputing repeated work or blocking HTTP threads.',
      'Quantization (FP32 → INT8) & smaller payloads: shrink model memory 4× and cut JSON bloat.',
    ],
    bounds: [10, 7, 8],
    notes:
      'Explain the latency vs throughput trade-off (~2 min): batching requests on a GPU raises throughput massively while adding a few milliseconds of latency. Point to the six orbiting tools around the API core.',
  },
  {
    id: 'cache-queue',
    section: 'production',
    accent: 'amber',
    eyebrow: 'Part 2 · Production · Architecture Patterns',
    title: 'Caching and async queues',
    lead: 'Two patterns that solve 80% of real-world ML scaling bottlenecks.',
    bullets: [
      'Prediction cache (teal lane): hash the canonical input (e.g. Redis key) and return the cached score in <2 ms.',
      'Async task queue (amber lane): for heavy PDF/vision/LLM jobs, return a task_id immediately (202 Accepted) and let background workers process it.',
      'Result: web servers stay responsive even when inference takes 10 seconds.',
    ],
    bounds: [12, 7, 6],
    notes:
      'Compare the two particle lanes (~2 min). Top teal lane bounces off the cache and returns instantly; bottom amber lane drops jobs into a queue where workers chew through them at a steady pace without timing out the user’s browser.',
  },
  {
    id: 'batch-stream',
    section: 'production',
    accent: 'amber',
    eyebrow: 'Part 2 · Production · Execution Modes',
    title: 'Batch vs streaming inference',
    lead: 'Do you actually need a 24/7 real-time API—or a nightly job?',
    bullets: [
      'Batch (teal): compute predictions ahead of time on a schedule (hourly/nightly) and write them to a database.',
      'Streaming (amber): score each event within milliseconds as it arrives over a topic (Kafka / Kinesis).',
      'Batch is simpler, cheaper, and easier to debug—only pay for streaming when seconds genuinely matter.',
    ],
    bounds: [12, 7, 6],
    notes:
      'Contrast the two halves of the 3D scene (~2 min): left releases periodic neat chunks on a ticking clock; right flows continuously like a Kafka stream. Challenge the instinct to make everything real-time.',
  },
  {
    id: 'case-study',
    section: 'production',
    accent: 'amber',
    eyebrow: 'Part 2 · Production · Real Case Study',
    title: 'Sale notifications for 10,000 customers',
    lead: 'An end-to-end hybrid architecture combining batch intelligence with continuous delivery.',
    pipeline: [
      { step: '1. Ingest 6m orders', group: 'part1' },
      { step: '2. Train offline', group: 'part1' },
      { step: '3. Re-rank stock/sale', group: 'part1' },
      { step: '4. Store recs', group: 'part1' },
      { step: '5. Queue + rate limit', group: 'part2' },
      { step: '6. Push / Email / SMS', group: 'part2' },
      { step: '7. Track opens/buys', group: 'part2' },
    ],
    callout: 'Teal = offline batch (AWS RDS + SageMaker). Amber = continuous throttled delivery (SQS + SNS/SES) so 10,000 messages do not trip spam filters or crash checkout.',
    bounds: [13, 7, 7],
    notes:
      'Walk step-by-step along the seven 3D stations ending in the customer cloud lighting up (~3 min). Notice how steps 1–4 are pure batch (RDS + SageMaker), while steps 5–7 are rate-limited streaming delivery (SNS/SES). Feedback from step 7 flows right back into next week’s training data!',
  },
  {
    id: 'design-questions',
    section: 'production',
    accent: 'amber',
    eyebrow: 'Part 2 · Production · System Design',
    title: 'Justify the architecture with four questions',
    lead: 'Never pick Batch or Streaming by hype—score the problem on four axes.',
    bullets: [
      'Freshness: how stale can a prediction be before it loses value?',
      'Volume & burstiness: steady nightly rows or unpredictable live spikes?',
      'Cost of errors: annoying promo email vs fraudulent card swipe?',
      'Budget: what can the team afford in cloud spend and on-call complexity?',
    ],
    interaction: 'designScenario',
    bounds: [11, 7, 6],
    notes:
      'Flip the scenario toggle live (~2 min)! Watch the four columns reshape from "Sale notifications" (Verdict: Batch) to "Fraud check" (Verdict: Streaming). In interviews and real design reviews, this 4-question rubric instantly sets you apart.',
  },
  {
    id: 'inference-cost',
    section: 'production',
    accent: 'amber',
    eyebrow: 'Part 2 · Production · Economics',
    title: 'Where your cloud bill actually goes',
    lead: 'Every serving pattern bills you for a different shape of usage over 24 hours.',
    bullets: [
      'Batch job: short compute burst once a day—zero idle bill.',
      'Always-on API: steady flat cost 24/7 even at 3 AM—best for high sustained traffic.',
      'Serverless: scales to zero at night, spikes with daytime traffic (watch cold starts).',
      'On-device (phone/browser): near-zero server bill—you pay in model size & battery.',
    ],
    callout: 'Values in the 3D chart are illustrative shapes of 24-hour spend, not literal vendor prices.',
    bounds: [12, 7, 7],
    notes:
      'Point out the 24-hour profiles in 3D (~2 min) and emphasize the "illustrative, not prices" label. Engineers who understand unit economics—cost per 1,000 predictions—get their ML projects funded and kept alive.',
  },
  {
    id: 'drift-types',
    section: 'production',
    accent: 'amber',
    eyebrow: 'Part 2 · Production · Model Decay',
    title: 'Models rot: drift types & data leakage',
    lead: 'Even if your code never changes, the world outside your API does.',
    bullets: [
      'Sudden: a shock overnight (e.g., new sensor firmware or pandemic lockdown).',
      'Gradual: new behavior slowly replaces the old population.',
      'Incremental: slow continuous shift over months (inflation, aging users).',
      'Recurring: seasonal waves (holidays, exam season, monsoon).',
    ],
    callout: 'Also watch for Data Leakage before launch: future info sneaking into training features makes test scores look magical and production fail on day one.',
    interaction: 'driftType',
    bounds: [11, 7, 6],
    notes:
      'Let the drift selector auto-cycle or click through each type (~2.5 min). Compare the anchored teal training curve with the moving amber live distribution. Remind them of data leakage—scaling before train/test split is the classic beginner version.',
  },
  {
    id: 'catch-drift',
    section: 'production',
    accent: 'amber',
    eyebrow: 'Part 2 · Production · Observability',
    title: 'Catching drift before users complain',
    lead: 'You often wait weeks for ground-truth labels—so monitor inputs and outputs first.',
    bullets: [
      'Input drift: run two-sample Kolmogorov–Smirnov (KS) tests or PSI comparing live features against training.',
      'Output drift: track predicted risk histograms—if positive rate doubles overnight, investigate.',
      'Delayed ground truth: once real labels arrive, recompute recall/RMSE and trigger Alert → Retrain → Rollback.',
    ],
    bounds: [11, 7, 6],
    notes:
      'Watch the KS statistic climb past the threshold and flip the beacon amber (~2.5 min). Close the loop back to their stats class: Kolmogorov–Smirnov is literally a classic non-parametric statistical test running inside modern MLOps monitors!',
  },

  // =========================================================================
  // CLOSING (Slides 30 - 31)
  // =========================================================================
  {
    id: 'takeaways',
    section: 'closing',
    accent: 'teal',
    eyebrow: 'Closing · Action Plan',
    title: 'What I would do in your position',
    lead: 'Four concrete steps you can finish before graduation.',
    cards: [
      { period: 'Step 1', heading: 'One dataset, end to end', detail: 'Pick a messy dataset, clean it, baseline it, evaluate the right metric, and document trade-offs.' },
      { period: 'Step 2', heading: 'Master Python, NumPy & pandas', detail: 'Write clean vectorized code and understand shapes, joins, and leakage by instinct.' },
      { period: 'Step 3', heading: 'Read foundational papers', detail: 'Start with "Attention Is All You Need" (2017)—read slowly with a notebook beside you.' },
      { period: 'Step 4', heading: 'Ship behind an API', detail: 'Put a small model inside FastAPI + Docker with one simple UI. One live URL beats ten notebooks.' },
    ],
    bounds: [11, 8, 6],
    notes:
      'Bring the energy home (~2 min). Encourage students not to wait for a job title to build a production-shaped project. One clean deployed demo with a thoughtful README is unforgettable in interviews.',
  },
  {
    id: 'questions',
    section: 'closing',
    accent: 'teal',
    eyebrow: 'Thank You · Q&A',
    title: 'Questions?',
    subtitle: 'Ram Kashyap — Author of the manuscript "From Decisions to Deployment: The Full Journey of AI and Data Science".',
    contact: [
      { label: 'Email', value: 'ram.kashyap@example.com (placeholder)' },
      { label: 'LinkedIn', value: 'linkedin.com/in/ram-kashyap (placeholder)' },
      { label: 'GitHub', value: 'github.com/ram-kashyap (placeholder)' },
    ],
    chips: ['Press N for notes', 'Press F for calm mode', 'Use ← / → or click ticks to revisit any slide'],
    bounds: [9, 7, 7],
    notes:
      'Open the floor for Q&A (~3–5 min). Remind students they can ask about anything—statistics courses, switching into engineering, freelancing, AI in healthcare, or the book. Update placeholder contact links before presenting live.',
  },
]
