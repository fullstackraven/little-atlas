import { useMemo, useRef } from 'react'
import {
  AdditiveBlending,
  BufferAttribute,
  DoubleSide,
  Group,
  Quaternion,
  Vector3,
} from 'three'
import { useFrame } from '@react-three/fiber'
import { tags, type SceneProps } from './ScienceScene'
import { closedLine, tailPoint, streamPoint, pole } from './scienceMath'
import { position } from './math'

const streams = 28,
  dotsPerStream = 4
const axis = new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), pole)
function curves(wind: boolean, flow = false) {
  const points: number[] = [],
    colors: number[] = [],
    phases: number[] = []
  function path(fn: (t: number) => Vector3, color: number[], offset = 0) {
    for (let j = 0; j < 80; j++)
      for (const t of [j / 80, (j + 1) / 80]) {
        points.push(...fn(t).toArray())
        colors.push(...color)
        phases.push(t * dotsPerStream + offset)
      }
  }
  if (flow) {
    for (let j = 0; j < streams; j++)
      path((t) => streamPoint(j, t), [], j * 0.618)
  } else {
    for (const [i, shell] of [1.32, 1.78, 2.33].entries()) {
      for (let lon = 25; lon < 360; lon += 60)
        path(
          (t) => closedLine(shell, lon, t, wind),
          [
            [0.12, 0.95, 0.8],
            [0.14, 0.7, 1],
            [0.05, 0.36, 1],
          ][i],
        )
    }
    if (wind)
      for (const sign of [-1, 1])
        for (let j = 0; j < 5; j++)
          path((t) => tailPoint(sign, j * 72, t), [0.04, 0.64, 0.91])
  }
  return {
    points: new Float32Array(points),
    colors: new Float32Array(colors),
    phases: new Float32Array(phases),
  }
}
const windVertex = `
attribute float phase;
varying float along;
void main(){
 along=phase;
 gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
}`
const windFragment = `
varying float along;
uniform float time;
void main(){
 float tail=fract(time*.47-along);
 gl_FragColor=vec4(1.,.8,.38,.048+.952*exp(-tail*14.));
}`
const curtainVertex = `
varying vec2 st;
uniform float time;
void main(){
 st=uv;
 float a=uv.x*6.2831853;
 float wave=sin(5.*a+time*.4)+.48*sin(13.*a);
 float lat=.353+.027*wave;
 vec3 ray=vec3(sin(lat)*cos(a),cos(lat),sin(lat)*sin(a));
 gl_Position=projectionMatrix*modelViewMatrix*vec4(ray*(1.018+uv.y*(.25+.044*wave)),1.);
}`
const curtainFragment = `
varying vec2 st;
uniform float time;
void main(){
 float a=st.x*6.2831853;
 float stripes=.74+.18*sin(54.*a+sin(8.*a)*4.+time)+.08*sin(117.*a);
 float opacity=smoothstep(0.,.14,st.y)*pow(1.-st.y,1.32)*stripes;
 gl_FragColor=vec4(mix(vec3(.18,1.,.51),vec3(.21,.78,1.),st.y),opacity);
}`
export default function Field({ earth, state: s }: SceneProps) {
  const sparks = useRef<BufferAttribute>(null)
  const particle = useMemo(() => new Vector3(), [])
  const seats = useMemo(() => new Float32Array(streams * dotsPerStream * 3), [])
  const model = useRef<Group>(null)
  const { points, colors } = useMemo(() => curves(s.flags[1]), [s.flags[1]])
  const wind = useMemo(() => curves(true, true), [])
  const uniforms = useMemo(() => ({ time: { value: 0 } }), [])
  useFrame(({ invalidate }, delta) => {
    const m = model.current,
      e = earth.current
    if (!m || !e || !s.active || document.hidden) return
    if (!s.reduced && (s.flags[1] || s.flags[2])) {
      uniforms.time.value += Math.min(delta, 0.1)
      invalidate()
    }
    const dots = sparks.current
    if (dots && s.flags[1]) {
      for (let i = 0; i < dots.count; i++) {
        const row = Math.floor(i / dotsPerStream)
        const cycle =
          (uniforms.time.value * 0.47 - row * 0.618 + (i % dotsPerStream)) /
          dotsPerStream
        const point = streamPoint(row, cycle - Math.floor(cycle), particle)
        dots.setXYZ(i, point.x, point.y, point.z)
      }
      dots.needsUpdate = true
    }
    m.position.copy(e.position)
    m.scale.copy(e.scale)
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
    const rings = [-70, 70]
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
          show(i + 1, p.clone().add(new Vector3(0, i ? -29 : 29, 0)))
      })
      if (s.selected === 0 || s.selected === 4)
        show(
          s.selected,
          new Vector3(e.position.x + r * 1.25, e.position.y + 24),
        )
      if (s.selected === 3) show(3, project(streamPoint(0, 0.1)))
      if (s.selected === 5 && rings.length) show(5, rings[0])
    }
    s.hit.current = (x, y) => {
      const near = (p: Vector3) => Math.hypot(x - p.x, y - p.y) < 22
      const i = poles.findIndex((p) => seen(p) && near(p))
      if (i >= 0) return i + 1
      if (s.flags[2] && rings.some(near)) return 5
      const dx = (x - e.position.x) / r,
        dy = (y - e.position.y) / r
      if (s.flags[1])
        for (let j = 0; j < wind.points.length; j += 18) {
          const p = project(new Vector3().fromArray(wind.points, j))
          if (seen(p) && Math.hypot(x - p.x, y - p.y) < 13) return 3
        }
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
        <lineSegments key={points.length} visible={s.flags[0]}>
          <bufferGeometry>
            <bufferAttribute attach="attributes-position" args={[points, 3]} />
            <bufferAttribute attach="attributes-color" args={[colors, 3]} />
          </bufferGeometry>
          <lineBasicMaterial
            vertexColors
            transparent
            opacity={s.selected === 0 ? 1 : 0.8}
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
              scale={[1, sign, 1]}
              frustumCulled={false}
            >
              <planeGeometry args={[1, 1, 192, 1]} />
              <shaderMaterial
                uniforms={uniforms}
                vertexShader={curtainVertex}
                fragmentShader={curtainFragment}
                blending={AdditiveBlending}
                transparent
                depthWrite={false}
                side={DoubleSide}
                forceSinglePass
              />
            </mesh>
          </group>
        ))}
        <points visible={s.flags[1]} frustumCulled={false}>
          <bufferGeometry>
            <bufferAttribute
              ref={sparks}
              attach="attributes-position"
              args={[seats, 3]}
            />
          </bufferGeometry>
          <shaderMaterial
            transparent
            depthWrite={false}
            blending={AdditiveBlending}
            vertexShader={`void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_PointSize=4.5;}`}
            fragmentShader={`void main(){gl_FragColor=vec4(1.,.68,.21,1.-smoothstep(.0,.5,length(gl_PointCoord-.5)));}`}
          />
        </points>
        <lineSegments visible={s.flags[1]}>
          <bufferGeometry>
            <bufferAttribute
              attach="attributes-position"
              args={[wind.points, 3]}
            />
            <bufferAttribute
              attach="attributes-phase"
              args={[wind.phases, 1]}
            />
          </bufferGeometry>
          <shaderMaterial
            uniforms={uniforms}
            vertexShader={windVertex}
            fragmentShader={windFragment}
            transparent
            depthWrite={false}
          />
        </lineSegments>
      </group>
    </>
  )
}
