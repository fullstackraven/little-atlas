import { DoubleSide, Group, ShaderMaterial } from 'three'
import type { RefObject } from 'react'
import { core, metal, rock } from './section'
const vertexShader = `
 varying vec3 p,n;
 void main(){
 p=position;n=normalMatrix*normal;
 gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
 }`
const fragmentShader = `
 varying vec3 p,n;
 uniform float selected;
 uniform bool ball;
 void main(){
 float r=length(p);
 float layer=ball?3.:r>${rock}?0.:r>${metal}?1.:2.;
 vec3 normal=normalize(n)*(gl_FrontFacing?1.:-1.);
 float key=max(0.,dot(normal,normalize(vec3(-.55,.72,.84))));
 float folds=sin(p.y*16.+sin(p.x*9.))+sin(r*45.+sin(11.*p.y)*2.);
 float grain=fract(sin(dot(floor(p.xy*450.),vec2(12.97,78.23)))*43758.);
 vec3 paint;
 if(ball){
 paint=mix(vec3(1.,.59,.12),vec3(1.,.98,.67),.18+.82*key);
 }else{
 float line=min(abs(r-${metal}),abs(r-${rock}));
 float shade=.76+.32*key+.09*abs(normal.z);
 if(layer==0.)paint=mix(vec3(.49,.25,.13),vec3(.75,.59,.29),smoothstep(.96,1.,r)+.22*grain);
 else if(layer==1.)paint=mix(vec3(.86,.23,.095),vec3(1.,.57,.24),smoothstep(.54,.98,r)+.044*folds);
 else paint=mix(vec3(1.,.55,.06),vec3(1.,.83,.29),smoothstep(.19,.54,r)+.055*folds);
 paint*=shade*(.78+.22*smoothstep(${core},.275,r))*(.8+.2*smoothstep(0.,.009,line));
 paint*=.88+.12*smoothstep(0.,.105,p.x);
 paint+=.021*(grain-.5);
 }
 if(abs(layer-selected)<.1) paint=mix(paint,vec3(1.,1.,.82),.28);
 gl_FragColor=vec4(paint,1.);
 }`
export function Cutaway({
  group,
  selected,
}: {
  group: RefObject<Group | null>
  selected: number
}) {
  const material = (ball: boolean) => (
    <shaderMaterial
      side={DoubleSide}
      vertexShader={vertexShader}
      fragmentShader={fragmentShader}
      uniforms={{ selected: { value: selected }, ball: { value: ball } }}
    />
  )
  return (
    <group ref={group} name="interior">
      {[-1, 1].map((sign) => (
        <mesh key={sign}>
          <ringGeometry args={[core, 1, 180, 1, -Math.PI / 2, Math.PI]} />
          {material(false)}
        </mesh>
      ))}
      <mesh>
        <sphereGeometry args={[core, 64, 40]} />
        {material(true)}
      </mesh>
    </group>
  )
}
export function unfold(group: Group, angle: number, selected: number) {
  group.children.forEach((obj, i) => {
    if (i < 2) obj.rotation.y = -Math.PI / 2 + (i === 0 ? -angle : angle)
    const material = (obj as import('three').Mesh).material as ShaderMaterial
    material.uniforms.selected.value = selected
  })
}
