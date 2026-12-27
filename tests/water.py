"""Optional asset checks using the same inputs as scripts/water.py."""
from PIL import Image
import shapefile

water = Image.open('public/water.webp')
assert water.size == (8192, 4096)


def sample(lon, lat):
    x = int((180+lon) * 8192/360)
    y = int((90-lat) * 8192/360)
    return water.getpixel((x, y))


# Interior samples check the final raster orientation, including both Aral remnants.
for point in [
    (-87, 47.5), (-87, 44), (-82.6, 44.6), (-81.5, 42.2), (-77.6, 43.6),
    (-121, 66), (-114, 61.5), (-97.8, 52.6), (-69.35, -15.9), (-71.6, 9.7),
    (51, 42), (108, 53.5), (31.5, 60.8), (35.6, 61.7), (74, 45.95),
    (60.7, 46.5), (58.6, 45.4), (33, -1), (29.7, -6.3), (34.45, -12),
    (14.5, 13.1), (36.2, 3.6),
]:
    assert sample(*point)[0] > 200, point

assert 0 < sample(137.4, -28.5)[0] < 150  # intermittent Lake Eyre
assert sample(-85, 44)[0] == 0  # Michigan's Lower Peninsula

missing = set(('Amazon Nile Mississippi Missouri Congo Yangtze Yellow Ganges '
               'Brahmaputra Indus Mekong Danube Rhine Volga Ob Yenisey Lena '
               'Paraná Orinoco Murray Darling').split())
with shapefile.Reader('/tmp/hydro/ne_10m_rivers_lake_centerlines.shp') as lines:
    for feature in lines.iterShapeRecords():
        name = feature.record.name_en
        if feature.record.featurecla == 'River' and name in missing:
            if any(sample(*p)[1] > 32 for p in feature.shape.points[::20]):
                missing.remove(name)
assert not missing, missing
