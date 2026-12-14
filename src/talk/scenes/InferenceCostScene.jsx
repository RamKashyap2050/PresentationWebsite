import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { Label3D } from '../utils/Label3D.jsx'
import { PALETTE } from '../utils/threeHelpers.js'

// 8 time buckets across 24 hours (0h..21h) for 4 serving options (illustrative cost shapes)
const OPTIONS = [
  {
    name: 'Batch Job',
    z: -2.25,
    color: PALETTE.teal,
    profile: [0.1, 3.0, 0.1, 0.1, 0.1, 0.1, 0.1, 0.1],
  },
  {
    name: 'Always-On API',
    z: -0.75,
    color: PALETTE.indigo,
    profile: [2.2, 2.2, 2.2, 2.2, 2.2, 2.2, 2.2, 2.2],
  },
  {
    name: 'Serverless',
    z: 0.75,
    color: PALETTE.amber,
    profile: [0.15, 0.15, 0.9, 2.3, 3.4, 2.8, 1.4, 0.3],
  },
  {
    name: 'On-Device',
    z: 2.25,
    color: PALETTE.tealSoft,
    profile: [0.22, 0.22, 0.22, 0.22, 0.22, 0.22, 0.22, 0.22],
  },
]

/**
 * Slide 27: 3D bars of cost over 24 hours per serving option, clearly labelled "Illustrative, not prices".
 */
export function InferenceCostScene({ active, calmMode }) {
  const groupRef = useRef(null)

  useFrame(() => {
    if (!active || calmMode || !groupRef.current) return
    groupRef.current.rotation.y = -0.35 + Math.sin(performance.now() * 0.0004) * 0.14
  })

  const startX = -3.15
  const stepX = 0.9

  return (
    <group ref={groupRef} rotation={[0.2, -0.35, 0]}>
      {/* Base plate */}
      <mesh position={[0, -2.0, 0]}>
        <boxGeometry args={[8.6, 0.18, 6.4]} />
        <meshStandardMaterial color={PALETTE.navyLight} roughness={0.6} />
      </mesh>

      {OPTIONS.map((opt) => (
        <group key={opt.name}>
          {opt.profile.map((h, i) => (
            <mesh key={i} position={[startX + i * stepX, -1.9 + h / 2, opt.z]}>
              <boxGeometry args={[0.62, h, 0.72]} />
              <meshStandardMaterial
                color={opt.color}
                emissive={opt.color}
                emissiveIntensity={0.32}
                roughness={0.32}
              />
            </mesh>
          ))}
          <Label3D
            text={opt.name}
            position={[4.6, -1.35, opt.z]}
            border={opt.color}
            scale={0.62}
          />
        </group>
      ))}

      <Label3D text="00:00" position={[-3.2, -2.5, 3.2]} border={PALETTE.slate} scale={0.58} />
      <Label3D text="12:00 (Peak)" position={[0, -2.5, 3.2]} border={PALETTE.slate} scale={0.58} />
      <Label3D text="24:00" position={[3.2, -2.5, 3.2]} border={PALETTE.slate} scale={0.58} />
      <Label3D
        text="24-Hour Cost Shape"
        subtext="Illustrative, not prices"
        position={[0, 2.75, 0]}
        color={PALETTE.amberSoft}
        border={PALETTE.amber}
        scale={0.82}
      />
    </group>
  )
}
