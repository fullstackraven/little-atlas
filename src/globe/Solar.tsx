import { pickWorld, visibleWorlds, type Tag } from './solarView'
import { useEffect, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import {
  DoubleSide,
  Group,
  Mesh,
  ShaderMaterial,
  Vector3,
  TextureLoader,
  RepeatWrapping,
  type LineBasicMaterial,
  type LineSegments,
  type BufferGeometry,
} from 'three'
import {
  worlds,
  journey,
  journeyTime,
  ease,
  duration,
  playing,
} from './journey'
import { paths, radii, orbit } from './scienceMath'
import { tags, type SceneProps } from './ScienceScene'
const vertexShader = `
varying vec3 p,n;
varying vec2 mapUV;
void main(){
 p=position;n=normalMatrix*normal;mapUV=uv;
 gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
}`
const fragmentShader = `
varying vec3 p,n;
varying vec2 mapUV;
uniform int body;
uniform sampler2D atlas;

uniform bool loaded;
uniform vec3 tint;
void main(){
 vec3 normal=normalize(n);
 // These original WebP swatches and the shared atlas are display-referred.
 vec3 c=loaded?texture2D(atlas,mapUV).rgb:tint;
 float light=dot(normal,normalize(vec3(-.52,.65,.88)));
 float rim=pow(1.-max(0.,normal.z),2.);
 if(body==0)c*=1.04-.21*rim;
 else if(body==3)c*=.54+.53*max(0.,light);
 else {
 c*=.43+.66*smoothstep(-.5,1.,light);
 c+=rim*.13*mix(c,vec3(.91,.96,1.),.6);
 }
 gl_FragColor=vec4(c,1.);
}`
const rings = `
varying vec3 p;
uniform vec3 sun;
void main(){
 float r=length(p.xy);
 float gap=1.-smoothstep(.025,.04,abs(r-1.975));
 float dust=smoothstep(1.23,1.56,r);
 float grooves=sin(81.*r)*.07+sin(219.*r)*.064+sin(33.*r)*.12;
 float alpha=(.32+.58*dust+grooves)*(1.-.96*gap)*(1.-.25*smoothstep(2.,2.2,r));
 vec3 color=mix(vec3(.61,.49,.4),vec3(1.,.88,.66),.38+.55*dust+grooves);
 if(r>2.)color=mix(color,vec3(.68,.61,.55),.44);
 // A ray toward the light intersects the planet on the far arc.
 float behind=max(0.,-dot(p,sun));
 float shade=smoothstep(.87,1.07,sqrt(max(0.,r*r-behind*behind)));
 gl_FragColor=vec4(color*(.39+.61*shade),alpha);
}`
const tints = [
  [1, 0.72, 0.15],
  [0.62, 0.56, 0.5],
  [1, 0.85, 0.55],
  [0.2, 0.55, 0.8],
  [0.79, 0.4, 0.23],
  [0.92, 0.74, 0.51],
  [0.9, 0.72, 0.46],
  [0.58, 0.84, 0.87],
  [0.38, 0.62, 0.85],
  [0.88, 0.76, 0.65],
  [0.75, 0.75, 0.72],
]
const orbitLines = new Float32Array(
  paths
    .slice(1)
    .flatMap((r) =>
      Array.from({ length: 128 }, (_, i) =>
        [i, i + 1].flatMap((j) => [
          r * Math.cos((j * Math.PI) / 64),
          0,
          r * Math.sin((j * Math.PI) / 64),
        ]),
      ).flat(),
    ),
)
export function OrbitPaths({ count = paths.length - 1 }: { count?: number }) {
  const positions = useMemo(
    () => orbitLines.subarray(0, count * 128 * 2 * 3),
    [count],
  )
  return (
    <lineSegments>
      <bufferGeometry key={count}>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      </bufferGeometry>
      <lineBasicMaterial
        transparent
        opacity={0.32}
        color="#b5d3ee"
        depthWrite={false}
      />
    </lineSegments>
  )
}
export function Body({ index }: { index: number }) {
  const invalidate = useThree((state) => state.invalidate)
  const shader = useRef<ShaderMaterial>(null)
  const uniforms = useMemo(
    () => ({
      body: { value: index },
      atlas: { value: null },
      loaded: { value: index === 3 },
      tint: { value: new Vector3(...tints[index]) },
    }),
    [index],
  )
  const ringLight = useMemo(() => ({ sun: { value: new Vector3() } }), [])
  useEffect(() => {
    const name = worlds[index]
    if (!name) return
    let mounted = true
    const texture = new TextureLoader().load(
      import.meta.env.BASE_URL + 'worlds/' + name + '.webp',
      (map) => {
        if (!mounted || !shader.current) return
        map.wrapS = RepeatWrapping
        map.anisotropy = 2
        shader.current.uniforms.atlas.value = map
        shader.current.uniforms.loaded.value = true
        invalidate()
      },
    )
    return () => {
      mounted = false
      texture.dispose()
    }
  }, [index, invalidate])
  return (
    <group>
      <mesh rotation={[0, index === 3 ? -Math.PI / 2 : 0, 0]}>
        <sphereGeometry args={[1, 72, 48]} />
        <shaderMaterial
          ref={shader}
          {...{ uniforms, fragmentShader, vertexShader }}
        />
      </mesh>
      {index === 6 && (
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <ringGeometry args={[1.23, 2.24, 160]} />
          <shaderMaterial
            uniforms={ringLight}
            vertexShader={vertexShader}
            fragmentShader={rings}
            transparent
            side={DoubleSide}
            depthWrite={false}
            forceSinglePass
          />
        </mesh>
      )}
      {index === 0 && (
        <mesh scale={1.34}>
          <sphereGeometry args={[1, 48, 28]} />
          <shaderMaterial
            vertexShader={vertexShader}
            transparent
            depthWrite={false}
            fragmentShader={`
            varying vec3 n;
            void main(){
              float r=length(normalize(n).xy)*1.34;
              gl_FragColor=vec4(1.,.67,.18,.44*exp(-10.*max(0.,r-1.))*smoothstep(0.,.15,1.34-r));
            }`}
          />
        </mesh>
      )}
    </group>
  )
}
export default function Solar({ earth, state: s }: SceneProps) {
  const system = useRef<Group>(null)
  const clock = useRef({
    time: 0,
    progress: 0,
    focus: -1,
    strength: 0,
    rotation: 0,
  })
  useEffect(() => {
    s.setReady(true)
  }, [s.setReady])
  useFrame(({ invalidate }, delta) => {
    const e = earth.current,
      root = system.current
    if (!s.active || !e || !root || document.hidden) return
    e.visible = false
    const c = clock.current
    const dt = Math.min(0.055, delta)

    c.progress = journeyTime(
      c.progress,
      delta,
      s.arrived || s.selected !== undefined,
      s.reduced,
      s.leaving,
    )
    if (c.progress === duration && !s.arrived) s.setArrived(true)
    if (
      playing(
        s.flags[2],
        c.progress,
        s.selected !== undefined || c.strength > 0,
        s.leaving,
        document.hidden,
      )
    ) {
      c.time += dt * (s.reduced ? 0.17 : 0.48)
      if (!s.reduced) c.rotation += dt * 0.105
      invalidate()
    }
    if (s.leaving && (s.reduced || c.progress === 0)) {
      s.exit()
      return
    }
    if (c.progress < duration || s.leaving) invalidate()
    if (s.selected !== undefined && s.selected !== c.focus) {
      c.focus = s.selected
      c.strength = 0
    }
    const target = s.selected === undefined ? 0 : 1
    c.strength = s.reduced
      ? target
      : Math.min(1, Math.max(0, c.strength + (target ? 1 : -1) * dt * 2.1))
    if (c.strength !== target || (target === 0 && c.focus !== -1)) invalidate()
    if (c.strength === 0 && target === 0) c.focus = -1
    const focus = ease(c.strength)
    const stage = journey(c.progress),
      reveal = stage.reveal
    const unit = e.scale.x
    const show = tags(s)
    const spots: { i: number; p: Vector3; r: number }[] = []
    const center = e.position
    const orbits = root.children[0] as LineSegments<
      BufferGeometry,
      LineBasicMaterial
    >
    orbits.material.opacity = 0.32 * stage.paths * (1 - focus)
    // Pull back from the Earth–Moon pair. Carry the orbit lines and planets
    // together so the Sun enters below Earth instead of growing through it.
    const spread = 1 + 3 * (1 - reveal) ** 2
    const offset = orbit(3, c.time)
      .applyQuaternion(e.quaternion)
      .multiplyScalar(0.89 * (reveal - spread))
    offset.x -= 0.24 * (1 - reveal)
    orbits.position.copy(center).addScaledVector(offset, unit)
    orbits.quaternion.copy(e.quaternion)
    orbits.scale.setScalar(unit * 0.89 * spread)
    orbits.visible = s.flags[0] && stage.paths > 0 && focus < 1
    for (let i = 0; i < radii.length; i++) {
      const body = root.children[i + 1]
      const chosen = i === c.focus
      const intro = i === 3 || i === 10
      const pos = orbit(i, c.time)
        .applyQuaternion(e.quaternion)
        .multiplyScalar(0.89)
      if (intro) {
        const start =
          i === 3
            ? new Vector3(-0.24 * stage.pair, 0, 0)
            : new Vector3(0.58, 0.13, 0.16)
        pos.lerp(start, 1 - reveal)
      } else pos.multiplyScalar(spread).add(offset)
      const large = i === 6 ? 0.37 : i === 0 ? 0.6 : 0.64
      const size =
        i === 3
          ? stage.earth * (1 - reveal) + radii[i] * reveal
          : i === 10
            ? stage.moon * (1 - reveal) + radii[i] * reveal
            : radii[i] * reveal
      const r =
        unit *
        (chosen ? size * (1 - focus) + large * focus : size * (1 - focus))
      body.visible = r > 0.4
      if (!body.visible) continue
      body.scale.setScalar(r)
      body.position
        .copy(pos)
        .multiplyScalar(unit * (chosen ? 1 - focus : 1))
        .add(center)
      body.quaternion.copy(e.quaternion)
      body.rotateZ(i === 7 ? 1.71 : i === 6 ? -0.48 : i === 3 ? 0 : 0.08)
      body.rotateY(
        Math.atan2(Math.sin(c.rotation), Math.cos(c.rotation)) *
          (1 - focus) *
          (i === 2 ? -1 : 1),
      )
      const sphere = body.children[0] as Mesh
      if (i === 6) {
        const ring = body.children[1] as Mesh
        const light = (ring.material as ShaderMaterial).uniforms.sun
          .value as Vector3
        light
          .set(-0.52, 0.65, 0.88)
          .normalize()
          .applyQuaternion(body.quaternion.clone().invert())
          .applyQuaternion(ring.quaternion.clone().invert())
      }
      if (i === 3)
        (sphere.material as ShaderMaterial).uniforms.atlas.value =
          e.material.uniforms.baseMap.value
      spots.push({ i, p: body.position.clone(), r })
    }
    const visible = visibleWorlds(spots)
    const labels: Tag[] = []
    // Labels stay transparent to drags. Pick their rendered positions through
    // the same gesture discriminator as the planets.
    s.hit.current = (x, y) => pickWorld(visible, labels, x, y)
    if (stage.pair > 0.96 && reveal < 0.08 && s.labelsOn && s.flags[1])
      for (const { i, p, r } of visible)
        if (i === 3 || i === 10)
          show(i, p.clone().add(new Vector3(0, r + 17, 0)))
    if (reveal > 0.8 && s.labelsOn)
      for (const { i, p, r } of [...visible].sort((a, b) => b.r - a.r)) {
        if (
          s.selected === i ||
          (s.flags[1] && s.selected === undefined && focus < 0.2)
        ) {
          const above = p.y > center.y || s.selected === i
          const half = Math.max(23, (worlds[i]?.length ?? 5) * 4 + 8)
          const dy = (r + 15) * (above ? 1 : -1)
          const offsets = [
            [0, dy],
            [0, -dy],
          ]
          // A magnified Moon can be close enough to Earth to crowd both
          // vertical positions. Keep its name beside the disc in that case.
          if (i === 10 && r >= 10)
            offsets.push([half + r + 5, 0], [-half - r - 5, 0])
          for (const [dx, y] of offsets) {
            const tag = p.clone().add(new Vector3(dx, y, 0))
            if (
              visible.some(
                (b) =>
                  b.i !== i &&
                  Math.hypot(
                    Math.max(0, Math.abs(b.p.x - tag.x) - half),
                    Math.max(0, Math.abs(b.p.y - tag.y) - 10),
                  ) < b.r,
              )
            )
              continue
            const point = show(i, tag)
            if (point) {
              labels.push({
                ...point,
                i,
                half,
              })
              break
            }
          }
        }
      }
  })
  return (
    <group ref={system}>
      <OrbitPaths />
      {radii.map((_, i) => (
        <Body key={i} index={i} />
      ))}
    </group>
  )
}
