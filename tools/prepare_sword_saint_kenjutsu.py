"""Pack the approved eight-pose atlas at a shared face scale and actual boot anchors."""
from pathlib import Path
from PIL import Image
from prepare_sword_saint_iai import face_bounds

ROOT=Path(__file__).resolve().parents[1]
def main():
    raw=Image.open(ROOT/'art-source/sword-saint-kenjutsu.png').convert('RGBA')
    w,h=raw.size;cells=[raw.crop((i%4*w//4,i//4*h//2,(i%4+1)*w//4,(i//4+1)*h//2)) for i in range(8)]
    # Normalized source-cell boot pivots, inspected against the actual generated poses.
    # Diving blade tips extend below the boots and must never become the body anchor.
    anchors=[(.45,.88),(.43,.88),(.43,.88),(.47,.88),(.46,.86),(.46,.78),(.40,.79),(.47,.92)]
    idle=Image.open(ROOT/'public/art/sword-saint-idle.png').convert('RGBA')
    a=face_bounds(idle);b=face_bounds(cells[0]);scale=.95*(a[2]-a[0])/(b[2]-b[0])
    atlas=Image.new('RGBA',(288*4,240*2))
    for i,(cell,(ax,ay)) in enumerate(zip(cells,anchors)):
        bounds=cell.getchannel('A').point(lambda a:255 if a>40 else 0).getbbox()
        l,t,r,b=bounds
        fit=cell.crop(bounds).resize((round((r-l)*scale),round((b-t)*scale)),Image.Resampling.LANCZOS)
        x=round(144-(ax*cell.width-l)*scale);y=round(217-(ay*cell.height-t)*scale)
        assert x>=0 and y>=0 and x+fit.width<=288 and y+fit.height<=240,(i,x,y,fit.size)
        atlas.alpha_composite(fit,(i%4*288+x,i//4*240+y))
    atlas.save(ROOT/'public/art/sword-saint-kenjutsu.png',optimize=True)
    print('Kenjutsu common scale',scale,'atlas',atlas.size)
if __name__=='__main__':main()
