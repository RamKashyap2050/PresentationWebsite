import { useMemo, useRef } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { CameraRig } from './CameraRig.jsx'
import { SLIDES, SLIDE_SPACING } from './slides.js'
import { SCENE_COMPONENTS } from './scenes/index.js'
import { createRng, PALETTE, useDispose } from './utils/threeHelpers.js'

function StarField({ currentIndex, calmMode }) {
  const pointsRef = useRef(null)

  const { geometry, material } = useMemo(() => {
    const rng = createRng(2026)
    const count = 1400
    const positions = new Float32Array(count * 3)
    const colors = new Float32Array(count * 3)
    const cTeal = new THREE.Color(PALETTE.teal)
    const cIndigo = new THREE.Color(PALETTE.indigo)
    const cAmber = new THREE.Color(PALETTE.amber)
    const cWhite = new THREE.Color('#dbe8ff')

    const totalSpan = SLIDES.length * SLIDE_SPACING + 160
    for (let i = 0; i < count; i++) {
      positions[i * 3] = -80 + rng() * totalSpan
      positions[i * 3 + 1] = (rng() - 0.5) * 65
      positions[i * 3 + 2] = -38 + rng() * 34

      const pick = rng()
      const c = pick < 0.65 ? cWhite : pick < 0.8 ? cTeal : pick < 0.93 ? cIndigo : cAmber
      colors[i * 3] = c.r
      colors[i * 3 + 1] = c.g
      colors[i * 3 + 2] = c.b
    }

    const geo = new THREE.BufferGeometry()
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3))
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3))

    const mat = new THREE.PointsMaterial({
      size: 0.22,
      vertexColors: true,
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
      sizeAttenuation: true,
    })

    return { geometry: geo, material: mat }
  }, [])

  useDispose(useMemo(() => [geometry, material], [geometry, material]))

  useFrame((_, delta) => {
    if (!pointsRef.current || calmMode) return
    pointsRef.current.rotation.z = Math.sin(performance.now() * 0.00004) * 0.02
    pointsRef.current.position.y = Math.sin(performance.now() * 0.0002 + currentIndex) * 0.35
    void delta
  })

  return <points ref={pointsRef} geometry={geometry} material={material} frustumCulled={false} />
}

function AmbientStageLights({ currentIndex }) {
  const groupRef = useRef(null)
  const targetX = currentIndex * SLIDE_SPACING

  useFrame((_, rawDelta) => {
    if (!groupRef.current) return
    const alpha = 1 - Math.exp(-6 * Math.min(rawDelta, 0.05))
    groupRef.current.position.x = THREE.MathUtils.lerp(groupRef.current.position.x, targetX, alpha)
  })

  return (
    <group ref={groupRef} position={[targetX, 0, 0]}>
      <ambientLight intensity={0.62} color="#b8c8f0" />
      <directionalLight position={[8, 12, 14]} intensity={1.35} color="#ffffff" />
      <pointLight position={[-7, 5, 8]} intensity={1.4} distance={36} color={PALETTE.teal} />
      <pointLight position={[7, -4, 9]} intensity={1.15} distance={36} color={PALETTE.amber} />
      <pointLight position={[0, 8, -8]} intensity={0.9} distance={32} color={PALETTE.indigo} />
    </group>
  )
}

export function Stage({
  index,
  calmMode,
  interactiveProps,
  onContextLost,
}) {
  const sceneGroupRefs = useRef({})

  // Only render scenes within 1 step of the current slide
  const mountedIndices = useMemo(() => {
    const list = []
    for (let i = Math.max(0, index - 1); i <= Math.min(SLIDES.length - 1, index + 1); i++) {
      list.push(i)
    }
    return list
  }, [index])

  return (
    <div className="talk-stage" aria-hidden="true">
      <Canvas
        dpr={[1, 2]}
        camera={{ fov: 42, near: 0.1, far: 160, position: [index * SLIDE_SPACING, 2, 16] }}
        gl={{ antialias: true, powerPreference: 'high-performance', alpha: false }}
        onCreated={({ gl }) => {
          gl.domElement.addEventListener(
            'webglcontextlost',
            (e) => {
              e.preventDefault()
              onContextLost?.()
            },
            false,
          )
        }}
      >
        <color attach="background" args={[PALETTE.bg]} />
        <fog attach="fog" args={[PALETTE.bg, 26, 72]} />

        <AmbientStageLights currentIndex={index} />
        <StarField currentIndex={index} calmMode={calmMode} />
        <CameraRig index={index} calmMode={calmMode} sceneGroupRefs={sceneGroupRefs} />

        {mountedIndices.map((slideIdx) => {
          const slide = SLIDES[slideIdx]
          const SceneComp = SCENE_COMPONENTS[slide.id]
          if (!SceneComp) return null
          const active = slideIdx === index
          return (
            <group
              key={slide.id}
              position={[slideIdx * SLIDE_SPACING, 0, 0]}
              ref={(el) => {
                if (el) {
                  sceneGroupRefs.current[slideIdx] = el
                } else {
                  delete sceneGroupRefs.current[slideIdx]
                }
              }}
            >
              <SceneComp
                active={active}
                calmMode={calmMode}
                {...interactiveProps}
              />
            </group>
          )
        })}
      </Canvas>
    </div>
  )
}
