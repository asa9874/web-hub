"""Normalize the original ImageGen memory cast, preserving their alpha and shared scale."""
from pathlib import Path
from PIL import Image
from prepare_art import OUT, slice_poses

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / 'art-source'

def main():
    source = SOURCE / 'elise-past-human.png'
    pivots = []
    with Image.open(source) as image:
        for row in range(2):
            for col in range(3):
                cell = image.crop((round(image.width*col/3), round(image.height*row/2),
                                   round(image.width*(col+1)/3), round(image.height*(row+1)/2)))
                mask = cell.getchannel('A').point(lambda a: 255 if a > 100 else 0)
                left, top, right, bottom = mask.getbbox()
                feet = mask.crop((left, bottom-round((bottom-top)*.055), right, bottom)).getbbox()
                pivots.append(((feet[0]+feet[2])/2+2)/(right-left+4))
    atlas, _ = slice_poses(source, 3, 2, (288, 192), 132, tuple(pivots), clean_bounds='largest')
    atlas.save(OUT / 'elise-past-human.png', optimize=True)
    with Image.open(SOURCE / 'elise-past-prison.png') as image:
        image = image.convert('RGBA')
        bounds = image.getchannel('A').point(lambda a: 255 if a > 80 else 0).getbbox()
        image = image.crop((bounds[0]-4, bounds[1]-4, bounds[2]+4, bounds[3]+4))
        image.resize((round(image.width*560/image.height), 560), Image.Resampling.LANCZOS).save(
            OUT / 'elise-past-prison.png', optimize=True)
    with Image.open(SOURCE / 'elise-past-world.png') as image:
        image.convert('RGB').save(OUT / 'elise-past-world.webp', quality=92, method=6)
    print('Packed human atlas, ice prison and memory background; feet pivots:', pivots)

if __name__ == '__main__':
    main()
