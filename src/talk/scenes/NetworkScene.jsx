import { useEffect, useMemo, useRef, useState } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { Label3D } from '../utils/Label3D.jsx'
import { computePerceptron, PERCEPTRON_INPUT } from '../utils/perceptronData.js'
import { createLineGeometry, PALETTE, useDispose } from '../utils/threeHelpers.js'

const LAYERS = [4, 6, 6, 1]
const LAYER_X = [-3.6, -1.2, 1.2, 3.6]
const LAYER_NAMES = ['Input (4)', 'Hidden (6)', 'Hidden (6)', 'Output (1)']
const LAYER_COLORS = [PALETTE.teal, PALETTE.indigo, PALETTE.indigo, PALETTE.amber]

// Single Perceptron 3D Station Coordinates
const P_X1 = [-4.2, 1.35, 0]
const P_X2 = [-4.2, -1.35, 0]
const P_SUM = [-1.15, 0, 0]
const P_ACT = [1.55, 0, 0]
const P_LOSS = [4.25, 0, 0]

function makePipeTransform(from, to) {
  const a = new THREE.Vector3(...from)
  const b = new THREE.Vector3(...to)
  const diff = new THREE.Vector3().subVectors(b, a)
  const len = diff.length()
  const mid = a.clone().addScaledVector(diff, 0.5)
  const quat = new THREE.Quaternion().setFromUnitVectors(
    new THREE.Vector3(0, 1, 0),
    diff.clone().normalize(),
  )
  return { pos: [mid.x, mid.y, mid.z], len, quat }
}

