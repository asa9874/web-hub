"""Pack the grounded human knight's six-frame sword sequence, aligned by the planted boots."""
from pathlib import Path
from PIL import Image
from prepare_art import OUT, slice_poses

def main():
    source = Path(__file__).resolve().parents[1] / 'art-source/elise-human-knight-flurry.png'
    pivots = []
    with Image.open(source) as image:
        for row in range(2):
            for col in range(3):
                cell = image.crop((round(image.width*col/3), round(image.height*row/2),
                                   round(image.width*(col+1)/3), round(image.height*(row+1)/2)))
                mask = cell.getchannel('A').point(lambda a: 255 if a > 100 else 0)
                left, top, right, bottom = mask.getbbox()
                feet = mask.crop((left, bottom-12, right, bottom)).getbbox()
                pivots.append(((feet[0]+feet[2])/2+2)/(right-left+4))
    # The raised sword extends 14px above the 132px human body. All poses share this scale.
    atlas, _ = slice_poses(source, 3, 2, (288, 192), 146, tuple(pivots), clean_bounds='largest')
    atlas.save(OUT / 'elise-human-knight-flurry.png', optimize=True)
    print('Packed grounded knight flurry:', pivots)

if __name__ == '__main__': main()
