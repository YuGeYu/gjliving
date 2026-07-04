import * as THREE from 'three'
import { clampPositionToRoom } from '../collision/bounds'
import { createBrandElements } from './brandElements'
import { createContentBoards } from './contentBoards'
import { createFurniture } from './createFurniture'
import { addLighting } from './lighting'
import {
  blackTrimMaterial,
  creamCurtainMaterial,
  createMarbleWallMaterial,
  createTileFloorMaterial,
  darkWoodMaterial,
  glassMaterial,
  paleCeilingMaterial,
} from './materials'
import { roomLayout } from './roomLayout'

export function createLivingRoomScene(canvas: HTMLCanvasElement) {
  const scene = new THREE.Scene()
  scene.background = new THREE.Color(0xe7ecef)
  scene.fog = new THREE.Fog(0xe7ecef, 8, 15)

  const camera = new THREE.PerspectiveCamera(68, 1, 0.05, 100)
  camera.position.set(...roomLayout.startPosition)
  camera.rotation.order = 'YXZ'

  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    powerPreference: 'high-performance',
  })
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = THREE.PCFSoftShadowMap
  renderer.outputColorSpace = THREE.SRGBColorSpace
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.08

  addLighting(scene)
  addRoomShell(scene)
  scene.add(createFurniture())
  scene.add(createBrandElements())
  const contentBoards = createContentBoards()
  scene.add(contentBoards.group)

  const resize = () => {
    const width = window.innerWidth
    const height = window.innerHeight
    renderer.setSize(width, height, false)
    camera.aspect = width / height
    camera.updateProjectionMatrix()
  }

  window.addEventListener('resize', resize)
  resize()

  return {
    scene,
    camera,
    renderer,
    contentBoards,
    resetCamera: () => {
      camera.position.set(...roomLayout.startPosition)
      clampPositionToRoom(camera.position)
      camera.rotation.set(0, roomLayout.startYaw, 0)
    },
  }
}

function addRoomShell(scene: THREE.Scene) {
  const { width, depth, height, wallThickness } = roomLayout
  const group = new THREE.Group()
  group.name = '照片参考客厅空间'

  const floor = new THREE.Mesh(new THREE.BoxGeometry(width, 0.06, depth), createTileFloorMaterial())
  floor.position.y = -0.03
  floor.receiveShadow = true
  group.add(floor)
  addFloorGrid(group)

  addOpeningWall(group, -depth / 2, roomLayout.entranceWidth, 0)
  addOpeningWall(group, depth / 2, roomLayout.passageWidth, -0.25)
  group.add(wallMesh([wallThickness, height, depth], [-width / 2, height / 2, 0]))

  const rightWallTop = wallMesh(
    [wallThickness, height - roomLayout.windowHeight, depth],
    [width / 2, roomLayout.windowHeight + (height - roomLayout.windowHeight) / 2, 0],
  )
  group.add(rightWallTop)

  addBaseboards(group)
  addCeiling(group)
  addEntranceDetails(group)
  addWindowDetails(group)

  scene.add(group)
}

function wallMesh(size: [number, number, number], position: [number, number, number]) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(...size), createMarbleWallMaterial())
  mesh.position.set(...position)
  mesh.castShadow = true
  mesh.receiveShadow = true
  return mesh
}

function addOpeningWall(group: THREE.Group, z: number, openingWidth: number, openingCenterX: number) {
  const { width, height, wallThickness } = roomLayout
  const leftWidth = width / 2 + openingCenterX - openingWidth / 2
  const rightWidth = width / 2 - openingCenterX - openingWidth / 2

  group.add(wallMesh([leftWidth, height, wallThickness], [-width / 2 + leftWidth / 2, height / 2, z]))
  group.add(wallMesh([rightWidth, height, wallThickness], [width / 2 - rightWidth / 2, height / 2, z]))
}

function addFloorGrid(group: THREE.Group) {
  const { width, depth } = roomLayout
  const lineMaterial = new THREE.MeshBasicMaterial({ color: 0x9c927a, transparent: true, opacity: 0.34 })
  for (let x = -width / 2 + 1; x < width / 2; x += 1) {
    const line = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.008, depth), lineMaterial)
    line.position.set(x, 0.012, 0)
    group.add(line)
  }
  for (let z = -depth / 2 + 1; z < depth / 2; z += 1) {
    const line = new THREE.Mesh(new THREE.BoxGeometry(width, 0.008, 0.012), lineMaterial)
    line.position.set(0, 0.014, z)
    group.add(line)
  }
}

