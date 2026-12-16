import { useEffect, useMemo, useRef, useState } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { Label3D } from '../utils/Label3D.jsx'
import {
  CNN_FEATURE_3X3,
  CNN_INPUT_5X5,
  LSTM_STEPS,
  RNN_TOKENS,
} from '../utils/archData.js'
import { createLineGeometry, PALETTE, useDispose } from '../utils/threeHelpers.js'

const CNN_IN_X = -3.25
const CNN_FEAT_X = 0.85
const CNN_POOL_X = 3.75
const CNN_CELL_STEP = 0.56

// ============================================================================
// TAB 1: CNN — 5×5 Pixel Grid -> Sliding 3×3 Kernel -> 3×3 Feature Map -> MaxPool
// ============================================================================
function CnnStage({ active, calmMode, step, autoPlay, setStep }) {
  const kernelRef = useRef(null)
  const timerRef = useRef(0)

  const patchIdx = step % 9
  const pRow = Math.floor(patchIdx / 3)
  const pCol = patchIdx % 3

  const inX = CNN_IN_X
  const featX = CNN_FEAT_X
  const poolX = CNN_POOL_X
  const cellStep = CNN_CELL_STEP

  // Projection rays from the 4 corners of the active 3×3 kernel window -> active 3×3 feature cell
  const { rayGeo, rayMat } = useMemo(() => {
    const kCenterY = (1 - pRow) * CNN_CELL_STEP
    const kCenterZ = (pCol - 1) * CNN_CELL_STEP
    const halfW = CNN_CELL_STEP * 1.35

    const outY = (1 - pRow) * 0.72
    const outZ = (pCol - 1) * 0.72

    const verts = [
      [CNN_IN_X + 0.18, kCenterY + halfW, kCenterZ - halfW],
      [CNN_FEAT_X - 0.14, outY, outZ],
      [CNN_IN_X + 0.18, kCenterY + halfW, kCenterZ + halfW],
      [CNN_FEAT_X - 0.14, outY, outZ],
      [CNN_IN_X + 0.18, kCenterY - halfW, kCenterZ - halfW],
      [CNN_FEAT_X - 0.14, outY, outZ],
      [CNN_IN_X + 0.18, kCenterY - halfW, kCenterZ + halfW],
      [CNN_FEAT_X - 0.14, outY, outZ],
    ]
    return {
      rayGeo: createLineGeometry(verts),
      rayMat: new THREE.LineBasicMaterial({ color: PALETTE.amberSoft, transparent: true, opacity: 0.72 }),
    }
  }, [pRow, pCol])

  useDispose(useMemo(() => [rayGeo, rayMat], [rayGeo, rayMat]))

  useFrame((_, rawDelta) => {
    if (!active) return
    const dt = Math.min(rawDelta, 0.05)

    if (autoPlay && !calmMode && setStep) {
      timerRef.current += dt
      if (timerRef.current >= 1.25) {
        timerRef.current = 0
        setStep((s) => (s + 1) % 9)
      }
    }

    if (kernelRef.current) {
      const targetY = (1 - pRow) * cellStep
      const targetZ = (pCol - 1) * cellStep
      const alpha = calmMode ? 1 : 1 - Math.exp(-10 * dt)
      kernelRef.current.position.y = THREE.MathUtils.lerp(kernelRef.current.position.y, targetY, alpha)
      kernelRef.current.position.z = THREE.MathUtils.lerp(kernelRef.current.position.z, targetZ, alpha)
    }
  })

  return (
    <group>
      {/* 1. Input 5×5 Image Pixel Grid */}
      <group position={[inX, 0, 0]}>
        {CNN_INPUT_5X5.map((row, r) =>
          row.map((val, c) => {
            const inWindow = r >= pRow && r <= pRow + 2 && c >= pCol && c <= pCol + 2
            const y = (2 - r) * cellStep
            const z = (c - 2) * cellStep
            return (
              <mesh key={`in-${r}-${c}`} position={[0, y, z]}>
                <boxGeometry args={[0.16, 0.46, 0.46]} />
                <meshStandardMaterial
                  color={val > 0.7 ? PALETTE.tealSoft : PALETTE.navyLight}
                  emissive={inWindow ? PALETTE.amber : val > 0.7 ? PALETTE.teal : PALETTE.indigoDeep}
                  emissiveIntensity={inWindow ? 0.5 + val * 0.5 : val * 0.45}
                />
              </mesh>
            )
          }),
        )}

        {/* Sliding 3×3 Kernel Frame */}
        <mesh ref={kernelRef} position={[0.14, (1 - pRow) * cellStep, (pCol - 1) * cellStep]}>
          <boxGeometry args={[0.1, cellStep * 3.05, cellStep * 3.05]} />
          <meshStandardMaterial
            color={PALETTE.amber}
            emissive={PALETTE.amber}
            emissiveIntensity={0.85}
            wireframe
          />
        </mesh>

        <Label3D text="1. Input Image (5×5)" subtext="Medical scan pixels" position={[0, -2.15, 0]} color={PALETTE.tealSoft} border={PALETTE.teal} scale={0.62} />
      </group>

      {/* Receptive-field projection beams from 3×3 kernel -> 1 feature cell */}
      <lineSegments geometry={rayGeo} material={rayMat} />
      <Label3D text="3×3 Filter" subtext="Dot product + ReLU" position={[-1.25, 1.95, 0]} color={PALETTE.amberSoft} border={PALETTE.amber} scale={0.58} />

      {/* 2. Output 3×3 Feature Map */}
      <group position={[featX, 0, 0]}>
        {CNN_FEATURE_3X3.map((row, r) =>
          row.map((val, c) => {
            const isCurr = r === pRow && c === pCol
            const y = (1 - r) * 0.72
            const z = (c - 1) * 0.72
            return (
              <mesh key={`f-${r}-${c}`} position={[0, y, z]} scale={isCurr ? 1.18 : 1}>
                <boxGeometry args={[0.24, 0.56, 0.56]} />
                <meshStandardMaterial
                  color={isCurr ? PALETTE.amberSoft : PALETTE.teal}
                  emissive={isCurr ? PALETTE.amber : PALETTE.teal}
                  emissiveIntensity={isCurr ? 1.15 : val * 0.6}
                />
              </mesh>
            )
          }),
        )}
        <Label3D text="2. Feature Map (3×3)" subtext="Highlights matching shapes" position={[0, -2.15, 0]} color={PALETTE.tealSoft} border={PALETTE.teal} scale={0.62} />
      </group>

      {/* Connector to MaxPool */}
      <mesh position={[2.3, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.045, 0.045, 1.8, 10]} />
        <meshStandardMaterial color={PALETTE.indigo} emissive={PALETTE.indigo} emissiveIntensity={0.7} />
      </mesh>

      {/* 3. MaxPool -> Classification Head */}
      <group position={[poolX, 0, 0]}>
        <mesh>
          <boxGeometry args={[0.72, 1.25, 1.25]} />
          <meshStandardMaterial color={PALETTE.indigo} emissive={PALETTE.indigo} emissiveIntensity={0.55} />
        </mesh>
        <Label3D text="3. MaxPool → Class" subtext="Peak = 1.00 → Detected!" position={[0, -2.15, 0]} color="#c6ceff" border={PALETTE.indigo} scale={0.62} />
      </group>

      <Label3D
        text={`CNN · Scanning Patch (${pRow + 1}, ${pCol + 1}) → Activation ${CNN_FEATURE_3X3[pRow][pCol].toFixed(2)}`}
        subtext="Same 3×3 filter slides everywhere (translation invariance)"
        position={[0, 2.85, 0]}
        color={PALETTE.tealSoft}
        border={PALETTE.teal}
        scale={0.72}
      />
    </group>
  )
}

