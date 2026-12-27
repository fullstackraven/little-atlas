export const vertexShader = `
 varying vec2 mapUV;
 varying vec3 facing;
 void main(){
  mapUV=uv;
  facing=normalMatrix*normal;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
 }`
export const fragmentShader = `
 varying vec2 mapUV;
 varying vec3 facing;
 uniform sampler2D baseMap, relief, edges, hydro, fine;
 uniform float amount, outlines,magnification;
 void main(){
  vec3 n=normalize(facing);
  vec3 color=mix(texture2D(baseMap,mapUV).rgb,texture2D(relief,mapUV).rgb,amount);
  // One UV for both surfaces, relief residuals, rivers, lakes and outlines.
  vec2 regionalUV=vec2(mapUV.x,1.-mapUV.y);
  float local=smoothstep(3.,10.,magnification);
  if(local>0.){
    float ridge=texture2D(fine,regionalUV).r-128./255.;
    color+=ridge*local*mix(.42,1.15,amount);
  }
  vec2 water=texture2D(hydro,regionalUV).rg;
  float river=smoothstep(.025,.68,water.g)*smoothstep(1.,4.,magnification);
  float lake=smoothstep(.07,.82,water.r);
  color=mix(color,vec3(.11,.49,.78),river*.94);
  color=mix(color,mix(vec3(.32,.76,.84),vec3(.13,.54,.82),water.r),lake);
  float light=dot(n,normalize(vec3(-.45,.64,.85)));
  color*=.77+.32*light;
  color+=vec3(.05,.1,.13)*max(light-.4,0.);
  color=mix(color,vec3(.05,.23,.43),.37*pow(1.-max(n.z,0.),2.));
  color+=vec3(.43,.7,.85)*pow(1.-max(n.z,0.),5.);
  float edge=texture2D(edges,mapUV).r;
  color=mix(color,vec3(1.,.98,.89),outlines*smoothstep(.04+.58*local,.6+.3*local,edge));
  gl_FragColor=vec4(color,1.);
 }`
