import * as THREE from 'three'
import { createTextTexture } from './textTexture'
import { signWoodMaterial, warmGoldMaterial } from './materials'

type BoardUpdater = {
  group: THREE.Group
  updateAnnouncement: (text: string) => void
  updateBusiness: (text: string) => void
}

type DynamicTextPlane = THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>

export function createContentBoards(): BoardUpdater {
  const group = new THREE.Group()
  group.name = '可编辑公告业务留言区'

  const announcement = createWallBoard({
    name: '公告板',
    title: '公告',
    body: '微信号：gxl275938408\n手机号：15775801816',
    position: [0, 1.62, -2.61],
    size: [2.15, 1.02],
    accent: 0xd4a84f,
    fontSize: 54,
  })
  group.add(announcement.group)

  const business = createWallBoard({
    name: '业务牌',
    title: '茶坊业务',
    body: '麻将娱乐\n扑克牌娱乐\n天王洗衣',
    position: [2.45, 1.35, -2.61],
    size: [1.55, 0.9],
    accent: 0x3f6f4e,
    fontSize: 50,
  })
  group.add(business.group)

  group.add(createMessageBookSign())

  return {
    group,
    updateAnnouncement: announcement.update,
    updateBusiness: business.update,
  }
}

function createWallBoard(options: {
  name: string
  title: string
  body: string
  position: [number, number, number]
  size: [number, number]
  accent: number
  fontSize: number
}) {
  const group = new THREE.Group()
  group.name = options.name
  group.position.set(...options.position)

  const [width, height] = options.size
  const frame = new THREE.Mesh(new THREE.BoxGeometry(width + 0.12, height + 0.12, 0.065), warmGoldMaterial)
  frame.castShadow = true
  group.add(frame)

  const face = new THREE.Mesh(
    new THREE.BoxGeometry(width, height, 0.07),
    new THREE.MeshStandardMaterial({ color: 0xf7efe2, roughness: 0.58 }),
  )
  face.position.z = 0.012
  group.add(face)

  const ribbon = new THREE.Mesh(
    new THREE.BoxGeometry(width * 0.92, 0.12, 0.08),
    new THREE.MeshStandardMaterial({ color: options.accent, roughness: 0.48 }),
  )
  ribbon.position.set(0, height / 2 - 0.12, 0.055)
  group.add(ribbon)

  const textPlane = createDynamicTextPlane(options.title, options.body, width * 0.9, height * 0.78, options.fontSize)
  textPlane.position.z = 0.061
  group.add(textPlane)

  return {
    group,
    update: (body: string) => updateBoardTexture(textPlane, options.title, body, options.fontSize),
  }
}

function createDynamicTextPlane(title: string, body: string, width: number, height: number, fontSize: number) {
  const texture = createBoardTexture(title, body, fontSize)
  const material = new THREE.MeshBasicMaterial({ map: texture, transparent: true, side: THREE.DoubleSide })
  return new THREE.Mesh(new THREE.PlaneGeometry(width, height), material)
}

function updateBoardTexture(plane: DynamicTextPlane, title: string, body: string, fontSize: number) {
  const oldTexture = plane.material.map
  plane.material.map = createBoardTexture(title, body, fontSize)
  plane.material.needsUpdate = true
  oldTexture?.dispose()
}

function createBoardTexture(title: string, body: string, fontSize: number) {
  return createTextTexture(`${title}\n${body}`, {
    width: 1024,
    height: 768,
    background: '#f7efe2',
    color: '#2f1716',
    fontSize,
    fontWeight: 800,
    lineHeight: fontSize * 1.42,
    padding: 58,
  })
}

function createMessageBookSign() {
  const group = new THREE.Group()
  group.name = '墙上留言牌'
  group.position.set(-3.94, 1.35, 0.35)
  group.rotation.y = Math.PI / 2

  const backing = new THREE.Mesh(new THREE.BoxGeometry(1.08, 0.72, 0.08), signWoodMaterial)
  backing.castShadow = true
  group.add(backing)

  const face = new THREE.Mesh(
    new THREE.BoxGeometry(0.92, 0.56, 0.055),
    new THREE.MeshStandardMaterial({ color: 0xf4ead8, roughness: 0.62 }),
  )
  face.position.z = 0.035
  group.add(face)

  const text = createDynamicTextPlane('留言', '走近后留言', 0.82, 0.48, 76)
  text.position.z = 0.066
  group.add(text)

  return group
}
