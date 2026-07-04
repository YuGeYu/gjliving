import * as THREE from 'three'
import {
  blackTrimMaterial,
  burgundySeatMaterial,
  darkWoodMaterial,
  goldFrameMaterial,
  metalTableMaterial,
} from './materials'

export function createFurniture() {
  const group = new THREE.Group()
  group.name = '照片参考低模家具'

  group.add(createTable([0, 0, -0.35], [1.75, 0.72, 0.92], 0x7a8b91))
  group.add(createTable([-2.85, 0, -0.72], [1.35, 0.7, 0.8], 0x6f7f83))
  group.add(createChair([-2.1, 0, -0.95], Math.PI * 0.5))
  group.add(createChair([-2.15, 0, -0.45], Math.PI * 0.5))
  group.add(createChair([-3.25, 0, 0.3], Math.PI * 0.2))

  group.add(createCabinet([2.72, 0, -0.88]))
  group.add(createChair([2.25, 0, -0.1], -Math.PI * 0.55))
  group.add(createRoundShelf([3.15, 0, -0.08]))
  group.add(createRoundShelf([2.75, 0, 0.32]))

  group.add(createWallPicture([-2.15, 1.62, -2.68], 0, [1.25, 0.58]))
  group.add(createWallPicture([3.94, 1.55, -0.9], -Math.PI / 2, [1.12, 0.52]))

  group.add(createSmallSign([2.05, 1.12, -2.69], 0, 0xe24b3d))
  group.add(createSmallSign([2.05, 0.78, -2.69], 0, 0x4aa2a8))

  return group
}

function createTable(position: [number, number, number], size: [number, number, number], color: number) {
  const group = new THREE.Group()
  group.position.set(...position)

  const top = new THREE.Mesh(
    new THREE.BoxGeometry(size[0], 0.08, size[2]),
    new THREE.MeshStandardMaterial({ color, roughness: 0.3, metalness: 0.18 }),
  )
  top.position.y = size[1]
  top.castShadow = true
  top.receiveShadow = true
  group.add(top)

  const legGeometry = new THREE.BoxGeometry(0.07, size[1], 0.07)
  for (const x of [-size[0] / 2 + 0.12, size[0] / 2 - 0.12]) {
    for (const z of [-size[2] / 2 + 0.12, size[2] / 2 - 0.12]) {
      const leg = new THREE.Mesh(legGeometry, metalTableMaterial)
      leg.position.set(x, size[1] / 2, z)
      leg.castShadow = true
      group.add(leg)
    }
  }

  return group
}

function createChair(position: [number, number, number], rotationY: number) {
  const group = new THREE.Group()
  group.position.set(...position)
  group.rotation.y = rotationY

  const seat = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.1, 0.48), burgundySeatMaterial)
  seat.position.y = 0.48
  seat.castShadow = true
  seat.receiveShadow = true
  group.add(seat)

  const back = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.72, 0.08), burgundySeatMaterial)
  back.position.set(0, 0.82, 0.24)
  back.castShadow = true
  group.add(back)

  const armGeometry = new THREE.BoxGeometry(0.08, 0.08, 0.54)
  for (const x of [-0.31, 0.31]) {
    const arm = new THREE.Mesh(armGeometry, darkWoodMaterial)
    arm.position.set(x, 0.64, 0)
    arm.castShadow = true
    group.add(arm)
  }

  const legGeometry = new THREE.BoxGeometry(0.06, 0.48, 0.06)
  for (const x of [-0.21, 0.21]) {
    for (const z of [-0.19, 0.19]) {
      const leg = new THREE.Mesh(legGeometry, darkWoodMaterial)
      leg.position.set(x, 0.24, z)
      leg.castShadow = true
      group.add(leg)
    }
  }

  return group
}

function createRoundShelf(position: [number, number, number]) {
  const group = new THREE.Group()
  group.position.set(...position)

  const trayGeometry = new THREE.CylinderGeometry(0.28, 0.28, 0.045, 32)
  for (const y of [0.38, 0.78]) {
    const tray = new THREE.Mesh(trayGeometry, blackTrimMaterial)
    tray.position.y = y
    tray.castShadow = true
    tray.receiveShadow = true
    group.add(tray)
  }

  const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.86, 16), blackTrimMaterial)
  rod.position.y = 0.43
  rod.castShadow = true
  group.add(rod)

  return group
}

function createCabinet(position: [number, number, number]) {
  const group = new THREE.Group()
  group.position.set(...position)

  const body = new THREE.Mesh(
    new THREE.BoxGeometry(1.1, 0.72, 0.52),
    new THREE.MeshStandardMaterial({ color: 0x2d2d30, roughness: 0.42, metalness: 0.15 }),
  )
  body.position.y = 0.36
  body.castShadow = true
  body.receiveShadow = true
  group.add(body)

  const cloth = new THREE.Mesh(
    new THREE.BoxGeometry(1.22, 0.05, 0.6),
    new THREE.MeshStandardMaterial({ color: 0x3e1118, roughness: 0.78 }),
  )
  cloth.position.y = 0.76
  group.add(cloth)

  return group
}

function createWallPicture(position: [number, number, number], rotationY: number, size: [number, number]) {
  const group = new THREE.Group()
  group.position.set(...position)
  group.rotation.y = rotationY

  const frame = new THREE.Mesh(new THREE.BoxGeometry(size[0], size[1], 0.045), goldFrameMaterial)
  group.add(frame)

  const art = new THREE.Mesh(
    new THREE.BoxGeometry(size[0] - 0.12, size[1] - 0.12, 0.05),
    new THREE.MeshStandardMaterial({ color: 0xe7dfcf, roughness: 0.65 }),
  )
  art.position.z = 0.01
  group.add(art)

  return group
}

function createSmallSign(position: [number, number, number], rotationY: number, color: number) {
  const sign = new THREE.Mesh(
    new THREE.BoxGeometry(0.34, 0.22, 0.035),
    new THREE.MeshStandardMaterial({ color, roughness: 0.48 }),
  )
  sign.position.set(...position)
  sign.rotation.y = rotationY
  return sign
}
