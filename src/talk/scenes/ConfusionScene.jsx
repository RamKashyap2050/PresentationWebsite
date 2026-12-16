import { useEffect, useRef, useState } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { Label3D } from '../utils/Label3D.jsx'
import { CONFUSION_LENSES } from '../utils/confusionData.js'
import { PALETTE } from '../utils/threeHelpers.js'

const FLOOR_Y = -2.0

const CELLS = [
  { id: 'tn', x: -1.65, z: -1.45, val: 80, h: 3.6, title: 'TN · 80', sub: 'Correct Neg', color: PALETTE.teal },
  { id: 'fp', x: 1.65, z: -1.45, val: 19, h: 1.15, title: 'FP · 19', sub: 'False Alarm', color: PALETTE.indigo },
  { id: 'fn', x: -1.65, z: 1.45, val: 19, h: 1.15, title: 'FN · 19', sub: 'Missed Case!', color: PALETTE.rose, warn: true },
  { id: 'tp', x: 1.65, z: 1.45, val: 36, h: 2.05, title: 'TP · 36', sub: 'Caught Pos', color: PALETTE.amber },
]

/**
 * Slide 10: Interactive 3D 2×2 Confusion Matrix with Actual/Predicted axis labels,
 * live Metric Lens highlighting (Accuracy / Precision / Recall / F1),
 * clickable cell inspection, and smooth drag-to-orbit.
 */
