"""Bake original atlas illustrations. Requires numpy, scipy and Pillow."""
from pathlib import Path
import numpy as np
from scipy.ndimage import map_coordinates
from PIL import Image

out = Path('public/worlds')
out.mkdir(exist_ok=True)


def noise(k, x, y, stretch=1):
    # Smooth wrapped value noise. Compress variations toward the poles.
    grid = rng.normal(size=(int(k * stretch), k * 2)).astype('f')
    return map_coordinates(grid, [y * k * stretch, x * 2 * k],
                           order=3, mode='grid-wrap') * np.cos(np.pi*(y-.5))


def palette(t, colors):
    swatch = np.array([list(bytes.fromhex(c)) for c in colors.split()])
    return np.stack([np.interp(t, np.linspace(0, 1, len(swatch)), channel)
                     for channel in swatch.T], axis=-1)


def blend(a, b, amount):
    return a + (b-a)*np.clip(amount, 0, 1)[..., None]


def oval(x, y, cx, cy, rx, ry):
    return np.hypot(((x-cx+.5)%1-.5)/rx, (y-cy)/ry)


def atmosphere(name):
    # Warp the texture coordinates before sampling belts and cloud filaments.
    x, y = u.copy(), v.copy()
    gas = name in ('jupiter','saturn')
    for k in (4, 11, 29, 67, 144):
        a, b = noise(k,x,y), noise(k,x,y)
        x += a*.23/k
        y += b*(.034 if gas else .11)/k
    spot = oval(u,v,.295,.62,.051,.039)
    if name == 'jupiter':
        for cx,cy,rx,ry in [(.295,.62,.051,.039),(.161,.432,.023,.019),
                              (.35,.712,.022,.016),(.19,.318,.018,.013),
                              (.211,.716,.012,.011),(.12,.575,.019,.015)]:
            d = oval(u,v,cx,cy,rx,ry)
            angle = 4.8*np.exp(-d*d*.85)
            dx,dy = ((u-cx+.5)%1-.5)/rx,(v-cy)/ry
            x += rx*(dx*(np.cos(angle)-1)-dy*np.sin(angle))
            y += ry*(dy*(np.cos(angle)-1)+dx*np.sin(angle))
    mist = sum(noise(k,x,y,2)*amp for k,amp in
               [(8,.45),(23,.29),(60,.22),(152,.13),(280,.09)])
    threads = noise(82,x,y,3)
    if name=='jupiter':
        levels=[0,.2,.27,.32,.351,.37,.407,.45,.461,.49,.53,.553,.591,.61,.64,.69,.73,.83,1]
        belts=np.interp(y,levels,[.1,.34,.66,.28,.7,.89,.19,.43,.99,.74,.96,.62,.24,.47,.96,.26,.54,.21,.22])
        cloud=belts+.15*mist+.045*threads+.08*noise(10,x,y,12)
        c=palette(cloud,'794635 b47150 ce9464 d9b389 ebd4b0 fff4d8')
        d=spot+.054*mist
        c=blend(c,255.,(1.32-d)*2.4)
        storm=palette(.18+.51*d+.21*mist+.07*np.sin(36*d+mist*3),'973627 c84a29 e57941 f4ae71 ffe4b5')
        return blend(c,storm,(1.03-d)*7)
    if name=='venus':
        return palette(.54+mist*.21+.16*np.sin(y*21+3*np.sin(8*x*np.pi)+mist),'ae6034 d99846 eec16a ffde93 fff3c8')
    base=np.interp(y,[0,.21,.3,.39,.44,.5,.59,.67,.72,.86,1],[.1,.43,.34,.69,.48,.86,.52,.33,.6,.38,.17])
    clouds=base+.055*threads+.065*mist+.08*noise(6,x,y,18)
    return palette(clouds,{'saturn':'836749 c39153 e7ba73 f5d998 fcedc2',
                           'uranus':'71b8bb 95d4d6 a0deda b4e7e4',
                           'neptune':'3967ab 528bcc 72b0e0 92c4e6 cce3f4'}[name])


def ground(name):
    f=sum(noise(k,u,v)*a for k,a in [(4,.42),(11,.26),(34,.21),(103,.14),(232,.11)])
    if name=='sun':
        return palette(.58+.18*f+.11*noise(202,u,v)+.09*noise(122,u,v),'d75110 f98a13 ffbb24 ffd547 fff49c')
    if name=='pluto':
        c=palette(.51+.38*f,'5e3428 966046 d4a478 e7ccb2 f9dfca')
        heart=oval(u,v,.25,.45,.078,.14)+.065*f+.33*np.exp(-((u-.25)/.021)**2)*np.maximum(0,.51-v)*10
        heart+=np.maximum(0,v-.46)*1.6+np.maximum(0,v-.46)*abs(u-.25)*140
        return blend(c, np.array([255,236,198])+f[...,None]*18,(1.25-heart)*7)
    if name=='moon':
        # Approximate near-side maria in degrees east and north.
        sea=np.minimum.reduce([oval(u,v,.25+lon/360,.5-lat/180,w/360,h/180)
            for lon,lat,w,h in [(-17,33,19,14),(-42,17,16,30),(-17,-19,12,11),
            (18,28,11,11),(31,8,14,10),(59,17,8,8),(51,-6,10,10),(35,-16,7,7)]])
        f-=np.clip((1.12-sea+f*.46+.14*noise(29,u,v))*5,0,1)*1.42
    # Carve rims and shaded floors in latitude-corrected local patches.
    for i in range(1550 if name!='mars' else 380):
        x,y=rng.integers([0,8],[width,width//2-8])
        r=rng.uniform(1.1,3.6) if i>105 else rng.uniform(4,15)
        h=int(r*1.5)+1
        w=int(h/max(.3,np.sin(2*np.pi*y/width)))
        if y<h or y+h>=width//2: continue
        yy,xx=np.mgrid[-h:h+1,-w:w+1]
        d=np.hypot(xx*h/w,yy)/r
        light=(xx*h/w+yy)/r
        f[y+yy,(x+xx)%width]+=np.exp(-((d-1)*6)**2)*(.32-light*.68)+(d<.82)*(.32*light-.35)
    if name=='mars':
        return blend(palette(.58+.29*f,'743d2e a64d32 ce6136 e79054 ffc386'),246.,(abs(v-.5)+f*.009-.4)*40)
    return palette(.62+f*.27,'43464f 78787d aeadac d3cfc3 f5f2e6' if name=='moon' else '413932 79695d a69686 c7bbac efe1d1')


for i,name in enumerate('jupiter saturn uranus neptune venus moon mars mercury pluto sun'.split()):
    rng=np.random.default_rng(720+i)
    width=1536 if i==0 else 1024 if name not in ('uranus','neptune') else 512
    v,u=np.mgrid[:width//2,:width].astype('f')
    u,v=(u+.5)/width,(v+.5)*2/width
    pixels=atmosphere(name) if i<5 else ground(name)
    Image.fromarray(np.uint8(np.clip(pixels,0,255))).save(out/(name+'.webp'),quality=89)
