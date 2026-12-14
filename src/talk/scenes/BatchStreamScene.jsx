import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { Label3D } from '../utils/Label3D.jsx'
import { PALETTE } from '../utils/threeHelpers.js'

/**
 * Slide 24: Batch (chunks released on a ticking clock) vs Streaming (continuous Kafka-style stream).
 */
export function BatchStreamScene({ active, calmMode }) {
  const handRef = useRef(null)
  const chunkRefs = useRef([])
  const streamRefs = useRef([])
  const tRef = useRef(0)

  useFrame((_, rawDelta) => {
    if (!active) return
    if (!calmMode) {
      tRef.current += Math.min(rawDelta, 0.05)
    }
    const t = calmMode ? 0.6 : tRef.current

    if (handRef.current) {
      handRef.current.rotation.z = -t * 1.8
    }

    // Batch chunks move in quantized steps every release cycle
    for (let i = 0; i < 3; i++) {
      const m = chunkRefs.current[i]
      if (!m) continue
      const u = ((t * 0.25 + i / 3) % 1)
      // Step-pause motion so it visually feels scheduled
      const stepped = Math.floor(u * 4) / 4 + Math.min(1, ((u * 4) % 1) * 3.5) * 0.25
      m.position.x = -2.2 + stepped * 6.4
    }

    // Streaming events flow continuously without pauses
    for (let i = 0; i < 16; i++) {
      const m = streamRefs.current[i]
      if (!m) continue
      const u = ((t * 0.55 + i / 16) % 1)
      m.position.x = -4.2 + u * 8.4
      m.position.y = -1.45 + Math.sin(u * Math.PI * 4 + i) * 0.18
    }
  })

  return (
    <group>
      {/* TOP: BATCH ON A CLOCK */}
      <group position={[-3.7, 1.5, 0]}>
        <mesh>
          <torusGeometry args={[0.72, 0.08, 12, 36]} />
          <meshStandardMaterial color={PALETTE.teal} emissive={PALETTE.teal} emissiveIntensity={0.75} />
        </mesh>
        <group ref={handRef}>
          <mesh position={[0, 0.26, 0.05]}>
            <boxGeometry args={[0.09, 0.52, 0.06]} />
            <meshStandardMaterial color={PALETTE.white} emissive={PALETTE.tealSoft} emissiveIntensity={1.2} />
          </mesh>
        </group>
      </group>

      <mesh position={[1.0, 1.5, 0]}>
        <boxGeometry args={[6.8, 0.12, 0.8]} />
        <meshStandardMaterial color={PALETTE.navyLight} />
      </mesh>

      {[0, 1, 2].map((i) => (
        <mesh
          key={`b-${i}`}
          ref={(el) => {
            chunkRefs.current[i] = el
          }}
          position={[-1.0 + i * 2.1, 1.5, 0]}
        >
          <boxGeometry args={[1.1, 0.78, 0.78]} />
          <meshStandardMaterial color={PALETTE.teal} emissive={PALETTE.teal} emissiveIntensity={0.4} />
        </mesh>
      ))}
      <Label3D text="Batch · Scheduled Chunks" position={[0, 2.7, 0]} color={PALETTE.tealSoft} border={PALETTE.teal} scale={0.78} />

      {/* BOTTOM: CONTINUOUS STREAM */}
      <mesh position={[0, -1.45, 0]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.14, 0.14, 8.6, 16]} />
        <meshStandardMaterial
          color={PALETTE.amber}
          emissive={PALETTE.amber}
          emissiveIntensity={0.45}
          transparent
          opacity={0.55}
        />
      </mesh>

      {Array.from({ length: 16 }, (_, i) => (
        <mesh
          key={`s-${i}`}
          ref={(el) => {
            streamRefs.current[i] = el
          }}
          position={[-4.2 + (i / 16) * 8.4, -1.45, 0.25]}
        >
          <sphereGeometry args={[0.16, 12, 12]} />
          <meshStandardMaterial color={PALETTE.amberSoft} emissive={PALETTE.amber} emissiveIntensity={1.15} />
        </mesh>
      ))}
      <Label3D text="Streaming · Continuous Events (Kafka)" position={[0, -2.65, 0]} color={PALETTE.amberSoft} border={PALETTE.amber} scale={0.78} />
    </group>
  )
}
