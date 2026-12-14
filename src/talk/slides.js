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
    bounds: [9, 7, 8],
    notes:
      'Introduce the running dataset (~1 min). Point out the two overlapping clouds in 3D (Glucose, BMI, Age). Notice there is no neat wall separating teal from amber—that overlap is why we need probabilities and careful evaluation.',
  },
  {
    id: 'explore',
    section: 'classic-ml',
    accent: 'teal',
    eyebrow: 'Part 1 · Classic ML · Data Quality',
    title: 'Look before you model',
    lead: 'A model happily learns garbage if you never plot the columns first.',
    bullets: [
      'Check data types & ranges: numeric strings, wrong units, and impossible values.',
      'Hidden missingness: a Glucose reading of 0 is not a healthy patient—it is an unrecorded lab test.',
      'Outliers & IQR: values beyond Q1 − 1.5·IQR or Q3 + 1.5·IQR skew averages, linear fits, and scaling.',
    ],
    callout: 'Rule of thumb: replace biologically impossible zeros with NaN, then impute using training-fold statistics only.',
    bounds: [11, 7, 5],
    notes:
      'Highlight the amber spike at zero on the histogram (~1.5 min). Ask students: can a living patient have zero blood glucose? No! Catching that single anomaly before fitting improves every downstream model more than hyperparameter tuning.',
  },
  {
    id: 'regression',
    section: 'classic-ml',
    accent: 'teal',
    eyebrow: 'Part 1 · Classic ML · Regression',
    title: 'Best-fit line: errors are the gaps',
    lead: 'Linear regression picks weights that make the vertical residuals as small as possible.',
    bullets: [
      'Prediction: ŷ = w₀ + w₁x₁ + … + wₚxₚ — a straight line or hyperplane through feature space.',
      'Residual (error): eᵢ = yᵢ − ŷᵢ — each vertical amber segment connecting a point to the line.',
      'Ordinary Least Squares minimizes the sum of squared residuals so positive and negative gaps do not cancel.',
    ],
    bounds: [10, 7, 7],
    notes:
      'Connect directly to their stats syllabus (~1.5 min). Every vertical amber bar in the 3D scatter is one patient’s error. Regression is simply rotating and shifting that teal line until the total cost of those bars is minimized.',
  },
  {
    id: 'metrics',
    section: 'classic-ml',
    accent: 'teal',
    eyebrow: 'Part 1 · Classic ML · Error Metrics',
    title: 'Same errors, four different numbers',
    lead: 'Suppose actual = 100, and two predictions are 90 (error 10) and 80 (error 20).',
    metrics: [
      { name: 'MAE', value: '15.0', formula: '(10 + 20) / 2 — average gap in original units' },
      { name: 'MSE', value: '250', formula: '(100 + 400) / 2 — punishes big misses quadratically' },
      { name: 'RMSE', value: '15.8', formula: '√250 — back to original units, still outlier-sensitive' },
      { name: 'MAPE', value: '15%', formula: 'average |error / actual| — scale-free percentage' },
    ],
    bounds: [10, 7, 6],
    notes:
      'Point to the 3D scene (~1.5 min): on the left, errors 10 and 20 look 2× apart. On the right, their squared slabs are 100 vs 400—4× apart! That is why MSE/RMSE react strongly to large misses, while MAE treats every unit equally.',
  },
  {
    id: 'sigmoid',
    section: 'classic-ml',
    accent: 'teal',
    eyebrow: 'Part 1 · Classic ML · Classification',
    title: 'From a number to a decision',
    lead: 'Logistic regression squeezes any linear score z into a probability between 0 and 1 via the sigmoid σ(z) = 1 / (1 + e⁻ᶻ).',
    bullets: [
      'The model outputs a probability—you choose the decision threshold.',
      'Default 0.50 treats false alarms and missed cases equally.',
      'Lower the threshold in medical screening to catch more true cases at the cost of extra follow-up tests.',
    ],
    interaction: 'sigmoid',
    bounds: [10, 7, 6],
    notes:
      'Use the threshold slider live (~1.5 min). Drag it down to 0.30 and watch more amber points cross above the plane—recall climbs, false positives climb. Drag to 0.75 and only high-certainty cases trigger. Emphasize: choosing a threshold is a domain decision, not just a math default.',
  },
  {
    id: 'decision-trees',
    section: 'classic-ml',
    accent: 'teal',
    eyebrow: 'Part 1 · Classic ML · Tree Models',
    title: 'Decision trees: split until pure',
    lead: 'A tree asks a sequence of if/else questions to partition patients into cleaner groups.',
    bullets: [
      'ID3: picks splits using Information Gain (Entropy reduction).',
      'CART: binary splits via Gini impurity (or MSE for regression) + cost-complexity pruning to curb overfitting.',
      'CHAID: multi-way splits driven by Chi-Square statistical significance tests.',
    ],
    callout: 'Trees need zero feature scaling and are easy to explain to clinicians—but a single deep tree memorizes noise.',
    bounds: [10, 8, 6],
    notes:
      'Follow the glowing ball travelling root to leaf (~1.5 min). Each internal node tests a feature like Glucose > 127 or BMI > 29. Mention why pruning matters: without depth limits, a tree builds one leaf per patient and collapses on new data.',
  },
  {
    id: 'confusion-matrix',
    section: 'classic-ml',
    accent: 'amber',
    eyebrow: 'Part 1 · Classic ML · Cost of Errors',
    title: 'Which mistake costs more?',
    lead: 'On a 154-patient test split, accuracy alone hides the 19 sick patients we sent home.',
    stats: [
      { label: 'Correct Neg (TN)', value: '80' },
      { label: 'False Alarms (FP)', value: '19' },
      { label: 'Missed Cases (FN)', value: '19' },
      { label: 'Caught (TP)', value: '36' },
    ],
    callout: 'Recall = TP / (TP + FN) = 36 / (36 + 19) = 36 / 55 = 65%. In screening, a missed patient hurts far more than a second blood test.',
    bounds: [10, 7, 7],
    notes:
      'Pause on the four towers (~1.5 min). Accuracy is (80+36)/154 = 75%, which sounds decent—until you look at the amber Missed (FN) tower of 19 patients. Always ask: what happens in the real world for FP vs FN?',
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
    eyebrow: 'Part 1 · Deep Learning · Foundations',
    title: 'From one neuron to a network',
    lead: 'Stack simple weighted sums with non-linear activations and they learn their own features.',
    bullets: [
      '1943 McCulloch–Pitts neuron → 1957 Rosenblatt Perceptron (a single linear boundary).',
      'Multilayer Perceptron (MLP): hidden layers compose simple curves into complex decision regions.',
      'Activation (ReLU, GELU) adds non-linearity; Loss (cross-entropy, MSE) scores how wrong the output is.',
    ],
    bounds: [11, 7, 6],
    notes:
      'Walk through the 4-6-6-1 network pulsing in 3D (~2 min). Without a non-linear activation, ten stacked linear layers collapse into a single matrix multiply. Activations + depth let networks learn representations directly from pixels, audio, and text.',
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
    eyebrow: 'Part 1 · Deep Learning · Inductive Biases',
    title: 'Three architectures for three data shapes',
    lead: 'Match the wiring of the network to the structure of the input.',
    cards: [
      {
        period: 'Images',
        heading: 'CNN (Convolutional)',
        detail: 'Sliding filters detect edges, textures, and shapes with translation invariance.',
      },
      {
        period: 'Sequences',
        heading: 'RNN (Recurrent)',
        detail: 'Passes a hidden state step-by-step, but struggles with vanishing gradients over long spans.',
      },
      {
        period: 'Long Memory',
        heading: 'LSTM (Gated)',
        detail: 'Forget, input, and output gates carry important context across long time series.',
      },
    ],
    bounds: [12, 7, 6],
    notes:
      'Point left-to-right at the three miniature models (~2 min): stacked spatial feature maps for CNN, looping recurrent ring for RNN, and gated memory cell for LSTM. Set up the bridge to the next slide: RNNs still read one word at a time, which limits GPU parallelism.',
  },
  {
    id: 'transformers',
    section: 'deep-learning',
    accent: 'indigo',
    eyebrow: 'Part 1 · Deep Learning · Attention',
    title: 'Transformers: every word attends to every word',
    lead: 'Self-attention replaces sequential loops with direct weighted connections across the whole prompt.',
    bullets: [
      'Query, Key, Value (Q, K, V): each token asks what it needs (Q), matches every token’s label (K), and blends their content (V).',
      'Positional encoding injects word order since attention itself is order-blind.',
      'Multi-head attention runs several lenses in parallel—syntax, coreference, and domain meaning at once.',
    ],
    bounds: [11, 7, 6],
    notes:
      'Point to the glowing arcs cycling across the sentence tokens (~2.5 min). When the active token is "it", thick bright arcs lock onto the noun it refers to—no matter how far back in the sentence. Because all tokens attend in parallel, Transformers unlocked massive GPU scaling.',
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
