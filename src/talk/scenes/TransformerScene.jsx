import { useEffect, useMemo, useRef, useState } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { Label3D } from '../utils/Label3D.jsx'
import {
  DECODER_WEIGHTS,
  ENC_DEC_INPUT,
  ENC_DEC_OUTPUT,
  ENCODER_WEIGHTS,
  TRANSFORMER_WORDS,
} from '../utils/transformerData.js'
import { PALETTE, useDispose } from '../utils/threeHelpers.js'

const WORD_SPACING = 1.44
const WORD_START_X = -((TRANSFORMER_WORDS.length - 1) * WORD_SPACING) / 2
const ENC_X = -3.1
const DEC_X = 3.1
const ENC_YS = [1.35, 0.45, -0.45, -1.35]
const DEC_YS = [1.05, 0.0, -1.05]

// ============================================================================
// TAB 1: Encoder-Only — Full Bidirectional Self-Attention (← & →)
// ============================================================================
function EncoderOnlyView({ active, calmMode, focusIdx, onSelectWord, autoPlay, setFocusIdx }) {
  const timerRef = useRef(0)
  const qIdx = focusIdx % TRANSFORMER_WORDS.length

  useFrame((_, rawDelta) => {
    if (!active || calmMode || !autoPlay || !setFocusIdx) return
    timerRef.current += Math.min(rawDelta, 0.05)
    if (timerRef.current >= 1.9) {
      timerRef.current = 0
      setFocusIdx((i) => (i + 1) % TRANSFORMER_WORDS.length)
    }
  })

  const arcs = useMemo(() => {
    const weights = ENCODER_WEIGHTS[qIdx]
    const fromX = WORD_START_X + qIdx * WORD_SPACING
    const list = []
    weights.forEach((w, targetIdx) => {
      if (targetIdx === qIdx || w < 0.06) return
      const toX = WORD_START_X + targetIdx * WORD_SPACING
      const midX = (fromX + toX) / 2
      const height = 0.75 + Math.abs(targetIdx - qIdx) * 0.52
      const curve = new THREE.QuadraticBezierCurve3(
        new THREE.Vector3(fromX, -0.55, 0),
        new THREE.Vector3(midX, height, 0.35),
        new THREE.Vector3(toX, -0.55, 0),
      )
      list.push({
        targetIdx,
        weight: w,
        isRight: targetIdx > qIdx,
        geo: new THREE.TubeGeometry(curve, 28, 0.03 + w * 0.13, 10, false),
      })
    })
    return list
  }, [qIdx])

  useDispose(useMemo(() => arcs.map((a) => a.geo), [arcs]))

  return (
    <group>
      {/* Bidirectional attention arcs going BOTH left AND right */}
      {arcs.map((a) => {
        const col = a.weight >= 0.28 ? PALETTE.amber : a.isRight ? PALETTE.indigo : PALETTE.teal
        return (
          <mesh key={`enc-${qIdx}-${a.targetIdx}`} geometry={a.geo}>
            <meshStandardMaterial
              color={col}
              emissive={col}
              emissiveIntensity={a.weight >= 0.28 ? 1.15 : 0.7}
              transparent
              opacity={0.4 + a.weight * 0.85}
            />
          </mesh>
        )
      })}

      {/* Clickable token blocks */}
      {TRANSFORMER_WORDS.map((word, idx) => {
        const x = WORD_START_X + idx * WORD_SPACING
        const isQ = idx === qIdx
        const w = ENCODER_WEIGHTS[qIdx][idx]
        const col = isQ ? PALETTE.amber : w >= 0.22 ? PALETTE.tealSoft : PALETTE.teal
        return (
          <group key={word} position={[x, -0.95, 0]}>
            <mesh
              scale={isQ ? 1.24 : 0.92 + w * 0.4}
              onClick={(e) => {
                e.stopPropagation()
                onSelectWord?.(idx)
              }}
            >
              <boxGeometry args={[0.92, 0.66, 0.66]} />
              <meshStandardMaterial color={col} emissive={col} emissiveIntensity={isQ ? 0.95 : 0.25 + w * 0.85} />
            </mesh>
            <Label3D
              text={word}
              subtext={isQ ? 'Query' : `${Math.round(w * 100)}%`}
              position={[0, -1.05, 0]}
              color={isQ ? PALETTE.amberSoft : PALETTE.white}
              border={col}
              scale={0.6}
            />
          </group>
        )
      })}

      <Label3D
        text={`Encoder-Only (BERT) · Query "${TRANSFORMER_WORDS[qIdx]}"`}
        subtext="Bidirectional: attends BOTH ← left AND right → (click any word)"
        position={[0, 3.0, 0]}
        color={PALETTE.tealSoft}
        border={PALETTE.teal}
        scale={0.74}
      />
    </group>
  )
}

