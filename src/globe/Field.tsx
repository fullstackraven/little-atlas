import { useMemo, useRef } from 'react'
import { Group, Quaternion, Vector3 } from 'three'
import { useFrame } from '@react-three/fiber'
import { tags, type SceneProps } from './ScienceScene'
import { fieldPoint, pole } from './scienceMath'
import { position } from './math'

function lines() {
  const points: number[] = []
  for (const radius of [1.33, 1.88])
    for (let j = 0; j < 10; j++) {
      for (let k = 0; k < 56; k++)
        for (const t of [k, k + 1])
          points.push(...fieldPoint(radius, j * 36, t / 56).toArray())
    }
  return new Float32Array(points)
}
const axis = new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), pole)
const wind = [-1.16, -0.55, 0, 0.55, 1.16]
function strokes() {
  return new Float32Array(
    wind.flatMap((y) => [
      -1.99,
      y,
      0,
      -1.21,
      y,
      0,
      -1.32,
      y + 0.08,
      0,
      -1.21,
      y,
      0,
      -1.32,
      y - 0.08,
      0,
      -1.21,
      y,
      0,
    ]),
  )
}
export default function Field({ earth, state: s }: SceneProps) {
  const model = useRef<Group>(null),
    stream = useRef<Group>(null)
  const points = useMemo(lines, []),
    arrows = useMemo(strokes, [])
  useFrame(() => {
    const m = model.current,
      e = earth.current
    if (!m || !e || !s.active || !stream.current) return
    for (const item of [m, stream.current]) {
      item.position.copy(e.position)
      item.scale.copy(e.scale)
    }
    m.quaternion.copy(e.quaternion).multiply(axis)
    const r = m.scale.x
    const project = (v: Vector3) =>
      v.applyQuaternion(m.quaternion).multiplyScalar(r).add(e.position)
    const seen = (p: Vector3) =>
      p.z >= 0 || Math.hypot(p.x - e.position.x, p.y - e.position.y) > r
    const poles = [
      project(new Vector3(0, 1.04, 0)),
      project(new Vector3(0, -1.04, 0)),
    ]
    const rings = [-68, 68]
      .flatMap((lat) =>
        Array.from({ length: 32 }, (_, i) =>
          project(position(lat, (i * 360) / 32).multiplyScalar(1.05)),
        ),
      )
      .filter(seen)
    const show = tags(s)
    if (s.labelsOn) {
      poles.forEach((p, i) => {
        if (seen(p) && (s.selected === undefined || s.selected === i + 1))
          show(i + 1, p.clone().add(new Vector3(0, i ? -21 : 21, 0)))
      })
      if (s.selected === 0 || s.selected === 4)
        show(
          s.selected,
          new Vector3(e.position.x + r * 1.25, e.position.y + 24),
        )
      if (s.selected === 3)
        show(3, new Vector3(e.position.x - r * 1.38, e.position.y))
      if (s.selected === 5 && rings.length) show(5, rings[0])
    }
    s.hit.current = (x, y) => {
      const near = (p: Vector3) => Math.hypot(x - p.x, y - p.y) < 22
      const i = poles.findIndex((p) => seen(p) && near(p))
      if (i >= 0) return i + 1
      if (s.flags[2] && rings.some(near)) return 5
      const dx = (x - e.position.x) / r,
        dy = (y - e.position.y) / r
      if (s.flags[1] && dx < -1.14 && dx > -2.3 && Math.abs(dy) < 1.45) return 3
      if (s.flags[0])
        for (let k = 0; k < points.length; k += 12) {
          const p = project(new Vector3().fromArray(points, k))
          if (seen(p) && near(p)) return 0
        }
      if (Math.hypot(dx, dy) < 2.05) return 4
    }
  })
  return (
    <>
      <group ref={model}>
        <lineSegments visible={s.flags[0]}>
          <bufferGeometry>
            <bufferAttribute attach="attributes-position" args={[points, 3]} />
          </bufferGeometry>
          <lineBasicMaterial
            color="#94f4ff"
            transparent
            opacity={s.selected === 0 ? 1 : 0.82}
            depthWrite={false}
          />
        </lineSegments>
        {[-1, 1].map((sign) => (
          <group key={sign}>
            <mesh position={[0, sign * 1.04, 0]}>
              <sphereGeometry args={[0.075, 18, 12]} />
              <meshBasicMaterial color={sign > 0 ? '#ff956e' : '#97e4ff'} />
            </mesh>
            <mesh
              visible={s.flags[2]}
              position={[0, sign * 0.974, 0]}
              rotation={[Math.PI / 2, 0, 0]}
            >
              <torusGeometry args={[0.394, 0.035, 8, 64]} />
              <meshBasicMaterial color="#73ffc1" transparent opacity={0.84} />
            </mesh>
          </group>
        ))}
      </group>
      <group ref={stream} visible={s.flags[1]}>
        <lineSegments>
          <bufferGeometry>
            <bufferAttribute attach="attributes-position" args={[arrows, 3]} />
          </bufferGeometry>
          <lineBasicMaterial color="#ffd589" />
        </lineSegments>
      </group>
    </>
  )
}