// ============================================================================
// TAB 2: Vanilla RNN — Unrolled 5-Step Loop showing Memory Overwrite & Decay
// ============================================================================
function RnnStage({ active, calmMode, step, autoPlay, setStep }) {
  const pulseRef = useRef(null)
  const timerRef = useRef(0)
  const activeStep = step % RNN_TOKENS.length

  const spacing = 1.95
  const startX = -((RNN_TOKENS.length - 1) * spacing) / 2

  useFrame((_, rawDelta) => {
    if (!active) return
    const dt = Math.min(rawDelta, 0.05)

    if (autoPlay && !calmMode && setStep) {
      timerRef.current += dt
      if (timerRef.current >= 1.55) {
        timerRef.current = 0
        setStep((s) => (s + 1) % RNN_TOKENS.length)
      }
    }

    if (pulseRef.current) {
      const targetX = startX + activeStep * spacing
      pulseRef.current.position.x = calmMode
        ? targetX
        : THREE.MathUtils.lerp(pulseRef.current.position.x, targetX, 1 - Math.exp(-9 * dt))
    }
  })

  return (
    <group>
      {/* Recurrent hidden-state chain rail h₁ -> h₂ -> h₃ -> h₄ -> h₅ */}
      <mesh position={[0, 0.35, 0]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.06, 0.06, (RNN_TOKENS.length - 1) * spacing, 12]} />
        <meshStandardMaterial color={PALETTE.indigo} emissive={PALETTE.indigo} emissiveIntensity={0.55} />
      </mesh>

      {RNN_TOKENS.map((tok, i) => {
        const x = startX + i * spacing
        const isCurrent = i === activeStep
        const reached = i <= activeStep
        // Clue strength from t3 ("SEVERE") visibly decays at t4 and t5!
        const clueScale = i < 2 ? 0.25 : i === 2 ? 0.95 : i === 3 ? 0.52 : 0.22
        const nodeColor = i === 2 ? PALETTE.amber : isCurrent ? PALETTE.tealSoft : PALETTE.indigo

        return (
          <group key={tok.word} position={[x, 0, 0]}>
            {/* Input token node x_t at bottom */}
            <mesh position={[0, -1.65, 0]}>
              <boxGeometry args={[0.92, 0.52, 0.52]} />
              <meshStandardMaterial
                color={i === 2 ? PALETTE.amber : PALETTE.teal}
                emissive={i === 2 ? PALETTE.amber : PALETTE.teal}
                emissiveIntensity={isCurrent ? 0.95 : 0.3}
              />
            </mesh>
            {/* Arrow from x_t into recurrent cell h_t */}
            <mesh position={[0, -0.7, 0]}>
              <cylinderGeometry args={[0.04, 0.04, 1.35, 8]} />
              <meshStandardMaterial color={PALETTE.teal} emissive={PALETTE.teal} emissiveIntensity={reached ? 0.65 : 0.15} />
            </mesh>

            {/* Recurrent Cell h_t */}
            <mesh position={[0, 0.35, 0]} scale={isCurrent ? 1.15 : 0.96}>
              <boxGeometry args={[1.08, 1.08, 0.95]} />
              <meshStandardMaterial
                color={nodeColor}
                emissive={nodeColor}
                emissiveIntensity={isCurrent ? 0.85 : reached ? 0.38 : 0.14}
                transparent
                opacity={reached ? 0.92 : 0.4}
              />
            </mesh>

            {/* Glowing "SEVERE" memory orb ABOVE h_t showing visible vanishing decay! */}
            {i >= 2 && reached && (
              <mesh position={[0, 1.55, 0]} scale={clueScale}>
                <sphereGeometry args={[0.45, 16, 16]} />
                <meshStandardMaterial
                  color={i === 4 ? PALETTE.rose : PALETTE.amberSoft}
                  emissive={i === 4 ? PALETTE.rose : PALETTE.amber}
                  emissiveIntensity={1.1}
                />
              </mesh>
            )}

            <Label3D
              text={tok.word}
              subtext={`t${i + 1} · h${i + 1}`}
              position={[0, -2.42, 0]}
              color={i === 2 ? PALETTE.amberSoft : PALETTE.white}
              border={nodeColor}
              scale={0.56}
            />
            {i >= 2 && reached && (
              <Label3D
                text={`${Math.round(tok.mem * 100)}%`}
                position={[0, 2.28, 0]}
                color={i === 4 ? '#ff9cb0' : PALETTE.amberSoft}
                border={i === 4 ? PALETTE.rose : PALETTE.amber}
                scale={0.52}
              />
            )}
          </group>
        )
      })}

      {/* Travelling recurrent hidden-state pulse */}
      <mesh ref={pulseRef} position={[startX, 0.35, 0.68]}>
        <sphereGeometry args={[0.2, 16, 16]} />
        <meshStandardMaterial color="#ffffff" emissive={PALETTE.indigo} emissiveIntensity={1.5} />
      </mesh>

      <Label3D
        text={`Vanilla RNN · Step t${activeStep + 1}: ${RNN_TOKENS[activeStep].word}`}
        subtext="One hidden state hₜ gets overwritten every step → early clues fade!"
        position={[0, 3.15, 0]}
        color="#c6ceff"
        border={PALETTE.indigo}
        scale={0.72}
      />
    </group>
  )
}

