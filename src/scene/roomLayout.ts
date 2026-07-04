import type { Vector2Tuple, Vector3Tuple } from 'three'

export const roomLayout = {
  width: 8,
  depth: 5.5,
  height: 2.8,
  wallThickness: 0.12,
  entranceWidth: 1.45,
  passageWidth: 1.35,
  windowWidth: 2.6,
  windowHeight: 1.65,
  cameraHeight: 1.6,
  startPosition: [0, 1.6, 1.8] satisfies Vector3Tuple,
  startYaw: 0,
}

export const furnitureCollisionRects = [
  {
    name: '左侧长桌和椅子',
    center: [-2.65, -0.65] satisfies Vector2Tuple,
    size: [1.75, 1.35] satisfies Vector2Tuple,
  },
  {
    name: '中央长桌',
    center: [0.0, -0.35] satisfies Vector2Tuple,
    size: [1.95, 1.25] satisfies Vector2Tuple,
  },
  {
    name: '右侧柜体和椅子',
    center: [2.65, -0.7] satisfies Vector2Tuple,
    size: [1.6, 1.45] satisfies Vector2Tuple,
  },
]