// ============================================================================
// TAB 2: Decoder-Only — Causal / Masked Self-Attention (← Left ONLY, Future Blocked!)
// ============================================================================
function DecoderOnlyView({ active, calmMode, focusIdx, onSelectWord, autoPlay, setFocusIdx }) {
  const timerRef = useRef(0)
  // Keep focusIdx >= 1 so causal left arcs are always dramatic
  const qIdx = Math.max(1, focusIdx % TRANSFORMER_WORDS.length)

  useFrame((_, rawDelta) => {
    if (!active || calmMode || !autoPlay || !setFocusIdx) return
    timerRef.current += Math.min(rawDelta, 0.05)
    if (timerRef.current >= 1.9) {
      timerRef.current = 0
      setFocusIdx((i) => {
        const next = (i + 1) % TRANSFORMER_WORDS.length
        return next === 0 ? 1 : next
      })
    }
  })

  const arcs = useMemo(() => {
    const weights = DECODER_WEIGHTS[qIdx]
    const fromX = WORD_START_X + qIdx * WORD_SPACING
    const list = []
    weights.forEach((w, targetIdx) => {
      if (targetIdx >= qIdx || w < 0.05) return // STRICTLY left-only!
      const toX = WORD_START_X + targetIdx * WORD_SPACING
      const midX = (fromX + toX) / 2
      const height = 0.75 + (qIdx - targetIdx) * 0.52
      const curve = new THREE.QuadraticBezierCurve3(
        new THREE.Vector3(fromX, -0.55, 0),
        new THREE.Vector3(midX, height, 0.35),
        new THREE.Vector3(toX, -0.55, 0),
      )
      list.push({
        targetIdx,
        weight: w,
        geo: new THREE.TubeGeometry(curve, 28, 0.03 + w * 0.14, 10, false),
      })
    })
    return list
  }, [qIdx])

  useDispose(useMemo(() => arcs.map((a) => a.geo), [arcs]))

  const wallX = WORD_START_X + (qIdx + 0.5) * WORD_SPACING
  const hasFuture = qIdx < TRANSFORMER_WORDS.length - 1

  return (
    <group>
      {/* Causal left-only attention arcs */}
      {arcs.map((a) => (
        <mesh key={`dec-${qIdx}-${a.targetIdx}`} geometry={a.geo}>
          <meshStandardMaterial
            color={PALETTE.amber}
            emissive={PALETTE.amber}
            emissiveIntensity={a.weight >= 0.3 ? 1.2 : 0.7}
            transparent
            opacity={0.42 + a.weight * 0.85}
          />
        </mesh>
      ))}

      {/* Translucent Rose Causal Mask Barrier blocking all future tokens to the right! */}
      {hasFuture && (
        <group position={[wallX, 0.15, 0]}>
          <mesh>
            <boxGeometry args={[0.09, 3.2, 1.8]} />
            <meshStandardMaterial
              color={PALETTE.rose}
              emissive={PALETTE.rose}
              emissiveIntensity={0.9}
              transparent
              opacity={0.55}
            />
          </mesh>
          <Label3D
            text="Causal Mask (−∞)"
            subtext="Future hidden!"
            position={[0.1, 2.0, 0.2]}
            color="#ff9cb0"
            border={PALETTE.rose}
            scale={0.54}
          />
        </group>
      )}

      {/* Token blocks: past = lit amber/teal, active = bright amber, future = dimmed/masked */}
      {TRANSFORMER_WORDS.map((word, idx) => {
        const x = WORD_START_X + idx * WORD_SPACING
        const isQ = idx === qIdx
        const isFuture = idx > qIdx
        const w = DECODER_WEIGHTS[qIdx][idx]
        const col = isFuture ? '#2a3556' : isQ ? PALETTE.amberSoft : w >= 0.25 ? PALETTE.amber : PALETTE.indigo
        return (
          <group key={word} position={[x, -0.95, 0]}>
            <mesh
              scale={isQ ? 1.24 : isFuture ? 0.8 : 0.94 + w * 0.35}
              onClick={(e) => {
                e.stopPropagation()
                onSelectWord?.(idx)
              }}
            >
              <boxGeometry args={[0.92, 0.66, 0.66]} />
              <meshStandardMaterial
                color={col}
                emissive={isFuture ? '#101830' : col}
                emissiveIntensity={isFuture ? 0.1 : isQ ? 1.0 : 0.25 + w * 0.8}
                transparent
                opacity={isFuture ? 0.35 : 0.95}
              />
            </mesh>
            <Label3D
              text={isFuture ? '🔒 ' + word : word}
              subtext={isFuture ? 'masked' : isQ ? 'Predicts next →' : `${Math.round(w * 100)}%`}
              position={[0, -1.05, 0]}
              color={isFuture ? '#8897ba' : isQ ? PALETTE.amberSoft : PALETTE.white}
              border={isFuture ? PALETTE.rose : col}
              scale={0.58}
            />
          </group>
        )
      })}

      <Label3D
        text={`Decoder-Only (GPT / Gemini) · Query "${TRANSFORMER_WORDS[qIdx]}"`}
        subtext="Causal Mask: sees ONLY past tokens ← left, predicts next token →"
        position={[0, 3.0, 0]}
        color={PALETTE.amberSoft}
        border={PALETTE.amber}
        scale={0.74}
      />
    </group>
  )
}

