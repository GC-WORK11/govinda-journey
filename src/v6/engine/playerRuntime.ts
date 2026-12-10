import * as THREE from 'three'

export const playerRuntime = {
  position: new THREE.Vector3(0, 1.62, 10.5),
  yaw: 0,
  pitch: 0,
  teleport(x: number, z: number, yaw = 0) {
    this.position.set(x, 1.62, z)
    this.yaw = yaw
    this.pitch = 0
  },
}
