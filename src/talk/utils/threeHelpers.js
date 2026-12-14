import { useEffect } from 'react'
import * as THREE from 'three'

export const PALETTE = {
  bg: '#060a18',
  navy: '#0d152e',
  navyLight: '#18244a',
  teal: '#19c3aa',
  tealSoft: '#3be3c9',
  amber: '#f2b134',
  amberSoft: '#ffd06b',
  indigo: '#7c8cff',
  indigoDeep: '#4a56c4',
  slate: '#94a3c4',
  white: '#eef4ff',
  rose: '#f45d7b',
}

/** Deterministic PRNG (Mulberry32) so 3D scenes are pure and reproducible. */
export function createRng(seed) {
  let s = seed >>> 0
  return () => {
    s = (s + 0x6d2b79f5) >>> 0
    let t = Math.imul(s ^ (s >>> 15), 1 | s)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export function sigmoid(z) {
  return 1 / (1 + Math.exp(-z))
}

export function softmax(logits, temperature = 1) {
  const safeT = Math.max(0.05, temperature)
  const scaled = logits.map((l) => l / safeT)
  const maxVal = Math.max(...scaled)
  const exps = scaled.map((s) => Math.exp(s - maxVal))
  const sum = exps.reduce((a, b) => a + b, 0)
  return exps.map((e) => e / sum)
}

export function normalPdf(x, mean, std) {
  const z = (x - mean) / std
  return Math.exp(-0.5 * z * z) / (std * Math.sqrt(2 * Math.PI))
}

/**
 * Dispose any Three.js resources (BufferGeometry, Material, Texture) on unmount
 * or whenever the resource array changes.
 */
export function useDispose(resources) {
  useEffect(() => {
    return () => {
      for (const res of resources) {
        if (res && typeof res.dispose === 'function') {
          res.dispose()
        }
      }
    }
  }, [resources])
}

/**
 * Helper to create a BufferGeometry for a line from an array of [x, y, z] points.
 */
export function createLineGeometry(points) {
  const geo = new THREE.BufferGeometry()
  const positions = new Float32Array(points.length * 3)
  for (let i = 0; i < points.length; i++) {
    positions[i * 3] = points[i][0]
    positions[i * 3 + 1] = points[i][1]
    positions[i * 3 + 2] = points[i][2]
  }
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3))
  return geo
}

/**
 * Shared candidate words & logits for Slide 18 (Decoding / Temperature).
 */
export const DECODING_WORDS = [
  { word: 'model', logit: 4.1 },
  { word: 'pipeline', logit: 3.4 },
  { word: 'system', logit: 2.8 },
  { word: 'metric', logit: 2.1 },
  { word: 'matrix', logit: 1.4 },
  { word: 'unicorn', logit: 0.2 },
]

/**
 * Shared Pima-like synthetic points for Slide 8 (Sigmoid) so UI metrics and 3D scene match.
 */
export const SIGMOID_POINTS = (() => {
  const rng = createRng(808)
  const pts = []
  for (let i = 0; i < 48; i++) {
    const z = -4.2 + (i / 47) * 8.4 + (rng() - 0.5) * 0.25
    const prob = sigmoid(z)
    const actual = rng() < prob ? 1 : 0
    const jitterZ = (rng() - 0.5) * 1.6
    pts.push({ z, prob, actual, jitterZ })
  }
  return pts
})()