// ============================================================================
// TAB 3: LSTM (= Gated RNN!) — Protected Cell State Highway Cₜ + 3 Gates
// ============================================================================
function LstmStage({ active, calmMode, step, autoPlay, setStep }) {
  const highwayPulseRef = useRef(null)
  const loopPulseRef = useRef(null)
  const timerRef = useRef(0)
  const tRef = useRef(0)

  const activeGate = step % LSTM_STEPS.length
  const gateXs = [-2.1, 0, 2.1]
  const gateColors = [PALETTE.rose, PALETTE.teal, PALETTE.indigo]
  const gateLabels = [
    { title: '1. Forget Gate (fₜ)', sub: 'Keep "SEVERE" (0.95)' },
    { title: '2. Input Gate (iₜ)', sub: 'Add new fact (+0.9)' },
    { title: '3. Output Gate (oₜ)', sub: 'Read Cₜ → emit hₜ' },
  ]

  useFrame((_, rawDelta) => {
    if (!active) return
    const dt = Math.min(rawDelta, 0.05)
    if (!calmMode) tRef.current += dt

    if (autoPlay && !calmMode && setStep) {
      timerRef.current += dt
      if (timerRef.current >= 2.1) {
        timerRef.current = 0
        setStep((s) => (s + 1) % LSTM_STEPS.length)
      }
    }

    const u = calmMode ? 0.55 : (tRef.current * 0.42) % 1
    if (highwayPulseRef.current) {
      highwayPulseRef.current.position.x = -4.2 + u * 8.4
    }
    if (loopPulseRef.current) {
      loopPulseRef.current.position.x = -4.2 + ((u + 0.5) % 1) * 8.4
    }
  })

  return (
    <group>
      {/* Translucent LSTM Recurrent Cell Enclosure (proving LSTM IS an RNN cell!) */}
      <mesh position={[0, 0, -0.35]}>
        <boxGeometry args={[7.0, 4.1, 1.4]} />
        <meshStandardMaterial
          color={PALETTE.navyLight}
          emissive={PALETTE.indigoDeep}
          emissiveIntensity={0.22}
          transparent
          opacity={0.34}
        />
      </mesh>

      {/* TOP HIGHWAY: Long-Term Cell State Cₜ (unchanged 95% clue survival!) */}
      <mesh position={[0, 1.45, 0.15]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.16, 0.16, 8.8, 16]} />
        <meshStandardMaterial color={PALETTE.amber} emissive={PALETTE.amber} emissiveIntensity={0.85} />
      </mesh>
      <mesh ref={highwayPulseRef} position={[0, 1.45, 0.42]}>
        <sphereGeometry args={[0.28, 18, 18]} />
        <meshStandardMaterial color="#ffffff" emissive={PALETTE.amberSoft} emissiveIntensity={1.6} />
      </mesh>
      <Label3D text="Cₜ₋₁ (95%)" position={[-4.55, 1.45, 0.2]} color={PALETTE.amberSoft} border={PALETTE.amber} scale={0.56} />
      <Label3D text="Cₜ (95% intact!)" position={[4.75, 1.45, 0.2]} color={PALETTE.amberSoft} border={PALETTE.amber} scale={0.56} />

      {/* BOTTOM LOOP: Same Short-Term Recurrent State hₜ as Vanilla RNN */}
      <mesh position={[0, -1.45, 0.15]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.09, 0.09, 8.8, 12]} />
        <meshStandardMaterial color={PALETTE.indigo} emissive={PALETTE.indigo} emissiveIntensity={0.6} />
      </mesh>
      <mesh ref={loopPulseRef} position={[0, -1.45, 0.34]}>
        <sphereGeometry args={[0.18, 14, 14]} />
        <meshStandardMaterial color="#ffffff" emissive={PALETTE.indigo} emissiveIntensity={1.4} />
      </mesh>
      <Label3D text="hₜ₋₁ (RNN state)" position={[-4.65, -1.45, 0.2]} color="#c6ceff" border={PALETTE.indigo} scale={0.54} />
      <Label3D text="hₜ (Output)" position={[4.55, -1.45, 0.2]} color="#c6ceff" border={PALETTE.indigo} scale={0.54} />

      {/* Three Vertical Gate Valves connecting hₜ₋₁ + xₜ up to the Cell State Highway Cₜ */}
      {gateXs.map((gx, idx) => {
        const isFocus = idx === activeGate
        const col = gateColors[idx]
        return (
          <group key={gateLabels[idx].title} position={[gx, 0, 0.15]}>
            {/* Vertical gate conduit */}
            <mesh position={[0, 0, 0]}>
              <cylinderGeometry args={[0.07, 0.07, 2.8, 10]} />
              <meshStandardMaterial color={col} emissive={col} emissiveIntensity={isFocus ? 1.0 : 0.35} />
            </mesh>
            {/* Gate valve drum */}
            <mesh position={[0, -0.1, 0.08]} scale={isFocus ? 1.24 : 0.94}>
              <cylinderGeometry args={[0.46, 0.46, 0.85, 20]} />
              <meshStandardMaterial color={col} emissive={col} emissiveIntensity={isFocus ? 0.95 : 0.32} />
            </mesh>
            {/* Ring operator at intersection with Cₜ highway */}
            <mesh position={[0, 1.45, 0.18]}>
              <sphereGeometry args={[isFocus ? 0.34 : 0.24, 16, 16]} />
              <meshStandardMaterial color="#ffffff" emissive={col} emissiveIntensity={isFocus ? 1.3 : 0.65} />
            </mesh>
            <Label3D
              text={gateLabels[idx].title}
              subtext={gateLabels[idx].sub}
              position={[0, -2.55, 0.2]}
              color={isFocus ? '#ffffff' : '#cbd8f2'}
              border={col}
              scale={0.56}
            />
          </group>
        )
      })}

      <Label3D
        text={`LSTM (= Gated RNN) · Active: ${LSTM_STEPS[activeGate].gate}`}
        subtext="Same recurrent loop as RNN, upgraded with a protected memory highway Cₜ"
        position={[0, 2.85, 0]}
        color={PALETTE.amberSoft}
        border={PALETTE.amber}
        scale={0.72}
      />
    </group>
  )
}

