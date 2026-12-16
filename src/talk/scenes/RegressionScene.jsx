import { useEffect, useMemo, useRef, useState } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { Label3D } from '../utils/Label3D.jsx'
import { OLS_OPTIMAL, REGRESSION_POINTS } from '../utils/regressionData.js'
import { createLineGeometry, PALETTE, useDispose } from '../utils/threeHelpers.js'

const X_MIN = -3.7
const X_MAX = 3.7
const Y_MIN = -2.4
const Y_MAX = 2.4

/**
 * Slide 6: Interactive 3D Linear Regression & Ordinary Least Squares (OLS) plot.
 * - Clean Cartesian coordinate grid with glowing X (BMI) and Y (Glucose) axes
 * - Every residual cylinder connects actual point (x, y) directly to predicted dot (x, ŷ) ON the fit line
 * - Toggleable translucent squared-error tiles (eᵢ²) visualize why OLS minimizes squared area
 * - Interactive slope & intercept sliders + Snap-to-OLS + drag-to-orbit + click any point to inspect
 */
export function RegressionScene({
  active,
  calmMode,
  regSlope = OLS_OPTIMAL.slope,
  regIntercept = OLS_OPTIMAL.intercept,
  regShowSquares = true,
}) {
  const rigRef = useRef(null)
  const lineMeshRef = useRef(null)
  const resBarRefs = useRef([])
  const predDotRefs = useRef([])
  const sqTileRefs = useRef([])

  const [selectedIdx, setSelectedIdx] = useState(6)
  const [hoveredIdx, setHoveredIdx] = useState(-1)
  const [dragging, setDragging] = useState(false)

  // Smoothly animated slope/intercept so Snap-to-OLS glides smoothly
  const animParamsRef = useRef({ slope: regSlope, intercept: regIntercept })
  const dragRef = useRef({
    active: false,
    moved: false,
    lastX: 0,
    lastY: 0,
    rotY: -0.14,
    rotX: 0.08,
    velY: 0,
    velX: 0,
  })

  // Coordinate grid behind the scatter plot (clean scientific plot plane)
  const { gridGeo, gridMat } = useMemo(() => {
    const verts = []
    for (let i = 0; i <= 6; i++) {
      const x = X_MIN + (i / 6) * (X_MAX - X_MIN)
      verts.push([x, Y_MIN, -0.05], [x, Y_MAX, -0.05])
    }
    for (let j = 0; j <= 4; j++) {
      const y = Y_MIN + (j / 4) * (Y_MAX - Y_MIN)
      verts.push([X_MIN, y, -0.05], [X_MAX, y, -0.05])
    }
    return {
      gridGeo: createLineGeometry(verts),
      gridMat: new THREE.LineBasicMaterial({
        color: PALETTE.indigo,
        transparent: true,
        opacity: 0.25,
      }),
    }
  }, [])

  useDispose(useMemo(() => [gridGeo, gridMat], [gridGeo, gridMat]))

  useEffect(() => {
    if (!active) return
    document.body.style.cursor = dragging ? 'grabbing' : hoveredIdx >= 0 ? 'pointer' : ''
    return () => {
      document.body.style.cursor = ''
    }
  }, [active, dragging, hoveredIdx])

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
      d.rotY = THREE.MathUtils.clamp(d.rotY + dx * 0.009, -1.1, 1.1)
      d.rotX = THREE.MathUtils.clamp(d.rotX + dy * 0.008, -0.55, 0.65)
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

  // Optimal OLS ghost line geometry parameters
  const optAngle = Math.atan(OLS_OPTIMAL.slope)
  const optLen = (X_MAX - X_MIN) / Math.cos(optAngle)

  useFrame((state, rawDelta) => {
    if (!active) return
    const dt = Math.min(rawDelta, 0.05)
    const d = dragRef.current
    const alpha = calmMode ? 1 : 1 - Math.exp(-10 * dt)

    // Smooth orbit + pointer parallax
    if (!d.active) {
      d.rotY = THREE.MathUtils.clamp(d.rotY + d.velY, -1.1, 1.1)
      d.rotX = THREE.MathUtils.clamp(d.rotX + d.velX, -0.55, 0.65)
      const damp = Math.exp(-4 * dt)
      d.velY *= damp
      d.velX *= damp
    }

    if (rigRef.current) {
      const targetY = d.rotY + (calmMode || d.active ? 0 : state.pointer.x * 0.16)
      const targetX = d.rotX + (calmMode || d.active ? 0 : -state.pointer.y * 0.1)
      rigRef.current.rotation.y = THREE.MathUtils.lerp(rigRef.current.rotation.y, targetY, alpha)
      rigRef.current.rotation.x = THREE.MathUtils.lerp(rigRef.current.rotation.x, targetX, alpha)
    }

    // Smoothly interpolate active slope & intercept
    const params = animParamsRef.current
    params.slope = THREE.MathUtils.lerp(params.slope, regSlope, alpha)
    params.intercept = THREE.MathUtils.lerp(params.intercept, regIntercept, alpha)

    // Update active regression fit beam directly
    if (lineMeshRef.current) {
      const x1 = X_MIN
      const x2 = X_MAX
      const y1 = params.slope * x1 + params.intercept
      const y2 = params.slope * x2 + params.intercept
      const dx = x2 - x1
      const dy = y2 - y1
      const len = Math.sqrt(dx * dx + dy * dy)
      lineMeshRef.current.position.set(0, (y1 + y2) / 2, 0.14)
      lineMeshRef.current.scale.set(1, len, 1)
      lineMeshRef.current.rotation.set(0, 0, Math.atan2(dy, dx) - Math.PI / 2)
    }

    // Update all 26 predicted dots, vertical residual bars, and squared-error tiles!
    for (let i = 0; i < REGRESSION_POINTS.length; i++) {
      const p = REGRESSION_POINTS[i]
      const yHat = params.slope * p.x + params.intercept
      const err = p.y - yHat
      const absErr = Math.abs(err)

      const predMesh = predDotRefs.current[i]
      if (predMesh) {
        predMesh.position.set(p.x, yHat, 0.14)
      }

      const barMesh = resBarRefs.current[i]
      if (barMesh) {
        barMesh.position.set(p.x, (p.y + yHat) / 2, 0.14)
        barMesh.scale.set(1, Math.max(0.015, absErr), 1)
        const bigMiss = absErr > 1.0
        barMesh.material.color.set(bigMiss ? PALETTE.rose : PALETTE.amber)
        barMesh.material.emissive.set(bigMiss ? PALETTE.rose : PALETTE.amber)
      }

      const sqMesh = sqTileRefs.current[i]
      if (sqMesh) {
        sqMesh.visible = regShowSquares && absErr > 0.06
        if (sqMesh.visible) {
          const dir = err >= 0 ? 1 : -1
          const sqSize = Math.min(absErr, 1.85)
          sqMesh.position.set(p.x + (dir * sqSize) / 2, (p.y + yHat) / 2, 0.05)
          sqMesh.scale.set(sqSize, absErr, 1)
          const bigMiss = absErr > 1.0
          sqMesh.material.color.set(bigMiss ? PALETTE.rose : PALETTE.amber)
        }
      }
    }
  })

  const isNearOptimal =
    Math.abs(regSlope - OLS_OPTIMAL.slope) < 0.03 &&
    Math.abs(regIntercept - OLS_OPTIMAL.intercept) < 0.05

  const selPt = REGRESSION_POINTS[selectedIdx] || REGRESSION_POINTS[0]
  const selPredY = regSlope * selPt.x + regIntercept
  const selPredGlucose = Math.round(130 + selPredY * 24)
  const selResidual = selPt.glucose - selPredGlucose

  return (
    <group>
      <group ref={rigRef} rotation={[0.08, -0.14, 0]} onPointerDown={startDrag}>
        {/* Invisible drag backdrop */}
        <mesh>
          <sphereGeometry args={[5.8, 12, 12]} />
          <meshBasicMaterial transparent opacity={0} depthWrite={false} side={THREE.BackSide} />
        </mesh>

        {/* Translucent dark chart backing plate */}
        <mesh position={[0, 0, -0.09]}>
          <planeGeometry args={[X_MAX - X_MIN + 0.4, Y_MAX - Y_MIN + 0.4]} />
          <meshStandardMaterial color="#0b132b" roughness={0.85} transparent opacity={0.62} />
        </mesh>

        {/* Crisp Cartesian grid */}
        <lineSegments geometry={gridGeo} material={gridMat} />

        {/* X-Axis (BMI) & Y-Axis (Glucose) luminous rails + arrowheads */}
        <mesh position={[0, Y_MIN, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.032, 0.032, X_MAX - X_MIN + 0.3, 10]} />
          <meshStandardMaterial color={PALETTE.tealSoft} emissive={PALETTE.teal} emissiveIntensity={0.75} />
        </mesh>
        <mesh position={[X_MAX + 0.22, Y_MIN, 0]} rotation={[0, 0, -Math.PI / 2]}>
          <coneGeometry args={[0.1, 0.26, 12]} />
          <meshStandardMaterial color={PALETTE.tealSoft} emissive={PALETTE.teal} emissiveIntensity={0.9} />
        </mesh>

        <mesh position={[X_MIN, 0, 0]}>
          <cylinderGeometry args={[0.032, 0.032, Y_MAX - Y_MIN + 0.3, 10]} />
          <meshStandardMaterial color={PALETTE.indigo} emissive={PALETTE.indigo} emissiveIntensity={0.75} />
        </mesh>
        <mesh position={[X_MIN, Y_MAX + 0.22, 0]}>
          <coneGeometry args={[0.1, 0.26, 12]} />
          <meshStandardMaterial color={PALETTE.indigo} emissive={PALETTE.indigo} emissiveIntensity={0.9} />
        </mesh>

        {/* Subtle ghost reference of true OLS best-fit line when user moves off optimal */}
        {!isNearOptimal && (
          <mesh
            position={[0, OLS_OPTIMAL.intercept, 0.04]}
            rotation={[0, 0, optAngle - Math.PI / 2]}
          >
            <cylinderGeometry args={[0.03, 0.03, optLen, 10]} />
            <meshBasicMaterial color={PALETTE.tealSoft} transparent opacity={0.32} />
          </mesh>
        )}

        {/* Active fitted regression line ŷ = w₀ + w₁x */}
        <mesh ref={lineMeshRef} position={[0, regIntercept, 0.14]}>
          <cylinderGeometry args={[0.062, 0.062, 1, 14]} />
          <meshStandardMaterial
            color={isNearOptimal ? PALETTE.tealSoft : PALETTE.amberSoft}
            emissive={isNearOptimal ? PALETTE.teal : PALETTE.amber}
            emissiveIntensity={1.05}
          />
        </mesh>

        {/* Data points, predicted dots ON the line, vertical residual bars, and squared-error tiles */}
        {REGRESSION_POINTS.map((p, idx) => {
          const isSel = idx === selectedIdx
          return (
            <group key={p.id}>
              {/* Actual observed patient dot (yᵢ) */}
              <mesh
                position={[p.x, p.y, 0.14]}
                onPointerOver={(e) => {
                  e.stopPropagation()
                  setHoveredIdx(idx)
                }}
                onPointerOut={() => setHoveredIdx(-1)}
                onClick={(e) => {
                  e.stopPropagation()
                  if (!dragRef.current.moved) setSelectedIdx(idx)
                }}
              >
                <sphereGeometry args={[isSel ? 0.19 : 0.135, 16, 16]} />
                <meshStandardMaterial
                  color={isSel ? '#ffffff' : '#dbe8ff'}
                  emissive={isSel ? PALETTE.tealSoft : PALETTE.indigo}
                  emissiveIntensity={isSel ? 1.15 : 0.45}
                />
              </mesh>

              {/* Predicted dot ON the regression line (ŷᵢ) */}
              <mesh
                ref={(el) => {
                  predDotRefs.current[idx] = el
                }}
                position={[p.x, regSlope * p.x + regIntercept, 0.14]}
              >
                <sphereGeometry args={[0.075, 10, 10]} />
                <meshStandardMaterial color={PALETTE.tealSoft} emissive={PALETTE.teal} emissiveIntensity={1.0} />
              </mesh>

              {/* Vertical residual bar connecting actual yᵢ directly to predicted ŷᵢ */}
              <mesh
                ref={(el) => {
                  resBarRefs.current[idx] = el
                }}
                position={[p.x, p.y, 0.14]}
              >
                <cylinderGeometry args={[isSel ? 0.045 : 0.026, isSel ? 0.045 : 0.026, 1, 8]} />
                <meshStandardMaterial color={PALETTE.amber} emissive={PALETTE.amber} emissiveIntensity={0.85} />
              </mesh>

              {/* Translucent squared-error tile (area = eᵢ²) */}
              <mesh
                ref={(el) => {
                  sqTileRefs.current[idx] = el
                }}
                position={[p.x, p.y, 0.05]}
              >
                <planeGeometry args={[1, 1]} />
                <meshBasicMaterial
                  color={PALETTE.amber}
                  transparent
                  opacity={isSel ? 0.34 : 0.14}
                  side={THREE.DoubleSide}
                  depthWrite={false}
                />
              </mesh>
            </group>
          )
        })}

        {/* Axis labels */}
        <Label3D text="BMI (x) →" position={[0, Y_MIN - 0.58, 0]} color={PALETTE.tealSoft} border={PALETTE.teal} scale={0.68} />
        <Label3D text="Glucose (y) ↑" position={[X_MIN - 0.15, Y_MAX + 0.72, 0]} color="#c2cbff" border={PALETTE.indigo} scale={0.66} />
      </group>

      {/* Top dynamic equation & selected-point residual banner */}
      <Label3D
        text={
          isNearOptimal
            ? `OLS Best Fit · ŷ = ${regIntercept >= 0 ? '+' : ''}${regIntercept.toFixed(2)} + ${regSlope.toFixed(2)}x`
            : `Manual Fit · ŷ = ${regIntercept >= 0 ? '+' : ''}${regIntercept.toFixed(2)} + ${regSlope.toFixed(2)}x`
        }
        subtext={`Patient #${selPt.id}: actual ${selPt.glucose}, pred ${selPredGlucose}, residual e = ${selResidual >= 0 ? '+' : ''}${selResidual}`}
        position={[0, 3.25, 0]}
        color={isNearOptimal ? PALETTE.tealSoft : PALETTE.amberSoft}
        border={isNearOptimal ? PALETTE.teal : PALETTE.amber}
        scale={0.74}
      />
    </group>
  )
}
