import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { createRng, PALETTE, useDispose } from '../utils/threeHelpers.js'

/**
 * Slides 1 & 31: Glowing wireframe icosahedron with orbiting rings and particles.
 */
export function CoverScene({ active, calmMode }) {
  const coreRef = useRef(null)
  const ring1Ref = useRef(null)
  const ring2Ref = useRef(null)
  const ring3Ref = useRef(null)
  const particlesRef = useRef(null)

  const { particleGeo, particleMat } = useMemo(() => {
    const rng = createRng(101)
    const count = 180
    const pos = new Float32Array(count * 3)
    const col = new Float32Array(count * 3)
    const c1 = new THREE.Color(PALETTE.teal)
    const c2 = new THREE.Color(PALETTE.amber)
    const c3 = new THREE.Color(PALETTE.indigo)

    for (let i = 0; i < count; i++) {
      const r = 2.6 + rng() * 2.1
      const theta = rng() * Math.PI * 2
      const phi = Math.acos(2 * rng() - 1)
      pos[i * 3] = r * Math.sin(phi) * Math.cos(theta)
      pos[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta)
      pos[i * 3 + 2] = r * Math.cos(phi)

      const c = i % 3 === 0 ? c1 : i % 3 === 1 ? c2 : c3
      col[i * 3] = c.r
      col[i * 3 + 1] = c.g
      col[i * 3 + 2] = c.b
    }

    const geo = new THREE.BufferGeometry()
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3))
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3))

    const mat = new THREE.PointsMaterial({
      size: 0.11,
      vertexColors: true,
      transparent: true,
      opacity: 0.9,
      depthWrite: false,
    })

    return { particleGeo: geo, particleMat: mat }
  }, [])

  useDispose(useMemo(() => [particleGeo, particleMat], [particleGeo, particleMat]))

  useFrame((_, rawDelta) => {
    if (!active || calmMode) return
    const dt = Math.min(rawDelta, 0.05)
    if (coreRef.current) {
      coreRef.current.rotation.y += dt * 0.35
      coreRef.current.rotation.x += dt * 0.14
    }
    if (ring1Ref.current) ring1Ref.current.rotation.z += dt * 0.42
    if (ring2Ref.current) ring2Ref.current.rotation.z -= dt * 0.32
    if (ring3Ref.current) ring3Ref.current.rotation.y += dt * 0.28
    if (particlesRef.current) particlesRef.current.rotation.y -= dt * 0.12
  })

  return (
    <group>
      {/* Glowing inner core + wireframe icosahedron */}
      <group ref={coreRef}>
        <mesh>
          <icosahedronGeometry args={[1.65, 1]} />
          <meshStandardMaterial
            color={PALETTE.navyLight}
            emissive={PALETTE.indigoDeep}
            emissiveIntensity={0.45}
            roughness={0.35}
            metalness={0.5}
            transparent
            opacity={0.78}
          />
        </mesh>
        <mesh scale={1.03}>
          <icosahedronGeometry args={[1.65, 1]} />
          <meshBasicMaterial color={PALETTE.teal} wireframe transparent opacity={0.88} />
        </mesh>
        <mesh>
          <sphereGeometry args={[0.72, 24, 24]} />
          <meshStandardMaterial
            color={PALETTE.tealSoft}
            emissive={PALETTE.teal}
            emissiveIntensity={1.2}
            roughness={0.2}
          />
        </mesh>
      </group>

      {/* Orbiting rings */}
      <group rotation={[Math.PI * 0.36, 0.2, 0]}>
        <mesh ref={ring1Ref}>
          <torusGeometry args={[2.55, 0.038, 16, 96]} />
          <meshStandardMaterial color={PALETTE.teal} emissive={PALETTE.teal} emissiveIntensity={0.85} />
        </mesh>
      </group>
      <group rotation={[-Math.PI * 0.28, 0.6, 0.35]}>
        <mesh ref={ring2Ref}>
          <torusGeometry args={[3.15, 0.034, 16, 96]} />
          <meshStandardMaterial color={PALETTE.amber} emissive={PALETTE.amber} emissiveIntensity={0.8} />
        </mesh>
      </group>
      <group rotation={[0.45, -0.5, 0.9]}>
        <mesh ref={ring3Ref}>
          <torusGeometry args={[3.65, 0.025, 16, 96]} />
          <meshStandardMaterial color={PALETTE.indigo} emissive={PALETTE.indigo} emissiveIntensity={0.7} />
        </mesh>
      </group>

      {/* Orbiting particle halo */}
      <points ref={particlesRef} geometry={particleGeo} material={particleMat} />
    </group>
  )
}
