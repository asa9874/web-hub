"""Keep extended swords/hair intact; pack four connected poses at a shared scale."""
from pathlib import Path
from PIL import Image,ImageChops
import cv2
import numpy as np
from prepare_sword_saint_iai import face_bounds

ROOT=Path(__file__).resolve().parents[1]
def main():
    raw=Image.open(ROOT/'art-source/sword-saint-rush.png').convert('RGBA')
    mask=(np.array(raw.getchannel('A'))>40).astype('uint8')
    mask=cv2.dilate(mask,np.ones((3,3),dtype='uint8'))
    _,labels,stats,_=cv2.connectedComponentsWithStats(mask)
    selected=sorted(sorted(range(1,len(stats)),key=lambda i:stats[i,4],reverse=True)[:4],key=lambda i:stats[i,0])
    poses=[]
    for i in selected:
        support=Image.fromarray((labels==i).astype('uint8')*255)
        cell=raw.copy();cell.putalpha(ImageChops.multiply(raw.getchannel('A'),support))
        bounds=cell.getchannel('A').point(lambda a:255 if a>100 else 0).getbbox()
        l,t,r,b=bounds;feet=cell.getchannel('A').crop((l,b-12,r,b)).point(lambda a:255 if a>100 else 0).getbbox()
        pivot=l+(feet[0]+feet[2])/2;poses.append((cell,bounds,pivot))
    idle=Image.open(ROOT/'public/art/sword-saint-idle.png').convert('RGBA')
    reference=face_bounds(idle);face=face_bounds(poses[0][0])
    scale=.9*(reference[2]-reference[0])/(face[2]-face[0])
    for cell,(l,t,r,b),pivot in poses:scale=min(scale,141/(pivot-l),141/(r-pivot))
    atlas=Image.new('RGBA',(1152,192))
    for index,(cell,(l,t,r,b),pivot) in enumerate(poses):
        fit=cell.crop((l,t,r,b)).resize((round((r-l)*scale),round((b-t)*scale)),Image.Resampling.LANCZOS)
        x=round(144-(pivot-l)*scale);y=185-fit.height
        assert x>=2 and y>=2 and x+fit.width<=286,(index,x,y,fit.size)
        atlas.alpha_composite(fit,(index*288+x,y))
    atlas.save(ROOT/'public/art/sword-saint-rush.png',optimize=True)
    print('Packed four intact rush poses, common scale',scale,'bounds',[p[1] for p in poses])

if __name__=='__main__':main()
