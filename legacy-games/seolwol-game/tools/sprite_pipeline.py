"""Portable mechanical sprite preparation/export. Creates no new character artwork."""
import argparse
import json
import math
import re
from pathlib import Path
from PIL import Image


def positive(value):
    number = int(value)
    if number < 1:
        raise argparse.ArgumentTypeError('must be positive')
    return number


def layout(parser):
    parser.add_argument('--frames', type=positive, required=True)
    parser.add_argument('--columns', type=positive, required=True)
    parser.add_argument('--cell', nargs=2, type=positive, required=True, metavar=('WIDTH', 'HEIGHT'))
    parser.add_argument('--seed', type=Path, required=True)
    parser.add_argument('--overwrite', action='store_true')


def reference(args):
    seed = Image.open(args.seed).convert('RGBA')
    cw, ch = args.cell
    x, y = args.offset
    large = seed.resize((seed.width*args.scale, seed.height*args.scale), Image.Resampling.NEAREST)
    if x < 0 or y < 0 or x+large.width > cw or y+large.height > ch:
        raise ValueError('seed and offset must fit inside each cell')
    if args.out.exists() and not args.overwrite:
        raise ValueError('output exists; choose a new name or pass --overwrite')
    canvas = Image.new('RGBA', (cw*args.columns, ch*math.ceil(args.frames/args.columns)))
    for index in range(args.frames):
        canvas.alpha_composite(large, ((index % args.columns)*cw+x, (index // args.columns)*ch+y))
    args.out.parent.mkdir(parents=True, exist_ok=True)
    canvas.save(args.out)
    return {'reference': str(args.out), 'size': list(canvas.size), 'frames': args.frames}


def normalize(args):
    if not re.fullmatch(r'[a-z0-9]+(?:-[a-z0-9]+)*', args.clip):
        raise ValueError('--clip must be a lowercase name with optional hyphens')
    if not 1 <= args.alpha_threshold <= 255:
        raise ValueError('--alpha-threshold must be between 1 and 255')
    if args.out_dir.exists() and any(args.out_dir.iterdir()) and not args.overwrite:
        raise ValueError('output directory is not empty; use a new version or --overwrite')
    raw = Image.open(args.input).convert('RGBA')
    seed = Image.open(args.seed).convert('RGBA')
    cw, ch = args.cell
    expected = (cw*args.columns, ch*math.ceil(args.frames/args.columns))
    if raw.size != expected:
        raise ValueError(f'input size {raw.size} differs from declared grid {expected}; inspect the image first')
    left, top, width, height = args.crop
    fw, fh = args.size
    ax, ay = args.anchor
    if left < 0 or top < 0 or width < 1 or height < 1 or left+width > cw or top+height > ch:
        raise ValueError('crop must fit inside each cell')
    if width % fw or height % fh or width//fw != height//fh:
        raise ValueError('crop and frame size must use one shared integer scale')
    if not (0 <= ax <= fw and 0 < ay <= fh):
        raise ValueError('anchor must fit the exported frame')
    if (args.lock_first or args.lock_last) and seed.size != (fw, fh):
        raise ValueError('locking a frame requires seed size to equal export size')
    if (args.lock_first or args.lock_last) and any(p[3] not in (0,255) for p in seed.getdata()):
        raise ValueError('exact seed locking requires binary alpha in the seed')
    durations = [int(value.strip()) for value in args.durations.split(',')]
    if len(durations) == 1:
        durations *= args.frames
    if len(durations) != args.frames or min(durations) < 1:
        raise ValueError('provide one positive duration or one duration for each frame')
    palette = sorted({p[:3] for p in seed.getdata() if p[3] >= args.alpha_threshold})
    if not palette:
        raise ValueError('seed has no opaque palette')
    cache = {}

    def mapped(pixel):
        if pixel[3] < args.alpha_threshold:
            return (0, 0, 0, 0)
        rgb = pixel[:3]
        if rgb not in cache:
            cache[rgb] = min(palette, key=lambda color: sum((a-b)**2 for a, b in zip(color, rgb)))
        return (*cache[rgb], 255)

    frames = []
    for index in range(args.frames):
        x, y = (index % args.columns)*cw, (index // args.columns)*ch
        frame = raw.crop((x+left, y+top, x+left+width, y+top+height)).resize((fw, fh), Image.Resampling.NEAREST)
        frame.putdata([mapped(p) for p in frame.getdata()])
        bbox = frame.getbbox()
        if bbox is None:
            raise ValueError(f'frame {index+1} is empty')
        dy = ay-bbox[3]
        if bbox[1]+dy < 0:
            raise ValueError(f'frame {index+1} does not fit above the foot anchor')
        aligned = Image.new('RGBA', (fw, fh))
        aligned.alpha_composite(frame, (0, dy))
        frames.append(aligned)
    if args.lock_first:
        frames[0] = seed.copy()
    if args.lock_last:
        frames[-1] = seed.copy()
    args.out_dir.mkdir(parents=True, exist_ok=True)
    prefix = f'{args.clip}-right'
    sheet = Image.new('RGBA', (fw*args.frames, fh))
    contact = Image.new('RGBA', (fw*4*args.columns, fh*4*math.ceil(args.frames/args.columns)), '#1b2030')
    large, backgrounds = [], []
    for index, frame in enumerate(frames):
        frame.save(args.out_dir/f'{args.clip}-{index+1:02}.png')
        sheet.alpha_composite(frame, (index*fw, 0))
        big = frame.resize((fw*4, fh*4), Image.Resampling.NEAREST)
        contact.alpha_composite(big, ((index % args.columns)*fw*4, (index // args.columns)*fh*4))
        large.append(big)
        background = Image.new('RGBA', big.size, '#1b2030')
        background.alpha_composite(big)
        backgrounds.append(background.convert('RGB'))
    sheet.save(args.out_dir/f'{prefix}-sheet.png')
    contact.save(args.out_dir/f'{prefix}-contact.png')
    large[0].save(args.out_dir/f'{prefix}-preview.png', save_all=True, append_images=large[1:], duration=durations, loop=1 if args.no_loop else 0, disposal=2)
    gif_options = {} if args.no_loop else {'loop': 0}
    backgrounds[0].save(args.out_dir/f'{prefix}-preview.gif', save_all=True, append_images=backgrounds[1:], duration=durations, disposal=2, **gif_options)
    metadata = {
        'image': f'{prefix}-sheet.png', 'frameWidth': fw, 'frameHeight': fh,
        'frameCount': args.frames, 'columns': args.frames, 'anchor': {'x': ax, 'y': ay},
        'origin': {'x': ax/fw, 'y': ay/fh}, 'loop': not args.no_loop, 'inPlace': True,
        'duration': sum(durations), 'facing': 'right',
        'visibleHeight': max(frame.getbbox()[3]-frame.getbbox()[1] for frame in frames),
        'frames': [{'index': i, 'x': i*fw, 'y': 0, 'width': fw, 'height': fh, 'duration': duration} for i, duration in enumerate(durations)],
    }
    (args.out_dir/f'{prefix}.json').write_text(json.dumps(metadata, ensure_ascii=False, indent=2)+'\n', encoding='utf-8')
    return {'outDir': str(args.out_dir), 'frames': args.frames, 'size': [fw, fh],
            'bounds': [frame.getbbox() for frame in frames], 'palette': len(palette),
            'alpha': sorted({p[3] for frame in frames for p in frame.getdata()}), 'duration': sum(durations)}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    commands = parser.add_subparsers(dest='command', required=True)
    ref = commands.add_parser('reference', help='Build a transparent whole-strip reference from an approved seed')
    layout(ref)
    ref.add_argument('--scale', type=positive, default=4)
    ref.add_argument('--offset', nargs=2, type=int, required=True, metavar=('X', 'Y'))
    ref.add_argument('--out', type=Path, required=True)
    norm = commands.add_parser('normalize', help='Normalize an already-generated strip; no creative image edits')
    layout(norm)
    norm.add_argument('--input', type=Path, required=True)
    norm.add_argument('--out-dir', type=Path, required=True)
    norm.add_argument('--clip', required=True)
    norm.add_argument('--crop', nargs=4, type=int, required=True, metavar=('X', 'Y', 'WIDTH', 'HEIGHT'))
    norm.add_argument('--size', nargs=2, type=positive, default=[64, 96])
    norm.add_argument('--anchor', nargs=2, type=int, default=[32, 92])
    norm.add_argument('--durations', default='100')
    norm.add_argument('--alpha-threshold', type=int, default=200)
    norm.add_argument('--lock-first', action='store_true')
    norm.add_argument('--lock-last', action='store_true')
    norm.add_argument('--no-loop', action='store_true')
    args = parser.parse_args()
    if args.columns > args.frames:
        parser.error('columns cannot exceed frame count')
    try:
        result = reference(args) if args.command == 'reference' else normalize(args)
    except (ValueError, OSError) as error:
        parser.error(str(error))
    print(json.dumps(result, ensure_ascii=False))


if __name__ == '__main__':
    main()
