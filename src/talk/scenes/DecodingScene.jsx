import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { Label3D } from '../utils/Label3D.jsx'
import { DECODING_WORDS, PALETTE, softmax } from '../utils/threeHelpers.js'

/**
 * Slide 18: Next-token probability bars reshaped live by Temperature slider,
 * with a word sampled from the distribution every 1.5 seconds.
 */
export function DecodingScene({
  active,
  calmMode,
  temperature = 0.8,
  sampledWordIndex = 0,
  setSampledWordIndex,
}) {
  const barRefs = useRef([])
  const timerRef = useRef(0)
  const seedCounterRef = useRef(1)

  const probs = useMemo(
    () => softmax(DECODING_WORDS.map((d) => d.logit), temperature),
    [temperature],
  )

  useFrame((_, rawDelta) => {
    if (!active) return
    const dt = Math.min(rawDelta, 0.05)

    // Smoothly animate bar heights & positions
    probs.forEach((p, idx) => {
      const mesh = barRefs.current[idx]
      if (!mesh) return
      const targetH = Math.max(0.18, p * 5.2)
      const nextH = calmMode
        ? targetH
        : THREE.MathUtils.lerp(mesh.scale.y, targetH, 1 - Math.exp(-10 * dt))
      mesh.scale.y = nextH
      mesh.position.y = -2.1 + nextH / 2
    })

    // Sample a word every 1.5 seconds (when not in Calm mode)
    if (!calmMode && setSampledWordIndex) {
      timerRef.current += dt
      if (timerRef.current >= 1.5) {
        timerRef.current = 0
        seedCounterRef.current += 1
        // Deterministic pseudo-random draw from current softmax distribution
        const u = ((Math.sin(seedCounterRef.current * 12.9898 + temperature * 78.233) * 43758.5453) % 1 + 1) % 1
        let acc = 0
        let chosen = 0
        for (let i = 0; i < probs.length; i++) {
          acc += probs[i]
          if (u <= acc) {
            chosen = i
            break
          }
        }
        setSampledWordIndex(chosen)
      }
    }
  })

  const spacing = 1.62
  const startX = -((DECODING_WORDS.length - 1) * spacing) / 2

  return (
    <group>
      {/* Floor shelf */}
      <mesh position={[0, -2.2, 0]}>
        <boxGeometry args={[10.4, 0.16, 2.2]} />
        <meshStandardMaterial color={PALETTE.navyLight} roughness={0.6} />
      </mesh>

      {DECODING_WORDS.map((item, idx) => {
        const x = startX + idx * spacing
        const p = probs[idx]
        const isPicked = idx === sampledWordIndex
        const col = isPicked ? PALETTE.amber : idx < 3 ? PALETTE.teal : PALETTE.indigo
        return (
          <group key={item.word} position={[x, 0, 0]}>
            <mesh
              ref={(el) => {
                barRefs.current[idx] = el
              }}
              position={[0, -2.1 + Math.max(0.18, p * 5.2) / 2, 0]}
              scale={[1, Math.max(0.18, p * 5.2), 1]}
            >
              <boxGeometry args={[1.05, 1, 1.05]} />
              <meshStandardMaterial
                color={col}
                emissive={col}
                emissiveIntensity={isPicked ? 0.9 : 0.25}
              />
            </mesh>
            <Label3D
              text={item.word}
              subtext={`${Math.round(p * 100)}%`}
              position={[0, -2.85, 0.3]}
              color={isPicked ? PALETTE.amberSoft : PALETTE.white}
              border={col}
              scale={0.68}
            />
          </group>
        )
      })}

      <Label3D
        text={`"Deploy the ${DECODING_WORDS[sampledWordIndex]?.word ?? 'model'}"`}
        subtext={`T = ${temperature.toFixed(2)} · sampled every 1.5s`}
        position={[0, 3.05, 0]}
        color={PALETTE.amberSoft}
        border={PALETTE.amber}
        scale={0.84}
      />
    </group>
  )
}
