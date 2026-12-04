"""Export generated whole moving throw poses with exact whole locomotion start/recovery frames."""
from collections import Counter
import json
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / 'assets/characters/seolwol-moving-throw-v1'
colors = Counter()
for action in ('walk', 'run', 'jump', 'throw'):
    im = Image.open(ROOT / f'assets/characters/seolwol-{action}/{action}-right-sheet.png').convert('RGBA')
    colors.update(pixel[:3] for pixel in im.getdata() if pixel[3] >= 180)
palette = Image.new('P', (1, 1))
palette.putpalette([component for color, _ in colors.most_common(256) for component in color])
durations = [60, 110, 70, 65, 120, 100]
for action in ('walk', 'run', 'jump'):
    raw = Image.open(OUT / f'{action}-source.png').convert('RGBA')
    if raw.size != (1536, 1024):
        raise ValueError(f'Inspect source size {raw.size}')
    base = Image.open(ROOT / f'assets/characters/seolwol-{action}/{action}-right-sheet.png').convert('RGBA')
    sheet = Image.new('RGBA', (768, 576))
    contact = Image.new('RGBA', (1536, 1152), '#252938')
    frames = []
    for throw in range(6):
        for motion in range(8):
            if throw in (0, 5):
                frame = Image.new('RGBA', (96, 96))
                frame.paste(base.crop((motion*64, 0, (motion+1)*64, 96)), (16, 0))
            else:
                row = throw - 1
                frame = raw.crop((motion*192, row*256+32, (motion+1)*192, row*256+224)).resize((96, 96), Image.Resampling.NEAREST)
                alpha = frame.getchannel('A').point(lambda value: 255 if value >= 235 else 0)
                frame = frame.convert('RGB').quantize(palette=palette, dither=Image.Dither.NONE).convert('RGBA')
                frame.putalpha(alpha)
                frame.paste((0, 0, 0, 0), (0, 92, 96, 96))
                frame.putdata([pixel if pixel[3] else (0, 0, 0, 0) for pixel in frame.getdata()])
            sheet.paste(frame, (motion*96, throw*96))
            contact.alpha_composite(frame.resize((192, 192), Image.Resampling.NEAREST), (motion*192, throw*192))
            frames.append({'index': throw*8+motion, 'x': motion*96, 'y': throw*96, 'width': 96, 'height': 96, 'duration': durations[throw]})
    release_hands = []
    for motion in range(8):
        release = sheet.crop((motion*96, 288, (motion+1)*96, 384))
        # Only the extended throwing fingers occupy this outer-right region.
        points = [(x, y) for y in range(25, 72) for x in range(64, 96) if release.getpixel((x, y))[3] >= 180]
        if not points:
            raise ValueError(f'Inspect missing release hand: {action} {motion}')
        tip_x = max(x for x, _ in points)
        tip_y = round(sum(y for x, y in points if x >= tip_x-1) / sum(1 for x, _ in points if x >= tip_x-1))
        release_hands.append({'x': tip_x+1-48, 'y': tip_y-92})
    sheet.save(OUT / f'{action}-throw-right-sheet.png')
    contact.save(OUT / f'{action}-throw-contact.png')
    data = {'image': f'{action}-throw-right-sheet.png', 'frameWidth': 96, 'frameHeight': 96, 'frameCount': 48,
            'columns': 8, 'anchor': {'x': 48, 'y': 92}, 'origin': {'x': .5, 'y': 92/96}, 'loop': False,
            'inPlace': True, 'layout': 'throwFrame*8+motionFrame', 'source': f'{action}-source.png',
            'releaseFrame': 3, 'releaseTime': 240, 'releaseHands': release_hands, 'projectileIncluded': False, 'frames': frames}
    (OUT / f'{action}-throw-right.json').write_text(json.dumps(data, ensure_ascii=False, indent=2)+'\n', encoding='utf-8')
    print(json.dumps({'action': action, 'size': sheet.size, 'frames': len(frames), 'wholeBaseFrames': 16}))
