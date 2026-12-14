import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { Label3D } from '../utils/Label3D.jsx'
import { createRng, PALETTE, useDispose } from '../utils/threeHelpers.js'

function bowlY(x, z) {
  return 0.2 * x * x + 0.09 * z * z - 1.85
}

function buildBowlGeo() {
  const geo = new THREE.PlaneGeometry(7.2, 7.2, 32, 32)
  geo.rotateX(-Math.PI / 2)
  const pos = geo.attributes.position
  for (let i = 0; i < pos.count; i++) {
    pos.setY(i, bowlY(pos.getX(i), pos.getZ(i)))
  }
  geo.computeVertexNormals()
  return geo
}

/**
 * Slide 15: Three optimizer balls (SGD noisy, Momentum smooth, Adam adaptive) racing on the same surface.
 */
export function OptimizersScene({ active, calmMode }) {
  const sgdRef = useRef(null)
  const momRef = useRef(null)
  const adamRef = useRef(null)
  const tRef = useRef(0)

  const surfaceGeo = useMemo(() => buildBowlGeo(), [])

  const paths = useMemo(() => {
    const rng = createRng(1515)
    const steps = 60

    // SGD: noisy zig-zagging descent
    const sgd = []
    let sx = -2.9
    let sz = 2.6
    for (let i = 0; i <= steps; i++) {
      sgd.push([sx, bowlY(sx, sz) + 0.24, sz])
      sx = sx - 0.14 * (0.4 * sx) + (rng() - 0.5) * 0.42
      sz = sz - 0.14 * (0.18 * sz) + (rng() - 0.5) * 0.36
    }

    // Momentum: smooth sweeping arc with slight overshoot
    const mom = []
    let mx = -2.9
    let mz = 2.6
    let vx = 0
    let vz = 0
    for (let i = 0; i <= steps; i++) {
      mom.push([mx, bowlY(mx, mz) + 0.24, mz])
      vx = 0.82 * vx - 0.09 * (0.4 * mx)
      vz = 0.82 * vz - 0.09 * (0.18 * mz)
      mx += vx
      mz += vz
    }

    // Adam: adaptive fast direct convergence into the minimum
    const adam = []
    let ax = -2.9
    let az = 2.6
    for (let i = 0; i <= steps; i++) {
      adam.push([ax, bowlY(ax, az) + 0.24, az])
      ax *= 0.88
      az *= 0.87
    }

    return { sgd, mom, adam }
  }, [])

  useDispose(useMemo(() => [surfaceGeo], [surfaceGeo]))

  useFrame((_, rawDelta) => {
    if (!active) return
    if (!calmMode) {
      tRef.current = (tRef.current + Math.min(rawDelta, 0.05) * 12) % (paths.sgd.length + 14)
    }
    const idxF = calmMode ? 24 : Math.min(paths.sgd.length - 1, tRef.current)
    const i0 = Math.floor(idxF)
    const i1 = Math.min(paths.sgd.length - 1, i0 + 1)
    const u = idxF - i0

    const place = (ref, arr) => {
      if (!ref.current) return
      ref.current.position.set(
        THREE.MathUtils.lerp(arr[i0][0], arr[i1][0], u),
        THREE.MathUtils.lerp(arr[i0][1], arr[i1][1], u),
        THREE.MathUtils.lerp(arr[i0][2], arr[i1][2], u),
      )
    }

    place(sgdRef, paths.sgd)
    place(momRef, paths.mom)
    place(adamRef, paths.adam)
  })

  return (
    <group rotation={[0.14, -0.35, 0]}>
      <mesh geometry={surfaceGeo}>
        <meshStandardMaterial
          color={PALETTE.navyLight}
          emissive={PALETTE.indigoDeep}
          emissiveIntensity={0.28}
          transparent
          opacity={0.78}
          side={THREE.DoubleSide}
        />
      </mesh>
      <mesh geometry={surfaceGeo} position={[0, 0.02, 0]}>
        <meshBasicMaterial color={PALETTE.indigo} wireframe transparent opacity={0.28} />
      </mesh>

      {/* SGD (Noisy) */}
      <group ref={sgdRef} position={paths.sgd[24]}>
        <mesh>
          <sphereGeometry args={[0.24, 18, 18]} />
          <meshStandardMaterial color={PALETTE.amber} emissive={PALETTE.amber} emissiveIntensity={0.9} />
        </mesh>
        <Label3D text="SGD (noisy)" position={[0, 0.72, 0]} color={PALETTE.amberSoft} border={PALETTE.amber} scale={0.62} />
      </group>

      {/* Momentum (Smooth) */}
      <group ref={momRef} position={paths.mom[24]}>
        <mesh>
          <sphereGeometry args={[0.24, 18, 18]} />
          <meshStandardMaterial color={PALETTE.indigo} emissive={PALETTE.indigo} emissiveIntensity={0.9} />
        </mesh>
        <Label3D text="Momentum (smooth)" position={[0, 0.72, 0]} color="#c6ceff" border={PALETTE.indigo} scale={0.62} />
      </group>

      {/* Adam (Adaptive) */}
      <group ref={adamRef} position={paths.adam[24]}>
        <mesh>
          <sphereGeometry args={[0.26, 18, 18]} />
          <meshStandardMaterial color={PALETTE.tealSoft} emissive={PALETTE.teal} emissiveIntensity={1.0} />
        </mesh>
        <Label3D text="Adam (adaptive)" position={[0, 0.78, 0]} color={PALETTE.tealSoft} border={PALETTE.teal} scale={0.64} />
      </group>
    </group>
  )
}
