import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { Label3D } from '../utils/Label3D.jsx'
import { PALETTE } from '../utils/threeHelpers.js'

const PLATFORMS = [
  { angle: 0, label: '1. Serialize', color: PALETTE.teal },
  { angle: Math.PI / 2, label: '2. Serve', color: PALETTE.amber },
  { angle: Math.PI, label: '3. Optimize', color: PALETTE.indigo },
  { angle: (3 * Math.PI) / 2, label: '4. Monitor', color: PALETTE.amberSoft },
]

/**
 * Slide 19: Ring of four glowing platforms (Serialize, Serve, Optimize, Monitor).
 */
export function ProdLoopScene({ active, calmMode }) {
  const ringRef = useRef(null)
  const runnerRef = useRef(null)
  const tRef = useRef(0)

  const radius = 3.1

  useFrame((_, rawDelta) => {
    if (!active || calmMode) return
    const dt = Math.min(rawDelta, 0.05)
    tRef.current += dt * 0.9
    if (ringRef.current) {
      ringRef.current.rotation.y += dt * 0.16
    }
    if (runnerRef.current) {
      runnerRef.current.position.set(
        Math.cos(tRef.current) * radius,
        0.35,
        Math.sin(tRef.current) * radius,
      )
    }
  })

  return (
    <group rotation={[0.35, 0.25, 0]}>
      <group ref={ringRef}>
        {/* Connecting ring */}
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[radius, 0.09, 16, 80]} />
          <meshStandardMaterial color={PALETTE.indigo} emissive={PALETTE.indigoDeep} emissiveIntensity={0.7} />
        </mesh>

        {/* Four platforms */}
        {PLATFORMS.map((p) => {
          const x = Math.cos(p.angle) * radius
          const z = Math.sin(p.angle) * radius
          return (
            <group key={p.label} position={[x, 0, z]}>
              <mesh>
                <cylinderGeometry args={[1.05, 1.18, 0.36, 24]} />
                <meshStandardMaterial color={p.color} emissive={p.color} emissiveIntensity={0.35} />
              </mesh>
              <mesh position={[0, 0.65, 0]}>
                <octahedronGeometry args={[0.36, 0]} />
                <meshStandardMaterial color={PALETTE.white} emissive={p.color} emissiveIntensity={0.85} />
              </mesh>
              <Label3D text={p.label} position={[0, 1.45, 0]} border={p.color} scale={0.76} />
            </group>
          )
        })}

        {/* Orbiting signal */}
        <mesh ref={runnerRef} position={[radius, 0.35, 0]}>
          <sphereGeometry args={[0.24, 16, 16]} />
          <meshStandardMaterial color="#ffffff" emissive={PALETTE.amberSoft} emissiveIntensity={1.6} />
        </mesh>
      </group>
    </group>
  )
}
