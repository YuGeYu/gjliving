import * as THREE from 'three'

export function createMarbleWallMaterial() {
  const texture = createMarbleTexture()
  texture.wrapS = THREE.RepeatWrapping
  texture.wrapT = THREE.RepeatWrapping
  texture.repeat.set(2.2, 1.25)
  texture.colorSpace = THREE.SRGBColorSpace

  return new THREE.MeshStandardMaterial({
    color: 0xd8dcda,
    map: texture,
    roughness: 0.34,
    metalness: 0.03,
  })
}

export function createTileFloorMaterial() {
  const texture = createFloorTexture()
  texture.wrapS = THREE.RepeatWrapping
  texture.wrapT = THREE.RepeatWrapping
  texture.repeat.set(3.8, 2.7)
  texture.colorSpace = THREE.SRGBColorSpace

  return new THREE.MeshStandardMaterial({
    color: 0xe8e1c9,
    map: texture,
    roughness: 0.28,
    metalness: 0.04,
  })
}

export const darkWoodMaterial = new THREE.MeshStandardMaterial({
  color: 0x2f1716,
  roughness: 0.42,
  metalness: 0.03,
})

export const burgundySeatMaterial = new THREE.MeshStandardMaterial({
  color: 0x4b2026,
  roughness: 0.58,
  metalness: 0.02,
})

export const creamCurtainMaterial = new THREE.MeshStandardMaterial({
  color: 0xf0eadf,
  roughness: 0.72,
  transparent: true,
  opacity: 0.64,
  side: THREE.DoubleSide,
})

export const blackTrimMaterial = new THREE.MeshStandardMaterial({
  color: 0x111111,
  roughness: 0.48,
  metalness: 0.08,
})

export const glassMaterial = new THREE.MeshPhysicalMaterial({
  color: 0xaec7d1,
  roughness: 0.04,
  metalness: 0,
  transmission: 0.35,
  transparent: true,
  opacity: 0.42,
})

export const paleCeilingMaterial = new THREE.MeshStandardMaterial({
  color: 0xf4f5f1,
  roughness: 0.62,
})

export const metalTableMaterial = new THREE.MeshStandardMaterial({
  color: 0x7f8f94,
  roughness: 0.34,
  metalness: 0.26,
})

export const goldFrameMaterial = new THREE.MeshStandardMaterial({
  color: 0xd2a139,
  roughness: 0.36,
  metalness: 0.35,
})

export const teaGreenMaterial = new THREE.MeshStandardMaterial({
  color: 0x3f6f4e,
  roughness: 0.62,
  metalness: 0.04,
})

export const warmGoldMaterial = new THREE.MeshStandardMaterial({
  color: 0xd4a84f,
  roughness: 0.32,
  metalness: 0.32,
})

export const signWoodMaterial = new THREE.MeshStandardMaterial({
  color: 0x2f1716,
  roughness: 0.48,
  metalness: 0.02,
})

export const teaCeramicMaterial = new THREE.MeshStandardMaterial({
  color: 0xf4ead8,
  roughness: 0.36,
  metalness: 0.05,
})

export const teaLiquidMaterial = new THREE.MeshStandardMaterial({
  color: 0x8f6b35,
  roughness: 0.18,
  metalness: 0.02,
  transparent: true,
  opacity: 0.88,
})

function createMarbleTexture() {
  const canvas = document.createElement('canvas')
  canvas.width = 512
  canvas.height = 256
  const ctx = canvas.getContext('2d')!

  const gradient = ctx.createLinearGradient(0, 0, canvas.width, canvas.height)
  gradient.addColorStop(0, '#dfe4e2')
  gradient.addColorStop(0.55, '#c8cecc')
  gradient.addColorStop(1, '#eef0ed')
  ctx.fillStyle = gradient
  ctx.fillRect(0, 0, canvas.width, canvas.height)

  ctx.strokeStyle = 'rgba(70, 78, 78, 0.28)'
  ctx.lineWidth = 2
  for (let i = 0; i < 32; i += 1) {
    const startY = Math.random() * canvas.height
    ctx.beginPath()
    ctx.moveTo(-30, startY)
    for (let x = 0; x <= canvas.width + 60; x += 42) {
      const y = startY + Math.sin((x + i * 21) * 0.035) * 18 + (Math.random() - 0.5) * 34
      ctx.lineTo(x, y)
    }
    ctx.stroke()
  }

  ctx.strokeStyle = 'rgba(245, 248, 246, 0.55)'
  ctx.lineWidth = 1
  for (let y = 82; y < canvas.height; y += 86) {
    ctx.beginPath()
    ctx.moveTo(0, y)
    ctx.lineTo(canvas.width, y)
    ctx.stroke()
  }

  return new THREE.CanvasTexture(canvas)
}

function createFloorTexture() {
  const canvas = document.createElement('canvas')
  canvas.width = 512
  canvas.height = 512
  const ctx = canvas.getContext('2d')!

  ctx.fillStyle = '#e5dec6'
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  ctx.fillStyle = 'rgba(255, 255, 255, 0.12)'
  ctx.fillRect(0, 0, canvas.width, canvas.height / 2)

  ctx.strokeStyle = 'rgba(80, 72, 54, 0.24)'
  ctx.lineWidth = 3
  for (let x = 0; x <= canvas.width; x += 128) {
    ctx.beginPath()
    ctx.moveTo(x, 0)
    ctx.lineTo(x, canvas.height)
    ctx.stroke()
  }
  for (let y = 0; y <= canvas.height; y += 128) {
    ctx.beginPath()
    ctx.moveTo(0, y)
    ctx.lineTo(canvas.width, y)
    ctx.stroke()
  }

  return new THREE.CanvasTexture(canvas)
}
