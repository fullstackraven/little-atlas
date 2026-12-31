export const overlays = {
  none: 'None',
  equator: 'Equator',
  northSouth: 'Northern & Southern Hemispheres',
  eastWest: 'Eastern & Western Hemispheres',
  grid: 'Latitude & Longitude',
  axis: 'Earth’s Axis',
}
export type Overlay = keyof typeof overlays
export const overlayIds = Object.keys(overlays) as Overlay[]
// Model IDs are persisted alongside the diagrams, but never index the shader.
const models = [
  'directions',
  'inside',
  'plates',
  'field',
  'volcano',
  'motion',
  'solar',
] as const
export type Tool = Overlay | (typeof models)[number]
export const toolIds: readonly Tool[] = [...overlayIds, ...models]

export function effectiveOverlay(saved: Overlay, trip?: { overlay?: Overlay }) {
  return trip?.overlay ?? saved
}

export const diagramShader = `
 uniform int diagram;
 uniform float hemisphereSign;
 float band(float value,float width){
   float delta=max(fwidth(value),.00001);
   return 1.-smoothstep(width,width+1.,abs(value)/delta);
 }
 vec3 guides(vec3 color,vec3 dir){
   float equator=dir.y;
   float meridian=dir.x;
   if(diagram==2||diagram==3){
     float halfSide=diagram==2?dir.y:dir.x;
     if(hemisphereSign!=0.){
       if(halfSide*hemisphereSign>=0.) color=mix(color,vec3(1.,.75,.21),.34);
       else color=mix(color,vec3(.09,.19,.32),.48);
     }else color=mix(color,halfSide>0.?vec3(.98,.65,.16):vec3(.17,.38,.94),.30);
   }
   if(diagram==4){
     float lat=asin(clamp(dir.y,-1.,1.));
     float lon=atan(dir.x,dir.z);
     float grid=max(band(sin(lat*6.),.18),band(sin(lon*6.),.18));
     float extra=max(band(sin(lat*12.),.1),band(sin(lon*12.),.1));
     grid=max(grid,.8*extra*smoothstep(2.,5.,magnification));
     color=mix(color,vec3(.98,.97,.85),grid*.68);
   }
   if(diagram==3 || (diagram==4 && dir.z>=0.)){
     color=mix(color,vec3(.09,.17,.30),band(meridian,1.75)*.8);
     color=mix(color,dir.z>=0.?vec3(1.,.54,.39):vec3(.96,.95,.88),band(meridian,.83));
   }
   if(diagram!=3){
     color=mix(color,vec3(.11,.18,.25),band(equator,1.9)*.85);
     color=mix(color,vec3(1.,.88,.39),band(equator,.99));
   }
   return color;
 }
`
