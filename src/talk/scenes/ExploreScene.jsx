import { useEffect, useMemo, useRef, useState } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { Label3D } from '../utils/Label3D.jsx'
import { EDA_CORR_FEATURES, EDA_CORR_MATRIX } from '../utils/edaData.js'
import { createLineGeometry, createRng, PALETTE, useDispose } from '../utils/threeHelpers.js'

// ============================================================================
// Shared EDA demo datasets (Univariate, Bivariate, Multivariate)
// ============================================================================

const UNI_BINS = [
  { x: -4.1, raw: 2.05, clean: 0.06, zero: true, label: '0' },
  { x: -3.15, raw: 0.2, clean: 0.25, label: '60' },
  { x: -2.2, raw: 0.72, clean: 0.85, label: '80' },
  { x: -1.25, raw: 1.95, clean: 2.15, label: '100' },
  { x: -0.3, raw: 3.15, clean: 3.65, label: '120' },
  { x: 0.65, raw: 3.45, clean: 3.9, label: '140' },
  { x: 1.6, raw: 2.35, clean: 2.65, label: '160' },
  { x: 2.55, raw: 1.35, clean: 1.5, label: '180' },
  { x: 3.5, raw: 0.52, clean: 0.65, label: '200' },
]

const UNI_OUTLIERS = [
  { raw: [4.35, 1.55, 0.15], clean: [3.2, 1.55, 0.1] },
  { raw: [4.75, 1.55, -0.25], clean: [3.35, 1.55, -0.15] },
  { raw: [5.1, 1.55, 0.08], clean: [3.45, 1.55, 0.05] },
]

// ============================================================================
// Mode 1: Univariate — 3D Histogram + Floating 3D Boxplot + IQR + Outliers
// ============================================================================
const UNI_FLOOR_Y = -2.25

