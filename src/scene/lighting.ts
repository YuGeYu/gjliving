import * as THREE from 'three'

export function addLighting(scene: THREE.Scene) {
  const ambient = new THREE.HemisphereLight(0xf7fbff, 0xbeb7aa, 1.05)
  scene.add(ambient)

  const sun = new THREE.DirectionalLight(0xf7fbff, 1.55)
  sun.position.set(4.8, 3.6, -1.2)
  sun.castShadow = true
  sun.shadow.mapSize.set(1024, 1024)
  scene.add(sun)

  for (const position of [
    [-2.4, 2.55, -1.7],
    [0, 2.55, -0.15],
    [2.35, 2.55, -1.35],
  ] as const) {
    const lamp = new THREE.PointLight(0xfff0cd, 1.35, 4.6, 1.8)
    lamp.position.set(position[0], position[1], position[2])
    lamp.castShadow = true
    scene.add(lamp)
  }
}