// ============================================================================
// TAB 3: Encoder + Decoder — Two Towers linked by Glowing Cross-Attention Bridge
// ============================================================================
function EncoderDecoderView({ active, calmMode, focusIdx, onSelectWord, autoPlay, setFocusIdx }) {
  const timerRef = useRef(0)
  const outIdx = focusIdx % ENC_DEC_OUTPUT.length
  const activeOut = ENC_DEC_OUTPUT[outIdx]

  useFrame((_, rawDelta) => {
    if (!active || calmMode || !autoPlay || !setFocusIdx) return
    timerRef.current += Math.min(rawDelta, 0.05)
    if (timerRef.current >= 2.2) {
      timerRef.current = 0
      setFocusIdx((i) => (i + 1) % ENC_DEC_OUTPUT.length)
    }
  })

  // Cross-attention bridge arcs flying from Encoder K/V nodes -> active Decoder Q node
  const crossArcs = useMemo(() => {
    const targetY = DEC_YS[outIdx]
    const weights = ENC_DEC_OUTPUT[outIdx].crossWeights
    return weights.map((w, i) => {
      const fromY = ENC_YS[i]
      const curve = new THREE.QuadraticBezierCurve3(
        new THREE.Vector3(ENC_X + 0.72, fromY, 0.15),
        new THREE.Vector3(0, (fromY + targetY) / 2 + 0.55 + w * 0.9, 0.65),
        new THREE.Vector3(DEC_X - 0.72, targetY, 0.15),
      )
      return {
        idx: i,
        weight: w,
        geo: new THREE.TubeGeometry(curve, 28, 0.025 + w * 0.13, 10, false),
      }
    })
  }, [outIdx])

  useDispose(useMemo(() => crossArcs.map((a) => a.geo), [crossArcs]))

  return (
    <group>
      {/* LEFT TOWER: ENCODER (Teal — Bidirectional Source Memory K, V) */}
      <group position={[ENC_X, 0, 0]}>
        <mesh position={[0, 0, -0.35]}>
          <boxGeometry args={[2.55, 4.15, 0.95]} />
          <meshStandardMaterial
            color={PALETTE.navyLight}
            emissive={PALETTE.teal}
            emissiveIntensity={0.22}
            transparent
            opacity={0.35}
          />
        </mesh>
        {ENC_DEC_INPUT.map((word, i) => {
          const w = activeOut.crossWeights[i]
          return (
            <group key={word} position={[0, ENC_YS[i], 0.1]}>
              <mesh scale={0.92 + w * 0.42}>
                <boxGeometry args={[1.45, 0.54, 0.54]} />
                <meshStandardMaterial color={PALETTE.teal} emissive={PALETTE.teal} emissiveIntensity={0.3 + w * 1.1} />
              </mesh>
              <Label3D
                text={`${word} (${Math.round(w * 100)}%)`}
                position={[-2.0, 0, 0.1]}
                color={w >= 0.35 ? PALETTE.tealSoft : PALETTE.white}
                border={PALETTE.teal}
                scale={0.54}
              />
            </group>
          )
        })}
        <Label3D text="ENCODER" subtext="Keys & Values (K, V)" position={[0, -2.65, 0]} color={PALETTE.tealSoft} border={PALETTE.teal} scale={0.64} />
      </group>

      {/* CROSS-ATTENTION BRIDGE (Encoder K,V -> Decoder Q) */}
      {crossArcs.map((a) => (
        <mesh key={`xa-${outIdx}-${a.idx}`} geometry={a.geo}>
          <meshStandardMaterial
            color={a.weight >= 0.35 ? PALETTE.amberSoft : PALETTE.indigo}
            emissive={a.weight >= 0.35 ? PALETTE.amber : PALETTE.indigo}
            emissiveIntensity={a.weight >= 0.35 ? 1.25 : 0.65}
            transparent
            opacity={0.38 + a.weight * 0.9}
          />
        </mesh>
      ))}
      <Label3D
        text="Cross-Attention"
        subtext="Q (Decoder) × K,V (Encoder)"
        position={[0, 2.05, 0.6]}
        color={PALETTE.amberSoft}
        border={PALETTE.amber}
        scale={0.58}
      />

      {/* RIGHT TOWER: DECODER (Amber — Causal Target Generation Q) */}
      <group position={[DEC_X, 0, 0]}>
        <mesh position={[0, 0, -0.35]}>
          <boxGeometry args={[2.55, 4.15, 0.95]} />
          <meshStandardMaterial
            color={PALETTE.navyLight}
            emissive={PALETTE.amber}
            emissiveIntensity={0.22}
            transparent
            opacity={0.35}
          />
        </mesh>
        {ENC_DEC_OUTPUT.map((item, i) => {
          const isQ = i === outIdx
          const isFuture = i > outIdx
          return (
            <group key={item.word} position={[0, DEC_YS[i], 0.1]}>
              <mesh
                scale={isQ ? 1.18 : isFuture ? 0.82 : 0.95}
                onClick={(e) => {
                  e.stopPropagation()
                  onSelectWord?.(i)
                }}
              >
                <boxGeometry args={[1.45, 0.56, 0.56]} />
                <meshStandardMaterial
                  color={isFuture ? '#2a3556' : PALETTE.amber}
                  emissive={isFuture ? '#101830' : PALETTE.amber}
                  emissiveIntensity={isFuture ? 0.1 : isQ ? 1.05 : 0.4}
                  transparent
                  opacity={isFuture ? 0.38 : 0.95}
                />
              </mesh>
              <Label3D
                text={isFuture ? '… next' : item.word}
                position={[2.0, 0, 0.1]}
                color={isQ ? PALETTE.amberSoft : PALETTE.white}
                border={isQ ? PALETTE.amber : PALETTE.indigo}
                scale={0.56}
              />
            </group>
          )
        })}
        <Label3D text="DECODER" subtext="Causal Query (Q)" position={[0, -2.65, 0]} color={PALETTE.amberSoft} border={PALETTE.amber} scale={0.64} />
      </group>

      <Label3D
        text={`Encoder + Decoder (2017 / T5 / Whisper) · Generating "${activeOut.word}"`}
        subtext="Encoder reads full source; Decoder queries it via Cross-Attention"
        position={[0, 3.05, 0]}
        color={PALETTE.amberSoft}
        border={PALETTE.amber}
        scale={0.72}
      />
    </group>
  )
}

