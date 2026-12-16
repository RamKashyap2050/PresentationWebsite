import { useEffect, useMemo, useRef, useState } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { Label3D } from '../utils/Label3D.jsx'
import {
  evaluateSplit,
  PARENT_STATS,
  TREE_FEATURES,
  TREE_PATIENTS,
} from '../utils/treeData.js'
import { PALETTE, useDispose } from '../utils/threeHelpers.js'

const PARENT_POS = [0, 2.05, 0]
const LEFT_POS = [-2.75, -1.3, 0]
const RIGHT_POS = [2.75, -1.3, 0]

/** Compute tidy 3D grid slots inside a chamber centered at (cx, cy, cz). */
function slotInChamber(localIdx, cx, cy, cz) {
  const cols = 5
  const layers = 4
  const col = localIdx % cols
  const row = Math.floor(localIdx / cols) % layers
  const depth = Math.floor(localIdx / (cols * layers))
  return [
    cx + (col - 2) * 0.34,
    cy - 0.42 + row * 0.3,
    cz + (depth - 0.5) * 0.34,
  ]
}

/**
 * Slide 9: Interactive 3D Decision Tree Gini Split & Purity Simulator.
 * - Top Parent Chamber displays the mixed 40 Pima patients (24 Teal, 16 Amber -> G = 0.480)
 * - Two weighted-thickness branch pipes route patients into Left (<= threshold) & Right (> threshold) chambers
 * - Changing feature or threshold physically flies all 40 patient spheres between Left & Right chambers!
 * - Purity gauge bars under each chamber show exact Parent Gini -> Weighted Child Gini -> Gini Gain ΔG
 */
