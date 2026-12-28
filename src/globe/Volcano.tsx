import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { DoubleSide, Group, Matrix4, InstancedMesh, Vector3 } from 'three'
import { unfold } from './Cutaway'
import { opening } from './section'
import { tags, type SceneProps } from './ScienceScene'
import {
  anchors,
  arrival,
  buildVolcano,
  eruption,
  eruptionDuration,
  probeVolcano,
  stages,
  vent,
} from './volcanoModel'

import { orientation } from './travel'
import { models } from '../atlas/science'
const homeOffset = orientation(models.volcano)
  .invert()
  .multiply(orientation({ lat: 16, lon: -8, zoom: 1 }))

export default function Volcano({ earth, state: s }: SceneProps) {
  const mountain = useRef<Group>(null)
  const bubbles = useRef<InstancedMesh>(null)
  const geometry = useMemo(buildVolcano, [])
  useEffect(() => () => geometry.forEach((g) => g.dispose()), [geometry])
  const clock = useRef({ entry: 0, show: 0 })
  const hit = useRef<{ index: number; point: Vector3 }>(undefined)
  const label = useRef({ matrix: new Matrix4(), index: -1, visible: false })
  useFrame(({ invalidate }, delta) => {
    const globe = earth.current,
      root = mountain.current,
      drops = bubbles.current
    if (!globe || !root || !drops || !s.active || document.hidden) return
    const t = clock.current
    const dt = Math.min(delta, 0.22)
    t.entry = s.arrived || s.reduced ? arrival : Math.min(arrival, t.entry + dt)
    const phase = stages(t.entry)
    const radius = globe.scale.x
    root.position.copy(globe.position)
    root.quaternion.copy(globe.quaternion).multiply(homeOffset)
    globe.visible = phase.horizon < 1
    if (globe.visible) {
      const cut = globe.getObjectByName('interior')
      if (cut) {
        cut.visible = phase.open > 0
        const angle = opening * phase.open
        globe.material.uniforms.cut.value = Math.tan(angle)
        unfold(cut as Group, angle, -1)
      }
      // Approach the upper rim. Keep the growing mountain above the
      // horizon as the planetary section passes below the camera.
      const scale = 1 + phase.approach * 3
      globe.scale.setScalar(radius * scale)
      globe.position.y -=
        radius * (phase.approach * (scale + 0.26) + phase.horizon * 2.8)
    }
    root.visible = phase.reveal > 0
    root.scale.setScalar(radius * phase.reveal)
    root.position.y -= radius * 0.24 * (1 - phase.reveal)
    if (t.entry < arrival) invalidate()
    else if (!s.arrived) s.setArrived(true)
    if (!root.visible) return

    const running = s.eruption === 'playing'
    t.show = running ? Math.min(eruptionDuration, t.show + dt) : 0
    if (running) {
      if (t.show >= eruptionDuration) s.setEruption('finished')
      else invalidate()
    }
    const demo = eruption(t.show)
    const plume = root.children[5]
    plume.position.y = 0.465
    plume.scale.setScalar(running ? 0.03 + 1.03 * demo.cloud : 0.85)
    const flow = geometry[4]
    flow.setDrawRange(
      0,
      running ? Math.floor((demo.flow * flow.index!.count) / 6) * 6 : Infinity,
    )
    drops.visible = running
    if (running) {
      const matrix = new Matrix4()
      for (let i = 0; i < 12; i++) {
        const u = demo.rise - i * 0.059
        const p = vent(Math.max(0, u))
        p.z += 0.055
        let size = u > 0 && t.show < 3.6 ? 0.019 : 0
        if (t.show > 2.7 && i < 6) {
          const a = (t.show - 2.7) * 1.32 + i / 6
          const f = a % 1
          p.set(
            0.108 * f * Math.cos(i * 4),
            0.456 + 0.72 * f * (1 - f),
            0.047 + f * 0.083 * Math.sin(i * 4),
          )
          size = demo.burst * 0.015
        }
        drops.setMatrixAt(i, matrix.makeScale(size, size, size).setPosition(p))
      }
      drops.instanceMatrix.needsUpdate = true
    }
    drops.position.copy(root.position)
    drops.quaternion.copy(root.quaternion)
    drops.scale.copy(root.scale)
    root.updateMatrixWorld()
    if (!s.arrived) return
    s.hit.current = (x, y) => {
      const found = probeVolcano(root, x, y)
      if (found) {
        hit.current = found
        label.current.index = -1
      }
      return found?.index
    }
    const show = tags(s)
    const i = s.selected
    if (i === undefined) {
      hit.current = undefined
      return
    }
    if (!s.labelsOn) return
    const local = hit.current?.index === i ? hit.current.point : anchors[i]
    const p = root.localToWorld(local.clone())
    const cache = label.current
    if (i !== cache.index || !root.matrixWorld.equals(cache.matrix)) {
      cache.index = i
      cache.matrix.copy(root.matrixWorld)
      cache.visible = probeVolcano(root, p.x, p.y, 0)?.index === i
    }
    if (cache.visible) show(i, p.add(new Vector3(0, 25, 0)))
  })
  return (
    <>
      <hemisphereLight args={['#fff5e5', '#ffd6c0', 1.5]} />
      <directionalLight position={[-4, 7, 4]} intensity={2.05} />
      <group ref={mountain} visible={false}>
        {geometry.map((g, i) => {
          const selected = s.selected === i
          const hot = i < 3 || i === 4
          return (
            <mesh key={i} geometry={g} userData={{ part: i }}>
              <meshStandardMaterial
                vertexColors
                side={DoubleSide}
                roughness={0.92}
                emissive={selected ? '#ffdf77' : hot ? '#ff460a' : '#000000'}
                emissiveIntensity={selected ? 0.48 : hot ? 0.39 : 0}
              />
            </mesh>
          )
        })}
      </group>
      <instancedMesh
        args={[undefined, undefined, 12]}
        ref={bubbles}
        visible={false}
        frustumCulled={false}
      >
        <sphereGeometry args={[1, 8, 6]} />
        <meshBasicMaterial color="#ffe295" />
      </instancedMesh>
    </>
  )
}
