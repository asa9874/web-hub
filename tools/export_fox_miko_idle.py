"""Export an image-generated idle sheet with a shared scale and foot anchor."""
import json
from pathlib import Path

from PIL import Image


ROOT = Path(__file__).resolve().parents[1]
FOLDER = ROOT / 'assets/characters/white-fox-miko/idle-animation-v1'
DURATIONS = [1350, 260, 240, 100, 180, 750]


def opaque_frame(image):
    frame = image.convert('RGBA')
    frame.putalpha(frame.getchannel('A').point(lambda value: 255 if value >= 128 else 0))
    return frame


source = Image.open(FOLDER / 'generated-source.png')
assert source.size == (1536, 1024), source.size
seed = Image.open(FOLDER.parent / 'idle-v1/generated-source.png').resize((256, 384), Image.Resampling.NEAREST)
seed = opaque_frame(seed)
frames = []
for index in range(6):
    left = (index % 3) * 512 + 128
    top = (index // 3) * 512 + 96
    frame = opaque_frame(source.crop((left, top, left + 256, top + 384)))
    if index in (0, 5):
        frame = seed.copy()
    assert frame.getbbox()[3] == 375, (index, frame.getbbox())
    frames.append(frame)
    frame.save(FOLDER / f'idle-{index + 1:02}.png')

sheet = Image.new('RGBA', (256 * 6, 384))
contact = Image.new('RGBA', (256 * 3, 384 * 2), '#28283e')
previews = []
for index, frame in enumerate(frames):
    sheet.alpha_composite(frame, (index * 256, 0))
    contact.alpha_composite(frame, ((index % 3) * 256, (index // 3) * 384))
    previews.append(frame.resize((512, 768), Image.Resampling.NEAREST))
sheet.save(FOLDER / 'idle-right-sheet.png')
contact.save(FOLDER / 'idle-right-contact.png')
previews[0].save(FOLDER / 'idle-right-preview.png', save_all=True, append_images=previews[1:],
                 duration=DURATIONS, loop=0, disposal=2)
backgrounds = []
for preview in previews:
    background = Image.new('RGBA', preview.size, '#28283e')
    background.alpha_composite(preview)
    backgrounds.append(background.convert('RGB'))
palette = contact.convert('RGB').quantize(colors=256)
gif_frames = [frame.quantize(palette=palette, dither=Image.Dither.NONE) for frame in backgrounds]
gif_frames[0].save(FOLDER / 'idle-right-preview.gif', save_all=True, append_images=gif_frames[1:],
                   duration=DURATIONS, loop=0, disposal=2)
metadata = {
    'image': 'idle-right-sheet.png', 'frameWidth': 256, 'frameHeight': 384,
    'frameCount': 6, 'columns': 6, 'anchor': [125, 375], 'silhouetteHeight': 335,
    'visibleHeight': 68, 'facing': 'right', 'loop': True, 'duration': sum(DURATIONS),
    'frames': [{'index': index, 'duration': duration} for index, duration in enumerate(DURATIONS)],
}
(FOLDER / 'idle-right.json').write_text(json.dumps(metadata, indent=2) + '\n', encoding='utf-8')
print(json.dumps({'frames': 6, 'duration': sum(DURATIONS), 'bounds': [frame.getbbox() for frame in frames]}))
