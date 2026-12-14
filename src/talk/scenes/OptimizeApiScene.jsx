import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { Label3D } from '../utils/Label3D.jsx'
import { PALETTE } from '../utils/threeHelpers.js'

const SATELLITES = [
  { label: 'Rate Limit', shape: 'box', color: PALETTE.amber },
  { label: 'Pagination', shape: 'octa', color: PALETTE.indigo },
  { label: 'Caching', shape: 'sphere', color: PALETTE.teal },
  { label: 'Async Jobs', shape: 'cone', color: PALETTE.amberSoft },
  { label: 'Quantize INT8', shape: 'torus', color: PALETTE.tealSoft },
  { label: 'Slim JSON', shape: 'dodeca', color: PALETTE.indigo },
]

/**
 * Slide 22: Six distinct shapes orbiting an API core.
 */
export function OptimizeApiScene({ active, calmMode }) {
  const orbitRef = useRef(null)
  const coreRef = useRef(null)

  const radius = 3.25

  useFrame((_, rawDelta) => {
    if (!active || calmMode) return
    const dt = Math.min(rawDelta, 0.05)
    if (orbitRef.current) orbitRef.current.rotation.y += dt * 0.34
    if (coreRef.current) coreRef.current.rotation.y -= dt * 0.5
  })

  return (
    <group rotation={[0.25, 0, 0]}>
      {/* Central API core */}
      <mesh ref={coreRef}>
        <icosahedronGeometry args={[1.05, 0]} />
        <meshStandardMaterial color={PALETTE.teal} emissive={PALETTE.teal} emissiveIntensity={0.65} />
      </mesh>
      <Label3D text="API Core" position={[0, 1.65, 0]} border={PALETTE.teal} scale={0.76} />

      {/* Orbit ring */}
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[radius, 0.04, 12, 72]} />
        <meshBasicMaterial color={PALETTE.indigo} transparent opacity={0.4} />
      </mesh>

      {/* Six orbiting optimization shapes */}
      <group ref={orbitRef}>
        {SATELLITES.map((s, idx) => {
          const angle = (idx / SATELLITES.length) * Math.PI * 2
          const x = Math.cos(angle) * radius
          const z = Math.sin(angle) * radius
          return (
            <group key={s.label} position={[x, 0, z]}>
              <mesh>
                {s.shape === 'box' && <boxGeometry args={[0.72, 0.72, 0.72]} />}
                {s.shape === 'octa' && <octahedronGeometry args={[0.52, 0]} />}
                {s.shape === 'sphere' && <sphereGeometry args={[0.45, 18, 18]} />}
                {s.shape === 'cone' && <coneGeometry args={[0.48, 0.86, 12]} />}
                {s.shape === 'torus' && <torusGeometry args={[0.38, 0.14, 12, 24]} />}
                {s.shape === 'dodeca' && <dodecahedronGeometry args={[0.48, 0]} />}
                <meshStandardMaterial color={s.color} emissive={s.color} emissiveIntensity={0.45} />
              </mesh>
              <Label3D text={s.label} position={[0, 0.92, 0]} border={s.color} scale={0.64} />
            </group>
          )
        })}
      </group>
    </group>
  )
}
