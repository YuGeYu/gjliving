import * as THREE from 'three'
import { goujieTeaBrand } from '../brand/goujieTea'
import {
  signWoodMaterial,
  teaCeramicMaterial,
  teaLiquidMaterial,
  warmGoldMaterial,
} from './materials'
import { createTextPlane } from './textTexture'

export function createBrandElements() {
  const group = new THREE.Group()
  group.name = '苟姐茶坊品牌欢迎元素'

  group.add(createEntranceSign())
  group.add(createWelcomeMat())
  group.add(createTeaWallPlaque())
  group.add(createTeaSet())
  group.add(createTeaMenuBoard())
  group.add(createTeaCanisters())

  return group
}

function createEntranceSign() {
  const group = new THREE.Group()
  group.name = '入口招牌'
  group.position.set(0, 2.42, -2.66)

  const board = new THREE.Mesh(new THREE.BoxGeometry(1.92, 0.38, 0.08), signWoodMaterial)
  board.castShadow = true
  group.add(board)

  const title = createTextPlane(goujieTeaBrand.name, 1.58, 0.28, {
    width: 1024,
    height: 256,
    color: goujieTeaBrand.colors.warmGold,
    fontSize: 130,
    fontWeight: 800,
  })
  title.position.z = 0.046
  group.add(title)

  return group
}

function createWelcomeMat() {
  const group = new THREE.Group()
  group.name = '欢迎地垫'
  group.position.set(0, 0.024, -2.0)
  group.rotation.x = -Math.PI / 2

  const mat = new THREE.Mesh(new THREE.PlaneGeometry(1.35, 0.55), new THREE.MeshStandardMaterial({ color: 0x3f6f4e, roughness: 0.82 }))
  group.add(mat)

  const text = createTextPlane('欢迎光临', 1.08, 0.3, {
    width: 768,
    height: 256,
    color: '#f4ead8',
    fontSize: 112,
    fontWeight: 800,
  })
  text.position.z = 0.006
  group.add(text)

  return group
}

function createTeaWallPlaque() {
  const group = new THREE.Group()
  group.name = '茶坊欢迎牌匾'
  group.position.set(-2.15, 1.62, -2.62)

  const frame = new THREE.Mesh(new THREE.BoxGeometry(1.65, 0.72, 0.055), warmGoldMaterial)
  group.add(frame)

  const face = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.57, 0.06), new THREE.MeshStandardMaterial({ color: 0xf4ead8, roughness: 0.64 }))
  face.position.z = 0.01
  group.add(face)

  const text = createTextPlane(goujieTeaBrand.welcome, 1.32, 0.38, {
    width: 1024,
    height: 384,
    color: '#2f1716',
    fontSize: 78,
    fontWeight: 800,
  })
  text.position.z = 0.046
  group.add(text)

  return group
}

function createTeaSet() {
  const group = new THREE.Group()
  group.name = '桌上茶具'
  group.position.set(0.2, 0.78, -0.42)

  const tray = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.035, 36), signWoodMaterial)
  tray.scale.z = 0.72
  tray.castShadow = true
  group.add(tray)

  const pot = new THREE.Mesh(new THREE.SphereGeometry(0.16, 24, 16), teaCeramicMaterial)
  pot.scale.set(1.18, 0.78, 1)
  pot.position.set(0, 0.14, 0)
  pot.castShadow = true
  group.add(pot)

  const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 0.05, 20), teaCeramicMaterial)
  lid.position.set(0, 0.27, 0)
  group.add(lid)

  const spout = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.22, 16), teaCeramicMaterial)
  spout.rotation.z = -Math.PI / 2
  spout.position.set(0.22, 0.16, 0)
  group.add(spout)

  for (const [x, z] of [
    [-0.24, -0.14],
    [-0.2, 0.16],
    [0.25, 0.14],
  ] as const) {
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.06, 0.1, 20), teaCeramicMaterial)
    cup.position.set(x, 0.075, z)
    cup.castShadow = true
    group.add(cup)

    const tea = new THREE.Mesh(new THREE.CylinderGeometry(0.064, 0.064, 0.006, 20), teaLiquidMaterial)
    tea.position.set(x, 0.13, z)
    group.add(tea)
  }

  return group
}

function createTeaMenuBoard() {
  const group = new THREE.Group()
  group.name = '茶单牌'
  group.position.set(1.05, 0.98, -0.9)
  group.rotation.y = -0.28

  const board = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.58, 0.045), signWoodMaterial)
  board.castShadow = true
  group.add(board)

  const text = createTextPlane(`今日茶单\n${goujieTeaBrand.menu.join(' · ')}`, 0.62, 0.46, {
    width: 768,
    height: 512,
    background: '#f4ead8',
    color: '#2f1716',
    fontSize: 58,
    fontWeight: 800,
    lineHeight: 82,
  })
  text.position.z = 0.026
  group.add(text)

  const stand = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.36, 0.08), signWoodMaterial)
  stand.position.y = -0.45
  group.add(stand)

  return group
}

function createTeaCanisters() {
  const group = new THREE.Group()
  group.name = '茶叶罐'
  group.position.set(2.72, 0.86, -0.88)

  const colors = [0x3f6f4e, 0xd4a84f, 0x6d3c2f]
  for (let i = 0; i < colors.length; i += 1) {
    const material = new THREE.MeshStandardMaterial({ color: colors[i], roughness: 0.42, metalness: 0.18 })
    const can = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.22, 24), material)
    can.position.set((i - 1) * 0.24, 0.11, 0)
    can.castShadow = true
    group.add(can)

    const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.095, 0.025, 24), warmGoldMaterial)
    lid.position.set((i - 1) * 0.24, 0.235, 0)
    group.add(lid)
  }

  return group
}
