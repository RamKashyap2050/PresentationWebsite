import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { Label3D } from '../utils/Label3D.jsx'
import { PALETTE } from '../utils/threeHelpers.js'

const STEPS = [
  { x: -3.15, h: 1.1, label: '1. One Dataset', color: PALETTE.teal },
  { x: -1.05, h: 2.1, label: '2. Python & Data', color: PALETTE.tealSoft },
  { x: 1.05, h: 3.1, label: '3. Read Papers', color: PALETTE.indigo },
  { x: 3.15, h: 4.1, label: '4. Ship an API', color: PALETTE.amber },
]

/**
 * Slide 30: Four ascending steps with a glowing ball hopping smoothly up to the top.
 */
export function TakeawaysScene({ active, calmMode }) {
  const ballRef = useRef(null)
  const tRef = useRef(0)

  useFrame((_, rawDelta) => {
    if (!active || !ballRef.current) return
    if (!calmMode) {
      tRef.current = (tRef.current + Math.min(rawDelta, 0.05) * 0.75) % 4
    }
    const phase = calmMode ? 3 : tRef.current
    const stepIdx = Math.min(2, Math.floor(phase))
    const u = phase >= 3 ? 1 : phase - stepIdx

    const from = STEPS[stepIdx]
    const to = STEPS[Math.min(3, stepIdx + 1)]
    const x = phase >= 3 ? STEPS[3].x : THREE.MathUtils.lerp(from.x, to.x, u)
    const baseY = -2.3 + (phase >= 3 ? STEPS[3].h : THREE.MathUtils.lerp(from.h, to.h, u))
    const hop = phase >= 3 ? 0 : Math.sin(u * Math.PI) * 0.95

    ballRef.current.position.set(x, baseY + 0.35 + hop, 0)
  })

  return (
    <group>
      <mesh position={[0, -2.4, 0]}>
        <boxGeometry args={[9.4, 0.18, 2.4]} />
        <meshStandardMaterial color={PALETTE.navyLight} roughness={0.6} />
      </mesh>

      {STEPS.map((s) => (
        <group key={s.label} position={[s.x, 0, 0]}>
          <mesh position={[0, -2.3 + s.h / 2, 0]}>
            <boxGeometry args={[1.65, s.h, 1.65]} />
            <meshStandardMaterial color={s.color} emissive={s.color} emissiveIntensity={0.32} roughness={0.3} />
          </mesh>
          <Label3D text={s.label} position={[0, -2.3 + s.h + 1.05, 0]} border={s.color} scale={0.72} />
        </group>
      ))}

      <mesh ref={ballRef} position={[STEPS[3].x, -2.3 + STEPS[3].h + 0.35, 0]}>
        <sphereGeometry args={[0.32, 20, 20]} />
        <meshStandardMaterial color="#ffffff" emissive={PALETTE.amberSoft} emissiveIntensity={1.5} />
      </mesh>
    </group>
  )
}
