import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { Label3D } from '../utils/Label3D.jsx'
import { createLineGeometry, PALETTE, useDispose } from '../utils/threeHelpers.js'

const LAYERS = [4, 6, 6, 1]
const LAYER_X = [-3.6, -1.2, 1.2, 3.6]
const LAYER_NAMES = ['Input (4)', 'Hidden (6)', 'Hidden (6)', 'Output (1)']
const LAYER_COLORS = [PALETTE.teal, PALETTE.indigo, PALETTE.indigo, PALETTE.amber]

/**
 * Slide 13: 4-6-6-1 multilayer perceptron with travelling forward pulses.
 */
export function NetworkScene({ active, calmMode }) {
  const pulseRefs = useRef([])
  const tRef = useRef(0)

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

    // Create 12 travelling signal paths through the network
    const paths = []
    for (let p = 0; p < 12; p++) {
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
      edgeMat: new THREE.LineBasicMaterial({ color: PALETTE.indigo, transparent: true, opacity: 0.25 }),
      pulsePaths: paths,
    }
  }, [])

  useDispose(useMemo(() => [edgeGeo, edgeMat], [edgeGeo, edgeMat]))

  useFrame((_, rawDelta) => {
    if (!active) return
    if (!calmMode) {
      tRef.current += Math.min(rawDelta, 0.05) * 0.55
    }
    const baseT = calmMode ? 0.5 : tRef.current

    pulsePaths.forEach((path, idx) => {
      const mesh = pulseRefs.current[idx]
      if (!mesh) return
      const prog = (baseT + idx / pulsePaths.length) % 1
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
          <sphereGeometry args={[0.11, 10, 10]} />
          <meshStandardMaterial color="#ffffff" emissive={PALETTE.tealSoft} emissiveIntensity={1.6} />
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
    </group>
  )
}
