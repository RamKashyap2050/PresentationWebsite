import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { Label3D } from '../utils/Label3D.jsx'
import { PALETTE, useDispose } from '../utils/threeHelpers.js'

const POINT_COUNT = 44

/**
 * Slide 29: Rising KS drift statistic crossing an alert threshold, flipping a status lamp amber.
 */
export function CatchDriftScene({ active, calmMode }) {
  const lampRef = useRef(null)
  const dotRef = useRef(null)
  const tRef = useRef(0)

  const { points, lineGeo, lineMat } = useMemo(() => {
    const pts = []
    for (let i = 0; i < POINT_COUNT; i++) {
      const u = i / (POINT_COUNT - 1)
      const x = -4.2 + u * 7.2
      // Stays calm early, then climbs steeply across y = 0.55 threshold
      const driftVal = 0.08 + Math.pow(u, 2.3) * 0.78 + Math.sin(u * 14) * 0.035
      const y = -2.0 + driftVal * 4.8
      pts.push([x, y, 0])
    }
    const geo = new THREE.BufferGeometry()
    const pos = new Float32Array(pts.length * 3)
    for (let i = 0; i < pts.length; i++) {
      pos[i * 3] = pts[i][0]
      pos[i * 3 + 1] = pts[i][1]
      pos[i * 3 + 2] = pts[i][2]
    }
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3))
    const mat = new THREE.LineBasicMaterial({ color: PALETTE.tealSoft })
    return { points: pts, lineGeo: geo, lineMat: mat }
  }, [])

  useDispose(useMemo(() => [lineGeo, lineMat], [lineGeo, lineMat]))

  const thresholdY = 0.55

  useFrame((_, rawDelta) => {
    if (!active) return
    if (!calmMode) {
      tRef.current = (tRef.current + Math.min(rawDelta, 0.05) * 0.25) % 1.25
    }
    const progress = calmMode ? 0.92 : Math.min(1, tRef.current)
    const idx = Math.max(1, Math.min(POINT_COUNT - 1, Math.floor(progress * (POINT_COUNT - 1))))

    lineGeo.setDrawRange(0, idx + 1)

    const curr = points[idx]
    if (dotRef.current) {
      dotRef.current.position.set(curr[0], curr[1], 0.15)
    }

    const alerted = curr[1] >= thresholdY
    lineMat.color.set(alerted ? PALETTE.amber : PALETTE.tealSoft)

    if (lampRef.current) {
      lampRef.current.material.color.set(alerted ? PALETTE.amber : PALETTE.teal)
      lampRef.current.material.emissive.set(alerted ? PALETTE.amber : PALETTE.teal)
      lampRef.current.material.emissiveIntensity = alerted
        ? 1.15 + Math.sin(performance.now() * 0.008) * 0.35
        : 0.45
    }
  })

  return (
    <group>
      {/* Back chart frame */}
      <mesh position={[-0.6, 0.1, -0.35]}>
        <boxGeometry args={[8.0, 4.8, 0.1]} />
        <meshStandardMaterial color={PALETTE.navyLight} roughness={0.7} />
      </mesh>

      {/* Alert threshold dashed-style bar */}
      <mesh position={[-0.6, thresholdY, 0.02]}>
        <boxGeometry args={[7.4, 0.07, 0.08]} />
        <meshStandardMaterial color={PALETTE.amber} emissive={PALETTE.amber} emissiveIntensity={0.85} />
      </mesh>
      <Label3D text="Alert Threshold (KS = 0.25)" position={[-1.4, thresholdY + 0.55, 0.1]} color={PALETTE.amberSoft} border={PALETTE.amber} scale={0.68} />

      {/* Rising KS line */}
      <line geometry={lineGeo} material={lineMat} />

      {/* Active reading marker */}
      <mesh ref={dotRef} position={points[POINT_COUNT - 1]}>
        <sphereGeometry args={[0.18, 16, 16]} />
        <meshStandardMaterial color="#ffffff" emissive={PALETTE.amberSoft} emissiveIntensity={1.5} />
      </mesh>

      {/* Alert Beacon Lamp on the right */}
      <group position={[4.15, 0.2, 0]}>
        <mesh position={[0, -1.25, 0]}>
          <cylinderGeometry args={[0.35, 0.48, 1.5, 16]} />
          <meshStandardMaterial color={PALETTE.navyLight} metalness={0.5} roughness={0.35} />
        </mesh>
        <mesh ref={lampRef} position={[0, 0.15, 0]}>
          <sphereGeometry args={[0.72, 24, 24]} />
          <meshStandardMaterial color={PALETTE.amber} emissive={PALETTE.amber} emissiveIntensity={1.1} />
        </mesh>
        <Label3D text="Monitor Lamp" subtext="Alert → Retrain" position={[0, 1.55, 0]} color={PALETTE.amberSoft} border={PALETTE.amber} scale={0.72} />
      </group>
    </group>
  )
}
