import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { Label3D } from '../utils/Label3D.jsx'
import { PALETTE } from '../utils/threeHelpers.js'

const PILLARS = [
  { x: -3.3, h: 2.0, year: '2017–20', role: 'GITAM B.Sc.', color: PALETTE.teal },
  { x: -1.1, h: 3.0, year: '2022–23', role: 'Junior Eng', color: PALETTE.tealSoft },
  { x: 1.1, h: 4.1, year: '2024–Now', role: 'Full-Stack & LLM', color: PALETTE.indigo },
  { x: 3.3, h: 5.2, year: '2025–26', role: 'AI/ML & Book', color: PALETTE.amber },
]

/**
 * Slide 2: Four rising pillars representing Ram Kashyap's journey.
 */
export function SpeakerScene({ active, calmMode }) {
  const groupRef = useRef(null)
  const pillarRefs = useRef([])
  const tRef = useRef(0)

  useFrame((_, rawDelta) => {
    if (!active || calmMode) return
    const dt = Math.min(rawDelta, 0.05)
    tRef.current += dt
    if (groupRef.current) {
      groupRef.current.rotation.y = Math.sin(tRef.current * 0.4) * 0.16
    }
    PILLARS.forEach((p, idx) => {
      const mesh = pillarRefs.current[idx]
      if (!mesh) return
      const bob = Math.sin(tRef.current * 1.4 + idx * 0.8) * 0.08
      mesh.position.y = -2.4 + p.h / 2 + bob
    })
  })

  return (
    <group ref={groupRef}>
      {/* Floor base */}
      <mesh position={[0, -2.52, 0]}>
        <boxGeometry args={[9.4, 0.18, 2.6]} />
        <meshStandardMaterial color={PALETTE.navyLight} roughness={0.6} metalness={0.3} />
      </mesh>

      {PILLARS.map((p, idx) => (
        <group key={p.year}>
          <mesh
            ref={(el) => {
              pillarRefs.current[idx] = el
            }}
            position={[p.x, -2.4 + p.h / 2, 0]}
          >
            <boxGeometry args={[1.35, p.h, 1.35]} />
            <meshStandardMaterial
              color={p.color}
              emissive={p.color}
              emissiveIntensity={0.28}
              roughness={0.3}
              metalness={0.25}
            />
          </mesh>
          <mesh position={[p.x, -2.4 + p.h + 0.08, 0]}>
            <boxGeometry args={[1.42, 0.12, 1.42]} />
            <meshStandardMaterial color={PALETTE.white} emissive={p.color} emissiveIntensity={0.6} />
          </mesh>
          <Label3D
            text={p.year}
            subtext={p.role}
            position={[p.x, -2.4 + p.h + 0.85, 0]}
            border={p.color}
            scale={0.82}
          />
        </group>
      ))}
    </group>
  )
}
