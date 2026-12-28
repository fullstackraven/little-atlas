"""Bake artistic meshes from the same masks and ETOPO5 as scripts/styles.py."""
import numpy as np
from scipy.spatial import ConvexHull, cKDTree
from scipy.ndimage import gaussian_filter, maximum_filter, map_coordinates
from PIL import Image
from pathlib import Path

out = Path('public/styles')
land = np.asarray(Image.open(out/'countries.webp')).max(axis=2)>0
land = np.asarray(Image.fromarray(land.astype('uint8')*255).resize((720,360)))/255
dem = np.fromfile('/tmp/styles/etopo.dat',dtype='>i2').reshape(2160,4320)
peak = np.roll(dem,2160,axis=1).clip(0,6000).reshape(360,6,720,6).max((1,3))/6000

def smooth(field, sigma):
    return gaussian_filter(field, sigma, mode=('nearest','wrap'))

# The first channel controls the rounded clay lip. The second adds broad
# pressed depressions. Taper the noise at the seam shared by each pole.
y,x = np.indices(land.shape)
rng = np.random.default_rng(33)
marks = np.zeros_like(land)
for size,weight in [(13,.48),(5,.30),(2,.12)]:
    noise = smooth(rng.normal(size=land.shape),size)
    marks += weight*np.tanh(noise/noise.std())
marks *= np.sin((y+.5)*np.pi/360)
coast = np.clip((smooth(land,1.35)-.14)/.81,0,1)
clay = .055*np.sqrt(coast)+.042*smooth(peak,2)*coast+.012*marks
clay[[0,-1]] = clay[[0,-1]].mean(axis=1, keepdims=True)
np.round((clay+.015)*2000).clip(0,255).astype('uint8').tofile(out/'heights.bin')

def xyz(lat,lon):
    return np.stack([np.cos(lat)*np.sin(lon),np.sin(lat),np.cos(lat)*np.cos(lon)],axis=-1)

def sample(field,p):
    x = (np.arctan2(p[:,0],p[:,2])/np.pi+1)*360-.5
    y = np.arccos(np.clip(p[:,1],-1,1))/np.pi*360-.5
    return map_coordinates(field,[y.clip(0,359),x],order=1,mode='grid-wrap')

# A Fibonacci sphere supports broad planes. Refine only along coasts and
# high ridges, greedily spacing samples in 3D across the date line.
i = np.arange(330)
core = xyz(np.arcsin(1-2*(i+.5)/len(i)),i*2.39996323)
edge = smooth(land,1.2)
ridge = maximum_filter(peak,7)
def spaced(mask,spacing):
    y,x = np.where(mask)
    p = xyz(np.pi*(.5-(y+.5)/360), np.pi*((x+.5)/360-1))
    tree = cKDTree(p)
    keep = np.ones(len(p),bool)
    for j in rng.permutation(len(p)):
        if keep[j]:
            keep[tree.query_ball_point(p[j],spacing)] = False
            keep[j] = True
    return p[keep]

shore = spaced((edge>.41)&(edge<.59),.055)
ridges = spaced((ridge>.43)&(peak==ridge)&(edge>.75),.12)
extra = np.vstack([shore,ridges])
p = np.vstack([core[cKDTree(extra).query(core)[0]>.038],extra])
hull = ConvexHull(p)
faces = hull.simplices.copy()
a,b,c = p[faces].transpose(1,0,2)
flip = (np.cross(b-a,c-a)*a).sum(axis=1)<0
faces[flip] = faces[flip,::-1]
centers = p[faces].mean(axis=1)
raised = sample(edge,centers/np.linalg.norm(centers,axis=1)[:,None])>.49
polar = np.clip((-p[:,1]-.87)*10,0,1)
top = p*(1+((.049+.071*sample(ridge,p))*(1-.57*polar))[:,None])
# Share coastline endpoints and close exposed sides with slanted walls.
surface = np.where(raised[:,None,None],top[faces],p[faces])
walls = {}
for face in faces[raised]:
    for a,b in zip(face,np.roll(face,-1)):
        if (b,a) in walls:
            del walls[b,a]
        else:
            walls[a,b] = [[top[b],top[a],p[a]],[top[b],p[a],p[b]]]
tri = np.vstack([surface,np.array(list(walls.values())).reshape(-1,3,3)])
print(len(core)*2-4,len(surface),len(tri))
np.round(tri*28000).astype('<i2').tofile(out/'facets.bin')
