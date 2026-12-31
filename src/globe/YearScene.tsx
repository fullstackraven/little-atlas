import { useEffect, useMemo, useRef, type RefObject } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { Group, Mesh, Vector3, type BufferGeometry, type Texture } from 'three'
import { Body } from './Solar'
import { ease } from './journey'
import { calendar, tilt, type YearClock } from './year'

// The globe's controls rotate the reference frame. The orbit only translates
// the Earth group. Its tilted child carries both poles and the spinning globe.
export default function YearScene({
  clock,
  earth,
  labels,
  reduced,
  base,
  geometry,
  active,
}: {
  clock: YearClock
  earth: RefObject<Mesh | null>
  labels: RefObject<HTMLDivElement | null>
  reduced: boolean
  base: Texture
  geometry: BufferGeometry
  active: boolean
}) {
  const root = useRef<Group>(null),
    sun = useRef<Group>(null),
    axis = useRef<Group>(null)
  const world = useRef<Mesh>(null),
    path = useRef<Mesh>(null)
  const reference = useRef<Group>(null)
  const { invalidate } = useThree()
  const uniforms = useMemo(
    () => ({ atlas: { value: base }, light: { value: new Vector3() } }),
    [base],
  )
  const previous = useRef<number | null>(null)
  useEffect(() => {
    const resume = () => {
      previous.current = null
      if (active && !document.hidden) invalidate()
    }
    document.addEventListener('visibilitychange', resume)
    clock.wake = invalidate
    resume()
    return () => {
      document.removeEventListener('visibilitychange', resume)
      clock.wake = () => {}
    }
  }, [clock, invalidate, active])
  const point = useMemo(() => new Vector3(), [])
  useFrame(({ size }) => {
    const view = earth.current,
      system = root.current,
      poles = axis.current,
      star = sun.current,
      globe = world.current,
      ring = path.current
    if (
      !active ||
      !view ||
      !system ||
      !poles ||
      !star ||
      !globe ||
      !ring ||
      document.hidden
    )
      return
    view.visible = false
    const now = performance.now()
    const delta = (now - (previous.current ?? now)) / 1000
    previous.current = now
    if (clock.step(delta, reduced)) invalidate()
    else previous.current = null
    const lean = ease((clock.elapsed - 1.65) / 1.55)
    const pull = ease((clock.elapsed - 3.4) / 2.6)
    const { x, z } = calendar(clock.day)
    system.position.copy(view.position)
    // Start centered before moving up to make room for the timeline.
    system.position.y -= view.position.y * (1 - pull)
    system.quaternion.copy(view.quaternion)
    system.rotateX(0.78 * pull)
    const radius = view.scale.x
    const orbit = radius * 0.78
    // Pull from the planet to the Sun-centered view without moving the
    // star once the child has control of the timeline.
    system.position.add(
      point
        .set(-x, 0, -z)
        .applyQuaternion(system.quaternion)
        .multiplyScalar(orbit * (1 - pull)),
    )
    star.scale.setScalar(radius * 0.265 * pull)
    star.visible = pull > 0
    ring.scale.setScalar(orbit)
    ring.visible = pull > 0.32
    if (!Array.isArray(ring.material))
      ring.material.opacity = 0.55 * ease((pull - 0.32) / 0.68)
    poles.position.set(x * orbit, 0, z * orbit)
    poles.rotation.z = tilt * lean
    poles.scale.setScalar(radius * (0.79 - 0.59 * pull))
    const guide = reference.current
    if (guide) {
      guide.position.copy(poles.position)
      guide.scale.copy(poles.scale)
      guide.visible = lean > 0 && pull < 0.48
    }
    globe.rotation.y = clock.spin
    uniforms.light.value.set(-x, 0, -z).applyQuaternion(system.quaternion)
    const tags = labels.current?.children
    if (tags) {
      poles.updateWorldMatrix(true, false)
      for (let i = 0; i < tags.length; i++) {
        const el = tags[i] as HTMLElement
        el.hidden = pull > 0.48 || (i === 2 && lean < 0.85)
        if (el.hidden) continue
        point
          .set(i === 2 ? 0.82 : 0, i === 0 ? 1.27 : i === 1 ? -1.27 : 1.06, 0)
          .applyMatrix4(poles.matrixWorld)
        const limit = size.width / 2 - 47
        el.style.transform =
          'translate(-50%,-50%) translate(' +
          Math.max(-limit, Math.min(limit, point.x)) +
          'px,' +
          -point.y +
          'px)'
      }
    }
  })
  return (
    <group ref={root}>
      <group ref={sun}>
        <Body index={0} />
      </group>
      <mesh ref={path} rotation-x={Math.PI / 2}>
        <torusGeometry args={[1, 0.004, 6, 160]} />
        <meshBasicMaterial color="#c1ddfb" transparent opacity={0.55} />
      </mesh>
      <group ref={reference}>
        <mesh position-y={1.13}>
          <cylinderGeometry args={[0.006, 0.006, 0.26, 8]} />
          <meshBasicMaterial color="#fff2ce" />
        </mesh>
        <mesh>
          <ringGeometry args={[1.115, 1.13, 32, 1, Math.PI / 2, tilt]} />
          <meshBasicMaterial color="#ffda84" />
        </mesh>
      </group>
      <group ref={axis}>
        <mesh>
          <cylinderGeometry args={[0.013, 0.013, 2.43, 12]} />
          <meshBasicMaterial color="#ffda84" />
        </mesh>
        <mesh ref={world} geometry={geometry}>
          <shaderMaterial
            uniforms={uniforms}
            vertexShader={`
          varying vec2 mapUV;
          varying vec3 n;
          void main(){
            mapUV=uv;
            n=normalMatrix*normal;
            gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
          }`}
            fragmentShader={`
          uniform sampler2D atlas;
          uniform vec3 light;
          varying vec2 mapUV;
          varying vec3 n;
          void main(){
            vec3 v=normalize(n);
            float incidence=dot(v,light);
            float day=smoothstep(-.06,.06,incidence);
            vec3 c=texture2D(atlas,mapUV).rgb;
            c*=.2+day*(.55+.34*max(incidence,0.));
            gl_FragColor=vec4(c+vec3(.14,.32,.48)*pow(1.-max(v.z,0.),4.),1.);
          }`}
          />
        </mesh>
      </group>
    </group>
  )
}