// ============================================================================
// View 1: Single Perceptron — Explicit Forward Pass & Backward Chain Rule
// ============================================================================
function SinglePerceptronView({ active, calmMode, nnDirection, weights }) {
  const pulseRefs = useRef([])
  const lossOrbRef = useRef(null)
  const sumNodeRef = useRef(null)
  const actNodeRef = useRef(null)
  const tRef = useRef(0)

  const calc = useMemo(() => computePerceptron(weights), [weights])
  const isBack = nnDirection === 'backward'

  const pipes = useMemo(
    () => ({
      w1: makePipeTransform(P_X1, P_SUM),
      w2: makePipeTransform(P_X2, P_SUM),
      toAct: makePipeTransform(P_SUM, P_ACT),
      toLoss: makePipeTransform(P_ACT, P_LOSS),
    }),
    [],
  )

  // Two routes (top through x1/w1, bottom through x2/w2)
  const routes = useMemo(
    () => [
      [P_X1, P_SUM, P_ACT, P_LOSS],
      [P_X2, P_SUM, P_ACT, P_LOSS],
    ],
    [],
  )

  useFrame((_, rawDelta) => {
    if (!active) return
    const dt = Math.min(rawDelta, 0.05)
    if (!calmMode) tRef.current += dt * 0.48
    const baseT = calmMode ? 0.5 : tRef.current

    // 6 pulses (3 on top route, 3 on bottom route) flowing Left->Right (Forward) or Right->Left (Backprop!)
    for (let i = 0; i < 6; i++) {
      const mesh = pulseRefs.current[i]
      if (!mesh) continue
      const route = routes[i % 2]
      const rawProg = (baseT + Math.floor(i / 2) / 3) % 1
      const prog = isBack ? 1 - rawProg : rawProg
      const segF = prog * 3
      const seg = Math.min(2, Math.floor(segF))
      const u = segF - seg
      const from = route[seg]
      const to = route[seg + 1]
      mesh.position.set(
        THREE.MathUtils.lerp(from[0], to[0], u),
        THREE.MathUtils.lerp(from[1], to[1], u),
        0.25,
      )
    }

    // Visually shrink Loss orb as weights improve!
    if (lossOrbRef.current) {
      const targetScale = 0.6 + Math.min(1, calc.loss * 7.5) * 0.72
      const nextS = THREE.MathUtils.lerp(
        lossOrbRef.current.scale.x,
        targetScale,
        1 - Math.exp(-8 * dt),
      )
      lossOrbRef.current.scale.setScalar(nextS)
    }

    if (sumNodeRef.current && !calmMode) {
      sumNodeRef.current.rotation.y += dt * 0.6
    }
    if (actNodeRef.current && !calmMode) {
      actNodeRef.current.rotation.z -= dt * (isBack ? -0.9 : 0.9)
    }
  })

  // Synapse pipe radius grows subtly as weight strengthens
  const rW1 = 0.045 + Math.min(0.11, Math.abs(weights.w1) * 0.08)
  const rW2 = 0.045 + Math.min(0.11, Math.abs(weights.w2) * 0.08)
  const pulseColor = isBack ? PALETTE.amberSoft : PALETTE.tealSoft
  const pipeEmissive = isBack ? PALETTE.amber : PALETTE.teal

  return (
    <group>
      {/* Input Nodes x1 (Glucose), x2 (BMI) */}
      <group position={P_X1}>
        <mesh>
          <sphereGeometry args={[0.42, 20, 20]} />
          <meshStandardMaterial color={PALETTE.teal} emissive={PALETTE.teal} emissiveIntensity={0.5} />
        </mesh>
        <Label3D
          text={`x₁ = ${PERCEPTRON_INPUT.x1.toFixed(1)}`}
          subtext="Glucose"
          position={[0, 0.95, 0]}
          color={PALETTE.tealSoft}
          border={PALETTE.teal}
          scale={0.62}
        />
      </group>

      <group position={P_X2}>
        <mesh>
          <sphereGeometry args={[0.42, 20, 20]} />
          <meshStandardMaterial color={PALETTE.teal} emissive={PALETTE.teal} emissiveIntensity={0.5} />
        </mesh>
        <Label3D
          text={`x₂ = ${PERCEPTRON_INPUT.x2.toFixed(1)}`}
          subtext="BMI"
          position={[0, -0.98, 0]}
          color={PALETTE.tealSoft}
          border={PALETTE.teal}
          scale={0.62}
        />
      </group>

      {/* Weighted Synapse Pipes (w1, w2) */}
      <mesh position={pipes.w1.pos} quaternion={pipes.w1.quat}>
        <cylinderGeometry args={[rW1, rW1, pipes.w1.len, 12]} />
        <meshStandardMaterial color={pipeEmissive} emissive={pipeEmissive} emissiveIntensity={0.55} />
      </mesh>
      <Label3D
        text={isBack ? `∂L/∂w₁ = ${calc.dL_dw1.toFixed(3)}` : `w₁ = ${weights.w1.toFixed(2)}`}
        subtext={isBack ? 'δ · x₁ (Chain Rule!)' : 'weight 1'}
        position={[-2.75, 1.25, 0.25]}
        color={isBack ? PALETTE.amberSoft : PALETTE.white}
        border={isBack ? PALETTE.amber : PALETTE.teal}
        scale={0.58}
      />

      <mesh position={pipes.w2.pos} quaternion={pipes.w2.quat}>
        <cylinderGeometry args={[rW2, rW2, pipes.w2.len, 12]} />
        <meshStandardMaterial color={pipeEmissive} emissive={pipeEmissive} emissiveIntensity={0.55} />
      </mesh>
      <Label3D
        text={isBack ? `∂L/∂w₂ = ${calc.dL_dw2.toFixed(3)}` : `w₂ = ${weights.w2.toFixed(2)}`}
        subtext={isBack ? 'δ · x₂' : 'weight 2'}
        position={[-2.75, -1.32, 0.25]}
        color={isBack ? PALETTE.amberSoft : PALETTE.white}
        border={isBack ? PALETTE.amber : PALETTE.teal}
        scale={0.58}
      />

      {/* Sum + Bias Node (z = w1x1 + w2x2 + b) */}
      <group position={P_SUM}>
        <mesh ref={sumNodeRef}>
          <octahedronGeometry args={[0.64, 0]} />
          <meshStandardMaterial color={PALETTE.indigo} emissive={PALETTE.indigo} emissiveIntensity={0.55} />
        </mesh>
        <Label3D
          text={`Σ  z = ${calc.z >= 0 ? '+' : ''}${calc.z.toFixed(2)}`}
          subtext={`bias b = ${weights.b.toFixed(2)}`}
          position={[0, -1.2, 0]}
          color="#c6ceff"
          border={PALETTE.indigo}
          scale={0.62}
        />
      </group>

      {/* Link: Σ -> Activation σ(z) */}
      <mesh position={pipes.toAct.pos} quaternion={pipes.toAct.quat}>
        <cylinderGeometry args={[0.065, 0.065, pipes.toAct.len, 12]} />
        <meshStandardMaterial color={isBack ? PALETTE.amber : PALETTE.indigo} emissive={isBack ? PALETTE.amber : PALETTE.indigo} emissiveIntensity={0.6} />
      </mesh>
      {isBack && (
        <Label3D
          text={`∂ŷ/∂z = ${calc.dyHat_dz.toFixed(2)}`}
          subtext="Link 2: σ'(z)"
          position={[0.2, 0.92, 0.2]}
          color={PALETTE.amberSoft}
          border={PALETTE.amber}
          scale={0.54}
        />
      )}

      {/* Activation Node σ(z) -> ŷ */}
      <group position={P_ACT}>
        <mesh>
          <sphereGeometry args={[0.52, 22, 22]} />
          <meshStandardMaterial color={PALETTE.tealSoft} emissive={PALETTE.teal} emissiveIntensity={0.65} />
        </mesh>
        <mesh ref={actNodeRef}>
          <torusGeometry args={[0.74, 0.055, 12, 36]} />
          <meshStandardMaterial color={isBack ? PALETTE.amberSoft : PALETTE.tealSoft} emissive={isBack ? PALETTE.amber : PALETTE.teal} emissiveIntensity={0.95} />
        </mesh>
        <Label3D
          text={`σ(z) → ŷ = ${calc.yHat.toFixed(3)}`}
          subtext="Sigmoid probability"
          position={[0, -1.25, 0]}
          color={PALETTE.tealSoft}
          border={PALETTE.teal}
          scale={0.62}
        />
      </group>

      {/* Link: σ(z) -> Loss L */}
      <mesh position={pipes.toLoss.pos} quaternion={pipes.toLoss.quat}>
        <cylinderGeometry args={[0.065, 0.065, pipes.toLoss.len, 12]} />
        <meshStandardMaterial color={isBack ? PALETTE.rose : PALETTE.amber} emissive={isBack ? PALETTE.rose : PALETTE.amber} emissiveIntensity={0.65} />
      </mesh>
      {isBack && (
        <Label3D
          text={`∂L/∂ŷ = ${calc.dL_dyHat.toFixed(2)}`}
          subtext="Link 1: (ŷ − y)"
          position={[2.9, 0.92, 0.2]}
          color="#ff9cb0"
          border={PALETTE.rose}
          scale={0.54}
        />
      )}

      {/* Loss Node (shrinks as training updates weights!) */}
      <group position={P_LOSS}>
        <mesh ref={lossOrbRef}>
          <sphereGeometry args={[0.58, 22, 22]} />
          <meshStandardMaterial color={PALETTE.rose} emissive={PALETTE.rose} emissiveIntensity={0.8} />
        </mesh>
        <Label3D
          text={`Loss = ${calc.loss.toFixed(3)}`}
          subtext={`Target y = ${PERCEPTRON_INPUT.y.toFixed(1)}`}
          position={[0, -1.25, 0]}
          color="#ff9cb0"
          border={PALETTE.rose}
          scale={0.62}
        />
      </group>

      {/* Directional Forward (Teal →) or Backward Chain-Rule (Amber ←) Pulses */}
      {[0, 1, 2, 3, 4, 5].map((idx) => (
        <mesh
          key={idx}
          ref={(el) => {
            pulseRefs.current[idx] = el
          }}
        >
          <sphereGeometry args={[0.16, 14, 14]} />
          <meshStandardMaterial color="#ffffff" emissive={pulseColor} emissiveIntensity={1.65} />
        </mesh>
      ))}

      {/* Top Direction & Chain Rule Banner */}
      <Label3D
        text={
          isBack
            ? '← BACKWARD PASS (Chain Rule): ∂L/∂w = (∂L/∂ŷ)·(∂ŷ/∂z)·(∂z/∂w)'
            : `→ FORWARD PASS (Step ${weights.step}): x → Σ+b → σ(z) → Loss`
        }
        subtext={
          isBack
            ? `Blame flows right → left to tell w₁ and w₂ how to move`
            : `Prediction ŷ = ${(calc.yHat * 100).toFixed(1)}% vs Target 100%`
        }
        position={[0, 2.85, 0]}
        color={isBack ? PALETTE.amberSoft : PALETTE.tealSoft}
        border={isBack ? PALETTE.amber : PALETTE.teal}
        scale={0.74}
      />
    </group>
  )
}

