"""Pack the original ImageGen PNGs for the game. Requires Pillow."""

import argparse
import math
from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter


OUT = Path(__file__).resolve().parents[1] / "public" / "art"
FOX_PIVOTS = (.52, .52, .53, .53, .53, .51, .53, .48, .53, .52, .54, .60)
NEKOTAMA_PIVOTS = (.63, .63, .59, .60, .62, .65, .62, .48, .60, .64, .58, .54)
NEKOTAMA_DASH_PIVOTS = (.60, .57, .49, .48, .57, .58)
DRAGON_PIVOTS = (.59, .59, .59, .59, .59, .61, .64, .61, .62, .62, .63, .50)


def largest_sprite_bounds(mask):
    """Measure the connected puppet, ignoring isolated export specks in empty gutters."""
    width, height = mask.size
    pixels = bytearray(mask.tobytes())
    largest, result = 0, None
    for start, value in enumerate(pixels):
        if not value:
            continue
        stack = [start]
        pixels[start] = 0
        left = right = start % width
        top = bottom = start // width
        area = 0
        while stack:
            index = stack.pop()
            x, y = index % width, index // width
            area += 1
            left, right = min(left, x), max(right, x)
            top, bottom = min(top, y), max(bottom, y)
            for neighbor in (index - width if y else -1, index + width if y < height - 1 else -1,
                             index - 1 if x else -1, index + 1 if x < width - 1 else -1):
                if neighbor >= 0 and pixels[neighbor]:
                    pixels[neighbor] = 0
                    stack.append(neighbor)
        if area > largest:
            largest, result = area, (left, top, right + 1, bottom + 1)
    return result


def slice_poses(source, columns, rows, size, base_height, pivots, below_feet=None, *, row_splits=None, clean_bounds=False):
    with Image.open(source) as image:
        image = image.convert("RGBA")
    poses = []
    equal_edges = tuple(column / columns for column in range(columns + 1))
    for index in range(columns * rows):
        column, row = index % columns, index // columns
        column_edges = row_splits[row] if row_splits else equal_edges
        cell = image.crop((
            round(column_edges[column] * image.width),
            round(row * image.height / rows),
            round(column_edges[column + 1] * image.width),
            round((row + 1) * image.height / rows),
        ))
        alpha = cell.getchannel("A")
        mask = alpha.point(lambda value: 255 if value > 80 else 0)
        # Ignore detached single-pixel export specks when measuring pose bounds.
        # The cropped artwork itself remains unchanged, with two pixels of gutter.
        measured = mask.filter(ImageFilter.MinFilter(3)) if clean_bounds else mask
        bounds = largest_sprite_bounds(measured) if clean_bounds == "largest" else measured.getbbox()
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