function UnivariatePlot({ active, calmMode, cleaned, onToggleClean }) {
  const barRefs = useRef([])
  const capRefs = useRef([])
  const outlierRefs = useRef([])
  const meanRef = useRef(null)
  const tRef = useRef(0)

  const floorY = UNI_FLOOR_Y
  const boxY = 2.05

  const { gridGeo, gridMat } = useMemo(() => {
    const verts = []
    for (let x = -4.8; x <= 5.2; x += 1.0) {
      verts.push([x, UNI_FLOOR_Y, -1.1], [x, UNI_FLOOR_Y, 1.1])
    }
    verts.push([-4.8, UNI_FLOOR_Y, -1.1], [5.2, UNI_FLOOR_Y, -1.1])
    verts.push([-4.8, UNI_FLOOR_Y, 0], [5.2, UNI_FLOOR_Y, 0])
    verts.push([-4.8, UNI_FLOOR_Y, 1.1], [5.2, UNI_FLOOR_Y, 1.1])
    return {
      gridGeo: createLineGeometry(verts),
      gridMat: new THREE.LineBasicMaterial({ color: PALETTE.indigo, transparent: true, opacity: 0.26 }),
    }
  }, [])

  useDispose(useMemo(() => [gridGeo, gridMat], [gridGeo, gridMat]))

  useFrame((_, rawDelta) => {
    if (!active) return
    const dt = Math.min(rawDelta, 0.05)
    if (!calmMode) tRef.current += dt
    const alpha = calmMode ? 1 : 1 - Math.exp(-8 * dt)

    UNI_BINS.forEach((b, i) => {
      const targetH = cleaned ? b.clean : b.raw
      const bar = barRefs.current[i]
      const cap = capRefs.current[i]
      if (bar) {
        const nextH = THREE.MathUtils.lerp(bar.scale.y, targetH, alpha)
        bar.scale.y = nextH
        bar.position.y = floorY + nextH / 2
        if (b.zero && !cleaned && !calmMode) {
          bar.material.emissiveIntensity = 0.55 + Math.sin(tRef.current * 4.5) * 0.3
        } else {
          bar.material.emissiveIntensity = b.zero ? 0.15 : 0.26
        }
      }
      if (cap) {
        const nextH = bar ? bar.scale.y : targetH
        cap.position.y = floorY + nextH + 0.04
      }
    })

    // Animate outliers pulling back inside the upper IQR fence when cleaned
    UNI_OUTLIERS.forEach((o, idx) => {
      const m = outlierRefs.current[idx]
      if (!m) return
      const target = cleaned ? o.clean : o.raw
      m.position.x = THREE.MathUtils.lerp(m.position.x, target[0], alpha)
      m.position.y = THREE.MathUtils.lerp(m.position.y, boxY + (cleaned ? -0.05 : 0), alpha)
      m.position.z = THREE.MathUtils.lerp(m.position.z, target[2], alpha)
      const targetScale = cleaned ? 0.65 : 1.0
      m.scale.setScalar(THREE.MathUtils.lerp(m.scale.x, targetScale, alpha))
    })

    // Mean diamond shifts right to match Median once impossible zeros are imputed!
    if (meanRef.current) {
      const targetMeanX = cleaned ? 0.38 : -0.42
      meanRef.current.position.x = THREE.MathUtils.lerp(meanRef.current.position.x, targetMeanX, alpha)
    }
  })

  return (
    <group position={[-0.25, -0.1, 0]}>
      <lineSegments geometry={gridGeo} material={gridMat} />

      {/* 3D Histogram Bars + Luminous Top Caps */}
      {UNI_BINS.map((b, i) => {
        const col = b.zero ? (cleaned ? PALETTE.slate : PALETTE.amber) : PALETTE.teal
        const initH = cleaned ? b.clean : b.raw
        return (
          <group key={b.label}>
            <mesh
              ref={(el) => {
                barRefs.current[i] = el
              }}
              position={[b.x, floorY + initH / 2, 0]}
              scale={[1, initH, 1]}
              onClick={
                b.zero && onToggleClean
                  ? (e) => {
                      e.stopPropagation()
                      onToggleClean()
                    }
                  : undefined
              }
            >
              <boxGeometry args={[0.76, 1, 0.92]} />
              <meshStandardMaterial color={col} emissive={col} emissiveIntensity={b.zero ? 0.55 : 0.25} roughness={0.28} />
            </mesh>
            <mesh
              ref={(el) => {
                capRefs.current[i] = el
              }}
              position={[b.x, floorY + initH + 0.04, 0]}
            >
              <boxGeometry args={[0.78, 0.06, 0.94]} />
              <meshStandardMaterial color="#ffffff" emissive={col} emissiveIntensity={0.9} />
            </mesh>
          </group>
        )
      })}

      {/* Floating 3D Boxplot & IQR Anatomy right above the Histogram */}
      <group position={[0, 0, 0.15]}>
        {/* Lower whisker line: Q1 - 1.5*IQR to Q1 */}
        <mesh position={[-2.1, boxY, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.045, 0.045, 2.2, 10]} />
          <meshStandardMaterial color={PALETTE.indigo} emissive={PALETTE.indigo} emissiveIntensity={0.65} />
        </mesh>
        {/* Lower fence cap */}
        <mesh position={[-3.2, boxY, 0]}>
          <boxGeometry args={[0.09, 0.52, 0.38]} />
          <meshStandardMaterial color={PALETTE.indigo} emissive={PALETTE.indigo} emissiveIntensity={0.8} />
        </mesh>

        {/* Upper whisker line: Q3 to Q3 + 1.5*IQR */}
        <mesh position={[2.65, boxY, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.045, 0.045, 1.9, 10]} />
          <meshStandardMaterial color={PALETTE.indigo} emissive={PALETTE.indigo} emissiveIntensity={0.65} />
        </mesh>
        {/* Upper fence cap */}
        <mesh position={[3.6, boxY, 0]}>
          <boxGeometry args={[0.09, 0.52, 0.38]} />
          <meshStandardMaterial color={PALETTE.indigo} emissive={PALETTE.indigo} emissiveIntensity={0.8} />
        </mesh>

        {/* Translucent glowing IQR Box (Q1 to Q3) */}
        <mesh position={[0.35, boxY, 0]}>
          <boxGeometry args={[2.7, 0.72, 0.62]} />
          <meshStandardMaterial
            color={PALETTE.indigo}
            emissive={PALETTE.indigo}
            emissiveIntensity={0.45}
            transparent
            opacity={0.42}
          />
        </mesh>
        {/* Median bar inside IQR box */}
        <mesh position={[0.42, boxY, 0]}>
          <boxGeometry args={[0.1, 0.82, 0.72]} />
          <meshStandardMaterial color="#ffffff" emissive={PALETTE.tealSoft} emissiveIntensity={1.2} />
        </mesh>

        {/* Animated Mean diamond showing skew pull */}
        <mesh ref={meanRef} position={[cleaned ? 0.38 : -0.42, boxY - 0.55, 0.25]}>
          <octahedronGeometry args={[0.2, 0]} />
          <meshStandardMaterial color={PALETTE.amberSoft} emissive={PALETTE.amber} emissiveIntensity={1.2} />
        </mesh>
      </group>

      {/* Outlier Spheres (Rose when raw, pulled inside fence in teal when cleaned) */}
      {UNI_OUTLIERS.map((o, idx) => (
        <mesh
          key={idx}
          ref={(el) => {
            outlierRefs.current[idx] = el
          }}
          position={[o.raw[0], boxY, o.raw[2]]}
        >
          <sphereGeometry args={[0.19, 18, 18]} />
          <meshStandardMaterial
            color={cleaned ? PALETTE.tealSoft : PALETTE.rose}
            emissive={cleaned ? PALETTE.teal : PALETTE.rose}
            emissiveIntensity={0.95}
          />
        </mesh>
      ))}

      {/* Crisp 3D annotations */}
      <Label3D
        text={cleaned ? 'Zeros Imputed ✓' : 'Glucose = 0 (Click!)'}
        subtext={cleaned ? 'Replaced with train median' : 'Impossible missing value'}
        position={[-4.1, 0.65, 0]}
        color={cleaned ? PALETTE.tealSoft : PALETTE.amberSoft}
        border={cleaned ? PALETTE.teal : PALETTE.amber}
        scale={0.68}
      />
      <Label3D
        text="3D Boxplot · IQR (Q1–Q3)"
        subtext={cleaned ? 'Mean ≈ Median (unskewed!)' : 'Amber diamond = Mean pulled left'}
        position={[0.35, 3.05, 0]}
        color="#c6ceff"
        border={PALETTE.indigo}
        scale={0.7}
      />
      <Label3D
        text={cleaned ? 'Capped inside fence' : 'Outliers (> Q3+1.5·IQR)'}
        position={[4.55, 1.05, 0]}
        color={cleaned ? PALETTE.tealSoft : '#ff9cb0'}
        border={cleaned ? PALETTE.teal : PALETTE.rose}
        scale={0.64}
      />
    </group>
  )
}

