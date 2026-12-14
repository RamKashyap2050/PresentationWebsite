import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { Label3D } from '../utils/Label3D.jsx'
import { createRng, PALETTE, useDispose } from '../utils/threeHelpers.js'

/**
 * Slide 4: Pima Indians Diabetes — 768 patients rotating 3D point cloud in two colours.
 */
export function DatasetScene({ active, calmMode }) {
  const groupRef = useRef(null)

  const { geometry, material } = useMemo(() => {
    const rng = createRng(768)
    const count = 768
    const positions = new Float32Array(count * 3)
    const colors = new Float32Array(count * 3)
    const cNeg = new THREE.Color(PALETTE.teal)
    const cPos = new THREE.Color(PALETTE.amber)

    // Box-Muller normal helper
    const randn = () => {
      const u1 = Math.max(1e-6, rng())
      const u2 = rng()
      return Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2)
    }

    for (let i = 0; i < count; i++) {
      const isPositive = i < 268 // realistic ~35% class rate
      const glucose = isPositive ? 0.95 + randn() * 1.15 : -0.65 + randn() * 1.1
      const bmi = isPositive ? 0.65 + randn() * 1.05 : -0.45 + randn() * 1.15
      const age = isPositive ? 0.55 + randn() * 1.1 : -0.4 + randn() * 1.15

      positions[i * 3] = THREE.MathUtils.clamp(glucose, -3.2, 3.2)
      positions[i * 3 + 1] = THREE.MathUtils.clamp(bmi, -2.6, 2.6)
      positions[i * 3 + 2] = THREE.MathUtils.clamp(age, -2.8, 2.8)

      const c = isPositive ? cPos : cNeg
      colors[i * 3] = c.r
      colors[i * 3 + 1] = c.g
      colors[i * 3 + 2] = c.b
    }

    const geo = new THREE.BufferGeometry()
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3))
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3))

    const mat = new THREE.PointsMaterial({
      size: 0.16,
      vertexColors: true,
      transparent: true,
      opacity: 0.92,
      sizeAttenuation: true,
    })

    return { geometry: geo, material: mat }
  }, [])

  useDispose(useMemo(() => [geometry, material], [geometry, material]))

  useFrame((_, rawDelta) => {
    if (!active || calmMode || !groupRef.current) return
    groupRef.current.rotation.y += Math.min(rawDelta, 0.05) * 0.28
  })

  return (
    <group ref={groupRef}>
      {/* Wireframe bounding cube */}
      <mesh>
        <boxGeometry args={[6.6, 5.4, 5.8]} />
        <meshBasicMaterial color={PALETTE.indigo} wireframe transparent opacity={0.2} />
      </mesh>

      <points geometry={geometry} material={material} />

      <Label3D text="Glucose →" position={[3.6, -2.8, 0]} border={PALETTE.indigo} scale={0.7} />
      <Label3D text="BMI ↑" position={[-3.6, 2.7, 0]} border={PALETTE.indigo} scale={0.7} />
      <Label3D text="Outcome = 0 (500)" position={[-2.1, -3.15, 2.4]} color={PALETTE.tealSoft} border={PALETTE.teal} scale={0.72} />
      <Label3D text="Outcome = 1 (268)" position={[2.1, -3.15, 2.4]} color={PALETTE.amberSoft} border={PALETTE.amber} scale={0.72} />
    </group>
  )
}