// ============================================================================
// Slide 17 Main Export: Orbitable 3-Tab Transformer Architecture Explorer
// ============================================================================
export function TransformerScene({
  active,
  calmMode,
  transformerTab = 'encoder',
  transformerFocus = 5,
  setTransformerFocus,
  transformerAuto = true,
  setTransformerAuto,
}) {
  const rigRef = useRef(null)
  const [dragging, setDragging] = useState(false)

  const dragRef = useRef({
    active: false,
    lastX: 0,
    lastY: 0,
    rotY: 0,
    rotX: 0.06,
    velY: 0,
    velX: 0,
  })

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

  const handleSelectWord = (idx) => {
    setTransformerAuto?.(false)
    setTransformerFocus?.(idx)
  }

  useFrame((state, rawDelta) => {
    if (!active || !rigRef.current) return
    const dt = Math.min(rawDelta, 0.05)
    const d = dragRef.current
    const alpha = 1 - Math.exp(-9 * dt)

    if (!d.active) {
      d.rotY = THREE.MathUtils.clamp(d.rotY + d.velY, -0.95, 0.95)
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
    <group ref={rigRef} rotation={[0.06, 0, 0]} onPointerDown={startDrag}>
      <mesh>
        <sphereGeometry args={[6.6, 12, 12]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} side={THREE.BackSide} />
      </mesh>

      {transformerTab === 'encoder' && (
        <EncoderOnlyView
          active={active}
          calmMode={calmMode}
          focusIdx={transformerFocus}
          onSelectWord={handleSelectWord}
          autoPlay={transformerAuto}
          setFocusIdx={setTransformerFocus}
        />
      )}

      {transformerTab === 'decoder' && (
        <DecoderOnlyView
          active={active}
          calmMode={calmMode}
          focusIdx={transformerFocus}
          onSelectWord={handleSelectWord}
          autoPlay={transformerAuto}
          setFocusIdx={setTransformerFocus}
        />
      )}

      {transformerTab === 'encdec' && (
        <EncoderDecoderView
          active={active}
          calmMode={calmMode}
          focusIdx={transformerFocus}
          onSelectWord={handleSelectWord}
          autoPlay={transformerAuto}
          setFocusIdx={setTransformerFocus}
        />
      )}
    </group>
  )
}
