"""Common crop/scale/palette export of two generated whole-body throwing clips."""
from collections import Counter
import json
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / 'assets/characters/seolwol-throw-variants-v1'
raw = Image.open(OUT / 'source.png').convert('RGBA')
if raw.size != (1536, 1024):
    raise ValueError(f'Inspect source grid: {raw.size}')
original = Image.open(ROOT / 'assets/characters/seolwol-throw/throw-right-sheet.png').convert('RGBA')
original_data = json.loads((ROOT / 'assets/characters/seolwol-throw/throw-right.json').read_text(encoding='utf-8'))
colors = Counter(pixel[:3] for pixel in original.getdata() if pixel[3] >= 180)
palette = Image.new('P', (1, 1))
palette.putpalette([v for color, _ in colors.most_common(256) for v in color])
contact = Image.new('RGBA', (1536, 1152), '#252938')
contact.alpha_composite(original.resize((1536, 384), Image.Resampling.NEAREST))
for row, clip in enumerate(('backhand', 'underhand')):
    sheet = Image.new('RGBA', (384, 96))
    for index in range(6):
        frame = raw.crop((index*256, row*512+64, (index+1)*256, row*512+448)).resize((64, 96), Image.Resampling.NEAREST)
        alpha = frame.getchannel('A').point(lambda value: 255 if value >= 235 else 0)
        frame = frame.convert('RGB').quantize(palette=palette, dither=Image.Dither.NONE).convert('RGBA')
        frame.putalpha(alpha)
        frame.paste((0, 0, 0, 0), (0, 92, 64, 96))
        frame.putdata([p if p[3] else (0, 0, 0, 0) for p in frame.getdata()])
        if index in (0, 5):
            # Lock complete neutral frames for a seamless return, not body pieces.
            frame = original.crop((index*64, 0, (index+1)*64, 96))
        sheet.paste(frame, (index*64, 0))
    sheet.save(OUT / f'{clip}-right-sheet.png')
    contact.alpha_composite(sheet.resize((1536, 384), Image.Resampling.NEAREST), (0, (row+1)*384))
    metadata = {**original_data, 'image': f'{clip}-right-sheet.png', 'variant': row+2,
                'source': 'source.png', 'sourceRow': row}
    (OUT / f'{clip}-right.json').write_text(json.dumps(metadata, ensure_ascii=False, indent=2)+'\n', encoding='utf-8')
    print(json.dumps({'clip': clip, 'size': sheet.size, 'frames': 6, 'wholeNeutralLock': True}))
contact.save(OUT / 'throw-cycle-contact.png')
