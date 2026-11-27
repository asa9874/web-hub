"""Normalize the dragon's throwing poses and the single physical obsidian knife."""
from pathlib import Path
from PIL import Image
from prepare_art import OUT, slice_poses

def main():
    source = Path(__file__).resolve().parents[1] / 'art-source'
    poses = source / 'dragon-maiden-knife-throw.png'
    pivots = []
    with Image.open(poses) as image:
        for row in range(2):
            for col in range(3):
                cell = image.crop((round(image.width*col/3), round(image.height*row/2),
                                   round(image.width*(col+1)/3), round(image.height*(row+1)/2)))
                mask = cell.getchannel('A').point(lambda a: 255 if a > 100 else 0)
                left, top, right, bottom = mask.getbbox()
                feet = mask.crop((left, bottom-12, right, bottom)).getbbox()
                pivots.append(((feet[0]+feet[2])/2+2)/(right-left+4))
    atlas, _ = slice_poses(poses, 3, 2, (192, 156), 122, tuple(pivots), clean_bounds='largest')
    atlas.save(OUT / 'dragon-maiden-knife-throw.png', optimize=True)
    with Image.open(source / 'black-flame-knife.png') as image:
        image = image.convert('RGBA');mask = image.getchannel('A').point(lambda a: 255 if a > 100 else 0)
        bounds = mask.getbbox();image = image.crop(bounds)
        tip = image.getchannel('A').point(lambda a: 255 if a > 100 else 0).crop((image.width-5,0,image.width,image.height)).getbbox()
        print('Knife tip origin y:',(tip[1]+tip[3])/2/image.height)
        image.resize((180,round(image.height*180/image.width)),Image.Resampling.LANCZOS).save(OUT/'black-flame-knife.png',optimize=True)
    print('Packed throw atlas and knife. Foot pivots:',pivots)
if __name__ == '__main__': main()
