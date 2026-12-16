import { useEffect, useMemo, useRef, useState } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { Label3D } from '../utils/Label3D.jsx'
import { createLineGeometry, PALETTE, useDispose } from '../utils/threeHelpers.js'

const FLOOR_Y = -1.95
const STATION_X = [-4.2, -1.35, 1.55, 4.25]

/**
 * Slide 7: Interactive 4-Station 3D Error Metrics Studio (MAE, MSE, RMSE, MAPE).
 * - Station 1 (Signed vs MAE): shows +e₁ and e₂ relative to zero plane (demonstrating +5 / -5 cancellation!)
 * - Station 2 (MSE): glowing squared-area slabs that explode quadratically as errors grow
 * - Station 3 (RMSE): square-root crystal pillar grounding MSE back into original units next to MAE ring
 * - Station 4 (MAPE): 3D radial percentage arc gauge for train/test percentage reporting
 */
export function MetricsScene({
  active,
  calmMode,
  metricE1 = 10,
  metricE2 = 20,
  metricFocus = 'all',
  setMetricFocus,
}) {
  const rigRef = useRef(null)
  const e1BarRef = useRef(null)
  const e2BarRef = useRef(null)
  const maeBarRef = useRef(null)
  const mse1SlabRef = useRef(null)
  const mse2SlabRef = useRef(null)
  const rmseBarRef = useRef(null)
  const maeRefRingRef = useRef(null)

  const [dragging, setDragging] = useState(false)
  const [hoveredStation, setHoveredStation] = useState('')

  const dragRef = useRef({
    active: false,
    moved: false,
    lastX: 0,
    lastY: 0,
    rotY: -0.1,
    rotX: 0.14,
    velY: 0,
    velX: 0,
  })

  // Compute all 4 metrics live (Actual = 100)
  const rawMean = (metricE1 + metricE2) / 2
  const abs1 = Math.abs(metricE1)
  const abs2 = Math.abs(metricE2)
  const mae = (abs1 + abs2) / 2
  const sq1 = metricE1 * metricE1
  const sq2 = metricE2 * metricE2
  const mse = (sq1 + sq2) / 2
  const rmse = Math.sqrt(mse)
  const mape = mae // since actual = 100, mean(|e|/100)*100 == mae!
  const cancelsOut = Math.abs(rawMean) < 0.01 && mae > 0

  // Architectural stage grid
  const { gridGeo, gridMat } = useMemo(() => {
    const verts = []
    for (let x = -5.6; x <= 5.6; x += 1.4) {
      verts.push([x, FLOOR_Y, -1.6], [x, FLOOR_Y, 1.6])
    }
    for (let z = -1.6; z <= 1.6; z += 0.8) {
      verts.push([-5.6, FLOOR_Y, z], [5.6, FLOOR_Y, z])
    }
    return {
      gridGeo: createLineGeometry(verts),
      gridMat: new THREE.LineBasicMaterial({ color: PALETTE.indigo, transparent: true, opacity: 0.24 }),
    }
  }, [])

  // Dynamic MAPE 3D ring arc geometry (disposed cleanly when mape changes)
  const mapeArcGeo = useMemo(() => {
    const frac = THREE.MathUtils.clamp(mape / 100, 0.015, 0.995)
    return new THREE.RingGeometry(0.68, 1.08, 48, 1, Math.PI / 2, -frac * Math.PI * 2)
  }, [mape])

  useDispose(useMemo(() => [gridGeo, gridMat], [gridGeo, gridMat]))
  useDispose(useMemo(() => [mapeArcGeo], [mapeArcGeo]))

  useEffect(() => {
    if (!active) return
    document.body.style.cursor = dragging ? 'grabbing' : hoveredStation ? 'pointer' : ''
    return () => {
      document.body.style.cursor = ''
    }
  }, [active, dragging, hoveredStation])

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
      d.rotX = THREE.MathUtils.clamp(d.rotX + dy * 0.008, -0.3, 0.7)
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

  const clickStation = (id) => (e) => {
    e.stopPropagation()
    if (dragRef.current.moved || !setMetricFocus) return
    setMetricFocus((prev) => (prev === id ? 'all' : id))
  }

  useFrame((state, rawDelta) => {
    if (!active) return
    const dt = Math.min(rawDelta, 0.05)
    const d = dragRef.current
    const alpha = calmMode ? 1 : 1 - Math.exp(-9 * dt)

    if (!d.active) {
      d.rotY = THREE.MathUtils.clamp(d.rotY + d.velY, -1.0, 1.0)
      d.rotX = THREE.MathUtils.clamp(d.rotX + d.velX, -0.3, 0.7)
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

    // Scale helpers (so 0..40 units map cleanly to 0..3.4 world units)
    const unitScale = 0.085
    const zeroPlaneY = -0.35

    // Station 1: Signed e₁ & e₂ bars relative to zero plane + MAE absolute bar
    if (e1BarRef.current) {
      const h1 = Math.max(0.08, Math.abs(metricE1) * unitScale)
      const sign1 = metricE1 >= 0 ? 1 : -1
      e1BarRef.current.scale.y = THREE.MathUtils.lerp(e1BarRef.current.scale.y, h1, alpha)
      e1BarRef.current.position.y = THREE.MathUtils.lerp(
        e1BarRef.current.position.y,
        zeroPlaneY + (sign1 * h1) / 2,
        alpha,
      )
    }
    if (e2BarRef.current) {
      const h2 = Math.max(0.08, Math.abs(metricE2) * unitScale)
      const sign2 = metricE2 >= 0 ? 1 : -1
      e2BarRef.current.scale.y = THREE.MathUtils.lerp(e2BarRef.current.scale.y, h2, alpha)
      e2BarRef.current.position.y = THREE.MathUtils.lerp(
        e2BarRef.current.position.y,
        zeroPlaneY + (sign2 * h2) / 2,
        alpha,
      )
    }
    if (maeBarRef.current) {
      const hMae = Math.max(0.12, mae * unitScale)
      maeBarRef.current.scale.y = THREE.MathUtils.lerp(maeBarRef.current.scale.y, hMae, alpha)
      maeBarRef.current.position.y = FLOOR_Y + maeBarRef.current.scale.y / 2
    }

    // Station 2: Squared-error slabs (side length proportional to |e|, area = e²!)
    const side1 = Math.max(0.32, Math.min(2.1, abs1 * 0.068))
    const side2 = Math.max(0.32, Math.min(2.65, abs2 * 0.068))
    if (mse1SlabRef.current) {
      mse1SlabRef.current.scale.x = THREE.MathUtils.lerp(mse1SlabRef.current.scale.x, side1, alpha)
      mse1SlabRef.current.scale.y = THREE.MathUtils.lerp(mse1SlabRef.current.scale.y, side1, alpha)
      mse1SlabRef.current.position.y = FLOOR_Y + mse1SlabRef.current.scale.y / 2
    }
    if (mse2SlabRef.current) {
      mse2SlabRef.current.scale.x = THREE.MathUtils.lerp(mse2SlabRef.current.scale.x, side2, alpha)
      mse2SlabRef.current.scale.y = THREE.MathUtils.lerp(mse2SlabRef.current.scale.y, side2, alpha)
      mse2SlabRef.current.position.y = FLOOR_Y + mse2SlabRef.current.scale.y / 2
    }

    // Station 3: RMSE grounded pillar + MAE comparison ring
    if (rmseBarRef.current) {
      const hRmse = Math.max(0.16, rmse * unitScale)
      rmseBarRef.current.scale.y = THREE.MathUtils.lerp(rmseBarRef.current.scale.y, hRmse, alpha)
      rmseBarRef.current.position.y = FLOOR_Y + rmseBarRef.current.scale.y / 2
    }
    if (maeRefRingRef.current) {
      const yMae = FLOOR_Y + Math.max(0.16, mae * unitScale)
      maeRefRingRef.current.position.y = THREE.MathUtils.lerp(maeRefRingRef.current.position.y, yMae, alpha)
    }
  })

  const dim = (id) => (metricFocus === 'all' || metricFocus === id ? 1 : 0.32)

  return (
    <group>
      <group ref={rigRef} rotation={[0.14, -0.1, 0]} onPointerDown={startDrag}>
        {/* Drag backdrop */}
        <mesh>
          <sphereGeometry args={[6.6, 12, 12]} />
          <meshBasicMaterial transparent opacity={0} depthWrite={false} side={THREE.BackSide} />
        </mesh>

        {/* Clean floor grid & pedestal */}
        <lineSegments geometry={gridGeo} material={gridMat} />
        <mesh position={[0, FLOOR_Y - 0.1, 0]}>
          <boxGeometry args={[11.4, 0.16, 3.4]} />
          <meshStandardMaterial color={PALETTE.navyLight} roughness={0.6} />
        </mesh>

        {/* ================================================================
            STATION 1: SIGNED ERRORS (+ / -) vs MAE (Linear Absolute)
            ================================================================ */}
        <group
          position={[STATION_X[0], 0, 0]}
          onPointerOver={(e) => {
            e.stopPropagation()
            setHoveredStation('mae')
          }}
          onPointerOut={() => setHoveredStation('')}
          onClick={clickStation('mae')}
        >
          {/* Zero reference glass shelf showing positive UP vs negative DOWN */}
          <mesh position={[-0.35, -0.35, 0]}>
            <boxGeometry args={[1.55, 0.05, 0.95]} />
            <meshStandardMaterial
              color={cancelsOut ? PALETTE.rose : PALETTE.slate}
              emissive={cancelsOut ? PALETTE.rose : PALETTE.indigo}
              emissiveIntensity={cancelsOut ? 0.9 : 0.25}
              transparent
              opacity={0.75 * dim('mae')}
            />
          </mesh>

          {/* Signed e₁ bar */}
          <mesh ref={e1BarRef} position={[-0.72, -0.35, 0]}>
            <boxGeometry args={[0.42, 1, 0.42]} />
            <meshStandardMaterial
              color={metricE1 >= 0 ? PALETTE.teal : PALETTE.rose}
              emissive={metricE1 >= 0 ? PALETTE.teal : PALETTE.rose}
              emissiveIntensity={0.45 * dim('mae')}
              transparent
              opacity={dim('mae')}
            />
          </mesh>

          {/* Signed e₂ bar */}
          <mesh ref={e2BarRef} position={[0.02, -0.35, 0]}>
            <boxGeometry args={[0.42, 1, 0.42]} />
            <meshStandardMaterial
              color={metricE2 >= 0 ? PALETTE.tealSoft : PALETTE.rose}
              emissive={metricE2 >= 0 ? PALETTE.teal : PALETTE.rose}
              emissiveIntensity={0.45 * dim('mae')}
              transparent
              opacity={dim('mae')}
            />
          </mesh>

          {/* MAE absolute summary bar */}
          <mesh ref={maeBarRef} position={[0.78, FLOOR_Y + 0.6, 0]}>
            <boxGeometry args={[0.48, 1, 0.48]} />
            <meshStandardMaterial
              color={PALETTE.teal}
              emissive={PALETTE.teal}
              emissiveIntensity={0.65 * dim('mae')}
              transparent
              opacity={dim('mae')}
            />
          </mesh>

          <Label3D
            text={`MAE = ${mae.toFixed(1)}`}
            subtext={cancelsOut ? 'Raw mean = 0! (cancelled)' : `Raw mean = ${rawMean.toFixed(1)}`}
            position={[0, -2.75, 0.7]}
            color={cancelsOut ? '#ff9cb0' : PALETTE.tealSoft}
            border={cancelsOut ? PALETTE.rose : PALETTE.teal}
            scale={0.66}
          />
        </group>

        {/* ================================================================
            STATION 2: MSE — SQUARED AREA SLABS (Explodes Dramatically!)
            ================================================================ */}
        <group
          position={[STATION_X[1], 0, 0]}
          onPointerOver={(e) => {
            e.stopPropagation()
            setHoveredStation('mse')
          }}
          onPointerOut={() => setHoveredStation('')}
          onClick={clickStation('mse')}
        >
          {/* e₁² slab */}
          <mesh ref={mse1SlabRef} position={[-0.78, FLOOR_Y + 0.5, -0.25]}>
            <boxGeometry args={[1, 1, 0.34]} />
            <meshStandardMaterial
              color={PALETTE.amber}
              emissive={PALETTE.amber}
              emissiveIntensity={0.42 * dim('mse')}
              transparent
              opacity={0.9 * dim('mse')}
            />
          </mesh>

          {/* e₂² slab */}
          <mesh ref={mse2SlabRef} position={[0.62, FLOOR_Y + 0.8, 0.15]}>
            <boxGeometry args={[1, 1, 0.34]} />
            <meshStandardMaterial
              color={abs2 >= 20 ? PALETTE.rose : PALETTE.amberSoft}
              emissive={abs2 >= 20 ? PALETTE.rose : PALETTE.amber}
              emissiveIntensity={0.55 * dim('mse')}
              transparent
              opacity={0.92 * dim('mse')}
            />
          </mesh>

          <Label3D
            text={`MSE = ${mse.toFixed(0)}`}
            subtext={`(${sq1} + ${sq2}) / 2 · squared units`}
            position={[0, -2.75, 0.7]}
            color={PALETTE.amberSoft}
            border={PALETTE.amber}
            scale={0.66}
          />
        </group>

        {/* ================================================================
            STATION 3: RMSE — SQUARE ROOT GROUNDING (The Sweet Spot!)
            ================================================================ */}
        <group
          position={[STATION_X[2], 0, 0]}
          onPointerOver={(e) => {
            e.stopPropagation()
            setHoveredStation('rmse')
          }}
          onPointerOut={() => setHoveredStation('')}
          onClick={clickStation('rmse')}
        >
          {/* Grounded RMSE crystal pillar */}
          <mesh ref={rmseBarRef} position={[0, FLOOR_Y + 0.8, 0]}>
            <cylinderGeometry args={[0.52, 0.58, 1, 24]} />
            <meshStandardMaterial
              color={PALETTE.indigo}
              emissive={PALETTE.indigo}
              emissiveIntensity={0.55 * dim('rmse')}
              roughness={0.22}
              transparent
              opacity={dim('rmse')}
            />
          </mesh>

          {/* Floating MAE reference collar showing RMSE >= MAE */}
          <mesh ref={maeRefRingRef} position={[0, FLOOR_Y + 1.0, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.72, 0.045, 12, 36]} />
            <meshStandardMaterial
              color={PALETTE.tealSoft}
              emissive={PALETTE.teal}
              emissiveIntensity={1.1 * dim('rmse')}
              transparent
              opacity={dim('rmse')}
            />
          </mesh>

          <Label3D
            text={`RMSE = ${rmse.toFixed(1)}`}
            subtext={`√${mse.toFixed(0)} · back to units (sweet spot)`}
            position={[0, -2.75, 0.7]}
            color="#c6ceff"
            border={PALETTE.indigo}
            scale={0.66}
          />
        </group>

        {/* ================================================================
            STATION 4: MAPE — EXACT PERCENTAGE GAUGE RING
            ================================================================ */}
        <group
          position={[STATION_X[3], 0, 0]}
          onPointerOver={(e) => {
            e.stopPropagation()
            setHoveredStation('mape')
          }}
          onPointerOut={() => setHoveredStation('')}
          onClick={clickStation('mape')}
        >
          {/* Full 100% background dial */}
          <mesh position={[0, -0.35, -0.04]}>
            <ringGeometry args={[0.68, 1.08, 48]} />
            <meshBasicMaterial
              color={PALETTE.navyLight}
              side={THREE.DoubleSide}
              transparent
              opacity={0.75 * dim('mape')}
            />
          </mesh>
          {/* Filled MAPE % error arc */}
          <mesh position={[0, -0.35, 0.04]} geometry={mapeArcGeo}>
            <meshStandardMaterial
              color={mape > 25 ? PALETTE.rose : PALETTE.amber}
              emissive={mape > 25 ? PALETTE.rose : PALETTE.amber}
              emissiveIntensity={0.85 * dim('mape')}
              side={THREE.DoubleSide}
              transparent
              opacity={dim('mape')}
            />
          </mesh>
          {/* Center readout inside ring */}
          <Label3D
            text={`${mape.toFixed(1)}%`}
            position={[0, -0.35, 0.14]}
            color={PALETTE.amberSoft}
            border={PALETTE.amber}
            scale={0.58}
          />
          <Label3D
            text={`MAPE = ${mape.toFixed(1)}%`}
            subtext={`Train/Test report · ${(100 - Math.min(100, mape)).toFixed(0)}% acc`}
            position={[0, -2.75, 0.7]}
            color={PALETTE.amberSoft}
            border={PALETTE.amber}
            scale={0.66}
          />
        </group>
      </group>

      {/* Top headline summary */}
      <Label3D
        text={
          cancelsOut
            ? `Errors: +${metricE1} & ${metricE2} → Raw Mean = 0.0 (Trap!)`
            : `Actual = 100 · Errors: ${metricE1 >= 0 ? '+' : ''}${metricE1} and ${metricE2 >= 0 ? '+' : ''}${metricE2}`
        }
        subtext={`MAE ${mae.toFixed(1)} · MSE ${mse.toFixed(0)} · RMSE ${rmse.toFixed(1)} · MAPE ${mape.toFixed(1)}%`}
        position={[0, 3.05, 0]}
        color={cancelsOut ? '#ff9cb0' : PALETTE.tealSoft}
        border={cancelsOut ? PALETTE.rose : PALETTE.teal}
        scale={0.78}
      />
    </group>
  )
}