// ============================================================================
// View 2: Full 4-6-6-1 Multilayer Perceptron (Forward → & Backward ← Waves)
// ============================================================================
function MlpNetworkView({ active, calmMode, nnDirection }) {
  const pulseRefs = useRef([])
  const tRef = useRef(0)
  const isBack = nnDirection === 'backward'

  const { nodes, edgeGeo, edgeMat, pulsePaths } = useMemo(() => {
    const allNodes = []
    const perLayer = []

    LAYERS.forEach((count, lIdx) => {
      const layerPts = []
      const spacing = count === 6 ? 0.85 : 1.05
      const startY = -((count - 1) * spacing) / 2
      for (let i = 0; i < count; i++) {
        const pt = [LAYER_X[lIdx], startY + i * spacing, 0]
        layerPts.push(pt)
        allNodes.push({ pos: pt, color: LAYER_COLORS[lIdx], layer: lIdx })
      }
      perLayer.push(layerPts)
    })

    const verts = []
    for (let l = 0; l < perLayer.length - 1; l++) {
      for (const a of perLayer[l]) {
        for (const b of perLayer[l + 1]) {
          verts.push(a, b)
        }
      }
    }

    const paths = []
    for (let p = 0; p < 14; p++) {
      paths.push([
        perLayer[0][p % 4],
        perLayer[1][(p * 2 + 1) % 6],
        perLayer[2][(p * 3 + 2) % 6],
        perLayer[3][0],
      ])
    }

    return {
      nodes: allNodes,
      edgeGeo: createLineGeometry(verts),
      edgeMat: new THREE.LineBasicMaterial({ color: PALETTE.indigo, transparent: true, opacity: 0.28 }),
      pulsePaths: paths,
    }
  }, [])

  useDispose(useMemo(() => [edgeGeo, edgeMat], [edgeGeo, edgeMat]))

  useFrame((_, rawDelta) => {
    if (!active) return
    if (!calmMode) tRef.current += Math.min(rawDelta, 0.05) * 0.55
    const baseT = calmMode ? 0.5 : tRef.current

    pulsePaths.forEach((path, idx) => {
      const mesh = pulseRefs.current[idx]
      if (!mesh) return
      const rawProg = (baseT + idx / pulsePaths.length) % 1
      const prog = isBack ? 1 - rawProg : rawProg
      const segF = prog * 3
      const seg = Math.min(2, Math.floor(segF))
      const u = segF - seg
      const from = path[seg]
      const to = path[seg + 1]
      mesh.position.set(
        THREE.MathUtils.lerp(from[0], to[0], u),
        THREE.MathUtils.lerp(from[1], to[1], u),
        0.18,
      )
    })
  })

  const pulseEmissive = isBack ? PALETTE.amberSoft : PALETTE.tealSoft

  return (
    <group>
      <lineSegments geometry={edgeGeo} material={edgeMat} />

      {nodes.map((n, idx) => (
        <mesh key={idx} position={n.pos}>
          <sphereGeometry args={[0.22, 16, 16]} />
          <meshStandardMaterial color={n.color} emissive={n.color} emissiveIntensity={0.45} />
        </mesh>
      ))}

      {pulsePaths.map((_, idx) => (
        <mesh
          key={idx}
          ref={(el) => {
            pulseRefs.current[idx] = el
          }}
        >
          <sphereGeometry args={[0.125, 10, 10]} />
          <meshStandardMaterial color="#ffffff" emissive={pulseEmissive} emissiveIntensity={1.6} />
        </mesh>
      ))}

      {LAYER_X.map((x, idx) => (
        <Label3D
          key={LAYER_NAMES[idx]}
          text={LAYER_NAMES[idx]}
          position={[x, -2.95, 0]}
          border={LAYER_COLORS[idx]}
          scale={0.68}
        />
      ))}

      <Label3D
        text={
          isBack
            ? '← MLP Backpropagation: Chain Rule across every hidden layer'
            : '→ MLP Forward Pass: 4 → 6 → 6 → 1 stacked perceptrons'
        }
        position={[0, 2.95, 0]}
        color={isBack ? PALETTE.amberSoft : PALETTE.tealSoft}
        border={isBack ? PALETTE.amber : PALETTE.teal}
        scale={0.74}
      />
    </group>
  )
}

// ============================================================================
// Slide 13 Main Export: Orbitable Single Perceptron -> Chain Rule -> MLP
// ============================================================================
export function NetworkScene({
  active,
  calmMode,
  nnView = 'perceptron',
  nnDirection = 'forward',
  nnWeights,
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
      d.rotX = THREE.MathUtils.clamp(d.rotX + dy * 0.008, -0.45, 0.55)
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
      d.rotY = THREE.MathUtils.clamp(d.rotY + d.velY, -0.95, 0.95)
      d.rotX = THREE.MathUtils.clamp(d.rotX + d.velX, -0.45, 0.55)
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
        <sphereGeometry args={[6.4, 12, 12]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} side={THREE.BackSide} />
      </mesh>

      {nnView === 'perceptron' ? (
        <SinglePerceptronView
          active={active}
          calmMode={calmMode}
          nnDirection={nnDirection}
          weights={nnWeights}
        />
      ) : (
        <MlpNetworkView
          active={active}
          calmMode={calmMode}
          nnDirection={nnDirection}
        />
      )}
    </group>
  )
}
