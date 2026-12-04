"""Normalize Sword Saint art using a common scale, body root and foot baseline."""
from pathlib import Path
from PIL import Image, ImageChops, ImageFilter
from prepare_art import OUT, largest_sprite_bounds, slice_poses

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / 'art-source'

def foot_pivot(cell):
    mask = cell.getchannel('A').point(lambda a: 255 if a > 100 else 0)
    left, top, right, bottom = mask.getbbox()
    feet = mask.crop((left, bottom-12, right, bottom)).getbbox()
    return ((feet[0]+feet[2])/2+2)/(right-left+4)

def clean_cell(cell):
    """Keep the connected character and its antialiased edge, dropping export dust."""
    alpha=cell.getchannel('A')
    pixels=bytearray(alpha.point(lambda a:255 if a>40 else 0).tobytes())
    width,height=cell.size; largest=[]
    for start,value in enumerate(pixels):
        if not value: continue
        stack=[start];pixels[start]=0;component=[]
        while stack:
            index=stack.pop();component.append(index);x=index%width;y=index//width
            for n in (index-width if y else -1,index+width if y<height-1 else -1,
                      index-1 if x else -1,index+1 if x<width-1 else -1):
                if n>=0 and pixels[n]: pixels[n]=0;stack.append(n)
        if len(component)>len(largest): largest=component
    support=bytearray(width*height)
    for index in largest: support[index]=255
    support=Image.frombytes('L',cell.size,bytes(support)).filter(ImageFilter.MaxFilter(5))
    cell.putalpha(ImageChops.multiply(alpha,support));return cell

def face_center(cell):
    """Align the body via its face; a single extended foot is not a stable root."""
    mask=cell.getchannel('A').point(lambda a:255 if a>80 else 0)
    left,top,right,bottom=largest_sprite_bounds(mask.filter(ImageFilter.MinFilter(3)))
    pale=Image.new('L',cell.size);data=pale.load();pixels=cell.load()
    for y in range(top,round(top+(bottom-top)*.55)):
        for x in range(left,right):
            r,g,b,a=pixels[x,y]
            if a>150 and r>170 and g>155 and b>135 and max(r,g,b)-min(r,g,b)<75:data[x,y]=255
    face=largest_sprite_bounds(pale)
    if face is None:raise ValueError('Cannot find face anchor')
    return (face[0]+face[2])/2,(left,top,right,bottom)

def main():
    idle_path = SOURCE / 'sword-saint-idle.png'
    with Image.open(idle_path) as image:
        pivot = foot_pivot(image)
    idle, _ = slice_poses(idle_path, 1, 1, (192,156), 122, (pivot,), clean_bounds='largest')
    idle.save(OUT/'sword-saint-idle.png', optimize=True)
    layout = Image.new('RGBA',(2048,2048))
    seed = idle.resize((576,468),Image.Resampling.LANCZOS)
    layout.alpha_composite(seed,(-32,10))
    layout.save(SOURCE/'sword-saint-motion-layout.png',optimize=True)
    motion = SOURCE/'sword-saint-motion.png'
    if not motion.exists():
        print('Prepared idle and 4x4 reference layout.'); return
    with Image.open(motion) as image:
        cleaned=Image.new('RGBA',image.size);cells=[]
        for r in range(4):
            for c in range(4):
                x,y=round(image.width*c/4),round(image.height*r/4)
                cell=clean_cell(image.crop((x,y,round(image.width*(c+1)/4),round(image.height*(r+1)/4))).convert('RGBA'))
                cleaned.paste(cell,(x,y));cells.append(cell)
    clean_path=SOURCE/'sword-saint-motion-clean.png';cleaned.save(clean_path,optimize=True)
    anchor,_=face_center(idle)
    measures=[face_center(cell) for cell in cells]
    scale=122/(measures[0][1][3]-measures[0][1][1]+4)
    leans=[0,0,2,2,2,2,8,8,8,8,7,4,4,4,7,2]
    pivots=tuple((face-left+2-(anchor+lean-96)/scale)/(right-left+4)
                 for (face,(left,top,right,bottom)),lean in zip(measures,leans))
    atlas,_=slice_poses(clean_path,4,4,(192,156),122,pivots,clean_bounds='largest')
    atlas.paste(idle,(0,0))
    atlas.save(OUT/'sword-saint-motion.png',optimize=True)
    print('Packed 768x624 motion atlas; frame 0 locked to approved idle. Foot pivots:',pivots)

if __name__ == '__main__': main()
