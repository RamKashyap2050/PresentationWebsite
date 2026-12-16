import { useEffect, useMemo, useRef, useState } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { Label3D } from '../utils/Label3D.jsx'
import {
  glucoseToLogit,
  glucoseToPlotX,
  LOGISTIC_MODEL,
  PIMA_SIGMOID_PATIENTS,
  probToPlotY,
  thresholdToGlucose,
} from '../utils/logisticData.js'
import { createLineGeometry, PALETTE, sigmoid, useDispose } from '../utils/threeHelpers.js'

const X_MIN = -3.8
const X_MAX = 3.8
const Y_MIN = -2.1
const Y_MAX = 2.1

/**
 * Slide 8: Hero Interactive 3D Sigmoid & Step-by-Step Pima Logistic Regression stage.
 * - Luminous S-curve split dynamically at the threshold into Teal (Pred 0) & Amber (Pred 1)
 * - Faint straight linear-regression ghost line showing why linear breaks (<0 / >1)
 * - Glowing Pima Patient Orb riding directly on the S-curve with laser projections to Glucose (x) & P(y)
 * - Movable horizontal threshold plane + vertical Glucose cutoff beam
 * - Click any Pima patient sphere to jump the Patient Orb right to them; drag to orbit 3D plot
 */
export function SigmoidScene({
  active,
  calmMode,
  sigmoidThreshold = 0.5,
  sigmoidGlucose = 152,
  setSigmoidGlucose,
}) {
  const rigRef = useRef(null)
  const planeRef = useRef(null)
  const cutoffBarRef = useRef(null)
  const orbGroupRef = useRef(null)
  const dropLineRef = useRef(null)
  const sideLineRef = useRef(null)
  const haloRef = useRef(null)

  const [dragging, setDragging] = useState(false)
  const [hoveredDot, setHoveredDot] = useState(-1)

  const animRef = useRef({ glucose: sigmoidGlucose, threshold: sigmoidThreshold })
  const dragRef = useRef({
    active: false,
    moved: false,
    lastX: 0,
    lastY: 0,
    rotY: -0.1,
    rotX: 0.08,
    velY: 0,
    velX: 0,
  })

  // Coordinate grid + ghost linear regression line (shows why linear fails <0 / >1)
  const { gridGeo, gridMat, linearGhostGeo, linearGhostMat } = useMemo(() => {
    const verts = []
    for (let i = 0; i <= 6; i++) {
      const x = X_MIN + (i / 6) * (X_MAX - X_MIN)
      verts.push([x, Y_MIN, -0.06], [x, Y_MAX, -0.06])
    }
    for (let j = 0; j <= 4; j++) {
      const y = Y_MIN + (j / 4) * (Y_MAX - Y_MIN)
      verts.push([X_MIN, y, -0.06], [X_MAX, y, -0.06])
    }

    // Straight linear regression line shooting past P=0 and P=1
    const linVerts = [
      [X_MIN, Y_MIN - 0.65, -0.02],
      [X_MAX, Y_MAX + 0.65, -0.02],
    ]

    return {
      gridGeo: createLineGeometry(verts),
      gridMat: new THREE.LineBasicMaterial({ color: PALETTE.indigo, transparent: true, opacity: 0.24 }),
      linearGhostGeo: createLineGeometry(linVerts),
      linearGhostMat: new THREE.LineBasicMaterial({ color: PALETTE.rose, transparent: true, opacity: 0.35 }),
    }
  }, [])

  // Build two smoothly joined 3D Sigmoid curve tubes (below threshold = Teal, above = Amber)
  // plus a translucent shaded area ribbon under the full S-curve!
  const { lowCurveGeo, highCurveGeo, ribbonGeo } = useMemo(() => {
    const cutoffG = THREE.MathUtils.clamp(
      thresholdToGlucose(sigmoidThreshold),
      LOGISTIC_MODEL.minGlucose + 1,
      LOGISTIC_MODEL.maxGlucose - 1,
    )

    const sampleRange = (gStart, gEnd, steps) => {
      const pts = []
      for (let i = 0; i <= steps; i++) {
        const g = gStart + (i / steps) * (gEnd - gStart)
        const p = sigmoid(glucoseToLogit(g))
        pts.push(new THREE.Vector3(glucoseToPlotX(g), probToPlotY(p), 0.14))
      }
      return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), steps, 0.088, 14, false)
    }

    const lowGeo = sampleRange(LOGISTIC_MODEL.minGlucose, cutoffG, 40)
    const highGeo = sampleRange(cutoffG, LOGISTIC_MODEL.maxGlucose, 40)

    // Translucent area ribbon under the full S-curve
    const ribSteps = 64
    const positions = new Float32Array((ribSteps + 1) * 2 * 3)
    const indices = []
    for (let i = 0; i <= ribSteps; i++) {
      const g = LOGISTIC_MODEL.minGlucose + (i / ribSteps) * (LOGISTIC_MODEL.maxGlucose - LOGISTIC_MODEL.minGlucose)
      const x = glucoseToPlotX(g)
      const y = probToPlotY(sigmoid(glucoseToLogit(g)))
      const idx = i * 6
      positions[idx] = x
      positions[idx + 1] = Y_MIN
      positions[idx + 2] = 0.02
      positions[idx + 3] = x
      positions[idx + 4] = y
      positions[idx + 5] = 0.02
      if (i < ribSteps) {
        const a = i * 2
        indices.push(a, a + 1, a + 2, a + 1, a + 3, a + 2)
      }
    }
    const rGeo = new THREE.BufferGeometry()
    rGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3))
    rGeo.setIndex(indices)

    return { lowCurveGeo: lowGeo, highCurveGeo: highGeo, ribbonGeo: rGeo }
  }, [sigmoidThreshold])

  useDispose(
    useMemo(
      () => [gridGeo, gridMat, linearGhostGeo, linearGhostMat],
      [gridGeo, gridMat, linearGhostGeo, linearGhostMat],
    ),
  )
  useDispose(
    useMemo(() => [lowCurveGeo, highCurveGeo, ribbonGeo], [lowCurveGeo, highCurveGeo, ribbonGeo]),
  )

  useEffect(() => {
    if (!active) return
    document.body.style.cursor = dragging ? 'grabbing' : hoveredDot >= 0 ? 'pointer' : ''
    return () => {
      document.body.style.cursor = ''
    }
  }, [active, dragging, hoveredDot])

  useEffect(() => {
    if (!dragging) return
    const onMove = (e) => {
      const d = dragRef.current
      if (!d.active) return
      const dx = e.clientX - d.lastX
      const dy = e.clientY - d.lastY
      if (Math.abs(dx) > 3 || Math.abs(dy) > 3) d.moved = true
      d.lastX = e.clientX
      d.lastY = e.clientY
      d.rotY = THREE.MathUtils.clamp(d.rotY + dx * 0.009, -1.0, 1.0)
      d.rotX = THREE.MathUtils.clamp(d.rotX + dy * 0.008, -0.45, 0.6)
      d.velY = dx * 0.012
      d.velX = dy * 0.009
    }
    const onUp = () => {
      dragRef.current.active = false
      setDragging(false)
    }
    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', onUp)
    return () => {
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', onUp)
    }
  }, [dragging])

  const startDrag = (e) => {
    if (!active) return
    const d = dragRef.current
    d.active = true
    d.moved = false
    d.lastX = e.clientX
    d.lastY = e.clientY
    d.velX = 0
    d.velY = 0
    setDragging(true)
  }

  useFrame((state, rawDelta) => {
    if (!active) return
    const dt = Math.min(rawDelta, 0.05)
    const d = dragRef.current
    const alpha = calmMode ? 1 : 1 - Math.exp(-11 * dt)

    if (!d.active) {
      d.rotY = THREE.MathUtils.clamp(d.rotY + d.velY, -1.0, 1.0)
      d.rotX = THREE.MathUtils.clamp(d.rotX + d.velX, -0.45, 0.6)
      const damp = Math.exp(-3.8 * dt)
      d.velY *= damp
      d.velX *= damp
    }

    if (rigRef.current) {
      const targetY = d.rotY + (calmMode || d.active ? 0 : state.pointer.x * 0.14)
      const targetX = d.rotX + (calmMode || d.active ? 0 : -state.pointer.y * 0.08)
      rigRef.current.rotation.y = THREE.MathUtils.lerp(rigRef.current.rotation.y, targetY, alpha)
      rigRef.current.rotation.x = THREE.MathUtils.lerp(rigRef.current.rotation.x, targetX, alpha)
    }

    // Smoothly animate active patient Glucose & threshold along the curve
    const a = animRef.current
    a.glucose = THREE.MathUtils.lerp(a.glucose, sigmoidGlucose, alpha)
    a.threshold = THREE.MathUtils.lerp(a.threshold, sigmoidThreshold, alpha)

    const threshY = probToPlotY(a.threshold)
    const cutoffG = THREE.MathUtils.clamp(
      thresholdToGlucose(a.threshold),
      LOGISTIC_MODEL.minGlucose,
      LOGISTIC_MODEL.maxGlucose,
    )
    const cutoffX = glucoseToPlotX(cutoffG)

    if (planeRef.current) {
      planeRef.current.position.y = threshY
    }
    if (cutoffBarRef.current) {
      const h = Math.max(0.05, threshY - Y_MIN)
      cutoffBarRef.current.position.set(cutoffX, Y_MIN + h / 2, 0.14)
      cutoffBarRef.current.scale.set(1, h, 1)
    }

    // Ride the glowing Pima Patient Orb directly along the Sigmoid S-curve!
    const px = glucoseToPlotX(a.glucose)
    const prob = sigmoid(glucoseToLogit(a.glucose))
    const py = probToPlotY(prob)

    if (orbGroupRef.current) {
      orbGroupRef.current.position.set(px, py, 0.22)
    }
    if (haloRef.current && !calmMode) {
      haloRef.current.rotation.z += dt * 2.1
    }
    if (dropLineRef.current) {
      const h = Math.max(0.05, py - Y_MIN)
      dropLineRef.current.position.set(px, Y_MIN + h / 2, 0.18)
      dropLineRef.current.scale.set(1, h, 1)
    }
    if (sideLineRef.current) {
      const w = Math.max(0.05, px - X_MIN)
      sideLineRef.current.position.set(X_MIN + w / 2, py, 0.18)
      sideLineRef.current.scale.set(w, 1, 1)
    }
  })

  // Live patient calculation for top 3D HUD
  const patientZ = glucoseToLogit(sigmoidGlucose)
  const patientProb = sigmoid(patientZ)
  const patientPositive = patientProb >= sigmoidThreshold
  const cutoffGlucose = Math.round(
    THREE.MathUtils.clamp(
      thresholdToGlucose(sigmoidThreshold),
      LOGISTIC_MODEL.minGlucose,
      LOGISTIC_MODEL.maxGlucose,
    ),
  )

  return (
    <group>
      <group ref={rigRef} rotation={[0.08, -0.1, 0]} onPointerDown={startDrag}>
        {/* Drag backdrop */}
        <mesh>
          <sphereGeometry args={[6.0, 12, 12]} />
          <meshBasicMaterial transparent opacity={0} depthWrite={false} side={THREE.BackSide} />
        </mesh>

        {/* Sleek dark plot backing */}
        <mesh position={[0, 0, -0.1]}>
          <planeGeometry args={[X_MAX - X_MIN + 0.5, Y_MAX - Y_MIN + 0.5]} />
          <meshStandardMaterial color="#0b132b" roughness={0.85} transparent opacity={0.62} />
        </mesh>

        {/* Coordinate grid */}
        <lineSegments geometry={gridGeo} material={gridMat} />

        {/* Ghost Linear Regression line shooting past 0 and 1 */}
        <line geometry={linearGhostGeo} material={linearGhostMat} />

        {/* Probability rails at P = 0 and P = 1 */}
        <mesh position={[0, Y_MIN, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.028, 0.028, X_MAX - X_MIN + 0.3, 10]} />
          <meshStandardMaterial color={PALETTE.teal} emissive={PALETTE.teal} emissiveIntensity={0.65} />
        </mesh>
        <mesh position={[0, Y_MAX, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.024, 0.024, X_MAX - X_MIN + 0.3, 10]} />
          <meshStandardMaterial color={PALETTE.amber} emissive={PALETTE.amber} emissiveIntensity={0.6} />
        </mesh>
        {/* Left Y-axis rail */}
        <mesh position={[X_MIN, 0, 0]}>
          <cylinderGeometry args={[0.028, 0.028, Y_MAX - Y_MIN + 0.2, 10]} />
          <meshStandardMaterial color={PALETTE.indigo} emissive={PALETTE.indigo} emissiveIntensity={0.75} />
        </mesh>

        {/* Shaded area under Sigmoid curve */}
        <mesh geometry={ribbonGeo}>
          <meshBasicMaterial color={PALETTE.indigo} transparent opacity={0.14} side={THREE.DoubleSide} depthWrite={false} />
        </mesh>

        {/* HERO Sigmoid S-Curve split cleanly at threshold: Teal below, Amber above */}
        <mesh geometry={lowCurveGeo}>
          <meshStandardMaterial color={PALETTE.tealSoft} emissive={PALETTE.teal} emissiveIntensity={0.95} />
        </mesh>
        <mesh geometry={highCurveGeo}>
          <meshStandardMaterial color={PALETTE.amberSoft} emissive={PALETTE.amber} emissiveIntensity={1.0} />
        </mesh>

        {/* Movable Horizontal Threshold Plane */}
        <group ref={planeRef} position={[0, probToPlotY(sigmoidThreshold), 0]}>
          <mesh rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[X_MAX - X_MIN + 0.2, 1.5]} />
            <meshStandardMaterial
              color={PALETTE.amber}
              emissive={PALETTE.amber}
              emissiveIntensity={0.35}
              transparent
              opacity={0.22}
              side={THREE.DoubleSide}
              depthWrite={false}
            />
          </mesh>
          <mesh position={[0, 0, 0.75]}>
            <boxGeometry args={[X_MAX - X_MIN + 0.2, 0.048, 0.048]} />
            <meshStandardMaterial color={PALETTE.amberSoft} emissive={PALETTE.amber} emissiveIntensity={1.2} />
          </mesh>
          <Label3D
            text={`t = ${sigmoidThreshold.toFixed(2)} (Glu ≥ ${cutoffGlucose})`}
            position={[2.55, 0.38, 0.8]}
            color={PALETTE.amberSoft}
            border={PALETTE.amber}
            scale={0.62}
          />
        </group>

        {/* Vertical Glucose cutoff drop beam at threshold intersection */}
        <mesh ref={cutoffBarRef} position={[0, Y_MIN, 0.14]}>
          <cylinderGeometry args={[0.022, 0.022, 1, 8]} />
          <meshStandardMaterial color={PALETTE.amber} emissive={PALETTE.amber} emissiveIntensity={0.9} transparent opacity={0.65} />
        </mesh>

        {/* 48 Pima patient dots along S-curve — click any dot to inspect them! */}
        {PIMA_SIGMOID_PATIENTS.map((pt, idx) => {
          const predPos = pt.prob >= sigmoidThreshold
          const col = predPos ? PALETTE.amber : PALETTE.teal
          return (
            <mesh
              key={pt.id}
              position={[pt.x, pt.y, 0.14 + pt.jitterZ * 0.45]}
              onPointerOver={(e) => {
                e.stopPropagation()
                setHoveredDot(idx)
              }}
              onPointerOut={() => setHoveredDot(-1)}
              onClick={(e) => {
                e.stopPropagation()
                if (!dragRef.current.moved && setSigmoidGlucose) {
                  setSigmoidGlucose(pt.glucose)
                }
              }}
            >
              <sphereGeometry args={[hoveredDot === idx ? 0.16 : 0.11, 12, 12]} />
              <meshStandardMaterial color={col} emissive={col} emissiveIntensity={0.55} />
            </mesh>
          )
        })}

        {/* Active Pima Patient Orb riding directly on the Sigmoid S-Curve + laser projections */}
        <mesh ref={dropLineRef} position={[0, 0, 0.18]}>
          <cylinderGeometry args={[0.024, 0.024, 1, 8]} />
          <meshBasicMaterial color="#ffffff" transparent opacity={0.65} />
        </mesh>
        <mesh ref={sideLineRef} position={[0, 0, 0.18]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.024, 0.024, 1, 8]} />
          <meshBasicMaterial color="#ffffff" transparent opacity={0.65} />
        </mesh>
        <group ref={orbGroupRef} position={[glucoseToPlotX(sigmoidGlucose), probToPlotY(patientProb), 0.22]}>
          <mesh>
            <sphereGeometry args={[0.22, 20, 20]} />
            <meshStandardMaterial
              color="#ffffff"
              emissive={patientPositive ? PALETTE.amberSoft : PALETTE.tealSoft}
              emissiveIntensity={1.45}
            />
          </mesh>
          <mesh ref={haloRef}>
            <torusGeometry args={[0.36, 0.036, 10, 32]} />
            <meshStandardMaterial
              color={patientPositive ? PALETTE.amberSoft : PALETTE.tealSoft}
              emissive={patientPositive ? PALETTE.amber : PALETTE.teal}
              emissiveIntensity={1.25}
            />
          </mesh>
        </group>

        {/* Axis labels */}
        <Label3D text="Pima Glucose (70 → 200 mg/dL)" position={[0, Y_MIN - 0.62, 0]} color={PALETTE.tealSoft} border={PALETTE.teal} scale={0.64} />
        <Label3D text="P = 1.0" position={[X_MIN - 0.68, Y_MAX, 0]} color={PALETTE.amberSoft} border={PALETTE.amber} scale={0.56} />
        <Label3D text="P = 0.0" position={[X_MIN - 0.68, Y_MIN, 0]} color={PALETTE.tealSoft} border={PALETTE.teal} scale={0.56} />
        <Label3D text="Linear breaks <0 / >1" position={[2.35, Y_MAX + 0.55, 0]} color="#ff9cb0" border={PALETTE.rose} scale={0.54} />
      </group>

      {/* Top live step-by-step Pima patient HUD */}
      <Label3D
        text={`Glucose ${sigmoidGlucose} → z = ${patientZ >= 0 ? '+' : ''}${patientZ.toFixed(2)} → σ(z) = ${(patientProb * 100).toFixed(1)}%`}
        subtext={
          patientPositive
            ? `≥ ${(sigmoidThreshold * 100).toFixed(0)}% threshold → Predict DIABETES (1)`
            : `< ${(sigmoidThreshold * 100).toFixed(0)}% threshold → Predict NO DIABETES (0)`
        }
        position={[0, 3.25, 0]}
        color={patientPositive ? PALETTE.amberSoft : PALETTE.tealSoft}
        border={patientPositive ? PALETTE.amber : PALETTE.teal}
        scale={0.76}
      />
    </group>
  )
}
