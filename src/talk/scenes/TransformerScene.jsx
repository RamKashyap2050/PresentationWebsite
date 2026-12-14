import { useMemo, useRef, useState } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { Label3D } from '../utils/Label3D.jsx'
import { PALETTE, useDispose } from '../utils/threeHelpers.js'

const WORDS = ['The', 'model', 'flagged', 'risk', 'before', 'it', 'drifted']

// Precomputed illustrative attention weights for each query word
const ATTENTION_WEIGHTS = [
  [0.5, 0.35, 0.1, 0.05, 0, 0, 0],
  [0.15, 0.45, 0.2, 0.15, 0, 0.05, 0],
  [0.05, 0.35, 0.3, 0.25, 0.05, 0, 0],
  [0.05, 0.2, 0.35, 0.3, 0.05, 0.05, 0],
  [0, 0.1, 0.25, 0.15, 0.3, 0.1, 0.1],
  [0.05, 0.55, 0.08, 0.1, 0.04, 0.1, 0.08], // "it" attends strongly back to "model"!
  [0, 0.3, 0.1, 0.15, 0.1, 0.2, 0.15],
]

/**
 * Slide 17: Word nodes with glowing self-attention arcs cycling through each word.
 */
export function TransformerScene({ active, calmMode }) {
  const [focusIdx, setFocusIdx] = useState(5) // default on "it" -> "model"
  const timerRef = useRef(0)

  const spacing = 1.48
  const startX = -((WORDS.length - 1) * spacing) / 2

  useFrame((_, rawDelta) => {
    if (!active || calmMode) return
    timerRef.current += Math.min(rawDelta, 0.05)
    if (timerRef.current >= 1.7) {
      timerRef.current = 0
      setFocusIdx((i) => (i + 1) % WORDS.length)
    }
  })

  const arcs = useMemo(() => {
    const weights = ATTENTION_WEIGHTS[focusIdx]
    const fromX = startX + focusIdx * spacing
    const list = []
    weights.forEach((w, targetIdx) => {
      if (targetIdx === focusIdx || w < 0.07) return
      const toX = startX + targetIdx * spacing
      const midX = (fromX + toX) / 2
      const height = 0.8 + Math.abs(targetIdx - focusIdx) * 0.62
      const curve = new THREE.QuadraticBezierCurve3(
        new THREE.Vector3(fromX, -0.5, 0),
        new THREE.Vector3(midX, height, 0.35),
        new THREE.Vector3(toX, -0.5, 0),
      )
      const tubeGeo = new THREE.TubeGeometry(curve, 32, 0.03 + w * 0.13, 10, false)
      list.push({ targetIdx, weight: w, geo: tubeGeo })
    })
    return list
  }, [focusIdx, startX, spacing])

  useDispose(useMemo(() => arcs.map((a) => a.geo), [arcs]))

  return (
    <group>
      {/* Attention arcs */}
      {arcs.map((a) => {
        const strong = a.weight >= 0.3
        const col = strong ? PALETTE.amber : PALETTE.teal
        return (
          <mesh key={`${focusIdx}-${a.targetIdx}`} geometry={a.geo}>
            <meshStandardMaterial
              color={col}
              emissive={col}
              emissiveIntensity={strong ? 1.15 : 0.65}
              transparent
              opacity={0.35 + a.weight * 0.9}
            />
          </mesh>
        )
      })}

      {/* Word nodes */}
      {WORDS.map((word, idx) => {
        const x = startX + idx * spacing
        const isQuery = idx === focusIdx
        const w = ATTENTION_WEIGHTS[focusIdx][idx]
        const col = isQuery ? PALETTE.amber : w >= 0.25 ? PALETTE.tealSoft : PALETTE.indigo
        return (
          <group key={word} position={[x, -0.85, 0]}>
            <mesh scale={isQuery ? 1.25 : 0.95 + w * 0.35}>
              <boxGeometry args={[0.92, 0.64, 0.64]} />
              <meshStandardMaterial
                color={col}
                emissive={col}
                emissiveIntensity={isQuery ? 0.95 : 0.25 + w * 0.8}
              />
            </mesh>
            <Label3D
              text={word}
              position={[0, -0.92, 0]}
              color={isQuery ? PALETTE.amberSoft : PALETTE.white}
              border={col}
              scale={0.7}
            />
          </group>
        )
      })}

      <Label3D
        text={`Query: "${WORDS[focusIdx]}"`}
        subtext="Self-attention weights (Q · Kᵀ)"
        position={[0, 3.0, 0]}
        color={PALETTE.amberSoft}
        border={PALETTE.amber}
        scale={0.8}
      />
    </group>
  )
}
