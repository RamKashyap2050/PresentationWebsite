import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { Label3D } from '../utils/Label3D.jsx'
import { createRng, PALETTE } from '../utils/threeHelpers.js'

/**
 * Slide 21: Request particles flowing through a glowing Docker / FastAPI container.
 */
export function ApiDeployScene({ active, calmMode }) {
  const particleRefs = useRef([])
  const coreRef = useRef(null)
  const tRef = useRef(0)

  const particles = useMemo(() => {
    const rng = createRng(2121)
    return Array.from({ length: 16 }, (_, i) => ({
      offset: i / 16,
      laneY: (rng() - 0.5) * 1.4,
      laneZ: (rng() - 0.5) * 1.2,
    }))
  }, [])

  useFrame((_, rawDelta) => {
    if (!active) return
    const dt = Math.min(rawDelta, 0.05)
    if (!calmMode) {
      tRef.current += dt * 0.35
      if (coreRef.current) coreRef.current.rotation.y += dt * 0.7
    }
    const baseT = calmMode ? 0.5 : tRef.current

    particles.forEach((p, idx) => {
      const mesh = particleRefs.current[idx]
      if (!mesh) return
      const prog = (baseT + p.offset) % 1
      const x = -4.6 + prog * 9.2
      // Funnel slightly into container center then fan back out
      const squeeze = 1 - Math.exp(-Math.pow(x * 0.6, 2)) * 0.55
      mesh.position.set(x, p.laneY * squeeze, p.laneZ * squeeze)
      // Turn from indigo request -> amber scored response after passing center
      const scored = x > 0.3
      mesh.material.color.set(scored ? PALETTE.amber : PALETTE.tealSoft)
      mesh.material.emissive.set(scored ? PALETTE.amber : PALETTE.teal)
    })
  })

  return (
    <group>
      {/* Docker container wireframe + glass walls */}
      <mesh>
        <boxGeometry args={[3.4, 2.7, 2.6]} />
        <meshStandardMaterial
          color={PALETTE.indigoDeep}
          emissive={PALETTE.indigo}
          emissiveIntensity={0.22}
          transparent
          opacity={0.25}
        />
      </mesh>
      <mesh>
        <boxGeometry args={[3.45, 2.75, 2.65]} />
        <meshBasicMaterial color={PALETTE.indigo} wireframe />
      </mesh>

      {/* Loaded model core inside container */}
      <mesh ref={coreRef}>
        <dodecahedronGeometry args={[0.72, 0]} />
        <meshStandardMaterial color={PALETTE.amber} emissive={PALETTE.amber} emissiveIntensity={0.65} />
      </mesh>

      {/* Flowing request/response particles */}
      {particles.map((_, idx) => (
        <mesh
          key={idx}
          ref={(el) => {
            particleRefs.current[idx] = el
          }}
        >
          <sphereGeometry args={[0.16, 12, 12]} />
          <meshStandardMaterial color={PALETTE.tealSoft} emissive={PALETTE.teal} emissiveIntensity={1.1} />
        </mesh>
      ))}

      <Label3D text="POST /predict" subtext="JSON Input" position={[-4.0, -1.95, 0]} border={PALETTE.teal} scale={0.72} />
      <Label3D text="Docker + FastAPI" subtext="Model loaded once" position={[0, 2.25, 0]} border={PALETTE.indigo} scale={0.8} />
      <Label3D text="{ risk: 0.74 }" subtext="Typed Response" position={[4.0, -1.95, 0]} color={PALETTE.amberSoft} border={PALETTE.amber} scale={0.72} />
    </group>
  )
}
