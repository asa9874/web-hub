"""Preserve the normal Sword Saint's body scale when adding phase-two horns."""
from PIL import Image, ImageFilter
from prepare_art import largest_sprite_bounds
from prepare_sword_saint import SOURCE, OUT, clean_cell, face_center

def body_bounds(cell):
    return largest_sprite_bounds(cell.getchannel('A').point(lambda a:255 if a>80 else 0).filter(ImageFilter.MinFilter(3)))

def cells(image):
    return [image.crop((round(image.width*c/4),round(image.height*r/4),
                        round(image.width*(c+1)/4),round(image.height*(r+1)/4))).convert('RGBA')
            for r in range(4) for c in range(4)]

def fit(cell,scale,head_x):
    face,_=face_center(cell);left,top,right,bottom=body_bounds(cell)
    cropped=cell.crop((left-2,top-2,right+2,bottom+2))
    resized=cropped.resize((round(cropped.width*scale),round(cropped.height*scale)),Image.Resampling.LANCZOS)
    x=round(head_x-(face-left+2)*scale);y=151-resized.height
    if x<2 or y<2 or x+resized.width>190:raise ValueError(f'Oni art exceeds cell: {(x,y,resized.size)}')
    frame=Image.new('RGBA',(192,156));frame.paste(resized,(x,y));return frame

def main():
    with Image.open(SOURCE/'sword-saint-idle.png') as image: normal_raw=clean_cell(image.convert('RGBA'))
    with Image.open(OUT/'sword-saint-idle.png') as image: normal_idle=image.convert('RGBA')
    with Image.open(SOURCE/'sword-saint-oni-idle.png') as image: oni_raw=clean_cell(image.convert('RGBA'))
    # Scale from the original body, never from the extra horns' overall height.
    _,top,_,bottom=body_bounds(normal_raw);scale=122/(bottom-top+4)
    head_x,_=face_center(normal_idle)
    idle=fit(oni_raw,scale,head_x);idle.save(OUT/'sword-saint-oni-idle.png',optimize=True)
    with Image.open(SOURCE/'sword-saint-motion-clean.png') as image: normal_source=cells(image)
    with Image.open(OUT/'sword-saint-motion.png') as image: normal_frames=cells(image)
    with Image.open(SOURCE/'sword-saint-oni-motion.png') as image:
        oni_cells=[clean_cell(cell) for cell in cells(image)]
        cleaned=Image.new('RGBA',image.size)
        for i,cell in enumerate(oni_cells):cleaned.paste(cell,(round(image.width*(i%4)/4),round(image.height*(i//4)/4)))
        cleaned.save(SOURCE/'sword-saint-oni-motion-clean.png',optimize=True)
    _,top,_,bottom=body_bounds(normal_source[0]);scale=122/(bottom-top+4)
    atlas=Image.new('RGBA',(768,624))
    for i,cell in enumerate(oni_cells):
        head_x,_=face_center(normal_frames[i]);frame=fit(cell,scale,head_x)
        if i==0:frame=idle
        atlas.paste(frame,(i%4*192,i//4*156))
    atlas.save(OUT/'sword-saint-oni-motion.png',optimize=True)
    print('Packed oni idle and 16-frame movement atlas with original body scale.')

if __name__=='__main__': main()
