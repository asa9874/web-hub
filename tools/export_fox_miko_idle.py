"""Export an image-generated idle sheet with a shared scale and foot anchor."""
import json
from bisect import bisect_left
from pathlib import Path

from PIL import Image


ROOT = Path(__file__).resolve().parents[1]
FOLDER = ROOT / 'assets/characters/white-fox-miko/idle-animation-v1'
DURATIONS = [1350, 260, 240, 100, 180, 750]
PALETTE_COLORS = 128


def opaque_frame(image):
    frame = image.convert('RGBA')
    frame.putalpha(frame.getchannel('A').point(lambda value: 255 if value >= 128 else 0))
    return frame


def reference_color_curves(reference):
    curves = []
    mask = reference.getchannel('A')
    for channel in reference.split()[:3]:
        cumulative = []
        count = 0
        for frequency in channel.histogram(mask):
            count += frequency
            cumulative.append(count)
        curves.append((count, cumulative))
    return curves


def match_reference_colors(frame, curves):
    # Match opaque pixels only: transparent canvas area must not bias the colors.
    alpha = frame.getchannel('A')
    channels = []
    for channel, (reference_total, cumulative) in zip(frame.split()[:3], curves):
        histogram = channel.histogram(alpha)
        total = sum(histogram)
        count = 0
        lookup = []
        for frequency in histogram:
            count += frequency
            rank = (count - frequency / 2) / total
            lookup.append(min(255, bisect_left(cumulative, rank * reference_total)))
        channels.append(channel.point(lookup))
    return Image.merge('RGBA', (*channels, alpha))


source = Image.open(FOLDER / 'generated-source.png')
assert source.size == (1536, 1024), source.size
seed = Image.open(FOLDER.parent / 'idle-v1/generated-source.png').resize((256, 384), Image.Resampling.NEAREST)
seed = opaque_frame(seed)
curves = reference_color_curves(seed)
opaque_colors = [pixel[:3] for pixel in seed.getdata() if pixel[3]]
swatch = Image.new('RGB', (len(opaque_colors), 1))
swatch.putdata(opaque_colors)
reference_palette = swatch.quantize(colors=PALETTE_COLORS, method=Image.Quantize.MEDIANCUT)
frames = []
for index in range(6):
    left = (index % 3) * 512 + 128
    top = (index // 3) * 512 + 96
    frame = opaque_frame(source.crop((left, top, left + 256, top + 384)))
    if index in (0, 5):
        frame = seed.copy()
    else:
        frame = match_reference_colors(frame, curves)
    # One source-derived palette for every PNG and preview; no frame-local dithering.
    alpha = frame.getchannel('A')
    frame = frame.convert('RGB').quantize(palette=reference_palette, dither=Image.Dither.NONE).convert('RGB')
    frame.putalpha(alpha)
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
    'paletteColors': PALETTE_COLORS,
    'colorReference': '../idle-v1/generated-source.png',
    'colorNormalization': 'opaque RGB histogram matching, shared reference palette, no dithering',
    'frames': [{'index': index, 'duration': duration} for index, duration in enumerate(DURATIONS)],
}
(FOLDER / 'idle-right.json').write_text(json.dumps(metadata, indent=2) + '\n', encoding='utf-8')
print(json.dumps({'frames': 6, 'duration': sum(DURATIONS), 'bounds': [frame.getbbox() for frame in frames]}))