// ============================================================================
// Mode 2: Bivariate — Glucose × BMI 3D Scatter + Marginal Histograms + Trend
// ============================================================================
function BivariatePlot({ active, calmMode, showSplit }) {
  const instancedRef = useRef(null)
  const dummyRef = useRef(new THREE.Object3D())
  const colorRef = useRef(new THREE.Color())
  const zCurrRef = useRef(null)

  const { points, xMarginals, yMarginals, gridGeo, gridMat, sphereGeo, sphereMat } = useMemo(() => {
    const rng = createRng(505)
    const randn = () => {
      const u1 = Math.max(1e-6, rng())
      const u2 = rng()
      return Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2)
    }

    const pts = []
    const xBins = new Array(10).fill(0)
    const yBins = new Array(8).fill(0)

    for (let i = 0; i < 150; i++) {
      const pos = i < 55
      const base = (pos ? 0.72 : -0.48) + randn() * 0.92
      const gx = THREE.MathUtils.clamp(base * 1.45 + randn() * 0.65, -3.1, 3.1)
      const by = THREE.MathUtils.clamp(base * 0.85 + randn() * 0.95, -2.1, 2.1)
      pts.push({ x: gx, y: by, outcome: pos ? 1 : 0 })

      const xb = Math.min(9, Math.max(0, Math.floor(((gx + 3.1) / 6.2) * 10)))
      const yb = Math.min(7, Math.max(0, Math.floor(((by + 2.1) / 4.2) * 8)))
      xBins[xb]++
      yBins[yb]++
    }

    const maxX = Math.max(...xBins, 1)
    const maxY = Math.max(...yBins, 1)
    const xM = xBins.map((v, i) => ({ x: -2.8 + (i / 9) * 5.6, h: (v / maxX) * 1.05 }))
    const yM = yBins.map((v, i) => ({ y: -1.85 + (i / 7) * 3.7, w: (v / maxY) * 1.15 }))

    const verts = []
    for (let i = -3; i <= 3; i++) {
      const x = (i / 3) * 3.2
      verts.push([x, -2.2, -0.5], [x, 2.2, -0.5])
    }
    for (let j = -2; j <= 2; j++) {
      const y = (j / 2) * 2.2
      verts.push([-3.2, y, -0.5], [3.2, y, -0.5])
    }

    return {
      points: pts,
      xMarginals: xM,
      yMarginals: yM,
      gridGeo: createLineGeometry(verts),
      gridMat: new THREE.LineBasicMaterial({ color: PALETTE.indigo, transparent: true, opacity: 0.24 }),
      sphereGeo: new THREE.SphereGeometry(0.115, 12, 10),
      sphereMat: new THREE.MeshStandardMaterial({ roughness: 0.25, metalness: 0.15 }),
    }
  }, [])

  useDispose(useMemo(() => [gridGeo, gridMat, sphereGeo, sphereMat], [gridGeo, gridMat, sphereGeo, sphereMat]))

  useFrame((_, rawDelta) => {
    if (!active || !instancedRef.current) return
    const dt = Math.min(rawDelta, 0.05)
    const alpha = calmMode ? 1 : 1 - Math.exp(-8 * dt)

    if (!zCurrRef.current) {
      zCurrRef.current = new Float32Array(points.length)
    }

    const mesh = instancedRef.current
    const dummy = dummyRef.current
    const col = colorRef.current

    for (let i = 0; i < points.length; i++) {
      const p = points[i]
      const targetZ = showSplit ? (p.outcome ? 0.55 : -0.15) : 0.08
      zCurrRef.current[i] = THREE.MathUtils.lerp(zCurrRef.current[i], targetZ, alpha)

      dummy.position.set(p.x, p.y, zCurrRef.current[i])
      dummy.scale.setScalar(showSplit && p.outcome ? 1.18 : 1.0)
      dummy.updateMatrix()
      mesh.setMatrixAt(i, dummy.matrix)

      col.set(showSplit ? (p.outcome ? PALETTE.amber : PALETTE.teal) : PALETTE.indigo)
      mesh.setColorAt(i, col)
    }
    mesh.instanceMatrix.needsUpdate = true
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
  })

  return (
    <group position={[-0.25, -0.15, 0]}>
      <lineSegments geometry={gridGeo} material={gridMat} />

      {/* Scatter points */}
      <instancedMesh ref={instancedRef} args={[sphereGeo, sphereMat, points.length]} />

      {/* Diagonal trend line beam (Glucose vs BMI) */}
      <mesh position={[0, 0.02, 0.15]} rotation={[0, 0, Math.atan(0.46) - Math.PI / 2]}>
        <cylinderGeometry args={[0.055, 0.055, 6.9, 12]} />
        <meshStandardMaterial
          color={showSplit ? PALETTE.amberSoft : PALETTE.tealSoft}
          emissive={showSplit ? PALETTE.amber : PALETTE.teal}
          emissiveIntensity={0.95}
        />
      </mesh>

      {/* Top marginal histogram (Glucose) */}
      {xMarginals.map((m, i) => (
        <mesh key={`xm-${i}`} position={[m.x, 2.35 + m.h / 2, -0.25]}>
          <boxGeometry args={[0.46, m.h, 0.25]} />
          <meshStandardMaterial color={PALETTE.teal} emissive={PALETTE.teal} emissiveIntensity={0.35} transparent opacity={0.78} />
        </mesh>
      ))}

      {/* Right marginal histogram (BMI) */}
      {yMarginals.map((m, i) => (
        <mesh key={`ym-${i}`} position={[3.35 + m.w / 2, m.y, -0.25]}>
          <boxGeometry args={[m.w, 0.36, 0.25]} />
          <meshStandardMaterial color={PALETTE.indigo} emissive={PALETTE.indigo} emissiveIntensity={0.35} transparent opacity={0.78} />
        </mesh>
      ))}

      <Label3D text="Glucose →" position={[0, -2.75, 0]} color={PALETTE.tealSoft} border={PALETTE.teal} scale={0.68} />
      <Label3D text="BMI ↑" position={[-3.95, 0, 0]} color="#c2cbff" border={PALETTE.indigo} scale={0.68} />
      <Label3D
        text={showSplit ? 'Bivariate Jointplot · Outcome Split' : 'Bivariate Jointplot · r = +0.47'}
        subtext={showSplit ? 'Amber high-risk cluster climbs top-right' : 'Marginal histograms + positive trend'}
        position={[0, 3.8, 0]}
        color={showSplit ? PALETTE.amberSoft : PALETTE.tealSoft}
        border={showSplit ? PALETTE.amber : PALETTE.teal}
        scale={0.72}
      />
    </group>
  )
}