export function DecisionTreeScene({
  active,
  calmMode,
  treeFeature = 'glucose',
  treeThreshold = 127,
}) {
  const rigRef = useRef(null)
  const childSpheresRef = useRef(null)
  const leftPipeRef = useRef(null)
  const rightPipeRef = useRef(null)
  const pulseLeftRef = useRef(null)
  const pulseRightRef = useRef(null)
  const leftPurityRef = useRef(null)
  const rightPurityRef = useRef(null)
  const gainBarRef = useRef(null)

  const [dragging, setDragging] = useState(false)

  const currPosRef = useRef(null)
  const dummyRef = useRef(new THREE.Object3D())
  const colorRef = useRef(new THREE.Color())
  const tRef = useRef(0)
  const dragRef = useRef({
    active: false,
    lastX: 0,
    lastY: 0,
    rotY: 0,
    rotX: 0.08,
    velY: 0,
    velX: 0,
  })

  const featureMeta = TREE_FEATURES[treeFeature] || TREE_FEATURES.glucose
  const split = useMemo(
    () => evaluateSplit(featureMeta.id, treeThreshold),
    [featureMeta.id, treeThreshold],
  )

  // Shared sphere geometry & static parent preview spheres + curved branch tube geometries
  const { sphereGeo, sphereMat, leftCurve, rightCurve, leftTubeGeo, rightTubeGeo } = useMemo(() => {
    const sGeo = new THREE.SphereGeometry(0.125, 14, 12)
    const sMat = new THREE.MeshStandardMaterial({ roughness: 0.25, metalness: 0.15 })

    const lCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 1.35, 0),
      new THREE.Vector3(-1.5, 0.55, 0),
      new THREE.Vector3(LEFT_POS[0], -0.45, 0),
    ])
    const rCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 1.35, 0),
      new THREE.Vector3(1.5, 0.55, 0),
      new THREE.Vector3(RIGHT_POS[0], -0.45, 0),
    ])

    return {
      sphereGeo: sGeo,
      sphereMat: sMat,
      leftCurve: lCurve,
      rightCurve: rCurve,
      leftTubeGeo: new THREE.TubeGeometry(lCurve, 28, 0.09, 10, false),
      rightTubeGeo: new THREE.TubeGeometry(rCurve, 28, 0.09, 10, false),
    }
  }, [])

  useDispose(
    useMemo(
      () => [sphereGeo, sphereMat, leftTubeGeo, rightTubeGeo],
      [sphereGeo, sphereMat, leftTubeGeo, rightTubeGeo],
    ),
  )

  // Precompute target slots in Left vs Right chambers (grouping Teal together & Amber together inside each child so purity is instantly visible!)
  const targetSlots = useMemo(() => {
    const leftList = []
    const rightList = []
    TREE_PATIENTS.forEach((p, idx) => {
      if (p[featureMeta.id] <= treeThreshold) leftList.push({ idx, outcome: p.outcome })
      else rightList.push({ idx, outcome: p.outcome })
    })
    // Sort inside each chamber by outcome so Teal and Amber form unmistakable purity bands!
    leftList.sort((a, b) => a.outcome - b.outcome)
    rightList.sort((a, b) => b.outcome - a.outcome)

    const out = new Array(TREE_PATIENTS.length)
    leftList.forEach((item, localIdx) => {
      out[item.idx] = slotInChamber(localIdx, LEFT_POS[0], LEFT_POS[1], LEFT_POS[2])
    })
    rightList.forEach((item, localIdx) => {
      out[item.idx] = slotInChamber(localIdx, RIGHT_POS[0], RIGHT_POS[1], RIGHT_POS[2])
    })
    return out
  }, [featureMeta.id, treeThreshold])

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
      d.rotY = THREE.MathUtils.clamp(d.rotY + dx * 0.009, -0.95, 0.95)
      d.rotX = THREE.MathUtils.clamp(d.rotX + dy * 0.008, -0.4, 0.55)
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
    if (!active) return
    const dt = Math.min(rawDelta, 0.05)
    const d = dragRef.current
    const alpha = calmMode ? 1 : 1 - Math.exp(-8.5 * dt)

    if (!calmMode) tRef.current += dt

    if (!d.active) {
      d.rotY = THREE.MathUtils.clamp(d.rotY + d.velY, -0.95, 0.95)
      d.rotX = THREE.MathUtils.clamp(d.rotX + d.velX, -0.4, 0.55)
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

    // Lazily init animated positions
    if (!currPosRef.current) {
      const arr = new Float32Array(TREE_PATIENTS.length * 3)
      for (let i = 0; i < TREE_PATIENTS.length; i++) {
        arr[i * 3] = targetSlots[i][0]
        arr[i * 3 + 1] = targetSlots[i][1]
        arr[i * 3 + 2] = targetSlots[i][2]
      }
      currPosRef.current = arr
    }

    // Smoothly fly all 40 patient spheres to their Left or Right child chamber!
    const mesh = childSpheresRef.current
    if (mesh) {
      const posArr = currPosRef.current
      const dummy = dummyRef.current
      const col = colorRef.current

      for (let i = 0; i < TREE_PATIENTS.length; i++) {
        const tgt = targetSlots[i]
        const i3 = i * 3
        posArr[i3] = THREE.MathUtils.lerp(posArr[i3], tgt[0], alpha)
        posArr[i3 + 1] = THREE.MathUtils.lerp(posArr[i3 + 1], tgt[1], alpha)
        posArr[i3 + 2] = THREE.MathUtils.lerp(posArr[i3 + 2], tgt[2], alpha)

        // Subtle arc lift while flying horizontally between Left and Right chambers!
        const horizDist = Math.abs(tgt[0] - posArr[i3])
        const arcY = Math.min(1.1, horizDist * 0.25)

        dummy.position.set(posArr[i3], posArr[i3 + 1] + arcY, posArr[i3 + 2])
        dummy.scale.setScalar(1)
        dummy.updateMatrix()
        mesh.setMatrixAt(i, dummy.matrix)

        col.set(TREE_PATIENTS[i].outcome === 1 ? PALETTE.amber : PALETTE.teal)
        mesh.setColorAt(i, col)
      }
      mesh.instanceMatrix.needsUpdate = true
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
    }

    // Scale branch pipes visually by child sample weight (n_L/N and n_R/N)
    if (leftPipeRef.current) {
      const sL = 0.45 + split.left.weight * 1.4
      leftPipeRef.current.scale.setScalar(1)
      leftPipeRef.current.material.opacity = 0.25 + split.left.weight * 0.65
      void sL
    }
    if (rightPipeRef.current) {
      rightPipeRef.current.material.opacity = 0.25 + split.right.weight * 0.65
    }

    // Travelling flow beads along Left & Right branches
    const uL = calmMode ? 0.55 : (tRef.current * 0.55) % 1
    const uR = calmMode ? 0.55 : (tRef.current * 0.55 + 0.5) % 1
    if (pulseLeftRef.current) {
      const pt = leftCurve.getPoint(uL)
      pulseLeftRef.current.position.copy(pt)
      pulseLeftRef.current.visible = split.left.n > 0
    }
    if (pulseRightRef.current) {
      const pt = rightCurve.getPoint(uR)
      pulseRightRef.current.position.copy(pt)
      pulseRightRef.current.visible = split.right.n > 0
    }

    // Animate purity gauge bars (1 - 2*Gini -> 1.0 when pure, 0.0 when 50/50)
    if (leftPurityRef.current) {
      const pL = Math.max(0.08, 1 - split.left.gini * 2)
      leftPurityRef.current.scale.x = THREE.MathUtils.lerp(leftPurityRef.current.scale.x, pL, alpha)
    }
    if (rightPurityRef.current) {
      const pR = Math.max(0.08, 1 - split.right.gini * 2)
      rightPurityRef.current.scale.x = THREE.MathUtils.lerp(rightPurityRef.current.scale.x, pR, alpha)
    }
    if (gainBarRef.current) {
      const gFrac = Math.max(0.08, Math.min(1, split.gain / 0.3))
      gainBarRef.current.scale.y = THREE.MathUtils.lerp(gainBarRef.current.scale.y, gFrac * 2.1, alpha)
      gainBarRef.current.position.y = -1.75 + gainBarRef.current.scale.y / 2
    }
  })

  const quality =
    split.gain >= 0.2
      ? { label: 'Strong Split ★', col: PALETTE.tealSoft }
      : split.gain >= 0.1
        ? { label: 'Moderate Split', col: PALETTE.amberSoft }
        : { label: 'Weak Split', col: PALETTE.rose }

  return (
    <group>
      <group ref={rigRef} rotation={[0.08, 0, 0]} onPointerDown={startDrag}>
        {/* Invisible drag backdrop */}
        <mesh>
          <sphereGeometry args={[6.2, 12, 12]} />
          <meshBasicMaterial transparent opacity={0} depthWrite={false} side={THREE.BackSide} />
        </mesh>

        {/* ================================================================
            TOP: PARENT CHAMBER (Mixed 24 Teal + 16 Amber -> G_parent = 0.480)
            ================================================================ */}
        <group position={PARENT_POS}>
          <mesh>
            <boxGeometry args={[2.5, 1.32, 1.05]} />
            <meshStandardMaterial
              color={PALETTE.navyLight}
              emissive={PALETTE.indigo}
              emissiveIntensity={0.22}
              transparent
              opacity={0.34}
            />
          </mesh>
          {/* Compact parent mini-dots showing the original mixed 24/16 population */}
          {TREE_PATIENTS.map((p, i) => {
            const col = i % 10
            const row = Math.floor(i / 10)
            return (
              <mesh key={p.id} position={[-0.95 + col * 0.21, -0.34 + row * 0.23, 0]}>
                <sphereGeometry args={[0.068, 8, 8]} />
                <meshStandardMaterial
                  color={p.outcome === 1 ? PALETTE.amber : PALETTE.teal}
                  emissive={p.outcome === 1 ? PALETTE.amber : PALETTE.teal}
                  emissiveIntensity={0.45}
                />
              </mesh>
            )
          })}

          <Label3D
            text={`Parent Node · ${featureMeta.label} ≤ ${treeThreshold}?`}
            subtext={`24 Neg · 16 Pos → G_parent = ${PARENT_STATS.gini.toFixed(3)}`}
            position={[0, 1.28, 0]}
            color="#d8e2ff"
            border={PALETTE.indigo}
            scale={0.72}
          />
        </group>

        {/* Branch Tubes connecting Parent -> Left & Right */}
        <mesh ref={leftPipeRef} geometry={leftTubeGeo}>
          <meshStandardMaterial color={PALETTE.teal} emissive={PALETTE.teal} emissiveIntensity={0.7} transparent opacity={0.65} />
        </mesh>
        <mesh ref={rightPipeRef} geometry={rightTubeGeo}>
          <meshStandardMaterial color={PALETTE.amber} emissive={PALETTE.amber} emissiveIntensity={0.7} transparent opacity={0.65} />
        </mesh>

        {/* Flow pulses along pipes */}
        <mesh ref={pulseLeftRef}>
          <sphereGeometry args={[0.17, 14, 14]} />
          <meshStandardMaterial color="#ffffff" emissive={PALETTE.tealSoft} emissiveIntensity={1.6} />
        </mesh>
        <mesh ref={pulseRightRef}>
          <sphereGeometry args={[0.17, 14, 14]} />
          <meshStandardMaterial color="#ffffff" emissive={PALETTE.amberSoft} emissiveIntensity={1.6} />
        </mesh>

        {/* Branch condition & weight badges */}
        <Label3D
          text={`Yes (≤ ${treeThreshold})`}
          subtext={`w_L = ${(split.left.weight * 100).toFixed(0)}% (${split.left.n}/40)`}
          position={[-2.4, 0.72, 0.35]}
          color={PALETTE.tealSoft}
          border={PALETTE.teal}
          scale={0.56}
        />
        <Label3D
          text={`No (> ${treeThreshold})`}
          subtext={`w_R = ${(split.right.weight * 100).toFixed(0)}% (${split.right.n}/40)`}
          position={[2.4, 0.72, 0.35]}
          color={PALETTE.amberSoft}
          border={PALETTE.amber}
          scale={0.56}
        />

        {/* ================================================================
            BOTTOM LEFT & RIGHT CHILD CHAMBERS (Sorted 40 patient spheres!)
            ================================================================ */}
        {/* Left chamber glass shell */}
        <group position={LEFT_POS}>
          <mesh>
            <boxGeometry args={[2.1, 1.55, 1.15]} />
            <meshStandardMaterial
              color={PALETTE.navyLight}
              emissive={PALETTE.teal}
              emissiveIntensity={0.18 + (1 - split.left.gini * 2) * 0.32}
              transparent
              opacity={0.28}
            />
          </mesh>
          {/* Purity bar under Left chamber */}
          <mesh position={[0, -0.96, 0.3]}>
            <boxGeometry args={[1.9, 0.14, 0.14]} />
            <meshBasicMaterial color={PALETTE.navyLight} />
          </mesh>
          <mesh ref={leftPurityRef} position={[0, -0.96, 0.36]}>
            <boxGeometry args={[1.9, 0.14, 0.16]} />
            <meshStandardMaterial color={PALETTE.tealSoft} emissive={PALETTE.teal} emissiveIntensity={0.95} />
          </mesh>
          <Label3D
            text={`G_L = ${split.left.gini.toFixed(3)}`}
            subtext={`${split.left.neg} Teal · ${split.left.pos} Amber`}
            position={[0, -1.68, 0.3]}
            color={PALETTE.tealSoft}
            border={PALETTE.teal}
            scale={0.64}
          />
        </group>

        {/* Right chamber glass shell */}
        <group position={RIGHT_POS}>
          <mesh>
            <boxGeometry args={[2.1, 1.55, 1.15]} />
            <meshStandardMaterial
              color={PALETTE.navyLight}
              emissive={PALETTE.amber}
              emissiveIntensity={0.18 + (1 - split.right.gini * 2) * 0.32}
              transparent
              opacity={0.28}
            />
          </mesh>
          {/* Purity bar under Right chamber */}
          <mesh position={[0, -0.96, 0.3]}>
            <boxGeometry args={[1.9, 0.14, 0.14]} />
            <meshBasicMaterial color={PALETTE.navyLight} />
          </mesh>
          <mesh ref={rightPurityRef} position={[0, -0.96, 0.36]}>
            <boxGeometry args={[1.9, 0.14, 0.16]} />
            <meshStandardMaterial color={PALETTE.amberSoft} emissive={PALETTE.amber} emissiveIntensity={0.95} />
          </mesh>
          <Label3D
            text={`G_R = ${split.right.gini.toFixed(3)}`}
            subtext={`${split.right.neg} Teal · ${split.right.pos} Amber`}
            position={[0, -1.68, 0.3]}
            color={PALETTE.amberSoft}
            border={PALETTE.amber}
            scale={0.64}
          />
        </group>

        {/* Center Gini Gain (Split Quality) Pillar between the two children */}
        <group position={[0, 0, 0]}>
          <mesh position={[0, -1.8, 0]}>
            <boxGeometry args={[0.92, 0.12, 0.92]} />
            <meshStandardMaterial color={PALETTE.navyLight} />
          </mesh>
          <mesh ref={gainBarRef} position={[0, -1.2, 0]}>
            <cylinderGeometry args={[0.32, 0.36, 1, 20]} />
            <meshStandardMaterial color={quality.col} emissive={quality.col} emissiveIntensity={0.8} />
          </mesh>
          <Label3D
            text={`ΔG = +${split.gain.toFixed(3)}`}
            subtext={quality.label}
            position={[0, -2.55, 0.4]}
            color={quality.col}
            border={quality.col}
            scale={0.68}
          />
        </group>

        {/* The 40 actual Pima patient spheres smoothly flying between Left & Right chambers! */}
        <instancedMesh ref={childSpheresRef} args={[sphereGeo, sphereMat, TREE_PATIENTS.length]} />
      </group>
    </group>
  )
}
