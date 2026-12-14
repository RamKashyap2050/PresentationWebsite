import { useEffect, useMemo } from 'react'
import * as THREE from 'three'

/**
 * Crisp high-DPI CanvasTexture sprite label for 3D scenes.
 * Works 100% offline with zero network font requests and disposes cleanly on unmount.
 */
export function Label3D({
  text,
  position = [0, 0, 0],
  color = '#eef4ff',
  bg = 'rgba(8, 14, 34, 0.84)',
  border = 'rgba(25, 195, 170, 0.45)',
  scale = 1,
  fontSize = 44,
  subtext = '',
}) {
  const { texture, aspect } = useMemo(() => {
    const canvas = document.createElement('canvas')
    const ctx = canvas.getContext('2d')
    const padX = 36
    const padY = 20
    const mainFont = `700 ${fontSize}px "Sora", "DM Sans", system-ui, -apple-system, sans-serif`
    const subFont = `500 ${Math.round(fontSize * 0.66)}px "DM Sans", system-ui, -apple-system, sans-serif`

    ctx.font = mainFont
    const mainWidth = ctx.measureText(text).width
    let subWidth = 0
    if (subtext) {
      ctx.font = subFont
      subWidth = ctx.measureText(subtext).width
    }

    const contentW = Math.max(mainWidth, subWidth)
    const w = Math.ceil(contentW + padX * 2)
    const lineH = fontSize * 1.25
    const h = Math.ceil(padY * 2 + lineH + (subtext ? fontSize * 0.9 : 0))

    canvas.width = Math.max(64, w)
    canvas.height = Math.max(48, h)

    // Rounded pill background
    const r = 18
    ctx.clearRect(0, 0, canvas.width, canvas.height)
    ctx.beginPath()
    ctx.roundRect(3, 3, canvas.width - 6, canvas.height - 6, r)
    ctx.fillStyle = bg
    ctx.fill()
    if (border) {
      ctx.lineWidth = 3
      ctx.strokeStyle = border
      ctx.stroke()
    }

    // Main label
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.font = mainFont
    ctx.fillStyle = color
    const mainY = subtext ? padY + lineH * 0.52 : canvas.height / 2 + 1
    ctx.fillText(text, canvas.width / 2, mainY)

    if (subtext) {
      ctx.font = subFont
      ctx.fillStyle = '#b9c8e8'
      ctx.fillText(subtext, canvas.width / 2, padY + lineH + fontSize * 0.42)
    }

    const tex = new THREE.CanvasTexture(canvas)
    tex.colorSpace = THREE.SRGBColorSpace
    tex.minFilter = THREE.LinearFilter
    tex.magFilter = THREE.LinearFilter
    tex.generateMipmaps = false
    tex.needsUpdate = true

    return { texture: tex, aspect: canvas.width / canvas.height }
  }, [text, subtext, color, bg, border, fontSize])

  useEffect(() => {
    return () => {
      texture.dispose()
    }
  }, [texture])

  const height = (subtext ? 0.92 : 0.62) * scale
  const width = height * aspect

  return (
    <sprite position={position} scale={[width, height, 1]}>
      <spriteMaterial map={texture} transparent depthWrite={false} />
    </sprite>
  )
}