// ============================================================================
// Mode 3: Multivariate — Interactive 6×6 3D Correlation Matrix Skyline
// ============================================================================
function MultivariatePlot({ active, calmMode, selectedPair, onSelectPair }) {
  const cellRefs = useRef([])
  const [rSel, cSel] = selectedPair
  const n = EDA_CORR_FEATURES.length
  const spacing = 1.02
  const half = ((n - 1) * spacing) / 2
  const baseY = -1.75

  useFrame((_, rawDelta) => {
    if (!active) return
    const dt = Math.min(rawDelta, 0.05)
    const alpha = calmMode ? 1 : 1 - Math.exp(-9 * dt)

    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) {
        const mesh = cellRefs.current[r * n + c]
        if (!mesh) continue
        const val = Math.abs(EDA_CORR_MATRIX[r][c])
        const isFocus = (r === rSel && c === cSel) || (r === cSel && c === rSel)
        const targetH = Math.max(0.22, val * 2.85 + (isFocus ? 0.55 : 0))
        const nextH = THREE.MathUtils.lerp(mesh.scale.y, targetH, alpha)
        mesh.scale.y = nextH
        mesh.position.y = baseY + nextH / 2
      }
    }
  })

  const rVal = EDA_CORR_MATRIX[rSel][cSel]

  return (
    <group position={[0, 0.1, 0]}>
      {/* Base slate platform */}
      <mesh position={[0, baseY - 0.12, 0]}>
        <boxGeometry args={[n * spacing + 0.9, 0.2, n * spacing + 0.9]} />
        <meshStandardMaterial color={PALETTE.navyLight} roughness={0.55} />
      </mesh>

      {EDA_CORR_FEATURES.map((rowName, r) =>
        EDA_CORR_FEATURES.map((colName, c) => {
          const val = EDA_CORR_MATRIX[r][c]
          const absV = Math.abs(val)
          const isDiag = r === c
          const isFocus = (r === rSel && c === cSel) || (r === cSel && c === rSel)
          const color = isFocus
            ? '#ffffff'
            : isDiag
              ? PALETTE.amber
              : val < 0
                ? PALETTE.rose
                : absV >= 0.4
                  ? PALETTE.tealSoft
                  : PALETTE.indigo
          const x = -half + c * spacing
          const z = -half + r * spacing
          const initH = Math.max(0.22, absV * 2.85)

          return (
            <mesh
              key={`${rowName}-${colName}`}
              ref={(el) => {
                cellRefs.current[r * n + c] = el
              }}
              position={[x, baseY + initH / 2, z]}
              scale={[1, initH, 1]}
              onClick={(e) => {
                e.stopPropagation()
                if (!isDiag && onSelectPair) onSelectPair([Math.min(r, c), Math.max(r, c)])
              }}
            >
              <boxGeometry args={[0.76, 1, 0.76]} />
              <meshStandardMaterial
                color={color}
                emissive={isFocus ? PALETTE.amber : color}
                emissiveIntensity={isFocus ? 0.95 : isDiag ? 0.35 : 0.18 + absV * 0.55}
                roughness={0.25}
              />
            </mesh>
          )
        }),
      )}

      {/* Row & Column feature labels */}
      {EDA_CORR_FEATURES.map((name, i) => {
        const pos = -half + i * spacing
        const hi = i === rSel || i === cSel
        return (
          <group key={name}>
            <Label3D
              text={name}
              position={[pos, baseY + 0.05, half + 0.95]}
              color={hi ? PALETTE.amberSoft : PALETTE.white}
              border={hi ? PALETTE.amber : PALETTE.indigo}
              scale={0.5}
            />
            <Label3D
              text={name}
              position={[-half - 1.15, baseY + 0.05, pos]}
              color={hi ? PALETTE.amberSoft : PALETTE.white}
              border={hi ? PALETTE.amber : PALETTE.indigo}
              scale={0.5}
            />
          </group>
        )
      })}

      <Label3D
        text={`${EDA_CORR_FEATURES[rSel]} ↔ ${EDA_CORR_FEATURES[cSel]} : r = ${rVal >= 0 ? '+' : ''}${rVal.toFixed(2)}`}
        subtext="Click any 3D pillar to inspect feature pair"
        position={[0, 2.55, 0]}
        color={PALETTE.amberSoft}
        border={PALETTE.amber}
        scale={0.76}
      />
    </group>
  )
}

