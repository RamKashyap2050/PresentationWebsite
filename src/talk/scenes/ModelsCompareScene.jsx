import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { Label3D } from '../utils/Label3D.jsx'
import { PALETTE } from '../utils/threeHelpers.js'

const MODELS = [
  { x: -2.9, pct: 65, h: 3.0, name: 'AdaBoost', color: PALETTE.indigo },
  { x: 0, pct: 76, h: 3.7, name: 'Gradient Boost', color: PALETTE.amber },
  { x: 2.9, pct: 84, h: 4.4, name: 'Random Forest', color: PALETTE.teal, winner: true },
]

/**
 * Slide 11: Three recall towers (AdaBoost 65%, Gradient Boosting 76%, Random Forest 84%).
 */
export function ModelsCompareScene({ active, calmMode }) {
  const groupRef = useRef(null)

  useFrame(() => {
    if (!active || calmMode || !groupRef.current) return
    groupRef.current.rotation.y = Math.sin(performance.now() * 0.00045) * 0.16
  })

  return (
    <group ref={groupRef}>
      <mesh position={[0, -2.35, 0]}>
        <boxGeometry args={[9.2, 0.18, 2.8]} />
        <meshStandardMaterial color={PALETTE.navyLight} roughness={0.6} />
      </mesh>

      {MODELS.map((m) => (
        <group key={m.name} position={[m.x, 0, 0]}>
          <mesh position={[0, -2.26 + m.h / 2, 0]}>
            <boxGeometry args={[1.6, m.h, 1.6]} />
            <meshStandardMaterial
              color={m.color}
              emissive={m.color}
              emissiveIntensity={m.winner ? 0.45 : 0.25}
              roughness={0.28}
            />
          </mesh>
          {m.winner && (
            <mesh position={[0, -2.26 + m.h + 0.12, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[1.05, 0.06, 12, 48]} />
              <meshStandardMaterial color={PALETTE.tealSoft} emissive={PALETTE.teal} emissiveIntensity={1.2} />
            </mesh>
          )}
          <Label3D
            text={`${m.pct}%`}
            subtext={m.name}
            position={[0, -2.26 + m.h + 0.9, 0]}
            border={m.color}
            scale={0.82}
          />
        </group>
      ))}
    </group>
  )
}
