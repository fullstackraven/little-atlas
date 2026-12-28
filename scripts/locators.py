"""Generate geographic insets from the app's own atlas and destination targets."""
import json
import subprocess
from pathlib import Path
import numpy as np
from PIL import Image

targets=json.loads(subprocess.check_output(['node','--input-type=module','-e',
    "import {places} from './src/atlas/destinations.ts';console.log(JSON.stringify(places))"]))
earth=np.asarray(Image.open('public/earth.webp').convert('RGB'))
folder=Path('public/locators')
folder.mkdir(exist_ok=True)
y,x=np.mgrid[0:384,0:384]+.5
x=x/192-1
y=1-y/192
z=np.sqrt(np.clip(1-x*x-y*y,0,1))
for target in targets:
    lat,lon=np.radians([target['lat'],target['lon']])
    north=y*np.cos(lat)+z*np.sin(lat)
    angle=np.arctan2(x,z*np.cos(lat)-y*np.sin(lat))+lon
    u=((angle/np.pi+1)*earth.shape[1]/2).astype(int)%earth.shape[1]
    v=(np.arccos(north)*earth.shape[0]/np.pi).astype(int)
    rgb=earth[v,u]*(.74+.28*z+.1*y-.09*x)[:,:,None]
    rgba=np.dstack((np.clip(rgb,0,255),(z>0)*255))
    Image.fromarray(rgba.astype('uint8')).resize((128,128),Image.Resampling.LANCZOS).save(folder/(target['id']+'.webp'),quality=82)