// ============================================================================
// Slide 5 Main Export: Orbitable 3-Mode Interactive EDA Showcase
// ============================================================================
export function ExploreScene({
  active,
  calmMode,
  edaMode = 'univariate',
  edaCleaned = false,
  setEdaCleaned,
  edaBivariateSplit = true,
  edaCorrPair = [1, 5],
  setEdaCorrPair,
}) {
  const rigRef = useRef(null)
  const [dragging, setDragging] = useState(false)

  const dragRef = useRef({
    active: false,
    lastX: 0,
    lastY: 0,
    rotY: -0.12,
    rotX: 0.1,
    velY: 0,
    velX: 0,
  })

  // Snap to an optimal default tilt when switching EDA modes
  useEffect(() => {
    const d = dragRef.current
    if (edaMode === 'multivariate') {
      d.rotY = -0.52
      d.rotX = 0.42
    } else if (edaMode === 'bivariate') {
      d.rotY = -0.14
      d.rotX = 0.06
    } else {
      d.rotY = -0.1
      d.rotX = 0.1
    }
    d.velX = 0
    d.velY = 0
  }, [edaMode])

  useEffect(() => {
    if (!active) return
    document.body.style.cursor = dragging ? 'grabbing' : ''
    return () => {
      document.body.style.cursor = ''
    }
  }, [active, dragging])

  useEffect(() => {
    if (!dragging) return
    const onMove = (e) => {
      const d = dragRef.current
      if (!d.active) return
      const dx = e.clientX - d.lastX
      const dy = e.clientY - d.lastY
      d.lastX = e.clientX
      d.lastY = e.clientY
      d.rotY += dx * 0.009
      d.rotX = THREE.MathUtils.clamp(d.rotX + dy * 0.008, -0.35, 0.95)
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
    d.lastX = e.clientX
    d.lastY = e.clientY
    d.velX = 0
    d.velY = 0
    setDragging(true)
  }

  useFrame((state, rawDelta) => {
    if (!active || !rigRef.current) return
    const dt = Math.min(rawDelta, 0.05)
    const d = dragRef.current

    if (!d.active) {
      d.rotY += d.velY
      d.rotX = THREE.MathUtils.clamp(d.rotX + d.velX, -0.35, 0.95)
      const damp = Math.exp(-3.8 * dt)
      d.velY *= damp
      d.velX *= damp
    }

    const targetY = d.rotY + (calmMode || d.active ? 0 : state.pointer.x * 0.14)
    const targetX = d.rotX + (calmMode || d.active ? 0 : -state.pointer.y * 0.08)
    const lerpA = 1 - Math.exp(-8 * dt)
    rigRef.current.rotation.y = THREE.MathUtils.lerp(rigRef.current.rotation.y, targetY, lerpA)
    rigRef.current.rotation.x = THREE.MathUtils.lerp(rigRef.current.rotation.x, targetX, lerpA)
  })

  return (
    <group ref={rigRef} onPointerDown={startDrag}>
      {/* Invisible drag backdrop so empty canvas around plots orbits smoothly */}
      <mesh>
        <sphereGeometry args={[6.2, 12, 12]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} side={THREE.BackSide} />
      </mesh>

      {edaMode === 'univariate' && (
        <UnivariatePlot
          active={active}
          calmMode={calmMode}
          cleaned={edaCleaned}
          onToggleClean={setEdaCleaned ? () => setEdaCleaned((v) => !v) : undefined}
        />
      )}

      {edaMode === 'bivariate' && (
        <BivariatePlot active={active} calmMode={calmMode} showSplit={edaBivariateSplit} />
      )}

      {edaMode === 'multivariate' && (
        <MultivariatePlot
          active={active}
          calmMode={calmMode}
          selectedPair={edaCorrPair}
          onSelectPair={setEdaCorrPair}
        />
      )}
    </group>
  )
}
