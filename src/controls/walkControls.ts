import * as THREE from 'three'
import { resolveMovement } from '../collision/bounds'
import { roomLayout } from '../scene/roomLayout'
import type { JoystickState } from './mobileJoystick'

type WalkControlsOptions = {
  camera: THREE.PerspectiveCamera
  domElement: HTMLElement
  joystick: JoystickState
  resetButton: HTMLButtonElement
}

export function createWalkControls(options: WalkControlsOptions) {
  const { camera, domElement, joystick, resetButton } = options
  const keys = new Set<string>()
  const lookPointerIds = new Set<number>()
  let yaw = roomLayout.startYaw
  let pitch = -0.12
  let lastLookX = 0
  let lastLookY = 0
  const moveSpeed = 1.82
  const lookSensitivity = 0.004

  const applyRotation = () => {
    pitch = THREE.MathUtils.clamp(pitch, -0.9, 0.7)
    camera.rotation.set(pitch, yaw, 0)
  }

  const reset = () => {
    yaw = roomLayout.startYaw
    pitch = -0.12
    camera.position.set(...roomLayout.startPosition)
    applyRotation()
  }

  reset()

  window.addEventListener('keydown', (event) => {
    keys.add(event.key.toLowerCase())
  })

  window.addEventListener('keyup', (event) => {
    keys.delete(event.key.toLowerCase())
  })

  domElement.addEventListener('pointerdown', (event) => {
    if (isJoystickEvent(event)) {
      return
    }
    lookPointerIds.add(event.pointerId)
    lastLookX = event.clientX
    lastLookY = event.clientY
    domElement.setPointerCapture(event.pointerId)
  })

  domElement.addEventListener('pointermove', (event) => {
    if (!lookPointerIds.has(event.pointerId)) {
      return
    }

    const dx = event.clientX - lastLookX
    const dy = event.clientY - lastLookY
    lastLookX = event.clientX
    lastLookY = event.clientY
    yaw -= dx * lookSensitivity
    pitch -= dy * lookSensitivity
    applyRotation()
  })

  const stopLook = (event: PointerEvent) => {
    lookPointerIds.delete(event.pointerId)
  }

  domElement.addEventListener('pointerup', stopLook)
  domElement.addEventListener('pointercancel', stopLook)
  resetButton.addEventListener('click', reset)

  function lookAt(x: number, y: number, z: number) {
    const direction = new THREE.Vector3(x, y, z).sub(camera.position)
    yaw = Math.atan2(-direction.x, -direction.z)
    pitch = Math.atan2(direction.y, Math.hypot(direction.x, direction.z))
    applyRotation()
  }

  function update(deltaSeconds: number) {
    const input = new THREE.Vector2()

    if (keys.has('w') || keys.has('arrowup')) input.y += 1
    if (keys.has('s') || keys.has('arrowdown')) input.y -= 1
    if (keys.has('a') || keys.has('arrowleft')) input.x -= 1
    if (keys.has('d') || keys.has('arrowright')) input.x += 1

    input.x += joystick.x * 0.8
    input.y += -joystick.y * 0.8

    if (input.lengthSq() > 1) {
      input.normalize()
    }

    if (input.lengthSq() === 0) {
      return
    }

    const forward = new THREE.Vector3(-Math.sin(yaw), 0, -Math.cos(yaw))
    const right = new THREE.Vector3(Math.cos(yaw), 0, -Math.sin(yaw))
    const delta = forward.multiplyScalar(input.y).add(right.multiplyScalar(input.x))
    delta.multiplyScalar(moveSpeed * deltaSeconds)

    const target = camera.position.clone().add(delta)
    camera.position.copy(resolveMovement(camera.position, target))
  }

  return { update, reset, lookAt }
}

function isJoystickEvent(event: PointerEvent) {
  return event.target instanceof Element && event.target.closest('.joystick') !== null
}
