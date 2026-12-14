import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { Label3D } from '../utils/Label3D.jsx'
import { createLineGeometry, createRng, PALETTE, useDispose } from '../utils/threeHelpers.js'

/**
 * Slide 6: 3D scatter, best-fit line, and vertical residual error segments.
 */
export function RegressionScene({ active, calmMode }) {
  const groupRef = useRef(null)

  const { points, residualGeo, resMat } = useMemo(() => {
    const rng = createRng(606)
    const pts = []
    const resVerts = []
    const slope = 0.58
    const intercept = -0.1

    for (let i = 0; i < 28; i++) {
      const x = -3.6 + (i / 27) * 7.2 + (rng() - 0.5) * 0.25
      const z = (rng() - 0.5) * 2.4
      const yHat = slope * x + intercept
      const err = (rng() - 0.5) * 2.1
      const y = yHat + err
      pts.push({ x, y, z, yHat })
      resVerts.push([x, y, z], [x, yHat, z])
    }

    const rGeo = createLineGeometry(resVerts)
    const eMat = new THREE.LineBasicMaterial({ color: PALETTE.amber, transparent: true, opacity: 0.9 })

    return { points: pts, residualGeo: rGeo, resMat: eMat }
  }, [])

  useDispose(useMemo(() => [residualGeo, resMat], [residualGeo, resMat]))

  useFrame((_, rawDelta) => {
    if (!active || calmMode || !groupRef.current) return
    groupRef.current.rotation.y = Math.sin(performance.now() * 0.00045) * 0.32
    void rawDelta
  })

  return (
    <group ref={groupRef}>
      {/* Floor grid hint */}
      <mesh position={[0, -2.55, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[9, 4.4]} />
        <meshBasicMaterial color={PALETTE.navyLight} transparent opacity={0.45} side={THREE.DoubleSide} />
      </mesh>

      {/* Best-fit cylinder tube for thick visibility on projectors */}
      <mesh position={[0, -0.1, 0]} rotation={[0, 0, Math.atan(0.58) - Math.PI / 2]}>
        <cylinderGeometry args={[0.075, 0.075, 9.2, 16]} />
        <meshStandardMaterial color={PALETTE.teal} emissive={PALETTE.teal} emissiveIntensity={0.9} />
      </mesh>

      {/* Scatter points */}
      {points.map((p, idx) => (
        <mesh key={idx} position={[p.x, p.y, p.z]}>
          <sphereGeometry args={[0.14, 14, 14]} />
          <meshStandardMaterial color={PALETTE.white} emissive={PALETTE.indigo} emissiveIntensity={0.45} />
        </mesh>
      ))}

      {/* Vertical residual error segments */}
      <lineSegments geometry={residualGeo} material={resMat} />

      <Label3D text="Best-fit line ŷ" position={[2.8, 2.35, 0]} color={PALETTE.tealSoft} border={PALETTE.teal} scale={0.78} />
      <Label3D text="Residuals (y − ŷ)" position={[-2.2, -2.3, 1.3]} color={PALETTE.amberSoft} border={PALETTE.amber} scale={0.78} />
    </group>
  )
}
