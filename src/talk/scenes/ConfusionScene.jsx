import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { Label3D } from '../utils/Label3D.jsx'
import { PALETTE } from '../utils/threeHelpers.js'

const CELLS = [
  { x: -1.7, z: -1.5, val: 80, h: 4.0, title: 'TN · 80', sub: 'Correct Neg', color: PALETTE.teal },
  { x: 1.7, z: -1.5, val: 19, h: 1.1, title: 'FP · 19', sub: 'False Alarms', color: PALETTE.indigo },
  { x: -1.7, z: 1.5, val: 19, h: 1.1, title: 'FN · 19', sub: 'Missed!', color: PALETTE.rose, warn: true },
  { x: 1.7, z: 1.5, val: 36, h: 2.0, title: 'TP · 36', sub: 'Caught', color: PALETTE.amber },
]

/**
 * Slide 10: Confusion matrix as four 3D towers (80, 19, 19, 36).
 */
export function ConfusionScene({ active, calmMode }) {
  const groupRef = useRef(null)
  const warnRef = useRef(null)

  useFrame(() => {
    if (!active || calmMode) return
    const t = performance.now() * 0.001
    if (groupRef.current) {
      groupRef.current.rotation.y = -0.32 + Math.sin(t * 0.4) * 0.14
    }
    if (warnRef.current) {
      warnRef.current.material.emissiveIntensity = 0.55 + Math.sin(t * 4) * 0.3
    }
  })

  return (
    <group ref={groupRef} rotation={[0.12, -0.32, 0]}>
      <mesh position={[0, -2.25, 0]}>
        <boxGeometry args={[7.2, 0.2, 6.2]} />
        <meshStandardMaterial color={PALETTE.navyLight} roughness={0.6} />
      </mesh>

      {CELLS.map((c) => (
        <group key={c.title} position={[c.x, 0, c.z]}>
          <mesh ref={c.warn ? warnRef : undefined} position={[0, -2.15 + c.h / 2, 0]}>
            <boxGeometry args={[2.1, c.h, 2.1]} />
            <meshStandardMaterial
              color={c.color}
              emissive={c.color}
              emissiveIntensity={c.warn ? 0.65 : 0.28}
              roughness={0.3}
            />
          </mesh>
          <Label3D
            text={c.title}
            subtext={c.sub}
            position={[0, -2.15 + c.h + 0.8, 0]}
            border={c.color}
            scale={0.78}
          />
        </group>
      ))}

      <Label3D
        text="Recall = 36 / 55 = 65%"
        position={[0, 2.85, 1.5]}
        color={PALETTE.amberSoft}
        border={PALETTE.amber}
        scale={0.86}
      />
    </group>
  )
}
