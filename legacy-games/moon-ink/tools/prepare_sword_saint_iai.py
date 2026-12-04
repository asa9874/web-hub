"""Pack four iai poses using one face-derived scale and one foot baseline."""
from pathlib import Path
from PIL import Image
from prepare_sword_saint import clean_cell
from prepare_art import largest_sprite_bounds

ROOT=Path(__file__).resolve().parents[1]

def face_bounds(cell):
    bounds=cell.getchannel('A').point(lambda a:255 if a>100 else 0).getbbox()
    left,top,right,bottom=bounds
    pale=Image.new('L',cell.size);p=pale.load();rgba=cell.load()
    for y in range(top,round(top+(bottom-top)*.53)):
        for x in range(left,right):
            r,g,b,a=rgba[x,y]
            if a>180 and r>175 and g>150 and b>125 and max(r,g,b)-min(r,g,b)<80:p[x,y]=255
    return largest_sprite_bounds(pale)

def main():
    source=Image.open(ROOT/'art-source/sword-saint-iai.png').convert('RGBA')
    cells=[clean_cell(source.crop((round(i*source.width/4),0,round((i+1)*source.width/4),source.height))) for i in range(4)]
    idle=Image.open(ROOT/'public/art/sword-saint-oni-idle.png').convert('RGBA')
    old=face_bounds(idle);faces=[face_bounds(c) for c in cells]
    scale=(old[2]-old[0])/(sum(f[2]-f[0] for f in faces)/4)
    atlas=Image.new('RGBA',(288*4,192))
    for i,cell in enumerate(cells):
        mask=cell.getchannel('A').point(lambda a:255 if a>100 else 0);l,t,r,b=mask.getbbox()
        feet=mask.crop((l,b-12,r,b)).getbbox();pivot=l+(feet[0]+feet[2])/2
        cropped=cell.crop((l,t,r,b));fit=cropped.resize((round((r-l)*scale),round((b-t)*scale)),Image.Resampling.LANCZOS)
        x=round(144-(pivot-l)*scale);y=185-fit.height
        assert x>=2 and y>=2 and x+fit.width<286,(i,scale,x,y,fit.size)
        atlas.alpha_composite(fit,(i*288+x,y))
    atlas.save(ROOT/'public/art/sword-saint-iai.png',optimize=True)
    print('Packed 4 x 288x192; foot185; shared scale',scale,'faces',faces)

if __name__=='__main__':main()
