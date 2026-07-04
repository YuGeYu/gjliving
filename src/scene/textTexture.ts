import * as THREE from 'three'

type TextTextureOptions = {
  width?: number
  height?: number
  background?: string
  color?: string
  fontSize?: number
  fontWeight?: number
  lineHeight?: number
  padding?: number
  align?: CanvasTextAlign
}

export function createTextPlane(text: string, worldWidth: number, worldHeight: number, options: TextTextureOptions = {}) {
  const texture = createTextTexture(text, options)
  const material = new THREE.MeshBasicMaterial({
    map: texture,
    transparent: true,
    side: THREE.DoubleSide,
  })
  return new THREE.Mesh(new THREE.PlaneGeometry(worldWidth, worldHeight), material)
}

export function createTextTexture(text: string, options: TextTextureOptions = {}) {
  const canvas = document.createElement('canvas')
  canvas.width = options.width ?? 1024
  canvas.height = options.height ?? 512
  const ctx = canvas.getContext('2d')!
  const padding = options.padding ?? 42
  const fontSize = options.fontSize ?? 96
  const lineHeight = options.lineHeight ?? fontSize * 1.25

  ctx.clearRect(0, 0, canvas.width, canvas.height)
  if (options.background) {
    ctx.fillStyle = options.background
    roundRect(ctx, 0, 0, canvas.width, canvas.height, 38)
    ctx.fill()
  }

  ctx.fillStyle = options.color ?? '#f4ead8'
  ctx.textAlign = options.align ?? 'center'
  ctx.textBaseline = 'middle'
  ctx.font = `${options.fontWeight ?? 700} ${fontSize}px "Microsoft YaHei", SimHei, sans-serif`

  const lines = text.split('\n')
  const startY = canvas.height / 2 - ((lines.length - 1) * lineHeight) / 2
  const x = ctx.textAlign === 'left' ? padding : canvas.width / 2

  lines.forEach((line, index) => {
    ctx.fillText(line, x, startY + index * lineHeight, canvas.width - padding * 2)
  })

  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  texture.anisotropy = 4
  return texture
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, width: number, height: number, radius: number) {
  ctx.beginPath()
  ctx.moveTo(x + radius, y)
  ctx.lineTo(x + width - radius, y)
  ctx.quadraticCurveTo(x + width, y, x + width, y + radius)
  ctx.lineTo(x + width, y + height - radius)
  ctx.quadraticCurveTo(x + width, y + height, x + width - radius, y + height)
  ctx.lineTo(x + radius, y + height)
  ctx.quadraticCurveTo(x, y + height, x, y + height - radius)
  ctx.lineTo(x, y + radius)
  ctx.quadraticCurveTo(x, y, x + radius, y)
  ctx.closePath()
}