// ============================================================================
// Slide 16 Main Export: Full-Stage Dedicated CNN / RNN / LSTM Explorer
// ============================================================================
export function ArchitecturesScene({
  active,
  calmMode,
  archTab = 'cnn',
  archStep = 4,
  setArchStep,
  archAutoPlay = true,
}) {
  const rigRef = useRef(null)
  const [dragging, setDragging] = useState(false)

  const dragRef = useRef({
    active: false,
    lastX: 0,
    lastY: 0,
    rotY: -0.22,
    rotX: 0.08,
    velY: 0,
    velX: 0,
  })

  // Ideal default viewing angle per architecture
  useEffect(() => {
    const d = dragRef.current
    if (archTab === 'cnn') {
      d.rotY = -0.34
      d.rotX = 0.14
    } else {
      d.rotY = -0.08
      d.rotX = 0.06
    }
    d.velX = 0
    d.velY = 0
  }, [archTab])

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
      d.rotY = THREE.MathUtils.clamp(d.rotY + dx * 0.009, -1.1, 1.1)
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
    if (!active || !rigRef.current) return
    const dt = Math.min(rawDelta, 0.05)
    const d = dragRef.current
    const alpha = 1 - Math.exp(-9 * dt)

    if (!d.active) {
      d.rotY = THREE.MathUtils.clamp(d.rotY + d.velY, -1.1, 1.1)
      d.rotX = THREE.MathUtils.clamp(d.rotX + d.velX, -0.4, 0.55)
      const damp = Math.exp(-3.8 * dt)
      d.velY *= damp
      d.velX *= damp
    }

    const targetY = d.rotY + (calmMode || d.active ? 0 : state.pointer.x * 0.14)
    const targetX = d.rotX + (calmMode || d.active ? 0 : -state.pointer.y * 0.08)
    rigRef.current.rotation.y = THREE.MathUtils.lerp(rigRef.current.rotation.y, targetY, alpha)
    rigRef.current.rotation.x = THREE.MathUtils.lerp(rigRef.current.rotation.x, targetX, alpha)
  })

  return (
    <group ref={rigRef} rotation={[0.14, -0.34, 0]} onPointerDown={startDrag}>
      <mesh>
        <sphereGeometry args={[6.5, 12, 12]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} side={THREE.BackSide} />
      </mesh>

      {archTab === 'cnn' && (
        <CnnStage
          active={active}
          calmMode={calmMode}
          step={archStep}
          autoPlay={archAutoPlay}
          setStep={setArchStep}
        />
      )}
      {archTab === 'rnn' && (
        <RnnStage
          active={active}
          calmMode={calmMode}
          step={archStep}
          autoPlay={archAutoPlay}
          setStep={setArchStep}
        />
      )}
      {archTab === 'lstm' && (
        <LstmStage
          active={active}
          calmMode={calmMode}
          step={archStep}
          autoPlay={archAutoPlay}
          setStep={setArchStep}
        />
      )}
    </group>
  )
}
