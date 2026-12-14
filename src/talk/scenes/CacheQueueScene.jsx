import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { Label3D } from '../utils/Label3D.jsx'
import { PALETTE } from '../utils/threeHelpers.js'

/**
 * Slide 23: Two lanes of animated particles — fast cache hits (top) & async worker queue (bottom).
 */
export function CacheQueueScene({ active, calmMode }) {
  const cacheBallsRef = useRef([])
  const queueBallsRef = useRef([])
  const tRef = useRef(0)

  useFrame((_, rawDelta) => {
    if (!active) return
    if (!calmMode) {
      tRef.current += Math.min(rawDelta, 0.05)
    }
    const t = calmMode ? 0.45 : tRef.current

    // Top lane: fast ping-pong bounce off Cache box (<2ms)
    for (let i = 0; i < 6; i++) {
      const m = cacheBallsRef.current[i]
      if (!m) continue
      const u = ((t * 1.15 + i / 6) % 1)
      // Go -4.2 -> 0 (hit cache) -> -4.2 fast return
      const x = u < 0.5 ? -4.2 + u * 2 * 4.2 : 0 - (u - 0.5) * 2 * 4.2
      const y = u < 0.5 ? 1.55 : 1.05
      m.position.set(x, y, 0.35)
    }

    // Bottom lane: steady flow into queue -> worker -> done
    for (let i = 0; i < 8; i++) {
      const m = queueBallsRef.current[i]
      if (!m) continue
      const u = ((t * 0.32 + i / 8) % 1)
      const x = -4.2 + u * 8.4
      m.position.set(x, -1.35, 0.35)
    }
  })

  return (
    <group>
      {/* TOP LANE: CACHE HIT */}
      <mesh position={[-2.1, 1.3, 0]}>
        <boxGeometry args={[4.4, 0.14, 0.5]} />
        <meshStandardMaterial color={PALETTE.teal} emissive={PALETTE.teal} emissiveIntensity={0.4} />
      </mesh>
      <mesh position={[0.45, 1.3, 0]}>
        <boxGeometry args={[1.5, 1.2, 1.2]} />
        <meshStandardMaterial color={PALETTE.teal} emissive={PALETTE.teal} emissiveIntensity={0.5} />
      </mesh>
      <Label3D text="Redis Cache" subtext="Hash key → <2 ms" position={[0.45, 2.55, 0]} color={PALETTE.tealSoft} border={PALETTE.teal} scale={0.74} />

      {[0, 1, 2, 3, 4, 5].map((i) => (
        <mesh
          key={`c-${i}`}
          ref={(el) => {
            cacheBallsRef.current[i] = el
          }}
        >
          <sphereGeometry args={[0.17, 14, 14]} />
          <meshStandardMaterial color="#ffffff" emissive={PALETTE.tealSoft} emissiveIntensity={1.4} />
        </mesh>
      ))}

      {/* BOTTOM LANE: ASYNC QUEUE + WORKER */}
      <mesh position={[0, -1.35, 0]}>
        <boxGeometry args={[8.6, 0.16, 0.55]} />
        <meshStandardMaterial color={PALETTE.amber} emissive={PALETTE.amber} emissiveIntensity={0.35} />
      </mesh>
      {/* Queue buffer */}
      <mesh position={[-0.9, -1.35, 0]}>
        <boxGeometry args={[1.9, 1.0, 1.1]} />
        <meshStandardMaterial color={PALETTE.indigo} emissive={PALETTE.indigo} emissiveIntensity={0.4} transparent opacity={0.8} />
      </mesh>
      {/* Worker */}
      <mesh position={[2.6, -1.35, 0]}>
        <cylinderGeometry args={[0.72, 0.72, 1.2, 16]} />
        <meshStandardMaterial color={PALETTE.amber} emissive={PALETTE.amber} emissiveIntensity={0.5} />
      </mesh>

      <Label3D text="Task Queue" subtext="Returns task_id" position={[-0.9, -2.55, 0]} border={PALETTE.indigo} scale={0.7} />
      <Label3D text="GPU Worker" subtext="Heavy inference" position={[2.6, -2.55, 0]} color={PALETTE.amberSoft} border={PALETTE.amber} scale={0.7} />

      {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
        <mesh
          key={`q-${i}`}
          ref={(el) => {
            queueBallsRef.current[i] = el
          }}
        >
          <boxGeometry args={[0.32, 0.32, 0.32]} />
          <meshStandardMaterial color={PALETTE.amberSoft} emissive={PALETTE.amber} emissiveIntensity={1.1} />
        </mesh>
      ))}
    </group>
  )
}
