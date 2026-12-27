"""Run from repository root with extracted Natural Earth files in /tmp."""
import struct
from regions import write_regions
import numpy as np
from PIL import Image,ImageDraw,ImageFilter
W,H=4096,2048
size=W,H
land=Image.new('L',size)
lines=Image.new('L',size)
def xy(x,y):return ((x+180)*W/360,(90-y)*H/180)
with open('/tmp/ne_50m_land.shp','rb') as f:
 f.seek(100)
 while header:=f.read(8):
  record=f.read(struct.unpack('>ii',header)[1]*2)
  n,m=struct.unpack_from('<ii',record,36)
  starts=(*struct.unpack_from('<%di'%n,record,44),m)
  points=[xy(*p) for p in struct.iter_unpack('<dd',record[44+n*4:])]
  for a,b in zip(starts,starts[1:]):
   ring=points[a:b]
   ImageDraw.Draw(land).polygon(ring,255)
   if b-a>15:
    ImageDraw.Draw(lines).line(ring,255,3)
divides = [
 [(66,69),(65,67),(61,64),(59,61),(59,56),(59,54),(58,51),(55,51.7),(51,51),(51.9,47),(49,44),(47.8,42.5),(45,42.6),(42,43.3),(39,44.2)],
 [(29,41.4),(29,41),(28.5,40.7),(26.7,40.4),(26.2,40)],
 [(32.3,31.3),(32.35,30.6),(32.55,29.9)],
 [(-79,9.4),(-79.6,8.9)]]
write_regions(land,xy,divides)
for path in divides:
 ImageDraw.Draw(lines).line([xy(*p) for p in path],255,3)
ImageDraw.Draw(lines).rectangle((0,H-3,W,H),0)
for x in [0,W-1]:ImageDraw.Draw(lines).line((x,0,x,H),0,4)
lines.filter(ImageFilter.GaussianBlur(.65)).save('public/edges.png')
def read(name):
 return np.asarray(Image.open('/tmp/'+name+'_50M_SR_W.tif').resize(size),np.float32)
def mix(a,b,t):return a+(np.array(b,dtype='f')-a)*np.clip(t,0,1)[...,None]
def blur(i,r):return np.asarray(i.filter(ImageFilter.GaussianBlur(r)),np.float32)/255
ne=read('NE2')
r,g,b=ne.transpose(2,0,1)
mask=np.asarray(land,np.float32)/255
mask[(b-r>36)&(r<170)]=0
coast=Image.fromarray(np.uint8(mask*255))
ice=np.clip((b-200)/25,0,1)*np.clip((b-r+12)/12,0,1)
green=mix(np.array([55,145,91],'f'),[178,211,103],(r-132)/72)
base=mix(green,[249,206,126],(r-g+15)/32)
base=mix(base,[243,251,251],ice)
ocean=mix(np.array([34,127,201],'f'),[84,178,224],(r-86)/65)
ocean=mix(ocean,[91,224,218],blur(coast,11)*1.85)
ocean-=blur(coast,2)[...,None]*78
def save(name,color):
 color-=((1-blur(coast,3))*54)[...,None]
 result=mix(ocean,color,blur(coast,.55))
 Image.fromarray(np.clip(result,0,255).astype('uint8')).save('public/'+name+'.webp',quality=91)
hyp=read('HYP')
value=Image.fromarray(hyp.mean(2).astype('uint8'))
detail=blur(value,0)-blur(value,5)
# Enhance interior hillshade at two scales. Leave water and shore transitions alone.
interior=np.clip((blur(coast,4)-.8)*5,0,1)
broad=blur(value,5)-blur(value,16)
enhanced=detail*430+interior*(detail*210+broad*105)
# Roll off extremes in steep mountains before quantizing the terrain map.
shoulder = 100 * np.tanh(enhanced / 100)
save('relief',mix(base,(hyp-160)*1.35+155,.62*np.ones_like(r))+shoulder[...,None])
save('earth',base+detail[...,None]*115)
