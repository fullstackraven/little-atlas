"""Generate the polygon stream and interior label anchors from the map source."""
from pathlib import Path
import struct
import json
import shapefile
import shapely as sh
import numpy as np

short = dict(USA='United States', CHN='China', CYN='Northern Cyprus',
             FSM='Micronesia', CZE='Czechia')
features = []
with shapefile.Reader('/tmp/styles/ne_10m_admin_0_countries.shp') as data:
    for feature in data.iterShapeRecords():
        code = feature.record.ADM0_A3
        if code in ('ATA','SPI','CNM','USG','BRT','BRI','KAS','DHE','AKR','KAB','SCR','PGA','BJN','SER'):
            continue
        geom = sh.geometry.shape(feature.shape.__geo_interface__)
        parts = list(sh.get_parts(geom.simplify(.012)))
        main = max(parts, key=lambda p:p.area)
        center = sh.maximum_inscribed_circle(main, tolerance=.001).coords[0]
        area = geom.area * np.cos(np.radians(center[1]))
        features.append((area,code,short.get(code,feature.record.NAME_EN),center,parts))

# Each polygon stores a rejection box followed by exterior and interior rings.
catalog = []
with open('public/styles/polygons.bin','wb') as file:
    for index,(area,code,name,(lon,lat),parts) in enumerate(sorted(features,reverse=True)):
        catalog.append(dict(code=code,name=name,lat=round(lat,5),lon=round(lon,5)))
        for poly in parts:
            start = file.tell()
            file.write(bytes(24))
            for ring in [poly.exterior,*poly.interiors]:
                coords = np.round(np.array(ring.coords[:-1])*10000).astype('<i4')
                file.write(struct.pack('<I',len(coords)))
                file.write(coords.tobytes())
            end = file.tell()
            file.seek(start)
            file.write(struct.pack('<II4f',end,index,*poly.bounds))
            file.seek(end)
Path('src/globe/countries.json').write_text(json.dumps(catalog,ensure_ascii=False,indent=1)+'\n')
