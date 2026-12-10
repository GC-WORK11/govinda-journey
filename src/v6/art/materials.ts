import { useMemo } from 'react'
import * as THREE from 'three'

const materialCache = new Map<string, THREE.MeshStandardMaterial>()
const textureCache = new Map<string, THREE.CanvasTexture>()
const labelMaterialCache = new Map<string, THREE.MeshBasicMaterial>()

export interface ClayMaterialOptions {
  roughness?: number
  metalness?: number
  emissive?: string
  emissiveIntensity?: number
  transparent?: boolean
  opacity?: number
  flatShading?: boolean
  vertexColors?: boolean
  side?: THREE.Side
}

/** Cached matte clay material. Reuse is deliberate: every repeated prop shares program/uniform state. */
export function clayMaterial(color: string, opts: ClayMaterialOptions = {}) {
  const key = JSON.stringify([
    color,
    opts.roughness ?? 0.93,
    opts.metalness ?? 0,
    opts.emissive ?? null,
    opts.emissiveIntensity ?? 0,
    opts.transparent ?? false,
    opts.opacity ?? 1,
    opts.flatShading ?? false,
    opts.vertexColors ?? false,
    opts.side ?? THREE.FrontSide,
  ])
  let material = materialCache.get(key)
  if (!material) {
    material = new THREE.MeshStandardMaterial({
      color,
      roughness: opts.roughness ?? 0.93,
      metalness: opts.metalness ?? 0,
      emissive: opts.emissive ?? '#000000',
      emissiveIntensity: opts.emissiveIntensity ?? 0,
      transparent: opts.transparent ?? false,
      opacity: opts.opacity ?? 1,
      flatShading: opts.flatShading ?? false,
      vertexColors: opts.vertexColors ?? false,
      side: opts.side ?? THREE.FrontSide,
    })
    materialCache.set(key, material)
  }
  return material
}

let vertexClay: THREE.MeshStandardMaterial | null = null
export function clayVertexMaterial() {
  if (!vertexClay) vertexClay = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.94, metalness: 0 })
  return vertexClay
}

/** Paint a geometry with a solid or per-vertex shaded colour. */
export function paintGeometry(
  geometry: THREE.BufferGeometry,
  hex: string,
  shade?: (color: THREE.Color, x: number, y: number, z: number) => void,
  jitter = 0,
) {
  const position = geometry.attributes.position as THREE.BufferAttribute
  const colors = new Float32Array(position.count * 3)
  const base = new THREE.Color(hex)
  const color = new THREE.Color()
  for (let i = 0; i < position.count; i++) {
    color.copy(base)
    shade?.(color, position.getX(i), position.getY(i), position.getZ(i))
    if (jitter) color.multiplyScalar(1 + Math.sin(i * 31.71 + color.r * 20) * jitter * 0.5)
    colors[i * 3] = color.r
    colors[i * 3 + 1] = color.g
    colors[i * 3 + 2] = color.b
  }
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3))
  return geometry
}

function roundedRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath()
  ctx.moveTo(x + r, y)
  ctx.lineTo(x + w - r, y)
  ctx.quadraticCurveTo(x + w, y, x + w, y + r)
  ctx.lineTo(x + w, y + h - r)
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h)
  ctx.lineTo(x + r, y + h)
  ctx.quadraticCurveTo(x, y + h, x, y + h - r)
  ctx.lineTo(x, y + r)
  ctx.quadraticCurveTo(x, y, x + r, y)
  ctx.closePath()
}

export interface LabelTextureOptions {
  width?: number
  height?: number
  background?: string
  ink?: string
  accent?: string
  serif?: boolean
  small?: string
}

/** Canvas-generated paper/clay label. No font or image download is required. */
export function labelTexture(lines: string | string[], opts: LabelTextureOptions = {}) {
  const textLines = Array.isArray(lines) ? lines : [lines]
  const key = JSON.stringify([textLines, opts])
  const cached = textureCache.get(key)
  if (cached) return cached
  const width = opts.width ?? 512
  const height = opts.height ?? 256
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')!
  ctx.fillStyle = opts.background ?? '#fbf6ee'
  roundedRect(ctx, 0, 0, width, height, 34)
  ctx.fill()
  ctx.strokeStyle = 'rgba(59,51,48,0.13)'
  ctx.lineWidth = 8
  ctx.stroke()
  if (opts.accent) {
    ctx.fillStyle = opts.accent
    roundedRect(ctx, 24, 24, 12, height - 48, 6)
    ctx.fill()
  }
  ctx.fillStyle = opts.ink ?? '#3b3330'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  const family = opts.serif === false ? 'Inter, system-ui, sans-serif' : 'Georgia, serif'
  const size = textLines.length > 1 ? Math.floor(height / (textLines.length + 1.5)) : Math.floor(height / 3.8)
  ctx.font = `600 ${Math.max(28, Math.min(52, size))}px ${family}`
  textLines.forEach((line, i) => {
    const y = height / 2 + (i - (textLines.length - 1) / 2) * (size * 1.18)
    ctx.fillText(line, width / 2, y, width - 72)
  })
  if (opts.small) {
    ctx.font = `500 22px Inter, system-ui, sans-serif`
    ctx.fillStyle = 'rgba(59,51,48,0.62)'
    ctx.fillText(opts.small, width / 2, height - 32, width - 80)
  }
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  texture.anisotropy = 4
  textureCache.set(key, texture)
  return texture
}

export function labelMaterial(texture: THREE.Texture) {
  let material = labelMaterialCache.get(texture.uuid)
  if (!material) {
    material = new THREE.MeshBasicMaterial({ map: texture, transparent: true, toneMapped: false })
    labelMaterialCache.set(texture.uuid, material)
  }
  return material
}

export function useLabelTexture(lines: string | string[], opts: LabelTextureOptions = {}) {
  return useMemo(() => labelTexture(lines, opts), [JSON.stringify(lines), JSON.stringify(opts)])
}
