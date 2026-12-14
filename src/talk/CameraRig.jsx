import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { SLIDES, SLIDE_SPACING } from './slides.js'

const DESKTOP_BREAKPOINT = 860
const PANEL_WIDTH_FRAC = 0.45
const BOTTOM_BAR_DESKTOP = 56
const MOBILE_PANEL_FRAC = 0.48
const BOTTOM_BAR_MOBILE = 52

/**
 * Damped camera rig that travels between slide stations (x = index * 70),
 * shifts the projection center into the free area via camera.setViewOffset,
 * and auto-fits camera distance to each scene's bounding box.
 */
export function CameraRig({ index, calmMode, sceneGroupRefs }) {
  const initializedRef = useRef(false)
  const lookTargetRef = useRef(new THREE.Vector3(index * SLIDE_SPACING, 0, 0))
  const lastViewKeyRef = useRef('')
  const measuredBoundsRef = useRef(new Map())
  const tempBoxRef = useRef(new THREE.Box3())
  const tempSizeRef = useRef(new THREE.Vector3())
  const tempCenterRef = useRef(new THREE.Vector3())

  useFrame((state, rawDelta) => {
    const { camera, size } = state
    const W = Math.max(1, size.width)
    const H = Math.max(1, size.height)
    const isNarrow = W < DESKTOP_BREAKPOINT

    // 1. Shift viewport center into free area (right of panel on desktop, above panel on mobile)
    const freeW = isNarrow ? W : W * (1 - PANEL_WIDTH_FRAC)
    const freeH = isNarrow
      ? Math.max(180, H * (1 - MOBILE_PANEL_FRAC) - BOTTOM_BAR_MOBILE)
      : Math.max(240, H - BOTTOM_BAR_DESKTOP)

    const offsetX = isNarrow ? 0 : -(PANEL_WIDTH_FRAC * W) / 2
    const offsetY = isNarrow
      ? (H - freeH) / 2
      : BOTTOM_BAR_DESKTOP / 2

    const viewKey = `${W}x${H}:${isNarrow ? 1 : 0}`
    if (lastViewKeyRef.current !== viewKey) {
      lastViewKeyRef.current = viewKey
      camera.setViewOffset(W, H, offsetX, offsetY, W, H)
      camera.updateProjectionMatrix()
    }

    // 2. Determine bounding box for active scene (combine measured Box3 with slide nominal bounds)
    const slide = SLIDES[index]
    const [nomX, nomY, nomZ] = slide.bounds || [10, 7, 6]
    let fitX = nomX
    let fitY = nomY
    let fitZ = nomZ
    let centerY = 0

    const groupObj = sceneGroupRefs.current[index]
    if (groupObj && !measuredBoundsRef.current.has(index)) {
      const box = tempBoxRef.current.setFromObject(groupObj)
      if (!box.isEmpty()) {
        const measured = box.getSize(tempSizeRef.current)
        const ctr = box.getCenter(tempCenterRef.current)
        // Clamp measured size around nominal bounds so orbiting particles never over-zoom out
        const clampedX = Math.max(nomX * 0.85, Math.min(nomX * 1.25, measured.x))
        const clampedY = Math.max(nomY * 0.85, Math.min(nomY * 1.25, measured.y))
        const clampedZ = Math.max(nomZ * 0.85, Math.min(nomZ * 1.25, measured.z))
        const clampedCtrY = Math.max(-1.0, Math.min(1.0, ctr.y))
        measuredBoundsRef.current.set(index, {
          x: clampedX,
          y: clampedY,
          z: clampedZ,
          cy: clampedCtrY,
        })
      }
    }

    const cached = measuredBoundsRef.current.get(index)
    if (cached) {
      fitX = cached.x
      fitY = cached.y
      fitZ = cached.z
      centerY = cached.cy
    }

    // 3. Auto-fit camera distance to free area dimensions so nothing crops at 1280x720, 1920x1080, or mobile
    const vFovRad = THREE.MathUtils.degToRad(camera.fov || 42)
    const tanHalfFov = Math.tan(vFovRad / 2)
    const pad = isNarrow ? 1.32 : 1.24

    const distV = (fitY * pad) / (2 * tanHalfFov * (freeH / H)) + fitZ * 0.5
    const distH = (fitX * pad) / (2 * tanHalfFov * (freeW / H)) + fitZ * 0.5
    const dist = Math.max(distV, distH, 8.5)

    const stationX = index * SLIDE_SPACING
    const targetCamX = stationX
    const targetCamY = centerY + dist * 0.14
    const targetCamZ = dist

    const delta = Math.min(rawDelta, 0.05)

    if (calmMode || !initializedRef.current) {
      camera.position.set(targetCamX, targetCamY, targetCamZ)
      lookTargetRef.current.set(stationX, centerY, 0)
      initializedRef.current = true
    } else {
      const alpha = 1 - Math.exp(-5.5 * delta)
      camera.position.x = THREE.MathUtils.lerp(camera.position.x, targetCamX, alpha)
      camera.position.y = THREE.MathUtils.lerp(camera.position.y, targetCamY, alpha)
      camera.position.z = THREE.MathUtils.lerp(camera.position.z, targetCamZ, alpha)
      lookTargetRef.current.x = THREE.MathUtils.lerp(lookTargetRef.current.x, stationX, alpha)
      lookTargetRef.current.y = THREE.MathUtils.lerp(lookTargetRef.current.y, centerY, alpha)
      lookTargetRef.current.z = THREE.MathUtils.lerp(lookTargetRef.current.z, 0, alpha)
    }

    camera.lookAt(lookTargetRef.current)
  })

  return null
}
