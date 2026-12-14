import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { Label3D } from '../utils/Label3D.jsx'
import { PALETTE } from '../utils/threeHelpers.js'

/**
 * Slide 12: Bagging (parallel cones voting together) vs Boosting (sequential growing chain).
 */
export function EnsemblesScene({ active, calmMode }) {
  const pulseRef = useRef(null)
  const tRef = useRef(0)

  useFrame((_, rawDelta) => {
    if (!active || calmMode) return
    tRef.current = (tRef.current + Math.min(rawDelta, 0.05) * 0.65) % 1
    if (pulseRef.current) {
      pulseRef.current.position.x = 1.1 + tRef.current * 4.2
    }
  })

  return (
    <group>
      {/* Left: Bagging (parallel trees voting into one sphere) */}
      <group position={[-3.0, 0, 0]}>
        {[-1.5, -0.5, 0.5, 1.5].map((x, idx) => (
          <group key={idx} position={[x, 0.9, 0]}>
            <mesh>
              <coneGeometry args={[0.42, 1.25, 8]} />
              <meshStandardMaterial color={PALETTE.teal} emissive={PALETTE.teal} emissiveIntensity={0.3} />
            </mesh>
            <mesh position={[0, -1.2, 0]}>
              <cylinderGeometry args={[0.04, 0.04, 1.1, 8]} />
              <meshBasicMaterial color={PALETTE.tealSoft} transparent opacity={0.65} />
            </mesh>
          </group>
        ))}
        {/* Vote aggregator */}
        <mesh position={[0, -1.15, 0]}>
          <sphereGeometry args={[0.58, 24, 24]} />
          <meshStandardMaterial color={PALETTE.tealSoft} emissive={PALETTE.teal} emissiveIntensity={0.65} />
        </mesh>
        <Label3D text="Bagging" subtext="Parallel vote" position={[0, 2.35, 0]} color={PALETTE.tealSoft} border={PALETTE.teal} scale={0.82} />
        <Label3D text="Average" position={[0, -2.15, 0]} border={PALETTE.teal} scale={0.7} />
      </group>

      {/* Center divider */}
      <mesh position={[0, 0, 0]}>
        <boxGeometry args={[0.05, 4.8, 0.05]} />
        <meshBasicMaterial color={PALETTE.slate} transparent opacity={0.3} />
      </mesh>

      {/* Right: Boosting (sequential growing chain fixing prior errors) */}
      <group position={[0, 0, 0]}>
        {[0, 1, 2, 3].map((i) => {
          const x = 1.1 + i * 1.4
          const h = 0.9 + i * 0.62
          return (
            <group key={i} position={[x, -1.5 + h / 2, 0]}>
              <mesh>
                <boxGeometry args={[0.92, h, 0.92]} />
                <meshStandardMaterial
                  color={PALETTE.amber}
                  emissive={PALETTE.amber}
                  emissiveIntensity={0.22 + i * 0.14}
                />
              </mesh>
              {i < 3 && (
                <mesh position={[0.7, 0, 0]} rotation={[0, 0, -Math.PI / 2]}>
                  <coneGeometry args={[0.16, 0.36, 12]} />
                  <meshStandardMaterial color={PALETTE.amberSoft} emissive={PALETTE.amber} emissiveIntensity={0.8} />
                </mesh>
              )}
            </group>
          )
        })}
        <mesh ref={pulseRef} position={[2.5, -1.9, 0.8]}>
          <sphereGeometry args={[0.2, 16, 16]} />
          <meshStandardMaterial color="#ffffff" emissive={PALETTE.amberSoft} emissiveIntensity={1.5} />
        </mesh>
        <Label3D text="Boosting" subtext="Sequential error fix" position={[3.2, 2.35, 0]} color={PALETTE.amberSoft} border={PALETTE.amber} scale={0.82} />
      </group>
    </group>
  )
}