function addBaseboards(group: THREE.Group) {
  const { width, depth } = roomLayout
  const y = 0.07
  const h = 0.14
  group.add(trim([width, h, 0.045], [0, y, -depth / 2 + 0.04]))
  group.add(trim([width, h, 0.045], [0, y, depth / 2 - 0.04]))
  group.add(trim([0.045, h, depth], [-width / 2 + 0.04, y, 0]))
  group.add(trim([0.045, h, depth], [width / 2 - 0.04, y, 0]))
}

function addCeiling(group: THREE.Group) {
  const { width, depth, height } = roomLayout
  const ceiling = new THREE.Mesh(new THREE.BoxGeometry(width, 0.05, depth), paleCeilingMaterial)
  ceiling.position.y = height
  ceiling.receiveShadow = true
  group.add(ceiling)

  const beamMaterial = new THREE.MeshStandardMaterial({ color: 0xd8d5ca, roughness: 0.55 })
  const beamSize = 0.18
  for (const z of [-depth / 2 + 0.55, depth / 2 - 0.55]) {
    const beam = new THREE.Mesh(new THREE.BoxGeometry(width - 0.45, 0.18, beamSize), beamMaterial)
    beam.position.set(0, height - 0.12, z)
    group.add(beam)
  }
  for (const x of [-width / 2 + 0.55, width / 2 - 0.55]) {
    const beam = new THREE.Mesh(new THREE.BoxGeometry(beamSize, 0.18, depth - 0.45), beamMaterial)
    beam.position.set(x, height - 0.12, 0)
    group.add(beam)
  }

  for (const position of [
    [-2.4, height - 0.22, -1.7],
    [0, height - 0.22, -0.15],
    [2.35, height - 0.22, -1.35],
  ] as const) {
    const bulb = new THREE.Mesh(
      new THREE.SphereGeometry(0.13, 24, 16),
      new THREE.MeshBasicMaterial({ color: 0xfff1c2 }),
    )
    bulb.position.set(position[0], position[1], position[2])
    group.add(bulb)
  }
}

function addEntranceDetails(group: THREE.Group) {
  const { depth, entranceWidth, height } = roomLayout
  const z = -depth / 2 + 0.09
  group.add(trim([entranceWidth + 0.22, 0.14, 0.08], [0, height - 0.18, z]))
  group.add(trim([0.08, height - 0.35, 0.08], [-entranceWidth / 2 - 0.07, (height - 0.35) / 2, z]))
  group.add(trim([0.08, height - 0.35, 0.08], [entranceWidth / 2 + 0.07, (height - 0.35) / 2, z]))

  const door = new THREE.Mesh(new THREE.BoxGeometry(0.78, 1.8, 0.05), darkWoodMaterial)
  door.position.set(0, 0.9, z - 0.09)
  group.add(door)

  addCurtainPanel(group, [-0.34, 1.25, z + 0.03], -0.12, 0.46, 2.25)
  addCurtainPanel(group, [0.34, 1.25, z + 0.03], 0.12, 0.46, 2.25)
}

function addWindowDetails(group: THREE.Group) {
  const { width, windowHeight, windowWidth } = roomLayout
  const x = width / 2 - 0.04
  const centerZ = -0.35
  const window = new THREE.Mesh(new THREE.BoxGeometry(0.09, windowHeight, windowWidth), glassMaterial)
  window.name = '右侧落地窗'
  window.position.set(x, windowHeight / 2, centerZ)
  group.add(window)

  for (const z of [-windowWidth / 2, 0, windowWidth / 2]) {
    group.add(trim([0.08, windowHeight, 0.055], [x - 0.02, windowHeight / 2, centerZ + z]))
  }
  group.add(trim([0.09, 0.08, windowWidth + 0.08], [x - 0.02, windowHeight - 0.03, centerZ]))
  group.add(trim([0.09, 0.08, windowWidth + 0.08], [x - 0.02, 0.05, centerZ]))

  addCurtainPanel(group, [x - 0.12, 1.1, centerZ - windowWidth / 2 - 0.25], Math.PI / 2, 0.55, 2.2)
  addCurtainPanel(group, [x - 0.12, 1.1, centerZ + windowWidth / 2 + 0.25], Math.PI / 2, 0.55, 2.2)
}

function addCurtainPanel(
  group: THREE.Group,
  position: [number, number, number],
  rotationY: number,
  width: number,
  height: number,
) {
  const curtain = new THREE.Mesh(new THREE.BoxGeometry(width, height, 0.035), creamCurtainMaterial)
  curtain.position.set(...position)
  curtain.rotation.y = rotationY
  group.add(curtain)
}

function trim(size: [number, number, number], position: [number, number, number]) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(...size), blackTrimMaterial)
  mesh.position.set(...position)
  mesh.castShadow = true
  return mesh
}
