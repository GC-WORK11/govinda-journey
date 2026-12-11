import { useMemo } from 'react'
import * as THREE from 'three'
import { useGLTF } from '@react-three/drei'

const KIT_URL = '/models/v6/clay-story-kit.glb'

export type StoryKitAssetName =
  | 'Asset_HandSign'
  | 'Asset_ComputeRack'
  | 'Asset_AirSensor'
  | 'Asset_EvidenceDesk'
  | 'Asset_ClassroomHorizon'

export function StoryKitAsset({ name, position, rotation = [0, 0, 0], scale = 1 }: {
  name: StoryKitAssetName
  position: [number, number, number]
  rotation?: [number, number, number]
  scale?: number
}) {
  const { scene } = useGLTF(KIT_URL)
  const object = useMemo(() => {
    const source = scene.getObjectByName(name)
    if (!source) return null
    const clone = source.clone(true)
    clone.position.set(0, 0, 0)
    clone.rotation.set(0, 0, 0)
    clone.scale.setScalar(1)
    clone.traverse((child) => {
      const mesh = child as THREE.Mesh
      if (mesh.isMesh) {
        mesh.castShadow = true
        mesh.receiveShadow = true
      }
    })
    return clone
  }, [scene, name])
  if (!object) return null
  return <primitive object={object} position={position} rotation={rotation} scale={scale} />
}

useGLTF.preload(KIT_URL)
