"""Pack the original ImageGen PNGs for the game. Requires Pillow."""

import argparse
import math
from pathlib import Path

from PIL import Image, ImageDraw


OUT = Path(__file__).resolve().parents[1] / "public" / "art"
FOX_PIVOTS = (.52, .52, .53, .53, .53, .51, .53, .48, .53, .52, .54, .60)


def slice_poses(source, columns, rows, size, base_height, pivots, below_feet=None):
    with Image.open(source) as image:
        image = image.convert("RGBA")
    poses = []
    for index in range(columns * rows):
        column, row = index % columns, index // columns
        cell = image.crop((
            round(column * image.width / columns),
            round(row * image.height / rows),
            round((column + 1) * image.width / columns),
            round((row + 1) * image.height / rows),
        ))
        alpha = cell.getchannel("A")
        bounds = alpha.point(lambda value: 255 if value > 80 else 0).getbbox()
        if bounds is None:
            raise ValueError(f"Frame {index} is empty in {source}")
        left, top, right, bottom = bounds
        poses.append(cell.crop((left - 2, top - 2, right + 2, bottom + 2)))

    scale = base_height / poses[0].height
    below_feet = below_feet or (0,) * len(poses)
    width, height = size
    atlas = Image.new("RGBA", (columns * width, rows * height))
    for index, pose in enumerate(poses):
        resized = pose.resize(
            (round(pose.width * scale), round(pose.height * scale)),
            Image.Resampling.LANCZOS,
        )
        x = width // 2 - round(resized.width * pivots[index])
        y = height - 5 - resized.height + round(below_feet[index] * scale)
        if x < 0 or y < 0 or x + resized.width > width or y + resized.height > height:
            raise ValueError(f"Frame {index} exceeds the atlas cell in {source}")
        atlas.paste(resized, (index % columns * width + x, index // columns * height + y))
    return atlas, poses[0]


def prepare_fox_combo(source):
    # The paper tassels extend below the feet in some low poses.
    atlas, _ = slice_poses(source, 3, 2, (192, 156), 118,
                           (.54, .43, .54, .58, .48, .51), (14, 0, 0, 0, 10, 7))
    atlas.save(OUT / "fox-combo.png", optimize=True)


def prepare_environment(shrine, ground):
    with Image.open(shrine) as image:
        image = image.convert("RGB")
        image.thumbnail((1800, 1000), Image.Resampling.LANCZOS)
        image.save(OUT / "shrine.webp", quality=90)

    with Image.open(ground) as image:
        image = image.convert("RGBA")
        # The first fully supported alpha row is the straight turf line.
        alpha = image.getchannel("A").resize((64, image.height), Image.Resampling.BOX)
        surface = next(y for y in range(alpha.height) if min(
            alpha.crop((0, y, 64, y + 1)).getdata()
        ) >= 210)
        cropped = image.crop((0, surface - 24, image.width, surface + 244))
        cropped.resize((1536, 190), Image.Resampling.LANCZOS).save(
            OUT / "ground.webp", lossless=True
        )


def draw_hearts():
    points = []
    for index in range(121):
        angle = math.tau * index / 120
        x = 16 * math.sin(angle) ** 3
        y = 13 * math.cos(angle) - 5 * math.cos(2 * angle) - 2 * math.cos(3 * angle) - math.cos(4 * angle)
        points.append((72 + x * 3.75, 56 - y * 3.75))
    for state, fill in (("full", "#302c26"), ("empty", "#f9f5eb")):
        icon = Image.new("RGBA", (144, 144))
        draw = ImageDraw.Draw(icon)
        draw.polygon(points, fill=fill)
        draw.line(points, fill="#302c26", width=9, joint="curve")
        icon.resize((48, 48), Image.Resampling.LANCZOS).save(OUT / f"heart-{state}.png")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    for name in ("shrine", "ground", "fox", "slime"):
        parser.add_argument(f"--{name}", type=Path)
    parser.add_argument("--fox-combo", type=Path)
    args = parser.parse_args()
    originals = (args.shrine, args.ground, args.fox, args.slime)
    if any(originals) != all(originals) or not (args.fox_combo or all(originals)):
        parser.error("Provide --fox-combo, the four original art inputs, or both.")
    OUT.mkdir(parents=True, exist_ok=True)
    if args.fox_combo:
        prepare_fox_combo(args.fox_combo)
    if not all(originals):
        return
    prepare_environment(args.shrine, args.ground)
    fox, idle = slice_poses(args.fox, 4, 3, (192, 156), 122, FOX_PIVOTS)
    slime, _ = slice_poses(args.slime, 4, 2, (112, 91), 48, (.5,) * 8)
    fox.save(OUT / "fox.png", optimize=True)
    slime.save(OUT / "slime.png", optimize=True)

    # The portrait is a crop of the same idle art.
    side = round(idle.height * .61)
    center = round(idle.width * .49)
    face = idle.crop((center - side // 2, 1, center - side // 2 + side, 1 + side))
    portrait = Image.new("RGBA", (side, side), "#e2dcd3")
    portrait.alpha_composite(face)
    portrait.resize((128, 128), Image.Resampling.LANCZOS).convert("RGB").save(
        OUT / "portrait.webp", quality=92
    )
    draw_hearts()


if __name__ == "__main__":
    main()
