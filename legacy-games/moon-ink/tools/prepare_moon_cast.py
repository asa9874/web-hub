"""Pack one generated casting strip at the playable fox's shared foot anchor."""
from pathlib import Path
from PIL import Image
from prepare_art import OUT, slice_poses

source = Path(__file__).resolve().parents[1] / 'art-source' / 'fox-moon-cast.png'
with Image.open(source) as image:
    pivots = []
    for col in range(3):
        cell = image.crop((round(image.width*col/3), 0, round(image.width*(col+1)/3), image.height))
        mask = cell.getchannel('A').point(lambda a: 255 if a > 100 else 0)
        left, top, right, bottom = mask.getbbox()
        feet = mask.crop((left, bottom-12, right, bottom)).getbbox()
        pivots.append(((feet[0]+feet[2])/2+2)/(right-left+4))
atlas, _ = slice_poses(source, 3, 1, (192,156), 122, tuple(pivots), clean_bounds='largest')
atlas.save(OUT/'fox-moon-cast.png', optimize=True)
print('Packed 576x156 moon casting strip. Pivots:', pivots)
