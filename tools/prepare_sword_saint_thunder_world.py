"""Pack the painted black-thunder landscape and align its floor's solid top edge."""
from pathlib import Path
from PIL import Image

ROOT=Path(__file__).resolve().parents[1]
source=ROOT/'art-source';out=ROOT/'public'/'art'
with Image.open(source/'sword-saint-thunder-world.png') as image:
    image.convert('RGB').save(out/'sword-saint-thunder-world.webp',quality=91,method=6)
with Image.open(source/'sword-saint-thunder-ground.png') as image:
    image=image.convert('RGBA');mask=image.getchannel('A');width,height=image.size
    rows=[sum(a>150 for a in mask.crop((0,y,width,y+1)).getdata())/width for y in range(height)]
    solid=[y for y,coverage in enumerate(rows) if coverage>.8]
    if not solid:raise ValueError('No continuous stone surface found')
    # Discard transparent export gutters while keeping the connected silver lip.
    top,bottom=solid[0],solid[-1]+1
    image.crop((0,top,width,bottom)).save(out/'sword-saint-thunder-ground.webp',lossless=True,method=6)
    print('Packed thunder world and floor. Source floor rows:',top,bottom)
