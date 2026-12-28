import { diagramShader } from './overlays'
export const vertexShader = `
 uniform mat3 sectionFrame;
 attribute vec2 centerUV;
 varying vec2 mapUV, faceUV;
 varying vec3 facing, facet, east, north, localPosition;
 void main(){
  localPosition=sectionFrame*position;
  mapUV=uv;
  faceUV=centerUV;
  vec3 radial=normalize(position);
  vec3 tangent=normalize(vec3(radial.z,0.,-radial.x)+vec3(.000001,0.,0.));
  east=normalize(normalMatrix*tangent);
  north=normalize(normalMatrix*cross(radial,tangent));
  facing=normalize(normalMatrix*radial);
  facet=normalize(normalMatrix*normal);
  gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
 }`

export const fragmentShader = `
 varying vec2 mapUV, faceUV;
 varying vec3 facing, facet, east, north, localPosition;
 uniform sampler2D baseMap, relief, edges, hydro, fine, atlas, oldAtlas;
 uniform sampler2D plateMap;
 uniform float plateFocus,boundaries;
 uniform float cut;
 uniform float outlines,magnification,blend;
 uniform int kind,oldKind;
 ${diagramShader}
 const vec3 sun=vec3(-.45,.64,.85);

 vec3 atmosphere(vec3 color, vec3 n){
  float rim=1.-max(n.z,0.);
  return mix(color,vec3(.05,.23,.43),.37*rim*rim)+vec3(.43,.7,.85)*pow(rim,5.);
 }
 vec3 daylight(vec3 color, vec3 n){
  float light=dot(n,normalize(sun));
  color*=.77+.32*light;
  color+=vec3(.05,.1,.13)*max(light-.4,0.);
  return atmosphere(color,n);
 }

 // Soft modeling marks in the clay, attached to the geographic surface.
 float grain(vec2 p){
  vec2 i=floor(p), f=fract(p);
  f=f*f*(3.-2.*f);
  vec4 a=fract(sin(dot(i,vec2(41.3,289.1))+vec4(0.,41.3,289.1,330.4))*4375.);
  return mix(mix(a.x,a.y,f.x),mix(a.z,a.w,f.x),f.y)-.5;
 }
 vec3 clay(sampler2D field,vec2 uv,vec3 data,vec3 base,vec3 n,float water){
  vec2 p=uv*vec2(84.,42.);
  float press=grain(p);
  float tooth=grain(p*12.);
  vec3 form=kind==3?normalize(facet):n;
  vec3 bump=normalize(form+.12*(east*press+north*grain(p+3.)));
  float sunlit=dot(bump,normalize(sun));
  float land=kind==3?smoothstep(1.004,1.036,length(localPosition)):smoothstep(.06,.40,data.b);
  land=mix(land,data.r,.24+.71*smoothstep(1.,6.,magnification));
  vec3 ground=mix(vec3(.30,.67,.17),vec3(.61,.81,.25),smoothstep(.24,.74,base.r));
  ground=mix(ground,vec3(1.,.73,.32),smoothstep(.67,.92,base.r));
  ground=mix(ground,vec3(.68,.38,.19),smoothstep(.17,.55,data.g));
  float ice=max(smoothstep(.73,.92,base.b)*smoothstep(.74,.91,base.r),smoothstep(.59,.84,data.g));
  ground=mix(ground,vec3(1.,.96,.86),ice);
  vec3 sea=vec3(.12,.53,.82);
  float shadow=texture2D(field,uv+vec2(-.004,.012)/sqrt(magnification)).b;
  sea*=1.-min(.40,shadow)/(1.+.10*magnification);
  sea+=vec3(.03,.12,.10)*smoothstep(.01,.17,data.b);
  vec3 color=mix(sea,ground,land*(1.-water));
  color*=.73+.36*sunlit+.082*press+.018*tooth;
  color+=vec3(.09,.06,.025)*max(sunlit,0.);
  return mix(color,atmosphere(color,n),.42);
 }

 vec3 paint(int id,sampler2D field,vec2 uv,vec3 n,vec3 base,vec2 water,float local){
  float river=smoothstep(.025,.68,water.g)*smoothstep(1.,4.,magnification);
  float lake=smoothstep(.07,.82,water.r);
  float wet=max(lake,river*.94);
  vec3 blue=mix(vec3(.32,.76,.84),vec3(.13,.54,.82),water.r);
  vec3 data=texture2D(field,uv).rgb;
  if(id==5){
    float rim=1.-max(n.z,0.);
    vec3 sea=vec3(.027,.078,.174);
    vec3 land=vec3(.094,.187,.30)+base*.085;
    vec3 dark=mix(sea,land,data.g*(1.-wet*.84));
    dark+=vec3(.04,.12,.20)*pow(rim,2.)+vec3(.14,.42,.72)*pow(rim,6.);
    float halo=texture2D(field,uv,2.3).r;
    float lights=smoothstep(.004,.62,data.r);
    return dark+vec3(.89,.49,.115)*sqrt(lights)+vec3(.66,.36,.06)*halo+vec3(.12,.29,.44)*lights*lights;
  }
  if(id==3)return clay(field,uv,data,base,n,wet);
  if(id==4){
    vec3 f=normalize(facet);
    // During the outgoing fade the replacement mesh may have no face attributes.
    vec2 center=kind==4 ? faceUV : uv;
    vec3 tile=texture2D(baseMap,center,1.8).rgb;
    vec2 sampleLand=texture2D(field,center).rg;
    float level=sampleLand.g;
    float variance=kind==4 ? fract(dot(center,vec2(437.81,296.21)))-.5 : 0.;
    vec3 ocean=mix(vec3(.064,.45,.72),vec3(.18,.69,.84),.55+variance*.28);
    vec3 ground=mix(vec3(.20,.60,.39),vec3(.65,.81,.32),smoothstep(.19,.72,tile.r));
    ground=mix(ground,vec3(.97,.72,.36),smoothstep(.65,.95,tile.r));
    ground=mix(ground,vec3(.65,.42,.32),smoothstep(.17,.6,level));
    float ice=max(smoothstep(.65,.87,tile.b)*smoothstep(.71,.87,tile.r),smoothstep(.62,.86,level));
    ground=mix(ground,vec3(.93,.97,1.),ice);
    // Smaller features retain their own land and water masks across each face.
    vec3 edgeColor=mix(vec3(.47,.73,.32),vec3(.92,.94,.96),smoothstep(.72,.89,base.b));
    ground=mix(edgeColor,ground,smoothstep(.10,.8,sampleLand.r));
    float coast=kind==4 ? smoothstep(1.009,1.034,length(localPosition)) : data.r;
    // Keep small islands and inlets that fall between angular shore vertices.
    coast=mix(coast,data.r,smoothstep(1.,6.,magnification)*.75+.24);
    float wall=(1.-smoothstep(.12,.42,dot(f,n)))*(1.-.88*local);
    coast=mix(coast,1.,wall);
    vec3 surface=mix(ocean,ground,coast*(1.-wet));
    float folded=dot(f,normalize(sun));
    surface*=.77+.42*mix(folded,dot(n,normalize(sun)),.64*local)+.11*variance;
    surface=mix(surface,ground,.22*wall)*(1.-.19*wall);
    return mix(surface,atmosphere(surface,n),.6);
  }
  vec3 color=base;
  if(id==2){
    float coverage=smoothstep(.035,.34,max(max(data.r,data.g),data.b));
    vec3 ocean=mix(vec3(.21,.57,.79),vec3(.38,.76,.84),smoothstep(.48,.85,base.g));
    color=mix(ocean,data*(.94+.09*base.g),coverage);
  }else{
    if(id==1)color=texture2D(relief,uv).rgb;
    if(local>0.){
      float ridge=texture2D(fine,vec2(uv.x,1.-uv.y)).r-128./255.;
      color+=ridge*local*(id==1?1.15:.42);
    }
  }
  color=mix(color,vec3(.11,.49,.78),river*.94);
  color=mix(color,blue,lake);
  return daylight(color,n);
 }
 void main(){
  if(cut>0. && abs(localPosition.x)<cut*localPosition.z)discard;
  vec3 n=normalize(facing);
  vec2 uv=mapUV;
  if(kind==4){
    vec3 dir=normalize(localPosition);
    uv=vec2(.5+atan(dir.x,dir.z)/6.2831853,.5+asin(dir.y)/3.14159265);
  }
  vec3 base=texture2D(baseMap,uv).rgb;
  vec2 water=texture2D(hydro,vec2(uv.x,1.-uv.y)).rg;
  float local=smoothstep(3.,10.,magnification);
  vec3 color=paint(kind,atlas,uv,n,base,water,local);
  if(blend<1.) color=mix(paint(oldKind,oldAtlas,uv,n,base,water,local),color,smoothstep(0.,1.,blend));
  float edge=texture2D(edges,uv).r;
  color=mix(color,vec3(1.,.98,.89),outlines*smoothstep(.04+.58*local,.6+.3*local,edge));
  if(diagram>0 && diagram<5) color=guides(color,normalize(localPosition));
  if(boundaries>0.||plateFocus>0.){
    float id=texture2D(plateMap,uv).r;
    if(abs(id*255.-plateFocus)<.25)color=mix(color,vec3(1.,.72,.19),.45);
    if(boundaries>0.){
      vec2 delta=max(vec2(.00024,.00048),min(fwidth(uv)*1.35,vec2(.008)));
      vec2 dx=vec2(delta.x,0.),dy=vec2(0.,delta.y);
      vec4 nearby=vec4(texture2D(plateMap,uv+dx).r,texture2D(plateMap,uv-dx).r,texture2D(plateMap,uv+dy).r,texture2D(plateMap,uv-dy).r);
      if(any(greaterThan(abs(nearby-id),vec4(.001))))color=mix(color,vec3(1.,.93,.63),.88);
    }
  }
  gl_FragColor=vec4(color,1.);
 }`
