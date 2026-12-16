import { useEffect, useMemo, useRef, useState } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { Label3D } from '../utils/Label3D.jsx'
import { createRng, PALETTE, useDispose } from '../utils/threeHelpers.js'

/**
 * Slides 1 & 31: Interactive glowing wireframe icosahedron with orbiting rings,
 * drag-to-spin inertia, pointer tilt, hover glow, and click shockwave pulse.
 */
export function CoverScene({ active, calmMode }) {
  const rigRef = useRef(null)
  const coreRef = useRef(null)
  const wireRef = useRef(null)
  const innerMatRef = useRef(null)
  const ring1Ref = useRef(null)
  const ring2Ref = useRef(null)
  const ring3Ref = useRef(null)
  const particlesRef = useRef(null)
  const shockRef = useRef(null)

  const [hovered, setHovered] = useState(false)
  const [dragging, setDragging] = useState(false)
  const [amberMode, setAmberMode] = useState(false)
  const [hasInteracted, setHasInteracted] = useState(false)

  // Physics & animation state kept in refs for smooth 60fps updates
  const dragStateRef = useRef({
    active: false,
    moved: false,
    lastX: 0,
    lastY: 0,
    rotX: 0,
    rotY: 0,
    velX: 0,
    velY: 0,
  })
  const pulseRef = useRef({ active: false, progress: 1, energy: 0 })

  const { particleGeo, particleMat } = useMemo(() => {
    const rng = createRng(101)
    const count = 200
    const pos = new Float32Array(count * 3)
    const col = new Float32Array(count * 3)
    const c1 = new THREE.Color(PALETTE.teal)
    const c2 = new THREE.Color(PALETTE.amber)
    const c3 = new THREE.Color(PALETTE.indigo)

    for (let i = 0; i < count; i++) {
      const r = 2.55 + rng() * 2.15
      const theta = rng() * Math.PI * 2
      const phi = Math.acos(2 * rng() - 1)
      pos[i * 3] = r * Math.sin(phi) * Math.cos(theta)
      pos[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta)
      pos[i * 3 + 2] = r * Math.cos(phi)

      const c = i % 3 === 0 ? c1 : i % 3 === 1 ? c2 : c3
      col[i * 3] = c.r
      col[i * 3 + 1] = c.g
      col[i * 3 + 2] = c.b
    }

    const geo = new THREE.BufferGeometry()
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3))
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3))

    const mat = new THREE.PointsMaterial({
      size: 0.12,
      vertexColors: true,
      transparent: true,
      opacity: 0.92,
      depthWrite: false,
    })

    return { particleGeo: geo, particleMat: mat }
  }, [])

  useDispose(useMemo(() => [particleGeo, particleMat], [particleGeo, particleMat]))

  // Manage pointer cursor cleanly when hovering or dragging
  useEffect(() => {
    if (!active) return
    document.body.style.cursor = dragging ? 'grabbing' : hovered ? 'grab' : ''
    return () => {
      document.body.style.cursor = ''
    }
  }, [active, hovered, dragging])

  // Global pointerup / pointermove so dragging stays smooth even if pointer leaves the mesh
  useEffect(() => {
    if (!dragging) return

    const onMove = (e) => {
      const d = dragStateRef.current
      if (!d.active) return
      const dx = e.clientX - d.lastX
      const dy = e.clientY - d.lastY
      if (Math.abs(dx) > 2 || Math.abs(dy) > 2) d.moved = true
      d.lastX = e.clientX
      d.lastY = e.clientY
      d.rotY += dx * 0.011
      d.rotX = THREE.MathUtils.clamp(d.rotX + dy * 0.009, -1.2, 1.2)
      d.velY = dx * 0.016
      d.velX = dy * 0.012
    }

    const onUp = () => {
      const d = dragStateRef.current
      d.active = false
      setDragging(false)
      if (!d.moved) {
        // Pure click: trigger shockwave pulse & energy flip
        pulseRef.current = { active: true, progress: 0, energy: 1 }
        setAmberMode((prev) => !prev)
        setHasInteracted(true)
      }
    }

    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', onUp)
    return () => {
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', onUp)
    }
  }, [dragging])

  const handlePointerDown = (e) => {
    if (!active) return
    e.stopPropagation()
    const d = dragStateRef.current
    d.active = true
    d.moved = false
    d.lastX = e.clientX
    d.lastY = e.clientY
    d.velX = 0
    d.velY = 0
    setDragging(true)
    setHasInteracted(true)
  }

  useFrame((state, rawDelta) => {
    if (!active) return
    const dt = Math.min(rawDelta, 0.05)
    const d = dragStateRef.current
    const pulse = pulseRef.current

    // Inertial coasting after drag release
    if (!d.active) {
      d.rotY += d.velY
      d.rotX = THREE.MathUtils.clamp(d.rotX + d.velX, -1.2, 1.2)
      const damping = Math.exp(-3.2 * dt)
      d.velX *= damping
      d.velY *= damping
    }

    // Advance click shockwave pulse
    if (pulse.active) {
      pulse.progress = Math.min(1, pulse.progress + dt * 1.35)
      pulse.energy = Math.sin(pulse.progress * Math.PI)
      if (pulse.progress >= 1) {
        pulse.active = false
        pulse.energy = 0
      }
    }

    // Smooth pointer-follow parallax + user drag rotation on the whole rig
    if (rigRef.current) {
      const targetTiltY = d.rotY + (calmMode ? 0 : state.pointer.x * 0.35)
      const targetTiltX = d.rotX + (calmMode ? 0 : -state.pointer.y * 0.25)
      const lerpFactor = 1 - Math.exp(-8 * dt)
      rigRef.current.rotation.y = THREE.MathUtils.lerp(rigRef.current.rotation.y, targetTiltY, lerpFactor)
      rigRef.current.rotation.x = THREE.MathUtils.lerp(rigRef.current.rotation.x, targetTiltX, lerpFactor)
    }

    // Core & wireframe hover/pulse responsiveness
    const speedBoost = 1 + pulse.energy * 3.8 + (hovered ? 0.45 : 0)
    if (coreRef.current && !calmMode) {
      coreRef.current.rotation.y += dt * 0.38 * speedBoost
      coreRef.current.rotation.x += dt * 0.16 * speedBoost
    }

    if (wireRef.current) {
      const targetScale = 1.04 + (hovered ? 0.09 : 0) + pulse.energy * 0.22
      const nextScale = THREE.MathUtils.lerp(wireRef.current.scale.x, targetScale, 1 - Math.exp(-10 * dt))
      wireRef.current.scale.setScalar(nextScale)
    }

    if (innerMatRef.current) {
      const targetEmissive = 1.2 + (hovered ? 0.65 : 0) + pulse.energy * 1.4
      innerMatRef.current.emissiveIntensity = THREE.MathUtils.lerp(
        innerMatRef.current.emissiveIntensity,
        targetEmissive,
        1 - Math.exp(-10 * dt),
      )
    }

    // Orbiting rings spin faster during click burst
    if (!calmMode) {
      if (ring1Ref.current) ring1Ref.current.rotation.z += dt * 0.48 * speedBoost
      if (ring2Ref.current) ring2Ref.current.rotation.z -= dt * 0.36 * speedBoost
      if (ring3Ref.current) ring3Ref.current.rotation.y += dt * 0.32 * speedBoost
    }

    // Expanding shockwave ring mesh
    if (shockRef.current) {
      if (pulse.active) {
        shockRef.current.visible = true
        const s = 1.1 + pulse.progress * 3.4
        shockRef.current.scale.setScalar(s)
        shockRef.current.material.opacity = (1 - pulse.progress) * 0.85
      } else {
        shockRef.current.visible = false
      }
    }

    // Particle halo ripples outward during shockwave and drifts gently
    if (particlesRef.current) {
      if (!calmMode) {
        particlesRef.current.rotation.y -= dt * (0.14 + pulse.energy * 0.4)
      }
      const targetHaloScale = 1 + pulse.energy * 0.28 + (hovered ? 0.06 : 0)
      const nextHaloScale = THREE.MathUtils.lerp(
        particlesRef.current.scale.x,
        targetHaloScale,
        1 - Math.exp(-8 * dt),
      )
      particlesRef.current.scale.setScalar(nextHaloScale)
    }
  })

  const coreColor = amberMode ? PALETTE.amberSoft : PALETTE.tealSoft
  const coreEmissive = amberMode ? PALETTE.amber : PALETTE.teal
  const wireColor = amberMode ? PALETTE.amber : PALETTE.teal

  return (
    <group>
      <group ref={rigRef}>
        {/* Invisible larger hit target so grabbing & clicking feels effortless */}
        <mesh
          onPointerOver={(e) => {
            e.stopPropagation()
            setHovered(true)
          }}
          onPointerOut={() => setHovered(false)}
          onPointerDown={handlePointerDown}
        >
          <sphereGeometry args={[2.35, 18, 18]} />
          <meshBasicMaterial transparent opacity={0} depthWrite={false} />
        </mesh>

        {/* Glowing inner core + wireframe icosahedron */}
        <group ref={coreRef}>
          <mesh>
            <icosahedronGeometry args={[1.65, 1]} />
            <meshStandardMaterial
              color={PALETTE.navyLight}
              emissive={amberMode ? PALETTE.amber : PALETTE.indigoDeep}
              emissiveIntensity={amberMode ? 0.42 : 0.48}
              roughness={0.3}
              metalness={0.55}
              transparent
              opacity={0.78}
            />
          </mesh>
          <mesh ref={wireRef} scale={1.04}>
            <icosahedronGeometry args={[1.65, 1]} />
            <meshBasicMaterial color={wireColor} wireframe transparent opacity={0.92} />
          </mesh>
          <mesh>
            <sphereGeometry args={[0.74, 24, 24]} />
            <meshStandardMaterial
              ref={innerMatRef}
              color={coreColor}
              emissive={coreEmissive}
              emissiveIntensity={1.25}
              roughness={0.2}
            />
          </mesh>
        </group>

        {/* Expanding click shockwave ring */}
        <mesh ref={shockRef} visible={false}>
          <torusGeometry args={[1.2, 0.045, 12, 72]} />
          <meshBasicMaterial color={wireColor} transparent opacity={0} />
        </mesh>

        {/* Orbiting rings */}
        <group rotation={[Math.PI * 0.36, 0.2, 0]}>
          <mesh ref={ring1Ref}>
            <torusGeometry args={[2.55, 0.042, 16, 96]} />
            <meshStandardMaterial color={PALETTE.teal} emissive={PALETTE.teal} emissiveIntensity={0.85} />
          </mesh>
        </group>
        <group rotation={[-Math.PI * 0.28, 0.6, 0.35]}>
          <mesh ref={ring2Ref}>
            <torusGeometry args={[3.15, 0.036, 16, 96]} />
            <meshStandardMaterial color={PALETTE.amber} emissive={PALETTE.amber} emissiveIntensity={0.82} />
          </mesh>
        </group>
        <group rotation={[0.45, -0.5, 0.9]}>
          <mesh ref={ring3Ref}>
            <torusGeometry args={[3.65, 0.028, 16, 96]} />
            <meshStandardMaterial color={PALETTE.indigo} emissive={PALETTE.indigo} emissiveIntensity={0.72} />
          </mesh>
        </group>

        {/* Orbiting particle halo */}
        <points ref={particlesRef} geometry={particleGeo} material={particleMat} />
      </group>

      {!hasInteracted && (
        <Label3D
          text="Drag to spin · Click core to pulse"
          position={[0, -3.55, 0]}
          color={PALETTE.tealSoft}
          border="rgba(25, 195, 170, 0.4)"
          scale={0.68}
        />
      )}
    </group>
  )
}
