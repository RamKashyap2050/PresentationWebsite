import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { Label3D } from '../utils/Label3D.jsx'
import { PALETTE, useDispose } from '../utils/threeHelpers.js'

// Quadratic ravine loss surface: L(x, z) = 0.22*x^2 + 0.08*z^2
function lossHeight(x, z) {
  return 0.22 * x * x + 0.08 * z * z - 1.9
}

function buildSurfaceGeo() {
  const seg = 36
  const size = 7.4
  const geo = new THREE.PlaneGeometry(size, size, seg, seg)
  geo.rotateX(-Math.PI / 2)
  const pos = geo.attributes.position
  const colors = new Float32Array(pos.count * 3)
  const cLow = new THREE.Color(PALETTE.teal)
  const cMid = new THREE.Color(PALETTE.indigo)
  const cHigh = new THREE.Color(PALETTE.amber)

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i)
    const z = pos.getZ(i)
    const y = lossHeight(x, z)
    pos.setY(i, y)
    const norm = THREE.MathUtils.clamp((y + 1.9) / 4.1, 0, 1)
    const c = norm < 0.5
      ? cLow.clone().lerp(cMid, norm * 2)
      : cMid.clone().lerp(cHigh, (norm - 0.5) * 2)
    colors[i * 3] = c.r
    colors[i * 3 + 1] = c.g
    colors[i * 3 + 2] = c.b
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3))
  geo.computeVertexNormals()
  return geo
}

function computeTrajectory(lr) {
  // Effective step scale tuned so lr in [0.3..10] exhibits:
  // 0.3..0.8 slow, 1.0..3.4 smooth, 3.6..5.2 damped oscillation, >5.2 wild overshoot/oscillation
  const alpha = lr * 0.44
  const pts = []
  let x = -2.85
  let z = 2.55
  pts.push([x, lossHeight(x, z) + 0.24, z])

  for (let step = 0; step < 34; step++) {
    const gx = 0.44 * x
    const gz = 0.16 * z
    let nx = x - alpha * gx
    let nz = z - alpha * gz
    // Keep wildly diverging paths bounded inside the visual surface while visibly bouncing wall-to-wall
    if (Math.abs(nx) > 3.35) nx = Math.sign(nx) * 3.35
    if (Math.abs(nz) > 3.35) nz = Math.sign(nz) * 3.35
    x = nx
    z = nz
    pts.push([x, lossHeight(x, z) + 0.24, z])
  }
  return pts
}

/**
 * Slide 14: 3D loss surface with ball & trail.
 * Interactive learning-rate slider (0.3 to 10) replays the descent so large rates oscillate!
 */
export function GradientDescentScene({ active, calmMode, learningRate = 1.2, gdReplayKey = 0 }) {
  const ballRef = useRef(null)
  const animRef = useRef({ progress: 0, lastKey: -1, lastLr: -1 })

  const surfaceGeo = useMemo(() => buildSurfaceGeo(), [])

  const { trajectory, trailGeo, trailMat } = useMemo(() => {
    const pts = computeTrajectory(learningRate)
    const geo = new THREE.BufferGeometry()
    const positions = new Float32Array(pts.length * 3)
    for (let i = 0; i < pts.length; i++) {
      positions[i * 3] = pts[i][0]
      positions[i * 3 + 1] = pts[i][1]
      positions[i * 3 + 2] = pts[i][2]
    }
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3))
    const color = learningRate > 4.5 ? PALETTE.rose : learningRate > 3.4 ? PALETTE.amber : PALETTE.tealSoft
    const mat = new THREE.LineBasicMaterial({ color })
    return { trajectory: pts, trailGeo: geo, trailMat: mat }
  }, [learningRate])

  useDispose(useMemo(() => [surfaceGeo], [surfaceGeo]))
  useDispose(useMemo(() => [trailGeo, trailMat], [trailGeo, trailMat]))

  useFrame((_, rawDelta) => {
    if (!active || !ballRef.current) return
    const state = animRef.current
    if (state.lastKey !== gdReplayKey || state.lastLr !== learningRate) {
      state.lastKey = gdReplayKey
      state.lastLr = learningRate
      state.progress = calmMode ? trajectory.length - 1 : 0
    }

    if (!calmMode) {
      const speed = 7.5
      state.progress += Math.min(rawDelta, 0.05) * speed
      if (state.progress >= trajectory.length - 1 + 8) {
        state.progress = 0
      }
    }

    const clamped = Math.min(trajectory.length - 1, state.progress)
    const idx = Math.floor(clamped)
    const nextIdx = Math.min(trajectory.length - 1, idx + 1)
    const u = clamped - idx
    const a = trajectory[idx]
    const b = trajectory[nextIdx]

    ballRef.current.position.set(
      THREE.MathUtils.lerp(a[0], b[0], u),
      THREE.MathUtils.lerp(a[1], b[1], u),
      THREE.MathUtils.lerp(a[2], b[2], u),
    )

    // Grow visible trail up to current ball position
    trailGeo.setDrawRange(0, Math.max(2, idx + 2))
  })

  const regime =
    learningRate < 0.8
      ? 'Slow crawl'
      : learningRate <= 3.4
        ? 'Smooth descent'
        : learningRate <= 5.2
          ? 'Oscillating!'
          : 'Overshooting!'

  const regimeColor =
    learningRate > 4.5 ? PALETTE.rose : learningRate > 3.4 ? PALETTE.amberSoft : PALETTE.tealSoft

  return (
    <group rotation={[0.14, -0.42, 0]}>
      {/* Loss surface */}
      <mesh geometry={surfaceGeo}>
        <meshStandardMaterial
          vertexColors
          roughness={0.45}
          metalness={0.2}
          transparent
          opacity={0.74}
          side={THREE.DoubleSide}
        />
      </mesh>
      <mesh geometry={surfaceGeo} position={[0, 0.02, 0]}>
        <meshBasicMaterial color={PALETTE.indigo} wireframe transparent opacity={0.26} />
      </mesh>

      {/* Minimum target beacon */}
      <mesh position={[0, -1.86, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.25, 0.42, 24]} />
        <meshBasicMaterial color={PALETTE.tealSoft} side={THREE.DoubleSide} />
      </mesh>

      {/* Descent trail */}
      <line geometry={trailGeo} material={trailMat} />

      {/* Rolling gradient ball */}
      <mesh ref={ballRef} position={trajectory[0]}>
        <sphereGeometry args={[0.26, 20, 20]} />
        <meshStandardMaterial color="#ffffff" emissive={regimeColor} emissiveIntensity={1.2} />
      </mesh>

      <Label3D
        text={`LR = ${learningRate.toFixed(1)} · ${regime}`}
        position={[0, 2.75, 0]}
        color={regimeColor}
        border={regimeColor}
        scale={0.84}
      />
      <Label3D text="Minimum Loss" position={[0, -2.55, 0]} border={PALETTE.teal} scale={0.68} />
    </group>
  )
}
