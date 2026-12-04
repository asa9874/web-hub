"""Export generated WHOLE sprites; fixed crop/scale, never splice body parts."""
from collections import Counter
import json
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / 'assets/characters/seolwol-moving-slash-v2'
COLORS = Counter()
for action in ('walk', 'run', 'slash'):
    source = Image.open(ROOT / f'assets/characters/seolwol-{action}/{action}-right-sheet.png').convert('RGBA')
    COLORS.update(pixel[:3] for pixel in source.getdata() if pixel[3] >= 180)
palette = Image.new('P', (1, 1))
palette.putpalette([component for color, _ in COLORS.most_common(256) for component in color])

for gait, source_name in [('walk', 'walk-source-v2.png'), ('run', 'run-source.png')]:
    raw = Image.open(OUT / source_name).convert('RGBA')
    if raw.size != (1536, 1024):
        raise ValueError(f'Inspect unexpected source size: {raw.size}')
    original = Image.open(ROOT / f'assets/characters/seolwol-{gait}/{gait}-right-sheet.png').convert('RGBA')
    sheet = Image.new('RGBA', (768, 384))
    contact = Image.new('RGBA', (1536, 768), '#252938')
    frames, bounds = [], []
    for pose in range(4):
        for foot in range(8):
            # One common crop and scale for every generated full-body sprite.
            # Do not align each sole: the original running cycle includes flight.
            frame = raw.crop((foot*192, pose*256+32, (foot+1)*192, pose*256+224)).resize((96, 96), Image.Resampling.NEAREST)
            alpha = frame.getchannel('A').point(lambda value: 255 if value >= 235 else 0)
            frame = frame.convert('RGB').quantize(palette=palette, dither=Image.Dither.NONE).convert('RGBA')
            frame.putalpha(alpha)
            # Fixed baseline crop removes the generated soft fringe below the floor.
            frame.paste((0, 0, 0, 0), (0, 92, 96, 96))
            frame.putdata([pixel if pixel[3] else (0, 0, 0, 0) for pixel in frame.getdata()])
            if pose == 3:
                # The recovery bank is an exact WHOLE original gait frame.
                # This preserves every original pixel when returning to locomotion.
                frame = Image.new('RGBA', (96, 96))
                frame.paste(original.crop((foot*64, 0, (foot+1)*64, 96)), (16, 0))
            sheet.paste(frame, (foot*96, pose*96))
            contact.alpha_composite(frame.resize((192, 192), Image.Resampling.NEAREST), (foot*192, pose*192))
            frames.append({'index': pose*8+foot, 'x': foot*96, 'y': pose*96, 'width': 96, 'height': 96, 'duration': 80})
            bounds.append(frame.getbbox())
    sheet.save(OUT / f'{gait}-slash-right-sheet.png')
    contact.save(OUT / f'{gait}-slash-contact.png')
    metadata = {'image': f'{gait}-slash-right-sheet.png', 'frameWidth': 96, 'frameHeight': 96,
                'frameCount': 32, 'columns': 8, 'anchor': {'x': 48, 'y': 92},
                'origin': {'x': 0.5, 'y': 92/96}, 'loop': False, 'inPlace': True,
                'layout': 'attackPose*8+gaitFrame', 'source': source_name, 'frames': frames}
    (OUT / f'{gait}-slash-right.json').write_text(json.dumps(metadata, ensure_ascii=False, indent=2)+'\n', encoding='utf-8')
    print(json.dumps({'gait': gait, 'bounds': bounds, 'size': sheet.size, 'wholeOriginalRecovery': True}))
