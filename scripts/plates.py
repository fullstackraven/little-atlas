"""Run with the fraxen/tectonicplates PB2002 GeoJSON and original pole table as arguments.
Hugo Ahlenius/Nordpil and Peter Bird, ODC-By 1.0. See README."""
import json, sys, struct
import numpy as np
from scipy.ndimage import distance_transform_edt
from PIL import Image, ImageDraw

w, h = 4096, 2048
raster = Image.new('L', (w,h))
draw = ImageDraw.Draw(raster)
names = {}
for f in json.load(open(sys.argv[1]))['features']:
    props, geom = f['properties'], f['geometry']
    code = props['Code']
    names[code] = props['PlateName']
    polys = geom['coordinates']
    for rings in polys if geom['type']=='MultiPolygon' else [polys]:
        assert len(rings)==1
        draw.polygon([((x+180)*w/360,(90-y)*h/180) for x,y in rings[0]], list(names).index(code)+1)

ids = np.asarray(raster).copy()
# Repair any subpixel gaps by nearest coverage.
if not ids.all():
    print('uncovered pixels', (ids==0).sum())
    ids = ids[tuple(distance_transform_edt(ids==0,return_distances=False,return_indices=True))]
with open('public/plates.bin','wb') as out:
    for row in ids:
        for end in np.r_[np.where(row[1:]!=row[:-1])[0]+1,w]:
            out.write(struct.pack('<HB',end,int(row[end-1])))
poles = {p[0]:list(map(float,p[1:4])) for p in map(str.split,open(sys.argv[2])) if p}
def xyz(lat,lon):
    a,b=np.radians([lat,lon])
    return np.array([np.cos(a)*np.cos(b),np.cos(a)*np.sin(b),np.sin(a)])
def rotation(key):
    lat,lon,speed=poles[key]
    return xyz(lat,lon)*speed
records=[]
for i, (key,name) in enumerate(names.items(),1):
    pad = np.pad(ids==i,((0,0),(300,300)),mode='wrap')
    dist=distance_transform_edt(pad)[:,300:-300]
    y,x=np.unravel_index(np.argmax(dist*np.cos(np.linspace(-np.pi/2,np.pi/2,h))[:,None]),ids.shape)
    lat,lon=round(90-(y+.5)*180/h,2),round((x+.5)*360/w-180,2)
    neighbors=[]
    for dy,dx in [(0,1),(0,-1),(1,0),(-1,0)]:
        adjacent=np.roll(ids,(dy,dx),(0,1))
        if dy: adjacent[0 if dy==1 else -1] = ids[0 if dy==1 else -1]
        neighbors.extend(adjacent[(ids==i)&(adjacent!=i)])
    near=list(names)[np.bincount(neighbors).argmax()-1]
    v=np.cross(rotation(key)-rotation(near),xyz(lat,lon))
    east=xyz(0,lon+90)
    north=np.cross(xyz(lat,lon),east)
    bearing=round(np.degrees(np.arctan2(v@east,v@north)))%360
    # Relative angular velocity in degrees per million years to cm per year.
    speed=round(float(np.radians(np.linalg.norm(v))*6371/10),1)
    records.append(dict(code=key,name=name,lat=lat,lon=lon,near=near,bearing=bearing,speed=speed))
    print(key,name,lat,lon,near,bearing)
json.dump(records,open('src/atlas/plates.json','w'),indent=2)
