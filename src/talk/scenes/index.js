import { CoverScene } from './CoverScene.jsx'
import { SpeakerScene } from './SpeakerScene.jsx'
import { PlanScene } from './PlanScene.jsx'
import { DatasetScene } from './DatasetScene.jsx'
import { ExploreScene } from './ExploreScene.jsx'
import { RegressionScene } from './RegressionScene.jsx'
import { MetricsScene } from './MetricsScene.jsx'
import { SigmoidScene } from './SigmoidScene.jsx'
import { DecisionTreeScene } from './DecisionTreeScene.jsx'
import { ConfusionScene } from './ConfusionScene.jsx'
import { ModelsCompareScene } from './ModelsCompareScene.jsx'
import { EnsemblesScene } from './EnsemblesScene.jsx'
import { NetworkScene } from './NetworkScene.jsx'
import { GradientDescentScene } from './GradientDescentScene.jsx'
import { OptimizersScene } from './OptimizersScene.jsx'
import { ArchitecturesScene } from './ArchitecturesScene.jsx'
import { TransformerScene } from './TransformerScene.jsx'
import { DecodingScene } from './DecodingScene.jsx'
import { ProdLoopScene } from './ProdLoopScene.jsx'
import { SerializationScene } from './SerializationScene.jsx'
import { ApiDeployScene } from './ApiDeployScene.jsx'
import { OptimizeApiScene } from './OptimizeApiScene.jsx'
import { CacheQueueScene } from './CacheQueueScene.jsx'
import { BatchStreamScene } from './BatchStreamScene.jsx'
import { CaseStudyScene } from './CaseStudyScene.jsx'
import { DesignQuestionsScene } from './DesignQuestionsScene.jsx'
import { InferenceCostScene } from './InferenceCostScene.jsx'
import { DriftTypesScene } from './DriftTypesScene.jsx'
import { CatchDriftScene } from './CatchDriftScene.jsx'
import { TakeawaysScene } from './TakeawaysScene.jsx'

export const SCENE_COMPONENTS = {
  cover: CoverScene,
  speaker: SpeakerScene,
  plan: PlanScene,
  dataset: DatasetScene,
  explore: ExploreScene,
  regression: RegressionScene,
  metrics: MetricsScene,
  sigmoid: SigmoidScene,
  'decision-trees': DecisionTreeScene,
  'confusion-matrix': ConfusionScene,
  'model-compare': ModelsCompareScene,
  ensembles: EnsemblesScene,
  'neural-network': NetworkScene,
  'gradient-descent': GradientDescentScene,
  'training-tricks': OptimizersScene,
  architectures: ArchitecturesScene,
  transformers: TransformerScene,
  decoding: DecodingScene,
  'prod-loop': ProdLoopScene,
  serialization: SerializationScene,
  'api-deploy': ApiDeployScene,
  'optimize-api': OptimizeApiScene,
  'cache-queue': CacheQueueScene,
  'batch-stream': BatchStreamScene,
  'case-study': CaseStudyScene,
  'design-questions': DesignQuestionsScene,
  'inference-cost': InferenceCostScene,
  'drift-types': DriftTypesScene,
  'catch-drift': CatchDriftScene,
  takeaways: TakeawaysScene,
  questions: CoverScene, // Slide 31 reuses the Cover scene as requested
}
