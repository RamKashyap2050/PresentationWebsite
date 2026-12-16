import { useEffect, useMemo, useRef, useState } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { Label3D } from '../utils/Label3D.jsx'
import { PIMA_CENTROIDS, PIMA_PATIENTS, PIMA_VIEWS } from '../utils/pimaData.js'
import { createLineGeometry, PALETTE, useDispose } from '../utils/threeHelpers.js'

const COUNT = PIMA_PATIENTS.length
const FLOOR_Y = -2.42

/**
 * Slide 4: Interactive 8D Pima Indians Diabetes explorer.
 * - 768 smooth 3D instanced patient spheres (size encodes metabolic severity)
 * - Morphs smoothly between 3D projections of all 8 clinical features
 * - Class isolation filter (All / Outcome 0 / Outcome 1)
 * - Translucent class density shells + centroid separation vector
 * - Drag-to-orbit with inertia + click any patient sphere to inspect all 8 clinical values
 */
export function DatasetScene({
  active,
  calmMode,
  pimaView = 'metabolic',
  pimaFilter = 'all',
  selectedPatientIdx = 42,
  setSelectedPatientIdx,
}) {
  const rigRef = useRef(null)
  const instancedRef = useRef(null)
  const floorDotsRef = useRef(null)
  const ringRef = useRef(null)
  const crossRef = useRef(null)
  const negBeaconRef = useRef(null)
  const posBeaconRef = useRef(null)
  const sepBarRef = useRef(null)
  const upVecRef = useRef(new THREE.Vector3(0, 1, 0))
  const diffVecRef = useRef(new THREE.Vector3())
  const targetNegRef = useRef(new THREE.Vector3())
  const targetPosRef = useRef(new THREE.Vector3())

  const [hovered, setHovered] = useState(false)
  const [dragging, setDragging] = useState(false)
  const [hasInteracted, setHasInteracted] = useState(false)

  // Current animated positions for smooth 8D projection morphing
  const currPosRef = useRef(null)
  const currScaleRef = useRef(null)
  const dummyRef = useRef(new THREE.Object3D())
  const colorRef = useRef(new THREE.Color())
  const dragRef = useRef({
    active: false,
    moved: false,
    lastX: 0,
    lastY: 0,
    rotY: -0.35,
    rotX: 0.14,
    velY: 0,
    velX: 0,
  })

  // Architectural floor grid + clean axes (no triangulated wireframe cube!)
  const { gridGeo, gridMat, sphereGeo, sphereMat, floorDotGeo, floorDotMat } =
    useMemo(() => {
      const verts = []
      const halfX = 3.0
      const halfZ = 2.7
      for (let i = -3; i <= 3; i++) {
        const x = (i / 3) * halfX
        verts.push([x, FLOOR_Y, -halfZ], [x, FLOOR_Y, halfZ])
        const z = (i / 3) * halfZ
        verts.push([-halfX, FLOOR_Y, z], [halfX, FLOOR_Y, z])
      }
      // Subtle vertical corner guides on the back-left corner only
      verts.push([-halfX, FLOOR_Y, -halfZ], [-halfX, 2.45, -halfZ])

      const gGeo = createLineGeometry(verts)
      const gMat = new THREE.LineBasicMaterial({
        color: PALETTE.indigo,
        transparent: true,
        opacity: 0.24,
      })

      const sphGeo = new THREE.SphereGeometry(1, 14, 12)
      const sphMat = new THREE.MeshStandardMaterial({
        roughness: 0.28,
        metalness: 0.18,
      })

      const fGeo = new THREE.CircleGeometry(0.06, 8)
      fGeo.rotateX(-Math.PI / 2)
      const fMat = new THREE.MeshBasicMaterial({
        transparent: true,
        opacity: 0.22,
        depthWrite: false,
      })

      return {
        gridGeo: gGeo,
        gridMat: gMat,
        sphereGeo: sphGeo,
        sphereMat: sphMat,
        floorDotGeo: fGeo,
        floorDotMat: fMat,
      }
    }, [])

  useDispose(
    useMemo(
      () => [gridGeo, gridMat, sphereGeo, sphereMat, floorDotGeo, floorDotMat],
      [gridGeo, gridMat, sphereGeo, sphereMat, floorDotGeo, floorDotMat],
    ),
  )

  // Manage cursor cleanly
  useEffect(() => {
    if (!active) return
    document.body.style.cursor = dragging ? 'grabbing' : hovered ? 'pointer' : ''
    return () => {
      document.body.style.cursor = ''
    }
  }, [active, hovered, dragging])

  // Global drag listeners for smooth 360° orbit with inertia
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
      d.rotY += dx * 0.01
      d.rotX = THREE.MathUtils.clamp(d.rotX + dy * 0.008, -0.75, 0.85)
      d.velY = dx * 0.014
      d.velX = dy * 0.01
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
    setHasInteracted(true)
  }

  const handlePatientClick = (e) => {
    if (!active) return
    e.stopPropagation()
    if (dragRef.current.moved) return
    if (typeof e.instanceId === 'number' && setSelectedPatientIdx) {
      setSelectedPatientIdx(e.instanceId)
      setHasInteracted(true)
    }
  }

  const viewMeta = PIMA_VIEWS.find((v) => v.id === pimaView) || PIMA_VIEWS[0]
  const centroids = PIMA_CENTROIDS[viewMeta.id]

  useFrame((state, rawDelta) => {
    if (!active) return
    const dt = Math.min(rawDelta, 0.05)
    const d = dragRef.current

    // Lazily initialize animated arrays inside useFrame (pure render safe)
    if (!currPosRef.current) {
      const arr = new Float32Array(COUNT * 3)
      const scl = new Float32Array(COUNT)
      for (let i = 0; i < COUNT; i++) {
        const c = PIMA_PATIENTS[i].coords[viewMeta.id]
        arr[i * 3] = c[0]
        arr[i * 3 + 1] = c[1]
        arr[i * 3 + 2] = c[2]
        scl[i] = PIMA_PATIENTS[i].riskRadius
      }
      currPosRef.current = arr
      currScaleRef.current = scl
    }

    // 1. Orbit inertia + gentle idle turntable + pointer depth
    if (!d.active) {
      d.rotY += d.velY + (calmMode ? 0 : dt * 0.14)
      d.rotX = THREE.MathUtils.clamp(d.rotX + d.velX, -0.75, 0.85)
      const damp = Math.exp(-3.6 * dt)
      d.velY *= damp
      d.velX *= damp
    }

    if (rigRef.current) {
      const targetY = d.rotY + (calmMode || d.active ? 0 : state.pointer.x * 0.16)
      const targetX = d.rotX + (calmMode || d.active ? 0 : -state.pointer.y * 0.1)
      const alpha = 1 - Math.exp(-9 * dt)
      rigRef.current.rotation.y = THREE.MathUtils.lerp(rigRef.current.rotation.y, targetY, alpha)
      rigRef.current.rotation.x = THREE.MathUtils.lerp(rigRef.current.rotation.x, targetX, alpha)
    }

    // 2. Smoothly morph all 768 patient spheres to current 8D projection + apply class filter
    const mesh = instancedRef.current
    const floorMesh = floorDotsRef.current
    if (!mesh || !floorMesh) return

    const posArr = currPosRef.current
    const sclArr = currScaleRef.current
    const dummy = dummyRef.current
    const col = colorRef.current
    const morphAlpha = calmMode ? 1 : 1 - Math.exp(-7.5 * dt)

    const cNeg = PALETTE.teal
    const cPos = PALETTE.amber
    const cDim = '#1c2a4a'
    const cSel = '#ffffff'

    let selX = 0
    let selY = 0
    let selZ = 0

    for (let i = 0; i < COUNT; i++) {
      const p = PIMA_PATIENTS[i]
      const target = p.coords[viewMeta.id]
      const i3 = i * 3

      posArr[i3] = THREE.MathUtils.lerp(posArr[i3], target[0], morphAlpha)
      posArr[i3 + 1] = THREE.MathUtils.lerp(posArr[i3 + 1], target[1], morphAlpha)
      posArr[i3 + 2] = THREE.MathUtils.lerp(posArr[i3 + 2], target[2], morphAlpha)

      const isSelected = i === selectedPatientIdx
      const visibleByFilter =
        pimaFilter === 'all' ||
        (pimaFilter === 'pos' && p.outcome === 1) ||
        (pimaFilter === 'neg' && p.outcome === 0)

      const targetRadius = isSelected
        ? p.riskRadius * 2.15
        : visibleByFilter
          ? p.riskRadius
          : p.riskRadius * 0.34

      sclArr[i] = THREE.MathUtils.lerp(sclArr[i], targetRadius, morphAlpha)

      dummy.position.set(posArr[i3], posArr[i3 + 1], posArr[i3 + 2])
      dummy.scale.setScalar(sclArr[i])
      dummy.updateMatrix()
      mesh.setMatrixAt(i, dummy.matrix)

      if (isSelected) {
        col.set(cSel)
        selX = posArr[i3]
        selY = posArr[i3 + 1]
        selZ = posArr[i3 + 2]
      } else if (!visibleByFilter) {
        col.set(cDim)
      } else {
        col.set(p.outcome === 1 ? cPos : cNeg)
      }
      mesh.setColorAt(i, col)

      // Subtle floor projection shadow for true 3D depth perception
      dummy.position.set(posArr[i3], FLOOR_Y + 0.015, posArr[i3 + 2])
      dummy.scale.setScalar(visibleByFilter ? 0.95 : 0.3)
      dummy.updateMatrix()
      floorMesh.setMatrixAt(i, dummy.matrix)
      floorMesh.setColorAt(i, col)
    }

    mesh.instanceMatrix.needsUpdate = true
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
    floorMesh.instanceMatrix.needsUpdate = true
    if (floorMesh.instanceColor) floorMesh.instanceColor.needsUpdate = true

    // 3. Position selection halo & vertical drop line on selected patient
    if (ringRef.current) {
      ringRef.current.position.set(selX, selY, selZ)
      if (!calmMode) {
        ringRef.current.rotation.z += dt * 1.8
        ringRef.current.rotation.x += dt * 1.1
      }
    }
    if (crossRef.current) {
      const h = Math.max(0.05, selY - FLOOR_Y)
      crossRef.current.position.set(selX, FLOOR_Y + h / 2, selZ)
      crossRef.current.scale.set(1, h, 1)
    }

    // 4. Smoothly move class centroids & update glowing separation vector cylinder
    if (negBeaconRef.current && posBeaconRef.current) {
      targetNegRef.current.set(centroids.neg[0], centroids.neg[1], centroids.neg[2])
      targetPosRef.current.set(centroids.pos[0], centroids.pos[1], centroids.pos[2])
      negBeaconRef.current.position.lerp(targetNegRef.current, morphAlpha)
      posBeaconRef.current.position.lerp(targetPosRef.current, morphAlpha)

      if (sepBarRef.current) {
        const diff = diffVecRef.current.subVectors(
          posBeaconRef.current.position,
          negBeaconRef.current.position,
        )
        const len = Math.max(0.01, diff.length())
        sepBarRef.current.position
          .copy(negBeaconRef.current.position)
          .addScaledVector(diff, 0.5)
        sepBarRef.current.scale.set(1, len, 1)
        sepBarRef.current.quaternion.setFromUnitVectors(
          upVecRef.current,
          diff.normalize(),
        )
      }
    }
  })

  const selPatient = PIMA_PATIENTS[selectedPatientIdx] || PIMA_PATIENTS[0]

  return (
    <group>
      <group
        ref={rigRef}
        rotation={[0.14, -0.35, 0]}
        onPointerDown={startDrag}
      >
        {/* Invisible drag backdrop sphere so dragging empty space around points also orbits */}
        <mesh>
          <sphereGeometry args={[3.9, 14, 14]} />
          <meshBasicMaterial transparent opacity={0} depthWrite={false} side={THREE.BackSide} />
        </mesh>

        {/* Clean architectural floor grid */}
        <lineSegments geometry={gridGeo} material={gridMat} />

        {/* Three glowing coordinate axis rails */}
        {/* X-axis (left to right along front-bottom edge) */}
        <mesh position={[0, FLOOR_Y, 2.7]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.025, 0.025, 6.2, 8]} />
          <meshStandardMaterial color={PALETTE.tealSoft} emissive={PALETTE.teal} emissiveIntensity={0.8} />
        </mesh>
        <mesh position={[3.18, FLOOR_Y, 2.7]} rotation={[0, 0, -Math.PI / 2]}>
          <coneGeometry args={[0.09, 0.24, 12]} />
          <meshStandardMaterial color={PALETTE.tealSoft} emissive={PALETTE.teal} emissiveIntensity={0.9} />
        </mesh>

        {/* Y-axis (vertical along back-left edge) */}
        <mesh position={[-3.0, 0.02, -2.7]}>
          <cylinderGeometry args={[0.025, 0.025, 4.9, 8]} />
          <meshStandardMaterial color={PALETTE.indigo} emissive={PALETTE.indigo} emissiveIntensity={0.8} />
        </mesh>
        <mesh position={[-3.0, 2.55, -2.7]}>
          <coneGeometry args={[0.09, 0.24, 12]} />
          <meshStandardMaterial color={PALETTE.indigo} emissive={PALETTE.indigo} emissiveIntensity={0.9} />
        </mesh>

        {/* Z-axis (back to front along left-bottom edge) */}
        <mesh position={[-3.0, FLOOR_Y, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.025, 0.025, 5.5, 8]} />
          <meshStandardMaterial color={PALETTE.amberSoft} emissive={PALETTE.amber} emissiveIntensity={0.8} />
        </mesh>
        <mesh position={[-3.0, FLOOR_Y, 2.82]} rotation={[Math.PI / 2, 0, 0]}>
          <coneGeometry args={[0.09, 0.24, 12]} />
          <meshStandardMaterial color={PALETTE.amberSoft} emissive={PALETTE.amber} emissiveIntensity={0.9} />
        </mesh>

        {/* 768 shaded 3D patient spheres (clickable!) */}
        <instancedMesh
          ref={instancedRef}
          args={[sphereGeo, sphereMat, COUNT]}
          onPointerOver={(e) => {
            e.stopPropagation()
            setHovered(true)
          }}
          onPointerOut={() => setHovered(false)}
          onClick={handlePatientClick}
        />

        {/* Floor projection shadow dots for depth perception */}
        <instancedMesh ref={floorDotsRef} args={[floorDotGeo, floorDotMat, COUNT]} />

        {/* Translucent density halos + centroid beacons */}
        <group ref={negBeaconRef} position={centroids.neg}>
          <mesh>
            <sphereGeometry args={[1.45, 22, 18]} />
            <meshStandardMaterial
              color={PALETTE.teal}
              emissive={PALETTE.teal}
              emissiveIntensity={0.22}
              transparent
              opacity={pimaFilter === 'pos' ? 0.02 : 0.09}
              depthWrite={false}
            />
          </mesh>
          <mesh>
            <octahedronGeometry args={[0.19, 0]} />
            <meshStandardMaterial color="#d8fff8" emissive={PALETTE.teal} emissiveIntensity={1.2} />
          </mesh>
        </group>

        <group ref={posBeaconRef} position={centroids.pos}>
          <mesh>
            <sphereGeometry args={[1.38, 22, 18]} />
            <meshStandardMaterial
              color={PALETTE.amber}
              emissive={PALETTE.amber}
              emissiveIntensity={0.25}
              transparent
              opacity={pimaFilter === 'neg' ? 0.02 : 0.11}
              depthWrite={false}
            />
          </mesh>
          <mesh>
            <octahedronGeometry args={[0.19, 0]} />
            <meshStandardMaterial color="#fff3d1" emissive={PALETTE.amber} emissiveIntensity={1.25} />
          </mesh>
        </group>

        {/* Luminous connector linking Negative vs Positive class centroids */}
        <mesh ref={sepBarRef}>
          <cylinderGeometry args={[0.022, 0.022, 1, 8]} />
          <meshStandardMaterial color="#ffffff" emissive="#a9b4ff" emissiveIntensity={1.1} transparent opacity={0.78} />
        </mesh>

        {/* Selected patient glowing crosshair & floor drop line */}
        <mesh ref={ringRef}>
          <torusGeometry args={[0.3, 0.032, 10, 32]} />
          <meshStandardMaterial color="#ffffff" emissive={selPatient.outcome ? PALETTE.amberSoft : PALETTE.tealSoft} emissiveIntensity={1.6} />
        </mesh>
        <mesh ref={crossRef}>
          <cylinderGeometry args={[0.018, 0.018, 1, 6]} />
          <meshBasicMaterial color="#ffffff" transparent opacity={0.45} />
        </mesh>

        {/* Dynamic axis labels matching the active 3D projection */}
        <Label3D
          text={`${viewMeta.axisLabels[0]} →`}
          position={[2.45, FLOOR_Y - 0.52, 2.85]}
          color={PALETTE.tealSoft}
          border={PALETTE.teal}
          scale={0.62}
        />
        <Label3D
          text={`${viewMeta.axisLabels[1]} ↑`}
          position={[-3.0, 3.02, -2.7]}
          color="#c2cbff"
          border={PALETTE.indigo}
          scale={0.62}
        />
        <Label3D
          text={`↙ ${viewMeta.axisLabels[2]}`}
          position={[-3.05, FLOOR_Y - 0.52, 2.95]}
          color={PALETTE.amberSoft}
          border={PALETTE.amber}
          scale={0.62}
        />
      </group>

      {/* Top floating legend / hint */}
      <Label3D
        text={
          hasInteracted
            ? `Patient #${selPatient.id} · Outcome = ${selPatient.outcome}`
            : 'Drag to orbit 8D cloud · Click any dot to inspect patient'
        }
        subtext={
          hasInteracted
            ? `Glu ${selPatient.glucose} · BMI ${selPatient.bmi} · Age ${selPatient.age} · Ins ${selPatient.insulin}`
            : 'Teal = No Diabetes (500) · Amber = Diabetes (268)'
        }
        position={[0, 3.45, 0]}
        color={hasInteracted && selPatient.outcome ? PALETTE.amberSoft : PALETTE.tealSoft}
        border={hasInteracted && selPatient.outcome ? PALETTE.amber : PALETTE.teal}
        scale={0.76}
      />
    </group>
  )
}
