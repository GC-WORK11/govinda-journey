import * as THREE from 'three'

/**
 * Public runtime bridge owned by the engine lane. World/UI code may read position/yaw
 * and call teleport; the monotonic version lets the fixed-step controller interrupt
 * interpolation and velocity safely after external teleports.
 */
export const playerRuntime = {
  position: new THREE.Vector3(0, 1.62, 10.5),
  yaw: 0,
  pitch: 0,
  teleportVersion: 0,
  teleport(x: number, z: number, yaw = 0) {
    this.position.set(x, 1.62, z)
    this.yaw = yaw
    this.pitch = 0
    this.teleportVersion++
  },
}
