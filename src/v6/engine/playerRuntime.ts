import * as THREE from 'three'

/**
 * Public runtime bridge owned by the engine lane. World/UI code may read position/yaw
 * and call teleport; the monotonic version lets the fixed-step controller interrupt
 * interpolation and velocity safely after external teleports.
 */
export function spawnYaw() {
  if (typeof window === 'undefined') return 0
  return window.matchMedia('(pointer: coarse)').matches ? 0.16 : 0
}

export const playerRuntime = {
  position: new THREE.Vector3(0, 1.62, 10.5),
  yaw: spawnYaw(),
  pitch: 0,
  teleportVersion: 0,
  impactStrength: 0,
  impactTime: 1,
  impactSeed: 0,
  impact(amount = 0.018) {
    this.impactStrength = Math.max(this.impactStrength, amount)
    this.impactTime = 0
    this.impactSeed = Math.random() * 1000
  },
  teleport(x: number, z: number, yaw = 0) {
    this.position.set(x, 1.62, z)
    this.yaw = yaw
    this.pitch = 0
    this.teleportVersion++
  },
}
