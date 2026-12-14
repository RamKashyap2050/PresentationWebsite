import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { Label3D } from '../utils/Label3D.jsx'
import { PALETTE } from '../utils/threeHelpers.js'

const AXES = ['Freshness', 'Volume', 'Error Cost', 'Budget']

const SCENARIOS = {
  sale: {
    verdict: 'VERDICT: BATCH',
    sub: 'Sale notifications · Daily schedule fits cleanly',
    color: PALETTE.teal,
    heights: [1.2, 2.2, 1.3, 1.5],
    notes: ['Hours OK', '10k/day', 'Low risk', 'Lean'],
  },
  fraud: {
    verdict: 'VERDICT: STREAMING',
    sub: 'Fraud check · Sub-second score required',
    color: PALETTE.amber,
    heights: [4.3, 3.8, 4.5, 3.6],
    notes: ['<100 ms!', 'Spiky live', 'High loss!', 'Higher'],
  },
}

/**
 * Slide 26: Four decision columns animating smoothly between "Sale notifications" (Batch) and "Fraud check" (Streaming).
 */
export function DesignQuestionsScene({ active, calmMode, designScenario = 'sale' }) {
  const colRefs = useRef([])
  const data = SCENARIOS[designScenario] || SCENARIOS.sale

  useFrame((_, rawDelta) => {
    if (!active) return
    const dt = Math.min(rawDelta, 0.05)
    data.heights.forEach((targetH, idx) => {
      const mesh = colRefs.current[idx]
      if (!mesh) return
      const nextH = calmMode
        ? targetH
        : THREE.MathUtils.lerp(mesh.scale.y, targetH, 1 - Math.exp(-9 * dt))
      mesh.scale.y = nextH
      mesh.position.y = -2.2 + nextH / 2
    })
  })

  const spacing = 2.35
  const startX = -((AXES.length - 1) * spacing) / 2

  return (
    <group>
      {/* Floor base */}
      <mesh position={[0, -2.3, 0]}>
        <boxGeometry args={[9.8, 0.18, 2.5]} />
        <meshStandardMaterial color={PALETTE.navyLight} roughness={0.6} />
      </mesh>

      {AXES.map((axis, idx) => {
        const x = startX + idx * spacing
        const h = data.heights[idx]
        return (
          <group key={axis} position={[x, 0, 0]}>
            <mesh
              ref={(el) => {
                colRefs.current[idx] = el
              }}
              position={[0, -2.2 + h / 2, 0]}
              scale={[1, h, 1]}
            >
              <boxGeometry args={[1.35, 1, 1.35]} />
              <meshStandardMaterial
                color={data.color}
                emissive={data.color}
                emissiveIntensity={0.35}
                roughness={0.3}
              />
            </mesh>
            <Label3D
              text={axis}
              subtext={data.notes[idx]}
              position={[0, -2.95, 0.4]}
              border={data.color}
              scale={0.68}
            />
          </group>
        )
      })}

      <Label3D
        text={data.verdict}
        subtext={data.sub}
        position={[0, 2.95, 0]}
        color={designScenario === 'fraud' ? PALETTE.amberSoft : PALETTE.tealSoft}
        border={data.color}
        scale={0.86}
      />
    </group>
  )
}
