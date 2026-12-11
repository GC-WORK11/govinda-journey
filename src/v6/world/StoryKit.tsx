import { useMemo } from 'react'
import * as THREE from 'three'
import { useGLTF } from '@react-three/drei'

const KIT_URL = '/models/v6/clay-story-kit.glb'
const CHARACTER_KIT_URL = '/models/v6/clay-character-kit.glb'

export type StoryKitAssetName =
  | 'Asset_HandSign'
  | 'Asset_ComputeRack'
  | 'Asset_AirSensor'
  | 'Asset_EvidenceDesk'
  | 'Asset_ClassroomHorizon'


export type CharacterKitAssetName =
  | 'Asset_ResearcherSpectacles'
  | 'Asset_EngineerCap'
  | 'Asset_MentorShawl'
  | 'Asset_StudentBackpack'
  | 'Asset_FounderHeadphones'
  | 'Asset_WriterPenNotebook'
  | 'Asset_TinyGpuServerToken'
  | 'Asset_WorkshopPointerStick'

function useKitObject(url: string, name: string) {
  const { scene } = useGLTF(url)
  return useMemo(() => {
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
}

export function CharacterKitAsset({ name, position, rotation = [0, 0, 0], scale = 1 }: {
  name: CharacterKitAssetName
  position: [number, number, number]
  rotation?: [number, number, number]
  scale?: number
}) {
  const object = useKitObject(CHARACTER_KIT_URL, name)
  if (!object) return null
  return <primitive object={object} position={position} rotation={rotation} scale={scale} />
}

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
useGLTF.preload(CHARACTER_KIT_URL)
