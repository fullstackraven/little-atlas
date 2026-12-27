"""Generate scanline runs for geographic picking in the same UV space as Earth."""
import numpy as np
from PIL import Image, ImageDraw

# Educational partitions. The land mask supplies actual island and coastal shapes.
def write_regions(land, xy, divides):
    def polygon(image, code, points):
        ImageDraw.Draw(image).polygon([xy(*p) for p in points], code)

    urals, straits, suez, panama = divides
    continents = Image.new('L', land.size, 2)  # Asia, including Chukotka
    polygon(continents, 1, [(-28,90),(67,90),*urals,(35,43),*straits,
                           (25,39),(29,35),(24,34),(11,37),(-5.6,36),(-28,40)])
    polygon(continents, 0, [(-32,36),(-5.6,35.9),(11.4,37.5),(24,34),
                           *suez,(42.6,12.5),(51.8,12),(59,9),(60,-51),(-32,-51)])
    polygon(continents, 3, [(-169,90),(-169,65),(-180,55),(-180,15),
                           (-149,14),(-100,0),(-85,5),*reversed(panama),(-77,13),
                           (-60,11),(-29,50),(-27,66),(-16,71),(-8,90)])
    polygon(continents, 3, [(166,49),(180,49),(180,55),(166,53)]) # Aleutians
    polygon(continents, 4, [*panama,(-93,6),(-112,-25),(-111,-58),(-28,-59),
                           (-28,6),(-60,11),(-77,13)])
    polygon(continents, 5, [(110,-12),(124,-11),(131,-4),(130,1),(145,0),
                           (180,0),(180,-59),(110,-59)])
    polygon(continents, 5, [(-180,0),(-124,0),(-124,-59),(-180,-59)])
    # Pacific islands grouped with Australia/Oceania except Hawaii (North America).
    polygon(continents, 5, [(134,2),(145,15),(180,17),(180,-2),(145,-2)])
    polygon(continents, 5, [(-180,14),(-151,12),(-130,-2),(-180,-2)])
    polygon(continents, 6, [(-180,-60),(180,-60),(180,-90),(-180,-90)])

    oceans = Image.new('L', land.size, 9)  # Pacific wraps at the map edge
    polygon(oceans, 7, [(-67,-60),(-68,-54),(-70,-20),(-75,5),*reversed(panama),
                         (-84,10),(-89,15),(-99,20),(-110,77),(-45,80),(25,77),(44,48),(37,35),
                         (32.35,30.6),(27,17),(20,-35),(20,-60)])
    polygon(oceans, 8, [(20,-60),(20,-35),(27,17),(32.35,30.6),(37,35),
                         (88,34),(100,8),(104,1),(106,-6),(115,-8),(130,-9),
                         (142,-11),(135,-25),(147,-43),(147,-60)])
    polygon(oceans, 11, [(-180,90),(180,90),(180,66),(110,66),(26,66),
                          (20,71),(-5,75),(-23,67),(-44,60),(-65,66),(-100,66),(-180,66)])
    polygon(oceans, 10, [(-180,-60),(180,-60),(180,-90),(-180,-90)])

    # A row offset table followed by 16-bit runs: high 12 bits = x, low 4 = feature.
    values = np.where(np.asarray(land), np.asarray(continents), np.asarray(oceans))
    y,x = np.nonzero(np.diff(values, axis=1, prepend=-1))
    offsets = np.r_[0, np.cumsum(np.bincount(y))]
    with open('public/regions.bin','wb') as out:
        offsets.astype('<u4').tofile(out)
        ((x << 4) | values[y,x]).astype('<u2').tofile(out)
