export type JoystickState = {
  x: number
  y: number
}

export function createMobileJoystick(element: HTMLElement) {
  const knob = element.querySelector<HTMLElement>('.joystick__knob')!
  const state: JoystickState = { x: 0, y: 0 }
  let activePointerId: number | null = null

  const reset = () => {
    activePointerId = null
    state.x = 0
    state.y = 0
    knob.style.transform = 'translate(-50%, -50%)'
  }

  element.addEventListener('pointerdown', (event) => {
    activePointerId = event.pointerId
    element.setPointerCapture(event.pointerId)
    update(event)
  })

  element.addEventListener('pointermove', (event) => {
    if (event.pointerId === activePointerId) {
      update(event)
    }
  })

  element.addEventListener('pointerup', reset)
  element.addEventListener('pointercancel', reset)

  function update(event: PointerEvent) {
    const rect = element.getBoundingClientRect()
    const radius = rect.width / 2
    const centerX = rect.left + radius
    const centerY = rect.top + radius
    const dx = event.clientX - centerX
    const dy = event.clientY - centerY
    const distance = Math.min(Math.hypot(dx, dy), radius)
    const angle = Math.atan2(dy, dx)
    const x = Math.cos(angle) * distance
    const y = Math.sin(angle) * distance

    state.x = x / radius
    state.y = y / radius
    knob.style.transform = `translate(calc(-50% + ${x}px), calc(-50% + ${y}px))`
  }

  return state
}