def prepare_blood_wings(source):
    with Image.open(source) as image:
        strip = image.convert("RGBA")
    width, height = 336, 264
    root_y = 410
    scale = .48
    atlas = Image.new("RGBA", (width * 3, height))
    for index in range(3):
        start = round(strip.width * index / 3)
        end = round(strip.width * (index + 1) / 3)
        cell = strip.crop((start, 0, end, strip.height))
        alpha = cell.getchannel("A")
        bounds = alpha.point(lambda value: 255 if value > 65 else 0).getbbox()
        if bounds is None:
            raise ValueError(f"Empty wing pose {index} in {source}")
        left, top, right, bottom = bounds
        pose = cell.crop((left - 2, top - 2, right + 2, bottom + 2))
        pose = pose.resize((round(pose.width * scale), round(pose.height * scale)), Image.Resampling.LANCZOS)
        x = width // 2 + round((left - 2 - cell.width / 2) * scale)
        y = 142 + round((top - 2 - root_y) * scale)
        if x < 0 or y < 0 or x + pose.width > width or y + pose.height > height:
            raise ValueError(f"Wing pose {index} exceeds its cell in {source}")
        atlas.paste(pose, (index * width + x, y))
    atlas.save(OUT / "nekotama-blood-wings.png", optimize=True)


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
    standalone = ("fox-combo", "nekotama", "nekotama-dash", "nekotama-awakened",
                  "nekotama-awakened-dash", "nekotama-world-scratch", "nekotama-crimson-spear",
                  "nekotama-spear-form", "nekotama-blood-wings", "nekotama-blood-volley", "blood-shrine",
                  "nekotama-flesh-heart", "nekotama-flesh-tendril", "dragon-maiden-idle", "dragon-maiden", "dragon-maiden-breath",
                  "dragon-maiden-tail", "dragon-maiden-ink", "dragon-maiden-ink-breath", "dragon-maiden-ink-tail",
                  "mukhwa-dragon", "dragon-maiden-mukhwa", "elise-idle", "elise-marionette",
                  "elise-paper-knight", "elise-paper-mage", "elise-paper-saint", "elise-marionette-walk", "elise-paper-knight-attack",
                  "elise-paper-saint-prayer", "elise-paper-knight-royal", "elise-paper-mage-royal", "elise-paper-saint-royal",
                  "elise-paper-world")
    for name in standalone:
        parser.add_argument(f"--{name}", type=Path)
    parser.add_argument("--dragon-maiden-output", type=Path, default=OUT / "dragon-maiden-idle.png")
    args = parser.parse_args()
    originals = (args.shrine, args.ground, args.fox, args.slime)
    if any(originals) and not all(originals):
        parser.error("Provide all four original art inputs together.")
    if not (any(getattr(args, name.replace("-", "_")) for name in standalone) or all(originals)):
        parser.error("Provide a standalone atlas option or the four original art inputs.")
    OUT.mkdir(parents=True, exist_ok=True)
    if args.fox_combo:
        prepare_fox_combo(args.fox_combo)
    for source, destination in ((args.dragon_maiden_idle, args.dragon_maiden_output),
                                (args.elise_idle, OUT / "elise-idle.png"),
                                (args.elise_marionette, OUT / "elise-marionette.png"),
                                (args.elise_paper_mage, OUT / "elise-paper-mage.png"),
                                (args.elise_paper_saint, OUT / "elise-paper-saint.png")):
        if not source:
            continue
        # Keep one-frame character designs on the same foot anchor as existing bosses.
        with Image.open(source) as image:
            mask = image.convert("RGBA").getchannel("A").point(lambda v: 255 if v > 80 else 0)
            bounds = mask.getbbox()
            if bounds is None:
                raise ValueError(f"Character sprite is empty: {source}")
            left, top, right, bottom = bounds
            feet = mask.crop((left, bottom - max(1, round((bottom - top) * .05)), right, bottom)).getbbox()
            pivot = ((feet[0] + feet[2]) / 2 + 2) / (right - left + 4)
        sprite, _ = slice_poses(source, 1, 1, (192, 156), 122, (pivot,))
        sprite.save(destination, optimize=True)
    if args.elise_paper_knight:
        # The lowered sword enters the feet band; align the torso instead of the weapon tip.
        knight, _ = slice_poses(args.elise_paper_knight, 1, 1, (192, 156), 122, (.53,))
        knight.save(OUT / "elise-paper-knight.png", optimize=True)
    if args.elise_marionette_walk:
        walk, _ = slice_poses(args.elise_marionette_walk, 2, 1, (192, 156), 122, (.50, .50))
        walk.save(OUT / "elise-marionette-walk.png", optimize=True)
    if args.elise_paper_knight_attack:
        # Wider cells retain the charge's trailing blade and the forward slash.
        # One scale for all poses; the torso anchors ignore the weapon's reach.
        knight, _ = slice_poses(args.elise_paper_knight_attack, 2, 2, (288, 192), 122,
                                (.55, .58, .36, .54), row_splits=((0, .435, 1), (0, .53, 1)), clean_bounds=True)
        knight.save(OUT / "elise-paper-knight-attack.png", optimize=True)
    if args.elise_paper_saint_prayer:
        saint, _ = slice_poses(args.elise_paper_saint_prayer, 2, 1, (192, 156), 122, (.53, .60), clean_bounds=True)
        saint.save(OUT / "elise-paper-saint-prayer.png", optimize=True)
    if args.elise_paper_knight_royal:
        knight, _ = slice_poses(args.elise_paper_knight_royal, 3, 2, (288, 192), 132,
                                (.60, .55, .62, .53, .55, .52),
                                row_splits=((0, 1/3, .635, 1), (0, 1/3, 2/3, 1)), clean_bounds="largest")
        knight.save(OUT / "elise-paper-knight-royal.png", optimize=True)
    if args.elise_paper_mage_royal:
        mage, _ = slice_poses(args.elise_paper_mage_royal, 3, 1, (288, 192), 132, (.44, .44, .40), clean_bounds="largest")
        mage.save(OUT / "elise-paper-mage-royal.png", optimize=True)
    if args.elise_paper_saint_royal:
        saint, _ = slice_poses(args.elise_paper_saint_royal, 3, 1, (288, 192), 132, (.53, .53, .50), clean_bounds="largest")
        saint.save(OUT / "elise-paper-saint-royal.png", optimize=True)
    if args.elise_paper_world:
        with Image.open(args.elise_paper_world) as image:
            image.convert("RGB").save(OUT / "elise-paper-world.webp", quality=92, method=6)
    if args.dragon_maiden:
        # One shared scale preserves head/body size in jumps and lower defeat poses.
        # Pivots follow the torso rather than a running toe or the long trailing tail.
        dragon, _ = slice_poses(args.dragon_maiden, 4, 3, (192, 156), 122, DRAGON_PIVOTS)
        dragon.save(OUT / "dragon-maiden.png", optimize=True)
    if args.dragon_maiden_breath:
        breath, _ = slice_poses(args.dragon_maiden_breath, 3, 1, (192, 156), 122, (.62, .60, .62))
        breath.save(OUT / "dragon-maiden-breath.png", optimize=True)
    if args.dragon_maiden_tail:
        # The first cel crouches; its lower height preserves the existing head size.
        # Wider cells reserve room for the real, fully extended tail in cel 3.
        tail, _ = slice_poses(args.dragon_maiden_tail, 3, 2, (288, 156), 112, (.57, .66, .59, .30, .55, .58))
        tail.save(OUT / "dragon-maiden-tail.png", optimize=True)
    if args.dragon_maiden_ink:
        ink, _ = slice_poses(args.dragon_maiden_ink, 4, 3, (192, 156), 122, DRAGON_PIVOTS)
        ink.save(OUT / "dragon-maiden-ink.png", optimize=True)
    if args.dragon_maiden_ink_breath:
        breath, _ = slice_poses(args.dragon_maiden_ink_breath, 3, 1, (192, 156), 122, (.62, .60, .62))
        breath.save(OUT / "dragon-maiden-ink-breath.png", optimize=True)
    if args.dragon_maiden_ink_tail:
        tail, _ = slice_poses(args.dragon_maiden_ink_tail, 3, 2, (288, 156), 112, (.57, .66, .59, .30, .55, .58))
        tail.save(OUT / "dragon-maiden-ink-tail.png", optimize=True)
    if args.dragon_maiden_mukhwa:
        summon, _ = slice_poses(args.dragon_maiden_mukhwa, 3, 1, (192, 156), 122, (.56, .55, .60))
        summon.save(OUT / "dragon-maiden-mukhwa.png", optimize=True)
    if args.mukhwa_dragon:
        with Image.open(args.mukhwa_dragon) as image:
            dragon = image.convert("RGBA")
            bounds = dragon.getchannel("A").point(lambda a: 255 if a > 65 else 0).getbbox()
            if bounds is None:
                raise ValueError("Summoned ink dragon is empty")
            left, top, right, bottom = bounds
            dragon = dragon.crop((left - 8, top - 8, right + 8, bottom + 8))
            dragon.thumbnail((2048, 1024), Image.Resampling.LANCZOS)
            dragon.save(OUT / "mukhwa-dragon.png", optimize=True)
    for source, name in ((args.nekotama, "nekotama"), (args.nekotama_awakened, "nekotama-awakened")):
        if source:
            nekotama, _ = slice_poses(source, 4, 3, (192, 156), 122, NEKOTAMA_PIVOTS)
            nekotama.save(OUT / f"{name}.png", optimize=True)
    if args.nekotama_dash:
        # The launch and sprint tails extend into the nominal gutters in the source sheet.
        dash, _ = slice_poses(
            args.nekotama_dash, 3, 2, (192, 156), 120, NEKOTAMA_DASH_PIVOTS,
            row_splits=((0, 1 / 3, .64, 1), (0, .34, 2 / 3, 1)),
        )
        dash.save(OUT / "nekotama-dash.png", optimize=True)
    if args.nekotama_awakened_dash:
        dash, _ = slice_poses(args.nekotama_awakened_dash, 3, 2, (192, 156), 120, NEKOTAMA_DASH_PIVOTS)
        dash.save(OUT / "nekotama-awakened-dash.png", optimize=True)
    if args.nekotama_world_scratch:
        # The extended claw reaches just below the planted feet on the rake cel.
        scratch, _ = slice_poses(args.nekotama_world_scratch, 2, 2, (192, 156), 125,
                                 (.54, .62, .50, .59), (0, 0, 15, 0))
        scratch.save(OUT / "nekotama-world-scratch.png", optimize=True)
    if args.nekotama_spear_form:
        # The body stays centered on its feet, with room for the horizontal spear jab.
        spear_form, _ = slice_poses(args.nekotama_spear_form, 4, 3, (272, 156), 138,
                                   (.48, .48, .42, .41, .46, .44, .40, .31, .50, .43, .51, .36))
        spear_form.save(OUT / "nekotama-spear-form.png", optimize=True)
    if args.nekotama_blood_wings:
        prepare_blood_wings(args.nekotama_blood_wings)
    if args.nekotama_blood_volley:
        pose, _ = slice_poses(args.nekotama_blood_volley, 3, 1, (272, 156), 141, (.43, .62, .67))
        pose.save(OUT / "nekotama-blood-volley.png", optimize=True)
    if args.blood_shrine:
        with Image.open(args.blood_shrine) as image:
            image.convert("RGB").save(OUT / "blood-shrine.webp", quality=89, method=6)
    if args.nekotama_flesh_heart:
        with Image.open(args.nekotama_flesh_heart) as image:
            orb = image.convert("RGBA")
            bounds = orb.getchannel("A").point(lambda value: 255 if value > 65 else 0).getbbox()
            if bounds is None:
                raise ValueError("The flesh heart source is empty.")
            orb = orb.crop(bounds)
            orb.thumbnail((384, 384), Image.Resampling.LANCZOS)
            orb.save(OUT / "nekotama-flesh-heart.png", optimize=True)
    if args.nekotama_flesh_tendril:
        with Image.open(args.nekotama_flesh_tendril) as image:
            tendril = image.convert("RGBA")
            bounds = tendril.getchannel("A").point(lambda value: 255 if value > 65 else 0).getbbox()
            if bounds is None:
                raise ValueError("The tendril source is empty.")
            tendril = tendril.crop(bounds)
            tendril.resize((round(tendril.width * 1024 / tendril.height), 1024), Image.Resampling.LANCZOS).save(
                OUT / "nekotama-flesh-tendril.png", optimize=True
            )
    if args.nekotama_crimson_spear:
        with Image.open(args.nekotama_crimson_spear) as image:
            spear = image.convert("RGBA")
            bounds = spear.getchannel("A").point(lambda alpha: 255 if alpha > 65 else 0).getbbox()
            if not bounds:
                raise ValueError("The spear source is fully transparent.")
            spear = spear.crop(bounds)
            spear.resize((round(spear.width * 256 / spear.height), 256), Image.Resampling.LANCZOS).save(
                OUT / "nekotama-crimson-spear.png", optimize=True
            )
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
