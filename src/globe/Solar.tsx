import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { DoubleSide, Group, Mesh, ShaderMaterial, Vector3 } from 'three'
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
float hash(vec3 v){return fract(sin(dot(v,vec3(127.1,311.7,74.7)))*43758.5453);}
float noise(vec3 p){
 vec3 a=floor(p),b=fract(p);
 b=b*b*(3.-2.*b);
 vec3 x=vec3(1,0,0),y=x.yxz,z=x.yzx;
 return mix(mix(mix(hash(a),hash(a+x),b.x),mix(hash(a+y),hash(a+x+y),b.x),b.y),
 mix(mix(hash(a+z),hash(a+x+z),b.x),mix(hash(a+y+z),hash(a+x+y+z),b.x),b.y),b.z);
}
void main(){
 vec3 v=normalize(p), normal=normalize(n);
 float f=.55*noise(v*4.)+.27*noise(v*10.)+.13*noise(v*23.)+.05*noise(v*66.);
 float h=v.y+.06*(f-.5);
 float band=sin(26.*h+f*1.8)*.24+sin(h*59.)*.09+sin(12.*h)*.13;
 vec3 c=vec3(1.);
 if(body==0){c=mix(vec3(1.,.45,.04),vec3(1.,.96,.56),f*.85+normal.z*.33);}
 if(body==1||body==10){
 c=mix(vec3(.39,.37,.36),vec3(.94,.92,.87),f);
 if(body==1)c*=vec3(.93,.84,.77);
 for(int j=0;j<2;j++){
 vec3 cell=v*(j==0?4.:10.);
 float d=length(fract(cell)-.5);
 float r=.11+.23*hash(floor(cell));
 c*=1.-.29*(1.-smoothstep(r*.7,r,d))+.19*(1.-smoothstep(.0,.047,abs(d-r)));
 }}
 if(body==2)c=mix(vec3(.85,.54,.2),vec3(1.,.96,.74),f+.32*band);
 if(body==3)c=texture2D(atlas,mapUV).rgb;
 if(body==4){c=mix(vec3(.51,.19,.10),vec3(1.,.59,.31),smoothstep(.23,.78,f));c=mix(c,vec3(.98,.9,.8),smoothstep(.92,1.,abs(v.y)+.1*f));}
 if(body==5){
 c=mix(vec3(.59,.31,.18),vec3(1.,.91,.75),.59+band+.25*(f-.5));
 float spot=length((v-vec3(.35,-.27,.9))*vec3(3.4,7.,2.));
 c=mix(c,vec3(.78,.29,.12),1.-smoothstep(.63,1.,spot));}
 if(body==6)c=mix(vec3(.68,.44,.24),vec3(1.,.92,.69),.55+band*.58);
 if(body==7)c=vec3(.55,.875,.9)+band*.045+f*.06;
 if(body==8)c=vec3(.32,.64,.86)+band*.077+.15*f+smoothstep(.75,.9,f)*.2;
 if(body==9){
 c=mix(vec3(.55,.34,.2),vec3(.96,.88,.76),f);
 float heart=length(vec2(abs(v.x)-.19,v.y-.12))+.46*max(0.,-v.y);
 if(v.z>.5)c=mix(c,vec3(.99,.9,.78),1.-smoothstep(.32,.42,heart+.08*f));}
 float light=max(0.,dot(normal,normalize(vec3(-.52,.65,.88))));
 if(body!=0)c*=.54+.53*light;
 gl_FragColor=vec4(c,1.);
}`
const ease = (x: number) => {
  const t = Math.max(0, Math.min(1, x))
  return t * t * (3 - 2 * t)
}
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
function Body({ index }: { index: number }) {
  const uniforms = useMemo(
    () => ({ body: { value: index }, atlas: { value: null } }),
    [index],
  )
  return (
    <group>
      <mesh rotation={[0, index === 3 ? -Math.PI / 2 : 0, 0]}>
        <sphereGeometry args={[1, 48, 32]} />
        <shaderMaterial {...{ uniforms, fragmentShader, vertexShader }} />
      </mesh>
      {index === 6 &&
        [
          [1.23, 1.56],
          [1.61, 1.81],
          [1.85, 2.05],
        ].map(([a, b]) => (
          <mesh key={a} rotation={[Math.PI / 2, 0, 0]}>
            <ringGeometry args={[a, b, 100]} />
            <meshBasicMaterial
              color="#f6d7a1"
              transparent
              opacity={a === 1.61 ? 0.62 : 0.88}
              side={DoubleSide}
            />
          </mesh>
        ))}
      {index === 0 &&
        [1.06, 1.14, 1.24].map((k) => (
          <mesh key={k} scale={k}>
            <sphereGeometry args={[1, 32, 20]} />
            <meshBasicMaterial
              color="#ffbd47"
              transparent
              opacity={0.09}
              depthWrite={false}
            />
          </mesh>
        ))}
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
    if (!s.active || !e || !root) return
    e.visible = false
    const c = clock.current
    const dt = Math.min(0.055, delta)
    const running = s.flags[2] && !document.hidden && s.selected === undefined
    if (running) {
      c.time += dt * (s.reduced ? 0.25 : 1)
      if (!s.reduced) c.rotation += dt * 0.23
      invalidate()
    }
    c.progress =
      s.reduced || s.selected !== undefined
        ? 1
        : Math.min(
            1,
            Math.max(0, c.progress + (s.leaving ? -dt * 1.65 : dt * 0.68)),
          )
    if (s.leaving && (s.reduced || c.progress === 0)) {
      s.exit()
      return
    }
    if (c.progress < 1 || s.leaving) invalidate()
    if (s.selected !== undefined && s.selected !== c.focus) {
      c.focus = s.selected
      c.strength = 0
    }
    const target = s.selected === undefined ? 0 : 1
    c.strength = s.reduced
      ? target
      : Math.min(1, Math.max(0, c.strength + (target ? 1 : -1) * dt * 2.1))
    if (c.strength !== target) invalidate()
    const focus = ease(c.strength)
    const journey = ease(c.progress),
      reveal = ease((c.progress - 0.32) / 0.68)
    const unit = e.scale.x
    const show = tags(s)
    const spots: { i: number; p: Vector3; r: number }[] = []
    const center = e.position
    const orbits = root.children[0]
    orbits.position.copy(center)
    orbits.quaternion.copy(e.quaternion)
    orbits.scale.setScalar(unit * 0.89)
    orbits.visible = s.flags[0] && reveal > 0.28 && focus < 0.4
    for (let i = 0; i < radii.length; i++) {
      const body = root.children[i + 1]
      const chosen = i === c.focus
      const intro = i === 3 || i === 10
      const pos = orbit(i, c.time)
        .applyQuaternion(e.quaternion)
        .multiplyScalar(0.89)
      if (intro) {
        const start = i === 3 ? new Vector3() : new Vector3(0.75, 0.25, 0.16)
        pos.lerp(start, 1 - reveal)
      }
      const large = i === 6 ? 0.37 : i === 0 ? 0.6 : 0.64
      const size =
        i === 3
          ? 1 - journey * (1 - radii[i])
          : i === 10
            ? radii[i] * journey + 0.13 * Math.sin(Math.PI * journey)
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
      ;(sphere.material as ShaderMaterial).uniforms.atlas.value =
        e.material.uniforms.baseMap.value
      spots.push({ i, p: body.position.clone(), r })
    }
    spots.sort((a, b) => b.p.z - a.p.z)
    const visible = spots.filter(
      ({ p }, i) =>
        !spots
          .slice(0, i)
          .some((b) => Math.hypot(p.x - b.p.x, p.y - b.p.y) < b.r),
    )
    s.hit.current = (x, y) =>
      visible
        .map((b) => ({ i: b.i, d: Math.hypot(x - b.p.x, y - b.p.y) - b.r }))
        .filter((b) => b.d < 18)
        .sort((a, b) => a.d - b.d)[0]?.i
    if (reveal > 0.8 && s.labelsOn)
      for (const { i, p, r } of [...visible].sort((a, b) => b.r - a.r)) {
        if (
          s.selected === i ||
          (s.flags[1] && s.selected === undefined && focus < 0.2)
        ) {
          const above = p.y > center.y || s.selected === i
          for (const side of above ? [1, -1] : [-1, 1]) {
            const tag = p.clone().add(new Vector3(0, (r + 15) * side, 0))
            if (
              visible.some(
                (b) =>
                  b.i !== i &&
                  Math.abs(b.p.x - tag.x) < b.r + 25 &&
                  Math.abs(b.p.y - tag.y) < b.r + 10,
              )
            )
              continue
            show(i, tag)
            break
          }
        }
      }
  })
  return (
    <group ref={system}>
      <lineSegments>
        <bufferGeometry>
          <bufferAttribute
            attach="attributes-position"
            args={[orbitLines, 3]}
          />
        </bufferGeometry>
        <lineBasicMaterial
          transparent
          opacity={0.32}
          color="#b5d3ee"
          depthWrite={false}
        />
      </lineSegments>
      {radii.map((_, i) => (
        <Body key={i} index={i} />
      ))}
    </group>
  )
}
