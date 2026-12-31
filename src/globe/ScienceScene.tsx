import {
  lazy,
  Suspense,
  useEffect,
  useRef,
  useState,
  type RefObject,
} from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import {
  DataTexture,
  NearestFilter,
  RedFormat,
  RepeatWrapping,
  Vector3,
  type Mesh,
  type ShaderMaterial,
  type BufferGeometry,
} from 'three'
import { coordinates, position, rad } from './math'
import { expandPlates, width, height, plateAt } from './scienceMath'
import { plates } from '../atlas/science'
import type { Exhibit } from '../atlas/Exhibit'
const Volcano = lazy(() => import('./Volcano'))
const Solar = lazy(() => import('./Solar'))
const Field = lazy(() => import('./Field'))
export type SceneProps = {
  earth: RefObject<Mesh<BufferGeometry, ShaderMaterial> | null>
  state: Exhibit
}

export function tags(s: Pick<Exhibit, 'labels' | 'mode' | 'selected'>) {
  const nodes = s.labels.current?.children
  const occupied: number[][] = []
  if (nodes) for (const item of nodes) (item as HTMLElement).hidden = true
  return (i: number, p: Vector3, angle?: number, text = true) => {
    const node = nodes?.[i] as HTMLElement
    if (!node) return
    const chosen = s.selected === i
    const half = window.innerWidth / 2
    if (Math.abs(p.x) > half + 2 || Math.abs(p.y) > window.innerHeight / 2)
      return
    const limit = half - (s.mode === 'solar' ? 38 : 74)
    const x = Math.max(-limit, Math.min(limit, p.x)),
      y = -p.y
    if (
      !chosen &&
      occupied.some(
        ([a, b]) =>
          Math.abs(a - x) < (s.mode === 'solar' ? 69 : 120) &&
          Math.abs(b - y) < (angle === undefined ? 24 : 50),
      )
    )
      return
    node.hidden = false
    node.classList.toggle('chosen', chosen)
    node.style.transform = 'translate(' + x + 'px,' + y + 'px)'
    const arrow = node.lastElementChild as HTMLElement
    arrow.hidden = angle === undefined
    if (!arrow.hidden) arrow.style.transform = 'rotate(' + angle + 'rad)'
    ;(node.firstElementChild as HTMLElement).hidden = !text
    occupied.push([x, y])
    return { x, y: -y }
  }
}
const anchors = plates.map((p) => {
  const point = position(p.lat, p.lon)
  const east = position(0, p.lon + 90)
  const direction = point
    .clone()
    .cross(east)
    .multiplyScalar(Math.cos(p.bearing * rad))
    .addScaledVector(east, Math.sin(p.bearing * rad))
  return { point, direction }
})
function Plates({ earth, state: s }: SceneProps) {
  const invalidate = useThree((state) => state.invalidate)
  const [map, load] = useState<DataTexture>()
  useEffect(() => {
    if (map) invalidate()
  }, [map, invalidate])
  const tapped = useRef<{ i: number; point: Vector3 }>(undefined)
  useEffect(() => {
    if (s.selected === undefined) tapped.current = undefined
  }, [s.selected])
  useEffect(() => {
    let texture: DataTexture | undefined
    const abort = new AbortController()
    fetch(import.meta.env.BASE_URL + 'plates.bin', { signal: abort.signal })
      .then((r) => r.arrayBuffer())
      .then((buffer) => {
        if (abort.signal.aborted) return
        texture = new DataTexture(
          expandPlates(new DataView(buffer)),
          width,
          height,
          RedFormat,
        )
        texture.flipY = true
        texture.wrapS = RepeatWrapping
        texture.magFilter = texture.minFilter = NearestFilter
        texture.needsUpdate = true
        load(texture)
      })
      .catch(() => {
        if (!abort.signal.aborted) s.exit()
      })
    return () => {
      abort.abort()
      texture?.dispose()
    }
  }, [])
  useFrame(() => {
    const mesh = earth.current
    if (!s.active || !mesh || !map) return
    const u = mesh.material.uniforms
    u.plateMap.value = map
    u.boundaries.value = +s.flags[0]
    u.plateFocus.value = (s.selected ?? -1) + 1
    s.hit.current = (_x, _y, p) => {
      if (!p) return
      const { lat, lon } = coordinates(p)
      const i = plateAt(map.image.data as Uint8Array, lat, lon)
      tapped.current = { i, point: p }
      return i
    }

    const show = tags(s)
    const add = (i: number) => {
      const chosen = i === s.selected
      const { point, direction } = anchors[i]
      const v = point.clone().applyQuaternion(mesh.quaternion)
      const useTap =
        chosen &&
        tapped.current?.i === i &&
        (v.z < 0.15 ||
          Math.abs(v.x * mesh.scale.x + mesh.position.x) >
            innerWidth / 2 - 40 ||
          Math.abs(v.y * mesh.scale.x + mesh.position.y) > innerHeight / 2 - 80)
      if (useTap) v.copy(tapped.current!.point).applyQuaternion(mesh.quaternion)
      if (
        v.z < (chosen ? 0.03 : 0.25) ||
        (!chosen &&
          i > 10 &&
          u.magnification.value < 1.7 &&
          !['CA', 'CO', 'JF', 'PS', 'SC'].includes(plates[i].code))
      )
        return
      const arrow = direction.clone().applyQuaternion(mesh.quaternion)
      const text = s.labelsOn && (chosen || s.flags[1])
      if (text || s.flags[2])
        show(
          i,
          v.multiplyScalar(mesh.scale.x).add(mesh.position),
          s.flags[2] && !useTap ? Math.atan2(-arrow.y, arrow.x) : undefined,
          text,
        )
    }
    if (s.selected !== undefined) add(s.selected)
    anchors.forEach((_, i) => {
      if (s.selected !== i) add(i)
    })
  })
  return null
}
export default function ScienceScene(props: SceneProps) {
  const mode = props.state.mode
  return (
    <Suspense fallback={null}>
      {mode === 'volcano' ? (
        <Volcano {...props} />
      ) : mode === 'solar' ? (
        <Solar {...props} />
      ) : mode === 'field' ? (
        <Field {...props} />
      ) : (
        <Plates {...props} />
      )}
    </Suspense>
  )
}
