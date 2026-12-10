import { useEffect } from 'react'
import { World6 } from './World6'
import { HUD } from './ui/HUD'
import { DialogueBox } from './ui/Dialogue'
import { MechanicsOverlay } from './ui/Mechanics'
import { StartMenu } from './ui/StartMenu'
import { TouchControls } from './ui/TouchControls'
import { useGame, writeSave } from './state'
import { playerRuntime } from './engine/playerRuntime'
import { CHAPTERS, chapterZ } from './story/chapters'
import './ui/v6.css'

export default function V6App() {
  useEffect(() => {
    ;(window as unknown as { __v6?: unknown }).__v6 = {
      state: () => useGame.getState(),
      teleport: (x: number, z: number, yaw = 0) => playerRuntime.teleport(x, z, yaw),
      position: () => ({ x: playerRuntime.position.x, y: playerRuntime.position.y, z: playerRuntime.position.z, yaw: playerRuntime.yaw }),
      perf: () => (window as unknown as { __v6Perf?: unknown }).__v6Perf,
      chapters: () => CHAPTERS.map((chapter) => ({ id: chapter.id, index: chapter.index, z: chapterZ(chapter.index), interactions: chapter.interactions, characters: chapter.characters })),
    }
    const onVisibility = () => {
      if (document.hidden) useGame.getState().pause()
    }
    document.addEventListener('visibilitychange', onVisibility)
    return () => document.removeEventListener('visibilitychange', onVisibility)
  }, [])

  useEffect(() => {
    const timer = window.setInterval(() => {
      if (useGame.getState().phase === 'playing') writeSave(useGame.getState())
    }, 1600)
    return () => window.clearInterval(timer)
  }, [])

  return (
    <div className="v6-app">
      <div className="v6-canvas">
        <World6 />
      </div>
      <HUD />
      <DialogueBox />
      <MechanicsOverlay />
      <TouchControls />
      <StartMenu />
    </div>
  )
}
