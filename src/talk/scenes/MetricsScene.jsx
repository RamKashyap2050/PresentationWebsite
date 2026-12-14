import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { Label3D } from '../utils/Label3D.jsx'
import { PALETTE } from '../utils/threeHelpers.js'

/**
 * Slide 7: Error bars (10 and 20) vs Squared-error slabs (100 and 400).
 */
export function MetricsScene({ active, calmMode }) {
  const groupRef = useRef(null)

  useFrame(() => {
    if (!active || calmMode || !groupRef.current) return
    groupRef.current.rotation.y = Math.sin(performance.now() * 0.00045) * 0.18
  })

  return (
    <group ref={groupRef}>
      {/* Floor platform */}
      <mesh position={[0, -2.35, 0]}>
        <boxGeometry args={[10.4, 0.16, 3.8]} />
        <meshStandardMaterial color={PALETTE.navyLight} roughness={0.6} />
      </mesh>

      {/* Left: Linear Error Bars (10 vs 20) */}
      <group position={[-2.9, 0, 0]}>
        <mesh position={[-0.95, -2.25 + 1.0, 0]}>
          <boxGeometry args={[0.95, 2.0, 0.95]} />
          <meshStandardMaterial color={PALETTE.teal} emissive={PALETTE.teal} emissiveIntensity={0.28} />
        </mesh>
        <Label3D text="|e₁| = 10" position={[-0.95, 0.25, 0]} border={PALETTE.teal} scale={0.72} />

        <mesh position={[0.95, -2.25 + 2.0, 0]}>
          <boxGeometry args={[0.95, 4.0, 0.95]} />
          <meshStandardMaterial color={PALETTE.tealSoft} emissive={PALETTE.teal} emissiveIntensity={0.35} />
        </mesh>
        <Label3D text="|e₂| = 20" position={[0.95, 2.25, 0]} border={PALETTE.teal} scale={0.72} />

        <Label3D text="Linear Gaps (MAE = 15)" position={[0, -2.95, 0.8]} color={PALETTE.tealSoft} border={PALETTE.teal} scale={0.74} />
      </group>

      {/* Right: Squared-Error Slabs (100 vs 400 — 4× area!) */}
      <group position={[2.3, 0, 0]}>
        {/* 10x10 = 100 slab */}
        <mesh position={[-1.55, -2.25 + 0.85, 0]}>
          <boxGeometry args={[1.7, 1.7, 0.45]} />
          <meshStandardMaterial color={PALETTE.amber} emissive={PALETTE.amber} emissiveIntensity={0.35} />
        </mesh>
        <Label3D text="10² = 100" position={[-1.55, 0.05, 0]} color={PALETTE.amberSoft} border={PALETTE.amber} scale={0.72} />

        {/* 20x20 = 400 slab (2× width, 2× height = 4× area) */}
        <mesh position={[1.45, -2.25 + 1.7, 0]}>
          <boxGeometry args={[3.4, 3.4, 0.45]} />
          <meshStandardMaterial color={PALETTE.rose} emissive={PALETTE.rose} emissiveIntensity={0.35} />
        </mesh>
        <Label3D text="20² = 400 (4×!)" position={[1.45, 1.78, 0]} color="#ff9cb0" border={PALETTE.rose} scale={0.76} />

        <Label3D text="Squared Slabs (MSE = 250)" position={[0.15, -2.95, 0.8]} color={PALETTE.amberSoft} border={PALETTE.amber} scale={0.74} />
      </group>
    </group>
  )
}
