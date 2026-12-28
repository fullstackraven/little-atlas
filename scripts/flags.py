from PIL import Image
from pathlib import Path
sheet=Image.new('RGBA',(112*16,84*16))
for p in Path('/tmp/meta').glob('[0-9]*.png'):
    n=int(p.stem)
    sheet.paste(Image.open(p),(112*(n%16),84*(n//16)))
sheet.save('public/flags.webp',lossless=True)
