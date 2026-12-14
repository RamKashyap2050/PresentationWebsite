import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { Label3D } from '../utils/Label3D.jsx'
import { normalPdf, PALETTE, useDispose } from '../utils/threeHelpers.js'

const DRIFT_ORDER = ['sudden', 'gradual', 'incremental', 'recurring']
const DRIFT_LABELS = {
  sudden: { title: 'Sudden Drift', sub: 'Abrupt step shift overnight' },
  gradual: { title: 'Gradual Drift', sub: 'New mode slowly replaces old' },
  incremental: { title: 'Incremental Drift', sub: 'Steady creep over months' },
  recurring: { title: 'Recurring Drift', sub: 'Seasonal / cyclical oscillation' },
}

const SAMPLE_COUNT = 64

function buildBellGeometry(mean, std, zOffset, secondaryMean = null, mix = 0) {
  const pts = []
  for (let i = 0; i < SAMPLE_COUNT; i++) {
    const x = -4.2 + (i / (SAMPLE_COUNT - 1)) * 8.4
    let pdf = normalPdf(x, mean, std)
    if (secondaryMean !== null) {
      pdf = (1 - mix) * pdf + mix * normalPdf(x, secondaryMean, std)
    }
    const y = -1.9 + pdf * 9.5
    pts.push(new THREE.Vector3(x, y, zOffset))
  }
  const curve = new THREE.CatmullRomCurve3(pts)
  return new THREE.TubeGeometry(curve, 64, 0.11, 10, false)
}

/**
 * Slide 28: Training distribution (teal) vs shifting Live distribution (amber).
 * Supports interactive drift-type selector plus optional auto-cycle.
 */
export function DriftTypesScene({
  active,
  calmMode,
  driftType = 'sudden',
  setDriftType,
  driftAutoCycle = true,
}) {
  const liveGroupRef = useRef(null)
  const liveBarsRef = useRef([])
  const tRef = useRef(0)
  const cycleTimerRef = useRef(0)

  // Static training reference curve (centered at x = -0.8)
  const trainGeo = useMemo(() => buildBellGeometry(-0.9, 0.95, -0.55), [])
  useDispose(useMemo(() => [trainGeo], [trainGeo]))

  // 28 sample bars for dynamic live distribution (smoothly animated in useFrame without rebuilding geometry!)
  const barXs = useMemo(
    () => Array.from({ length: 28 }, (_, i) => -4.0 + (i / 27) * 8.0),
    [],
  )

  useFrame((_, rawDelta) => {
    if (!active) return
    const dt = Math.min(rawDelta, 0.05)

    if (!calmMode) {
      tRef.current += dt
      if (driftAutoCycle && setDriftType) {
        cycleTimerRef.current += dt
        if (cycleTimerRef.current >= 4.2) {
          cycleTimerRef.current = 0
          const nextIdx = (DRIFT_ORDER.indexOf(driftType) + 1) % DRIFT_ORDER.length
          setDriftType(DRIFT_ORDER[nextIdx])
        }
      }
    }

    const phase = calmMode ? 0.65 : (tRef.current * 0.28) % 1

    barXs.forEach((x, idx) => {
      const mesh = liveBarsRef.current[idx]
      if (!mesh) return
      let pdf
      if (driftType === 'sudden') {
        const jumped = phase > 0.35
        pdf = normalPdf(x, jumped ? 1.55 : -0.9, 0.95)
      } else if (driftType === 'gradual') {
        // Bimodal blend shifting weight from old mean (-0.9) to new mean (+1.6)
        const mix = THREE.MathUtils.smoothstep(phase, 0.1, 0.9)
        pdf = (1 - mix) * normalPdf(x, -0.9, 0.95) + mix * normalPdf(x, 1.65, 0.95)
      } else if (driftType === 'incremental') {
        const mean = -0.9 + phase * 2.65
        pdf = normalPdf(x, mean, 0.98)
      } else {
        // recurring wave back and forth
        const mean = 0.25 + Math.sin(phase * Math.PI * 2) * 1.55
        pdf = normalPdf(x, mean, 0.95)
      }

      const h = Math.max(0.08, pdf * 9.5)
      mesh.scale.y = h
      mesh.position.y = -1.9 + h / 2
    })
  })

  const info = DRIFT_LABELS[driftType] || DRIFT_LABELS.sudden

  return (
    <group>
      {/* Floor axis */}
      <mesh position={[0, -2.0, 0]}>
        <boxGeometry args={[9.0, 0.14, 2.2]} />
        <meshStandardMaterial color={PALETTE.navyLight} roughness={0.6} />
      </mesh>

      {/* Anchored Training distribution (teal) */}
      <mesh geometry={trainGeo}>
        <meshStandardMaterial color={PALETTE.teal} emissive={PALETTE.teal} emissiveIntensity={0.7} />
      </mesh>

      {/* Dynamic Live distribution bars (amber) */}
      <group ref={liveGroupRef} position={[0, 0, 0.55]}>
        {barXs.map((x, idx) => (
          <mesh
            key={idx}
            ref={(el) => {
              liveBarsRef.current[idx] = el
            }}
            position={[x, -1.5, 0]}
          >
            <boxGeometry args={[0.22, 1, 0.42]} />
            <meshStandardMaterial
              color={PALETTE.amber}
              emissive={PALETTE.amber}
              emissiveIntensity={0.45}
              transparent
              opacity={0.86}
            />
          </mesh>
        ))}
      </group>

      <Label3D text="Training Data" position={[-2.2, 2.3, -0.55]} color={PALETTE.tealSoft} border={PALETTE.teal} scale={0.72} />
      <Label3D text="Live Production" position={[2.2, 2.3, 0.55]} color={PALETTE.amberSoft} border={PALETTE.amber} scale={0.72} />
      <Label3D
        text={info.title}
        subtext={info.sub}
        position={[0, -2.8, 0.5]}
        color={PALETTE.amberSoft}
        border={PALETTE.amber}
        scale={0.8}
      />
    </group>
  )
}