export function ConfusionScene({
  active,
  calmMode,
  confusionLens = 'recall',
  selectedCell = null,
  setSelectedCell,
}) {
  const rigRef = useRef(null)
  const towerRefs = useRef({})
  const capRefs = useRef({})
  const haloRefs = useRef({})
  const tRef = useRef(0)

  const [dragging, setDragging] = useState(false)
  const [hoveredCell, setHoveredCell] = useState('')

  const dragRef = useRef({
    active: false,
    moved: false,
    lastX: 0,
    lastY: 0,
    rotY: -0.34,
    rotX: 0.24,
    velY: 0,
    velX: 0,
  })

  const lens = CONFUSION_LENSES[confusionLens] || CONFUSION_LENSES.all

  useEffect(() => {
    if (!active) return
    document.body.style.cursor = dragging ? 'grabbing' : hoveredCell ? 'pointer' : ''
    return () => {
      document.body.style.cursor = ''
    }
  }, [active, dragging, hoveredCell])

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
      d.rotY = THREE.MathUtils.clamp(d.rotY + dx * 0.009, -1.25, 1.25)
      d.rotX = THREE.MathUtils.clamp(d.rotX + dy * 0.008, -0.1, 0.85)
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
    const alpha = calmMode ? 1 : 1 - Math.exp(-9 * dt)
    if (!calmMode) tRef.current += dt

    if (!d.active) {
      d.rotY = THREE.MathUtils.clamp(d.rotY + d.velY, -1.25, 1.25)
      d.rotX = THREE.MathUtils.clamp(d.rotX + d.velX, -0.1, 0.85)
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

    // Smoothly elevate & brighten active metric lens cells and dim inactive ones
    for (const c of CELLS) {
      const inLens = selectedCell ? selectedCell === c.id : lens.activeCells.includes(c.id)
      const isNumerator = selectedCell ? selectedCell === c.id : lens.numeratorCells.includes(c.id)

      const tower = towerRefs.current[c.id]
      const cap = capRefs.current[c.id]
      const halo = haloRefs.current[c.id]

      const targetH = inLens ? c.h * (isNumerator ? 1.12 : 1.0) : c.h * 0.72
      if (tower) {
        const nextH = THREE.MathUtils.lerp(tower.scale.y, targetH, alpha)
        tower.scale.y = nextH
        tower.position.y = FLOOR_Y + nextH / 2
        tower.material.opacity = THREE.MathUtils.lerp(tower.material.opacity, inLens ? 0.96 : 0.24, alpha)
        const pulse = c.warn && inLens && !calmMode ? Math.sin(tRef.current * 4.5) * 0.3 : 0
        tower.material.emissiveIntensity = (inLens ? (isNumerator ? 0.65 : 0.45) : 0.08) + pulse
      }
      if (cap) {
        const currH = tower ? tower.scale.y : targetH
        cap.position.y = FLOOR_Y + currH + 0.05
        cap.material.opacity = inLens ? 0.95 : 0.2
      }
      if (halo) {
        halo.visible = inLens && (confusionLens !== 'all' || Boolean(selectedCell))
      }
    }
  })

  return (
    <group>
      <group ref={rigRef} rotation={[0.24, -0.34, 0]} onPointerDown={startDrag}>
        {/* Drag backdrop */}
        <mesh>
          <sphereGeometry args={[6.4, 12, 12]} />
          <meshBasicMaterial transparent opacity={0} depthWrite={false} side={THREE.BackSide} />
        </mesh>

        {/* 2×2 Matrix Board Platform */}
        <mesh position={[0, FLOOR_Y - 0.12, 0]}>
          <boxGeometry args={[7.2, 0.22, 6.2]} />
          <meshStandardMaterial color={PALETTE.navyLight} roughness={0.55} />
        </mesh>
        {/* Cross divider lines on board separating the 2×2 quadrants cleanly */}
        <mesh position={[0, FLOOR_Y, 0]}>
          <boxGeometry args={[0.08, 0.04, 6.0]} />
          <meshStandardMaterial color={PALETTE.indigo} emissive={PALETTE.indigo} emissiveIntensity={0.75} />
        </mesh>
        <mesh position={[0, FLOOR_Y, 0]}>
          <boxGeometry args={[7.0, 0.04, 0.08]} />
          <meshStandardMaterial color={PALETTE.indigo} emissive={PALETTE.indigo} emissiveIntensity={0.75} />
        </mesh>

        {/* Visual Metric Bracket Highlights on the Board Floor */}
        {!selectedCell && confusionLens === 'precision' && (
          <mesh position={[1.65, FLOOR_Y + 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[2.9, 5.7]} />
            <meshBasicMaterial color={PALETTE.amber} transparent opacity={0.16} side={THREE.DoubleSide} />
          </mesh>
        )}
        {!selectedCell && confusionLens === 'recall' && (
          <mesh position={[0, FLOOR_Y + 0.02, 1.45]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[6.5, 2.7]} />
            <meshBasicMaterial color={PALETTE.rose} transparent opacity={0.18} side={THREE.DoubleSide} />
          </mesh>
        )}

        {/* Row & Column Axis Labels (Actual vs Predicted!) */}
        <Label3D text="Predicted 0" subtext="Healthy" position={[-1.65, FLOOR_Y + 0.2, -3.65]} color={PALETTE.tealSoft} border={PALETTE.teal} scale={0.58} />
        <Label3D text="Predicted 1" subtext="Diabetes" position={[1.65, FLOOR_Y + 0.2, -3.65]} color={PALETTE.amberSoft} border={PALETTE.amber} scale={0.58} />
        <Label3D text="Actual 0" subtext="Healthy" position={[-4.55, FLOOR_Y + 0.2, -1.45]} color={PALETTE.tealSoft} border={PALETTE.teal} scale={0.58} />
        <Label3D text="Actual 1" subtext="Diabetes" position={[-4.55, FLOOR_Y + 0.2, 1.45]} color={PALETTE.amberSoft} border={PALETTE.amber} scale={0.58} />

        {/* Four Clickable 3D Confusion Matrix Towers */}
        {CELLS.map((c) => (
          <group key={c.id} position={[c.x, 0, c.z]}>
            <mesh
              ref={(el) => {
                towerRefs.current[c.id] = el
              }}
              position={[0, FLOOR_Y + c.h / 2, 0]}
              scale={[1, c.h, 1]}
              onPointerOver={(e) => {
                e.stopPropagation()
                setHoveredCell(c.id)
              }}
              onPointerOut={() => setHoveredCell('')}
              onClick={(e) => {
                e.stopPropagation()
                if (!dragRef.current.moved && setSelectedCell) {
                  setSelectedCell((prev) => (prev === c.id ? null : c.id))
                }
              }}
            >
              <boxGeometry args={[1.95, 1, 1.95]} />
              <meshStandardMaterial
                color={c.color}
                emissive={c.color}
                emissiveIntensity={0.4}
                roughness={0.28}
                transparent
                opacity={0.95}
              />
            </mesh>

            {/* Luminous top plate */}
            <mesh
              ref={(el) => {
                capRefs.current[c.id] = el
              }}
              position={[0, FLOOR_Y + c.h + 0.05, 0]}
            >
              <boxGeometry args={[2.0, 0.08, 2.0]} />
              <meshStandardMaterial color="#ffffff" emissive={c.color} emissiveIntensity={0.95} transparent opacity={0.95} />
            </mesh>

            {/* Base spotlight collar when cell is part of the active metric */}
            <mesh
              ref={(el) => {
                haloRefs.current[c.id] = el
              }}
              position={[0, FLOOR_Y + 0.04, 0]}
              rotation={[-Math.PI / 2, 0, 0]}
            >
              <ringGeometry args={[1.22, 1.38, 32]} />
              <meshBasicMaterial color={c.color} side={THREE.DoubleSide} transparent opacity={0.85} />
            </mesh>

            <Label3D
              text={c.title}
              subtext={c.sub}
              position={[0, FLOOR_Y + c.h + 0.95, 0]}
              border={c.color}
              scale={0.68}
            />
          </group>
        ))}
      </group>

      {/* Top Live Metric Formula Banner */}
      <Label3D
        text={`${lens.label}: ${lens.value}`}
        subtext={lens.formula}
        position={[0, 3.35, 0]}
        color={confusionLens === 'recall' ? '#ff9cb0' : PALETTE.amberSoft}
        border={confusionLens === 'recall' ? PALETTE.rose : PALETTE.amber}
        scale={0.78}
      />
    </group>
  )
}
