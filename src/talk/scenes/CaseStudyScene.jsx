import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { Label3D } from '../utils/Label3D.jsx'
import { createRng, PALETTE, useDispose } from '../utils/threeHelpers.js'

const STATIONS = [
  { label: '1. Ingest', sub: 'RDS 6m', batch: true },
  { label: '2. Train', sub: 'SageMaker', batch: true },
  { label: '3. Re-rank', sub: 'In-stock', batch: true },
  { label: '4. Store', sub: 'Recs DB', batch: true },
  { label: '5. Queue', sub: 'Rate limit', batch: false },
  { label: '6. Send', sub: 'SNS / SES', batch: false },
  { label: '7. Track', sub: 'Opens/Buys', batch: false },
]

/**
 * Slide 25: 7-station pipeline (4 teal batch + 3 amber continuous delivery)
 * ending in a glowing cloud of 10,000 customers lighting up.
 */
export function CaseStudyScene({ active, calmMode }) {
  const pulseRef = useRef(null)
  const cloudMatRef = useRef(null)
  const tRef = useRef(0)

  const { cloudGeo } = useMemo(() => {
    const rng = createRng(10000)
    const count = 260
    const pos = new Float32Array(count * 3)
    const col = new Float32Array(count * 3)
    const c1 = new THREE.Color(PALETTE.amberSoft)
    const c2 = new THREE.Color(PALETTE.tealSoft)

    for (let i = 0; i < count; i++) {
      const r = 0.4 + rng() * 1.45
      const theta = rng() * Math.PI * 2
      const phi = Math.acos(2 * rng() - 1)
      pos[i * 3] = 4.55 + r * Math.sin(phi) * Math.cos(theta)
      pos[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta)
      pos[i * 3 + 2] = r * Math.cos(phi)

      const c = rng() > 0.3 ? c1 : c2
      col[i * 3] = c.r
      col[i * 3 + 1] = c.g
      col[i * 3 + 2] = c.b
    }

    const geo = new THREE.BufferGeometry()
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3))
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3))
    return { cloudGeo: geo }
  }, [])

  useDispose(useMemo(() => [cloudGeo], [cloudGeo]))

  const startX = -5.1
  const stepX = 1.32

  useFrame((_, rawDelta) => {
    if (!active) return
    if (!calmMode) {
      tRef.current = (tRef.current + Math.min(rawDelta, 0.05) * 0.36) % 1
    }
    const u = calmMode ? 0.72 : tRef.current
    if (pulseRef.current) {
      pulseRef.current.position.x = startX + u * (4.3 - startX)
    }
    if (cloudMatRef.current) {
      cloudMatRef.current.size = 0.14 + Math.max(0, (u - 0.65) * 2.5) * 0.1
    }
  })

  return (
    <group>
      {/* Backbone rail */}
      <mesh position={[-1.1, 0, 0]}>
        <boxGeometry args={[8.4, 0.12, 0.12]} />
        <meshStandardMaterial color={PALETTE.navyLight} emissive={PALETTE.indigo} emissiveIntensity={0.45} />
      </mesh>

      {STATIONS.map((s, idx) => {
        const x = startX + idx * stepX
        const col = s.batch ? PALETTE.teal : PALETTE.amber
        return (
          <group key={s.label} position={[x, 0, 0]}>
            <mesh>
              <boxGeometry args={[0.88, 0.96, 0.88]} />
              <meshStandardMaterial color={col} emissive={col} emissiveIntensity={0.35} />
            </mesh>
            <Label3D
              text={s.label}
              subtext={s.sub}
              position={[0, idx % 2 === 0 ? 1.35 : -1.35, 0]}
              border={col}
              scale={0.6}
            />
          </group>
        )
      })}

      {/* Travelling pipeline pulse */}
      <mesh ref={pulseRef} position={[startX, 0, 0.68]}>
        <sphereGeometry args={[0.22, 16, 16]} />
        <meshStandardMaterial color="#ffffff" emissive={PALETTE.amberSoft} emissiveIntensity={1.6} />
      </mesh>

      {/* Cloud of 10,000 customers lighting up */}
      <points geometry={cloudGeo}>
        <pointsMaterial
          ref={cloudMatRef}
          size={0.17}
          vertexColors
          transparent
          opacity={0.95}
          sizeAttenuation
        />
      </points>
      <Label3D text="10,000 Customers" subtext="Lighting up live" position={[4.55, 2.05, 0]} color={PALETTE.amberSoft} border={PALETTE.amber} scale={0.74} />
    </group>
  )
}
