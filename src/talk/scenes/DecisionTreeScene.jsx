import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { Label3D } from '../utils/Label3D.jsx'
import { createLineGeometry, PALETTE, useDispose } from '../utils/threeHelpers.js'

const NODES = [
  { id: 'root', pos: [0, 2.6, 0], label: 'Glucose > 127?', color: PALETTE.indigo },
  { id: 'l1', pos: [-2.4, 0.6, 0], label: 'Age > 28?', color: PALETTE.teal },
  { id: 'r1', pos: [2.4, 0.6, 0], label: 'BMI > 30?', color: PALETTE.amber },
  { id: 'll', pos: [-3.6, -1.6, 0], label: 'Low Risk', leaf: true, color: PALETTE.teal },
  { id: 'lr', pos: [-1.2, -1.6, 0], label: 'Borderline', leaf: true, color: PALETTE.tealSoft },
  { id: 'rl', pos: [1.2, -1.6, 0], label: 'Moderate', leaf: true, color: PALETTE.indigo },
  { id: 'rr', pos: [3.6, -1.6, 0], label: 'High Risk', leaf: true, color: PALETTE.amber },
]

const EDGES = [
  [0, 1],
  [0, 2],
  [1, 3],
  [1, 4],
  [2, 5],
  [2, 6],
]

const PATHS = [
  [0, 2, 6],
  [0, 1, 3],
  [0, 2, 5],
  [0, 1, 4],
]

/**
 * Slide 9: 3D Decision Tree with a glowing ball travelling root to leaf.
 */
export function DecisionTreeScene({ active, calmMode }) {
  const ballRef = useRef(null)
  const tRef = useRef(0)

  const { edgeGeo, edgeMat } = useMemo(() => {
    const verts = []
    for (const [a, b] of EDGES) {
      verts.push(NODES[a].pos, NODES[b].pos)
    }
    return {
      edgeGeo: createLineGeometry(verts),
      edgeMat: new THREE.LineBasicMaterial({ color: PALETTE.slate, transparent: true, opacity: 0.75 }),
    }
  }, [])

  useDispose(useMemo(() => [edgeGeo, edgeMat], [edgeGeo, edgeMat]))

  useFrame((_, rawDelta) => {
    if (!active || !ballRef.current) return
    if (!calmMode) {
      tRef.current += Math.min(rawDelta, 0.05) * 0.55
    }
    const cycle = calmMode ? 0.65 : tRef.current
    const pathIdx = Math.floor(cycle) % PATHS.length
    const frac = cycle % 1
    const path = PATHS[pathIdx]

    const seg = frac < 0.5 ? 0 : 1
    const localT = (frac - seg * 0.5) * 2
    const from = NODES[path[seg]].pos
    const to = NODES[path[seg + 1]].pos

    ballRef.current.position.set(
      THREE.MathUtils.lerp(from[0], to[0], localT),
      THREE.MathUtils.lerp(from[1], to[1], localT),
      0.45,
    )
  })

  return (
    <group>
      <lineSegments geometry={edgeGeo} material={edgeMat} />

      {NODES.map((n) => (
        <group key={n.id} position={n.pos}>
          <mesh>
            {n.leaf ? (
              <boxGeometry args={[0.92, 0.62, 0.62]} />
            ) : (
              <octahedronGeometry args={[0.55, 0]} />
            )}
            <meshStandardMaterial
              color={n.color}
              emissive={n.color}
              emissiveIntensity={0.35}
              roughness={0.3}
            />
          </mesh>
          <Label3D
            text={n.label}
            position={[0, n.leaf ? -0.78 : 0.9, 0]}
            border={n.color}
            scale={0.68}
          />
        </group>
      ))}

      {/* Travelling decision ball */}
      <mesh ref={ballRef} position={[0, 2.6, 0.45]}>
        <sphereGeometry args={[0.25, 20, 20]} />
        <meshStandardMaterial color="#ffffff" emissive={PALETTE.amberSoft} emissiveIntensity={1.6} />
      </mesh>
    </group>
  )
}
