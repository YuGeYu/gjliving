import * as THREE from 'three'
import { furnitureCollisionRects, roomLayout } from '../scene/roomLayout'

const cameraRadius = 0.22

export function clampPositionToRoom(position: THREE.Vector3) {
  const halfWidth = roomLayout.width / 2 - cameraRadius
  const halfDepth = roomLayout.depth / 2 - cameraRadius

  position.x = THREE.MathUtils.clamp(position.x, -halfWidth, halfWidth)
  position.z = THREE.MathUtils.clamp(position.z, -halfDepth, halfDepth)
  position.y = roomLayout.cameraHeight
}

export function resolveMovement(from: THREE.Vector3, to: THREE.Vector3) {
  const resolved = to.clone()
  clampPositionToRoom(resolved)

  for (const rect of furnitureCollisionRects) {
    if (isInsideRect(resolved.x, resolved.z, rect.center[0], rect.center[1], rect.size[0], rect.size[1])) {
      const tryX = new THREE.Vector3(from.x, resolved.y, resolved.z)
      const tryZ = new THREE.Vector3(resolved.x, resolved.y, from.z)

      if (!isBlocked(tryX)) {
        resolved.x = from.x
      } else if (!isBlocked(tryZ)) {
        resolved.z = from.z
      } else {
        resolved.x = from.x
        resolved.z = from.z
      }
    }
  }

  return resolved
}

function isBlocked(position: THREE.Vector3) {
  return furnitureCollisionRects.some((rect) =>
    isInsideRect(position.x, position.z, rect.center[0], rect.center[1], rect.size[0], rect.size[1]),
  )
}

function isInsideRect(x: number, z: number, centerX: number, centerZ: number, width: number, depth: number) {
  return Math.abs(x - centerX) < width / 2 && Math.abs(z - centerZ) < depth / 2
}
