"""Run from repo root. See README for Natural Earth, NOAA and NASA inputs."""
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
import shapefile

src = Path('/tmp/styles')
out = Path('public/styles')
out.mkdir(exist_ok=True)
W, H = 4096, 2048


def rasterize(image, shape, value):
    # Cut holes in a local mask so enclaves drawn earlier survive.
    mask = Image.new("1", image.size)
    draw = ImageDraw.Draw(mask)
    parts = list(shape.parts)+[len(shape.points)]
    for start, end in zip(parts, parts[1:]):
        ring = [((x+180)*W/360, (90-y)*H/180) for x, y in shape.points[start:end]]
        area = sum(x*v-y*u for (x,y),(u,v) in zip(ring,ring[1:]))
        draw.polygon(ring, int(area > 0))
    image.paste(value, (0, 0, W, H), mask)


def countries():
    # Build a contact graph from the final raster including wrap at ±180.
    grid = Image.new('I', (W,H))
    with shapefile.Reader(src/'ne_10m_admin_0_countries.shp') as data:
        for i, feature in enumerate(data.iterShapeRecords(),1):
            rasterize(grid,feature.shape,i)
    ids = np.asarray(grid)
    graph = {code:set() for code in range(1,int(ids.max())+1)}
    borders = np.zeros_like(ids, dtype=bool)
    for axis in (0,1):
        other = np.roll(ids,1,axis)
        touch = (ids!=other)&(ids>0)&(other>0)
        if axis==0:
            touch[0] = False
        borders |= touch
        for a,b in zip(ids[touch],other[touch]):
            graph[a].add(b)
            graph[b].add(a)
    palette = [(150,207,157),(252,220,125),(235,150,140),(185,166,223),
               (115,210,202),(252,188,139),(144,188,235)]
    # Choose the most constrained neighbor first, breaking ties by record ID.
    assigned = {}
    while len(assigned)<len(graph):
        available = graph.keys()-assigned.keys()
        def adjacent(i):
            return {assigned[j] for j in graph[i] if j in assigned}
        code = max(available,key=lambda i:(len(adjacent(i)),len(graph[i]),-i))
        assigned[code] = next((code*5+n)%7 for n in range(7) if (code*5+n)%7 not in adjacent(code))
    lookup = [(0,0,0)]+[palette[assigned[i]] for i in graph]
    rgb = np.array(lookup,dtype=np.uint8)[ids]
    rgb[borders] = (69,92,110)
    Image.fromarray(rgb).save(out/'countries.webp',lossless=True)
    return (ids>0).astype('uint8')*255


def sculpt(mask):
    dem = np.fromfile(src/'etopo.dat',dtype='>i2').reshape(2160,4320)
    meters = np.roll(dem,2160,axis=1).clip(0,6000)
    elevation = Image.fromarray((meters*0.0425).astype('uint8')).resize((2048,1024))
    land = Image.fromarray(mask).resize(elevation.size)
    rounded = elevation.filter(ImageFilter.GaussianBlur(1.2))
    coast = land.filter(ImageFilter.GaussianBlur(2.0))
    surface = np.asarray(coast)*.39 + np.asarray(rounded)*.60
    height = Image.fromarray(surface.astype('uint8'))
    Image.merge('RGB',(land,rounded,height)).save(out/'sculpt.webp',lossless=True)
    # Radial offsets for the actual vertices, including a modest boost to narrow ridges.
    peaks = elevation.filter(ImageFilter.MaxFilter(5)).resize((720,360))
    np.stack([np.array(height.resize((720,360))),np.asarray(peaks)],axis=-1).tofile(out/'heights.bin')


def night(mask):
    Image.MAX_IMAGE_PIXELS = 100000000
    source = Image.open(src/'gray.jpg').convert('L')
    # Preserve concentrated points of light when shrinking from 13,500 columns.
    lights = source.resize((W,H),Image.Resampling.BOX)
    peak = source.reduce(3).filter(ImageFilter.MaxFilter(3)).resize((W,H))
    values = np.clip((np.asarray(lights,dtype=float)-3)*1.9,0,255)
    values = np.maximum(values,np.maximum(0,np.asarray(peak,dtype=float)-5)*.38)
    glow = Image.fromarray(values.astype('uint8'))
    Image.merge('RGB',(glow,Image.fromarray(mask),Image.new('L',(W,H)))).save(out/'night.webp',lossless=True)


if __name__=='__main__':
    land=countries()
    sculpt(land)
    night(land)
