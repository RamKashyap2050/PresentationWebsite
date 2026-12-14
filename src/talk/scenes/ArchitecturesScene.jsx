import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { Label3D } from '../utils/Label3D.jsx'
import { PALETTE } from '../utils/threeHelpers.js'

/**
 * Slide 16: Three architectures side by side — CNN (stacked feature maps), RNN (loop), LSTM (gated cell).
 */
export function ArchitecturesScene({ active, calmMode }) {
  const cnnScanRef = useRef(null)
  const rnnLoopRef = useRef(null)
  const lstmGateRef = useRef(null)
  const tRef = useRef(0)

  useFrame((_, rawDelta) => {
    if (!active || calmMode) return
    tRef.current += Math.min(rawDelta, 0.05)
    if (cnnScanRef.current) {
      cnnScanRef.current.position.y = Math.sin(tRef.current * 2.2) * 0.55
    }
    if (rnnLoopRef.current) {
      rnnLoopRef.current.rotation.z -= Math.min(rawDelta, 0.05) * 1.4
    }
    if (lstmGateRef.current) {
      lstmGateRef.current.position.x = -0.85 + ((tRef.current * 0.9) % 1.7)
    }
  })

  return (
    <group>
      {/* 1. CNN: Stacked image feature maps shrinking deeper */}
      <group position={[-4.0, 0, 0]}>
        {[0, 1, 2, 3].map((i) => {
          const s = 2.0 - i * 0.36
          return (
            <mesh key={i} position={[0, 0, -0.9 + i * 0.6]}>
              <boxGeometry args={[s, s, 0.16]} />
              <meshStandardMaterial
                color={PALETTE.teal}
                emissive={PALETTE.teal}
                emissiveIntensity={0.22 + i * 0.1}
                transparent
                opacity={0.78}
              />
            </mesh>
          )
        })}
        <mesh ref={cnnScanRef} position={[0, 0, 1.1]}>
          <boxGeometry args={[0.75, 0.75, 0.2]} />
          <meshBasicMaterial color={PALETTE.amberSoft} wireframe />
        </mesh>
        <Label3D text="CNN" subtext="Images & grids" position={[0, -2.05, 0]} color={PALETTE.tealSoft} border={PALETTE.teal} scale={0.78} />
      </group>

      {/* 2. RNN: Recurrent loop */}
      <group position={[0, 0, 0]}>
        <mesh>
          <boxGeometry args={[1.3, 1.3, 1.3]} />
          <meshStandardMaterial color={PALETTE.indigo} emissive={PALETTE.indigo} emissiveIntensity={0.35} />
        </mesh>
        <group ref={rnnLoopRef} position={[0, 1.15, 0]}>
          <mesh>
            <torusGeometry args={[0.85, 0.09, 14, 48]} />
            <meshStandardMaterial color={PALETTE.indigo} emissive={PALETTE.indigo} emissiveIntensity={0.85} />
          </mesh>
          <mesh position={[0.85, 0, 0]}>
            <sphereGeometry args={[0.18, 14, 14]} />
            <meshStandardMaterial color="#ffffff" emissive={PALETTE.tealSoft} emissiveIntensity={1.4} />
          </mesh>
        </group>
        <Label3D text="RNN" subtext="Step-by-step state" position={[0, -2.05, 0]} color="#c6ceff" border={PALETTE.indigo} scale={0.78} />
      </group>

      {/* 3. LSTM: Cell conveyor belt + 3 gates (Forget, Input, Output) */}
      <group position={[4.0, 0, 0]}>
        {/* Cell state highway */}
        <mesh position={[0, 0.95, 0]}>
          <boxGeometry args={[2.3, 0.24, 0.24]} />
          <meshStandardMaterial color={PALETTE.amber} emissive={PALETTE.amber} emissiveIntensity={0.75} />
        </mesh>
        <mesh ref={lstmGateRef} position={[0, 0.95, 0.26]}>
          <sphereGeometry args={[0.17, 14, 14]} />
          <meshStandardMaterial color="#ffffff" emissive={PALETTE.amberSoft} emissiveIntensity={1.5} />
        </mesh>
        {/* Three gates */}
        {[-0.75, 0, 0.75].map((gx, i) => (
          <mesh key={i} position={[gx, -0.1, 0]}>
            <cylinderGeometry args={[0.28, 0.28, 1.05, 16]} />
            <meshStandardMaterial
              color={i === 0 ? PALETTE.rose : i === 1 ? PALETTE.teal : PALETTE.amber}
              emissive={i === 0 ? PALETTE.rose : i === 1 ? PALETTE.teal : PALETTE.amber}
              emissiveIntensity={0.38}
            />
          </mesh>
        ))}
        <Label3D text="LSTM" subtext="Long memory gates" position={[0, -2.05, 0]} color={PALETTE.amberSoft} border={PALETTE.amber} scale={0.78} />
      </group>
    </group>
  )
}
