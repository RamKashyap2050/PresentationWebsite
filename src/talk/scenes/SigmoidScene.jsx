import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { Label3D } from '../utils/Label3D.jsx'
import { PALETTE, sigmoid, SIGMOID_POINTS, useDispose } from '../utils/threeHelpers.js'

/**
 * Slide 8: S-curve with movable threshold plane.
 * Interactive threshold slider dynamically recolours predicted class points!
 */
export function SigmoidScene({ active, calmMode, sigmoidThreshold = 0.5 }) {
  const groupRef = useRef(null)
  const planeRef = useRef(null)

  const { curveTubeGeo } = useMemo(() => {
    const pts = []
    for (let i = 0; i <= 80; i++) {
      const z = -4.4 + (i / 80) * 8.8
      const y = (sigmoid(z) - 0.5) * 4.4
      pts.push(new THREE.Vector3(z, y, 0))
    }
    const curve = new THREE.CatmullRomCurve3(pts)
    const tube = new THREE.TubeGeometry(curve, 80, 0.085, 12, false)
    return { curveTubeGeo: tube }
  }, [])

  useDispose(useMemo(() => [curveTubeGeo], [curveTubeGeo]))

  const thresholdY = (sigmoidThreshold - 0.5) * 4.4

  useFrame((_, rawDelta) => {
    if (!active) return
    if (planeRef.current) {
      const target = thresholdY
      planeRef.current.position.y = calmMode
        ? target
        : THREE.MathUtils.lerp(planeRef.current.position.y, target, 1 - Math.exp(-12 * Math.min(rawDelta, 0.05)))
    }
    if (groupRef.current && !calmMode) {
      groupRef.current.rotation.y = Math.sin(performance.now() * 0.00035) * 0.15
    }
  })

  return (
    <group ref={groupRef}>
      {/* Horizontal axis at p=0 and p=1 */}
      <mesh position={[0, -2.2, 0]}>
        <boxGeometry args={[9.0, 0.06, 0.06]} />
        <meshBasicMaterial color={PALETTE.slate} transparent opacity={0.4} />
      </mesh>
      <mesh position={[0, 2.2, 0]}>
        <boxGeometry args={[9.0, 0.06, 0.06]} />
        <meshBasicMaterial color={PALETTE.slate} transparent opacity={0.4} />
      </mesh>

      {/* Sigmoid curve tube */}
      <mesh geometry={curveTubeGeo}>
        <meshStandardMaterial color={PALETTE.indigo} emissive={PALETTE.indigo} emissiveIntensity={0.6} />
      </mesh>

      {/* Movable threshold decision plane */}
      <group ref={planeRef} position={[0, thresholdY, 0]}>
        <mesh rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[9.0, 2.8]} />
          <meshStandardMaterial
            color={PALETTE.amber}
            emissive={PALETTE.amber}
            emissiveIntensity={0.35}
            transparent
            opacity={0.26}
            side={THREE.DoubleSide}
          />
        </mesh>
        <mesh position={[0, 0, 1.4]}>
          <boxGeometry args={[9.0, 0.06, 0.06]} />
          <meshStandardMaterial color={PALETTE.amberSoft} emissive={PALETTE.amber} emissiveIntensity={1.1} />
        </mesh>
        <Label3D
          text={`Threshold = ${sigmoidThreshold.toFixed(2)}`}
          position={[3.4, 0.45, 1.45]}
          color={PALETTE.amberSoft}
          border={PALETTE.amber}
          scale={0.74}
        />
      </group>

      {/* Patient points recoloured live by threshold */}
      {SIGMOID_POINTS.map((pt, idx) => {
        const y = (pt.prob - 0.5) * 4.4
        const predictedPositive = pt.prob >= sigmoidThreshold
        const col = predictedPositive ? PALETTE.amber : PALETTE.teal
        return (
          <mesh key={idx} position={[pt.z, y, pt.jitterZ]}>
            <sphereGeometry args={[0.145, 14, 14]} />
            <meshStandardMaterial color={col} emissive={col} emissiveIntensity={0.55} />
          </mesh>
        )
      })}

      <Label3D text="P = 1.0 (High Risk)" position={[-3.3, 2.55, 0]} color={PALETTE.amberSoft} border={PALETTE.amber} scale={0.68} />
      <Label3D text="P = 0.0 (Low Risk)" position={[-3.3, -2.6, 0]} color={PALETTE.tealSoft} border={PALETTE.teal} scale={0.68} />
    </group>
  )
}
