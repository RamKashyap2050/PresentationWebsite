import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { Label3D } from '../utils/Label3D.jsx'
import { PALETTE } from '../utils/threeHelpers.js'

/**
 * Slide 20: Trained model orb -> serialized file cube travelling to a server rack.
 */
export function SerializationScene({ active, calmMode }) {
  const cubeRef = useRef(null)
  const orbRef = useRef(null)
  const tRef = useRef(0)

  useFrame((_, rawDelta) => {
    if (!active) return
    const dt = Math.min(rawDelta, 0.05)
    if (!calmMode) {
      tRef.current = (tRef.current + dt * 0.42) % 1
    }
    const u = calmMode ? 0.5 : tRef.current
    if (cubeRef.current) {
      cubeRef.current.position.x = -3.0 + u * 6.0
      cubeRef.current.position.y = Math.sin(u * Math.PI) * 0.65
      cubeRef.current.rotation.y = u * Math.PI * 2
    }
    if (orbRef.current && !calmMode) {
      orbRef.current.rotation.y += dt * 0.6
    }
  })

  return (
    <group>
      {/* Left: Trained model orb */}
      <group position={[-4.1, 0, 0]}>
        <mesh ref={orbRef}>
          <icosahedronGeometry args={[1.15, 1]} />
          <meshStandardMaterial color={PALETTE.teal} emissive={PALETTE.teal} emissiveIntensity={0.45} wireframe />
        </mesh>
        <mesh>
          <sphereGeometry args={[0.7, 24, 24]} />
          <meshStandardMaterial color={PALETTE.tealSoft} emissive={PALETTE.teal} emissiveIntensity={0.75} />
        </mesh>
        <Label3D text="Trained Model" subtext="Weights + Scaler" position={[0, -2.0, 0]} border={PALETTE.teal} scale={0.76} />
      </group>

      {/* Track */}
      <mesh position={[0, -0.35, 0]}>
        <boxGeometry args={[6.4, 0.1, 0.3]} />
        <meshStandardMaterial color={PALETTE.navyLight} emissive={PALETTE.indigo} emissiveIntensity={0.4} />
      </mesh>

      {/* Travelling artifact file cube */}
      <group ref={cubeRef} position={[0, 0.45, 0]}>
        <mesh>
          <boxGeometry args={[0.92, 0.92, 0.92]} />
          <meshStandardMaterial color={PALETTE.amber} emissive={PALETTE.amber} emissiveIntensity={0.55} />
        </mesh>
        <Label3D text=".joblib / .onnx" position={[0, 1.0, 0]} color={PALETTE.amberSoft} border={PALETTE.amber} scale={0.68} />
      </group>

      {/* Right: Production server rack */}
      <group position={[4.1, 0, 0]}>
        <mesh>
          <boxGeometry args={[1.8, 3.2, 1.5]} />
          <meshStandardMaterial color={PALETTE.navyLight} roughness={0.35} metalness={0.5} />
        </mesh>
        {[-0.95, -0.32, 0.32, 0.95].map((y, idx) => (
          <group key={idx} position={[0, y, 0.78]}>
            <mesh>
              <boxGeometry args={[1.4, 0.36, 0.08]} />
              <meshStandardMaterial color="#101a38" />
            </mesh>
            <mesh position={[0.48, 0, 0.06]}>
              <sphereGeometry args={[0.075, 10, 10]} />
              <meshStandardMaterial
                color={idx % 2 === 0 ? PALETTE.tealSoft : PALETTE.amberSoft}
                emissive={idx % 2 === 0 ? PALETTE.teal : PALETTE.amber}
                emissiveIntensity={1.4}
              />
            </mesh>
          </group>
        ))}
        <Label3D text="Server Rack" subtext="Pinned runtime" position={[0, -2.3, 0]} border={PALETTE.indigo} scale={0.76} />
      </group>
    </group>
  )
}
