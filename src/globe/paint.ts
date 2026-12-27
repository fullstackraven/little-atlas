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
 uniform sampler2D baseMap, relief, edges;
 uniform float amount, outlines;
 void main(){
  vec3 n=normalize(facing);
  vec3 color=mix(texture2D(baseMap,mapUV).rgb,texture2D(relief,mapUV).rgb,amount);
  float light=dot(n,normalize(vec3(-.45,.64,.85)));
  color*=.77+.32*light;
  color+=vec3(.05,.1,.13)*max(light-.4,0.);
  color=mix(color,vec3(.05,.23,.43),.37*pow(1.-max(n.z,0.),2.));
  color+=vec3(.43,.7,.85)*pow(1.-max(n.z,0.),5.);
  float edge=texture2D(edges,mapUV).r;
  color=mix(color,vec3(1.,.98,.89),outlines*smoothstep(.04,.6,edge));
  gl_FragColor=vec4(color,1.);
 }`
