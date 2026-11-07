"""Mechanical export of generated WHOLE jumping attack sprites, not body-part composition."""
from collections import Counter
import json
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / 'assets/characters/seolwol-jump-slash-v1'
raw = Image.open(OUT / 'source.png').convert('RGBA')
if raw.size != (1536, 1024):
    raise ValueError(f'Inspect unexpected source size: {raw.size}')
colors = Counter()
for action in ('jump', 'slash'):
    source = Image.open(ROOT / f'assets/characters/seolwol-{action}/{action}-right-sheet.png').convert('RGBA')
    colors.update(pixel[:3] for pixel in source.getdata() if pixel[3] >= 180)
palette = Image.new('P', (1, 1))
palette.putpalette([component for color, _ in colors.most_common(256) for component in color])
original = Image.open(ROOT / 'assets/characters/seolwol-jump/jump-right-sheet.png').convert('RGBA')
sheet = Image.new('RGBA', (768, 384))
contact = Image.new('RGBA', (1536, 768), '#252938')
frames, bounds = [], []
for attack in range(4):
    for jump in range(8):
        # The same crop/scale preserves the original above-anchor tucked feet.
        frame = raw.crop((jump*192, attack*256+32, (jump+1)*192, attack*256+224)).resize((96, 96), Image.Resampling.NEAREST)
        alpha = frame.getchannel('A').point(lambda value: 255 if value >= 235 else 0)
        frame = frame.convert('RGB').quantize(palette=palette, dither=Image.Dither.NONE).convert('RGBA')
        frame.putalpha(alpha)
        frame.paste((0, 0, 0, 0), (0, 92, 96, 96))
        frame.putdata([pixel if pixel[3] else (0, 0, 0, 0) for pixel in frame.getdata()])
        if attack == 3:
            # Exact original WHOLE jump frame for recovery, never half a body.
            frame = Image.new('RGBA', (96, 96))
            frame.paste(original.crop((jump*64, 0, (jump+1)*64, 96)), (16, 0))
        sheet.paste(frame, (jump*96, attack*96))
        contact.alpha_composite(frame.resize((192, 192), Image.Resampling.NEAREST), (jump*192, attack*192))
        frames.append({'index': attack*8+jump, 'x': jump*96, 'y': attack*96, 'width': 96, 'height': 96, 'duration': 80})
        bounds.append(frame.getbbox())
sheet.save(OUT / 'jump-slash-right-sheet.png')
contact.save(OUT / 'jump-slash-contact.png')
metadata = {'image': 'jump-slash-right-sheet.png', 'frameWidth': 96, 'frameHeight': 96,
            'frameCount': 32, 'columns': 8, 'anchor': {'x': 48, 'y': 92},
            'origin': {'x': 0.5, 'y': 92/96}, 'loop': False, 'inPlace': True,
            'layout': 'attackPose*8+jumpFrame', 'source': 'source.png', 'frames': frames}
(OUT / 'jump-slash-right.json').write_text(json.dumps(metadata, ensure_ascii=False, indent=2)+'\n', encoding='utf-8')
print(json.dumps({'bounds': bounds, 'size': sheet.size, 'wholeOriginalRecovery': True}))
