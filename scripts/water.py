"""Generate regional detail from Natural Earth in the existing equirectangular UVs."""
from pathlib import Path

import numpy as np
import shapefile
from PIL import Image, ImageDraw, ImageFilter

ROOT = Path('/tmp/hydro')
SIZE = (8192, 4096)
SAMPLE = (16384, 8192)


def paths(shape, size):
    ends = list(shape.parts) + [len(shape.points)]
    for a, b in zip(ends, ends[1:]):
        yield [((lon+180)*size[0]/360, (90-lat)*size[1]/180)
               for lon, lat in shape.points[a:b]]


def polygons(image, shape, fill):
    draw = ImageDraw.Draw(image)
    for ring in paths(shape,image.size):
        # The shapefile winding reverses on the south-positive image axis.
        area = sum(x*v-y*u for (x,y),(u,v) in zip(ring, ring[1:]))
        draw.polygon(ring, fill if area > 0 else 0)


def generate():
    lakes = Image.new('L', SAMPLE)
    rivers = Image.new('L', SAMPLE)
    for feature in shapefile.Reader(ROOT/'ne_10m_lakes.shp').iterShapeRecords():
        variable = feature.record.name.startswith('Lake Eyre')
        polygons(lakes, feature.shape, 108 if variable else 255)

    draw = ImageDraw.Draw(rivers)
    for feature in shapefile.Reader(ROOT/'ne_10m_rivers_lake_centerlines.shp').iterShapeRecords():
        record = feature.record
        if not record.featurecla.startswith('River'):
            continue
        strength = 255 if record.scalerank <= 3 else 188 if record.scalerank <= 5 else 112
        if 'Intermittent' in record.featurecla:
            strength //= 2
        for path in paths(feature.shape,SAMPLE):
            draw.line(path, strength, width=2)

    lakes=lakes.resize(SIZE)
    rivers=rivers.resize(SIZE)

    # The coastal dataset includes the Caspian and the Gulf of Venezuela inlet.
    ocean = Image.new('L', SIZE)
    for shape in shapefile.Reader(ROOT/'ne_10m_ocean.shp').iterShapes():
        polygons(ocean, shape, 255)
    assert ocean.getpixel((400, 2048)) == 255
    for bounds in [(45,36,55,48),(-73,8,-70,10.9)]:
        west,south,east,north = bounds
        box = (int((west+180)*8192/360), int((90-north)*8192/360),
               int((east+180)*8192/360), int((90-south)*8192/360))
        water = ocean.crop(box)
        lakes.paste(255, box, water)

    # Small blur for subpixel coverage before GPU mip generation.
    channels = [i.filter(ImageFilter.GaussianBlur(.33)) for i in (lakes, rivers)]
    Image.merge('RGB', (*channels, Image.new('L', SIZE))).save(
        'public/water.webp', lossless=True, method=4)

    # Only store short-wavelength hillshade missing from the 4K maps.
    source = Image.open('/tmp/HYP_50M_SR_W.tif').convert('L')
    fine = source.resize(SIZE, Image.Resampling.LANCZOS)
    coarse = source.resize((4096,2048)).resize(SIZE)
    residual = np.asarray(fine, dtype=np.int16) - np.asarray(coarse)
    dry = np.maximum(np.asarray(lakes), np.asarray(ocean)) == 0
    detail = np.clip(128 + dry*residual*3, 0, 255).astype('uint8')
    Image.fromarray(detail).save('public/detail.jpg', quality=68, optimize=True)


if __name__ == '__main__':
    generate()
