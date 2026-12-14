import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { Label3D } from '../utils/Label3D.jsx'
import { PALETTE } from '../utils/threeHelpers.js'

// Histogram of Glucose with an impossible amber spike at 0 + normal bell + outliers
const BINS = [
  { x: -4.2, h: 1.95, zero: true },
  { x: -3.2, h: 0.15 },
  { x: -2.2, h: 0.55 },
  { x: -1.2, h: 1.8 },
  { x: -0.2, h: 3.2 },
  { x: 0.8, h: 3.65 },
  { x: 1.8, h: 2.55 },
  { x: 2.8, h: 1.35 },
  { x: 3.8, h: 0.5 },
]

const OUTLIERS = [
  [4.55, -1.75, 0.25],
  [4.9, -1.55, -0.3],
  [5.2, -1.8, 0.1],
]

/**
 * Slide 5: Histogram bars, amber spike at zero (missing values), and IQR outlier dots.
 */
export function ExploreScene({ active, calmMode }) {
  const spikeRef = useRef(null)
  const tRef = useRef(0)

  useFrame((_, rawDelta) => {
    if (!active || calmMode) return
    tRef.current += Math.min(rawDelta, 0.05)
    if (spikeRef.current) {
      spikeRef.current.material.emissiveIntensity = 0.45 + Math.sin(tRef.current * 4) * 0.25
    }
  })

  return (
    <group position={[-0.3, 0, 0]}>
      {/* Axis baseline */}
      <mesh position={[0.4, -2.1, 0]}>
        <boxGeometry args={[10.8, 0.12, 1.5]} />
        <meshStandardMaterial color={PALETTE.navyLight} roughness={0.5} />
      </mesh>

      {/* IQR band highlight */}
      <mesh position={[0.3, -2.02, 0]}>
        <boxGeometry args={[3.4, 0.06, 1.7]} />
        <meshStandardMaterial color={PALETTE.indigo} emissive={PALETTE.indigo} emissiveIntensity={0.6} />
      </mesh>

      {BINS.map((b, i) => (
        <mesh
          key={i}
          ref={b.zero ? spikeRef : undefined}
          position={[b.x, -2.0 + b.h / 2, 0]}
        >
          <boxGeometry args={[0.78, b.h, 0.92]} />
          <meshStandardMaterial
            color={b.zero ? PALETTE.amber : PALETTE.teal}
            emissive={b.zero ? PALETTE.amber : PALETTE.teal}
            emissiveIntensity={b.zero ? 0.55 : 0.22}
            roughness={0.3}
          />
        </mesh>
      ))}

      {/* Outlier spheres */}
      {OUTLIERS.map((pos, idx) => (
        <mesh key={idx} position={pos}>
          <sphereGeometry args={[0.2, 20, 20]} />
          <meshStandardMaterial color={PALETTE.rose} emissive={PALETTE.rose} emissiveIntensity={0.85} />
        </mesh>
      ))}

      <Label3D text="Glucose = 0" subtext="Missing values!" position={[-4.2, 0.85, 0]} color={PALETTE.amberSoft} border={PALETTE.amber} scale={0.78} />
      <Label3D text="IQR (Q1–Q3)" position={[0.3, -2.75, 0.3]} color={PALETTE.indigo} border={PALETTE.indigo} scale={0.72} />
      <Label3D text="Outliers" subtext="> Q3 + 1.5·IQR" position={[4.75, -0.55, 0]} color="#ff9cb0" border={PALETTE.rose} scale={0.72} />
    </group>
  )
}
