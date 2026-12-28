import { useLayoutEffect, useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import {
  BufferGeometry,
  DoubleSide,
  Group,
  Matrix4,
  Mesh,
  MeshStandardMaterial,
  InstancedMesh,
  Vector3,
} from 'three'
import { unfold } from './Cutaway'
import { arrival, crustFrame, localToEarth, edge } from './volcanoFlight'
import { tags, type SceneProps } from './ScienceScene'
import {
  anchors,
  buildVolcano,
  eruption,
  eruptionDuration,
  probeVolcano,
  vent,
} from './volcanoModel'

const earthToLocal = localToEarth.clone().invert()
const sectionFrame = new Matrix4().makeRotationFromQuaternion(earthToLocal)

export default function Volcano({ earth, state: s }: SceneProps) {
  const mountain = useRef<Group>(null)
  const bubbles = useRef<InstancedMesh>(null)
  const geometry = useMemo(buildVolcano, [])
  useEffect(() => () => geometry.forEach((g) => g.dispose()), [geometry])
  // Keep the input controller's pose untouched while the globe is framed
  // around the geological target instead of the planet center.
  useLayoutEffect(() => {
    const globe = earth.current!
    globe.matrixAutoUpdate = false
    globe.material.uniforms.sectionFrame.value.setFromMatrix4(sectionFrame)
    return () => {
      globe.material.uniforms.sectionFrame.value.identity()
      globe.matrixAutoUpdate = true
      globe.updateMatrix()
    }
  }, [earth])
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
    const {
      phase,
      unit,
      view,
      mountain: offset,
      planet,
    } = crustFrame(t.entry, globe.quaternion)
    const radius = globe.scale.x
    root.position.copy(globe.position).addScaledVector(offset, radius)
    root.quaternion.copy(view)
    root.scale.setScalar(radius * unit)
    root.visible = phase.open === 1
    const crust = root.children[7] as Mesh<BufferGeometry, MeshStandardMaterial>
    crust.material.opacity = phase.detail
    crust.visible = phase.detail > 0

    // Once the coincident local cut faces cover the view the coarse globe
    // contributes no further detail. The mountain never changes parents.
    globe.visible = phase.scale < 42
    if (globe.visible) {
      const cut = globe.getObjectByName('interior') as Group
      cut.quaternion.copy(localToEarth)
      cut.visible = phase.open > 0
      const angle = (Math.PI / 2 - edge + 0.003) * phase.open
      globe.material.uniforms.cut.value = Math.tan(angle)
      unfold(cut, angle, -1)
      globe.matrix.compose(
        planet.multiplyScalar(radius).add(globe.position),
        view.clone().multiply(earthToLocal),
        new Vector3().setScalar(radius * phase.scale),
      )
      globe.matrixWorldNeedsUpdate = true
    }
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
                transparent={i === 7}
                forceSinglePass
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
