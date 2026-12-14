import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { Label3D } from '../utils/Label3D.jsx'
import { PALETTE } from '../utils/threeHelpers.js'

const BLOCKS = [
  { label: 'Collect', part: 1 },
  { label: 'Clean', part: 1 },
  { label: 'Explore', part: 1 },
  { label: 'Model', part: 1 },
  { label: 'Evaluate', part: 1 },
  { label: 'Deploy', part: 2 },
  { label: 'Monitor', part: 2 },
]

/**
 * Slide 3: Seven blocks in a row (5 teal, 2 amber) with a travelling pulse.
 */
export function PlanScene({ active, calmMode }) {
  const pulseRef = useRef(null)
  const blockRefs = useRef([])
  const tRef = useRef(0)

  const spacing = 1.78
  const startX = -((BLOCKS.length - 1) * spacing) / 2

  useFrame((_, rawDelta) => {
    if (!active) return
    const dt = Math.min(rawDelta, 0.05)
    if (!calmMode) {
      tRef.current = (tRef.current + dt * 0.42) % 1
    }
    const progress = calmMode ? 0.62 : tRef.current
    const pulseX = startX + progress * (BLOCKS.length - 1) * spacing

    if (pulseRef.current) {
      pulseRef.current.position.x = pulseX
    }

    BLOCKS.forEach((_, i) => {
      const mesh = blockRefs.current[i]
      if (!mesh) return
      const bx = startX + i * spacing
      const dist = Math.abs(pulseX - bx)
      const boost = Math.max(0, 1 - dist / 1.5)
      mesh.position.y = boost * 0.45
      mesh.scale.setScalar(1 + boost * 0.08)
    })
  })

  return (
    <group>
      {/* Connecting rail */}
      <mesh position={[0, -0.05, 0]}>
        <boxGeometry args={[BLOCKS.length * spacing - 0.6, 0.14, 0.14]} />
        <meshStandardMaterial color={PALETTE.navyLight} emissive={PALETTE.indigoDeep} emissiveIntensity={0.5} />
      </mesh>

      {/* Part divider */}
      <mesh position={[startX + 4.5 * spacing, 0.2, 0]}>
        <boxGeometry args={[0.06, 3.2, 1.4]} />
        <meshBasicMaterial color={PALETTE.amber} transparent opacity={0.35} />
      </mesh>

      {BLOCKS.map((b, i) => {
        const x = startX + i * spacing
        const color = b.part === 1 ? PALETTE.teal : PALETTE.amber
        return (
          <group key={b.label} position={[x, 0, 0]}>
            <mesh
              ref={(el) => {
                blockRefs.current[i] = el
              }}
            >
              <boxGeometry args={[1.25, 1.25, 1.25]} />
              <meshStandardMaterial
                color={color}
                emissive={color}
                emissiveIntensity={0.3}
                roughness={0.3}
                metalness={0.25}
              />
            </mesh>
            <Label3D
              text={`${i + 1}. ${b.label}`}
              position={[0, i % 2 === 0 ? 1.38 : -1.38, 0]}
              border={color}
              scale={0.72}
            />
          </group>
        )
      })}

      {/* Travelling energy pulse */}
      <mesh ref={pulseRef} position={[startX, 0, 0.85]}>
        <sphereGeometry args={[0.26, 20, 20]} />
        <meshStandardMaterial color="#ffffff" emissive={PALETTE.tealSoft} emissiveIntensity={1.6} />
      </mesh>

      {/* Part banners */}
      <Label3D text="PART 1 · 25 min" position={[-1.9, 2.35, 0]} color={PALETTE.tealSoft} border={PALETTE.teal} scale={0.78} />
      <Label3D text="PART 2 · 25 min" position={[4.45, 2.35, 0]} color={PALETTE.amberSoft} border={PALETTE.amber} scale={0.78} />
    </group>
  )
}
