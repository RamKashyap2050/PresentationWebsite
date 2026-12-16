import { sigmoid } from './threeHelpers.js'

export const PERCEPTRON_INPUT = {
  x1: 0.8, // Normalized Glucose
  x2: 0.5, // Normalized BMI
  y: 1.0, // Target Outcome = 1 (Diabetes)
  lr: 1.5, // Visible step size for classroom demo
}

export const INITIAL_WEIGHTS = {
  w1: 0.4,
  w2: 0.2,
  b: -0.2,
  step: 0,
}

/**
 * Exact forward + backward (chain rule) math for one sigmoid perceptron
 * with squared-error loss L = 0.5 * (yHat - y)^2.
 */
export function computePerceptron(weights) {
  const { x1, x2, y } = PERCEPTRON_INPUT
  const { w1, w2, b } = weights

  // Forward pass
  const z = w1 * x1 + w2 * x2 + b
  const yHat = sigmoid(z)
  const err = yHat - y
  const loss = 0.5 * err * err

  // Backward pass — 3-link Chain Rule
  const dL_dyHat = err // ∂L/∂ŷ = (ŷ - y)
  const dyHat_dz = yHat * (1 - yHat) // ∂ŷ/∂z = ŷ(1 - ŷ)
  const delta = dL_dyHat * dyHat_dz // ∂L/∂z
  const dL_dw1 = delta * x1 // ∂L/∂w₁ = (∂L/∂ŷ)(∂ŷ/∂z)(∂z/∂w₁)
  const dL_dw2 = delta * x2 // ∂L/∂w₂ = (∂L/∂ŷ)(∂ŷ/∂z)(∂z/∂w₂)
  const dL_db = delta // ∂L/∂b

  return {
    z,
    yHat,
    loss,
    dL_dyHat,
    dyHat_dz,
    delta,
    dL_dw1,
    dL_dw2,
    dL_db,
  }
}

export function stepPerceptronWeights(weights) {
  const grad = computePerceptron(weights)
  const { lr } = PERCEPTRON_INPUT
  return {
    w1: Number((weights.w1 - lr * grad.dL_dw1).toFixed(3)),
    w2: Number((weights.w2 - lr * grad.dL_dw2).toFixed(3)),
    b: Number((weights.b - lr * grad.dL_db).toFixed(3)),
    step: weights.step + 1,
  }
}
