"""Builds the wall pictures of the site from the painting the owner supplied for PhyCode.

python art/compose.py <wall.png> <flower-wide.png> <flower-tall.png> <flower-still.png> <public/art>
wall.webp: the painting. wall-quiet.webp: the same painting with less light, for pages with much text.
sunflower.webp, sunflower-tall.webp, sunflower-still.webp: the flower (art/sunflower.py) standing in front of it.
"""
import sys
import numpy as np
from PIL import Image, ImageFilter

wall_file, wide_file, tall_file, still_file, out = sys.argv[1:]
wall = Image.open(wall_file).convert("RGB")


def split(picture, radius):
    """The broad light of a picture, and the canvas fibres as a factor on it."""
    low = np.asarray(picture.filter(ImageFilter.GaussianBlur(radius)), float)
    grey = np.asarray(picture.convert("L"), float)
    soft = np.asarray(picture.convert("L").filter(ImageFilter.GaussianBlur(radius)), float)
    return low, ((grey + 4) / (soft + 4))[..., None]


def save(pixels, name, quality):
    image = pixels if isinstance(pixels, Image.Image) else Image.fromarray(np.clip(pixels, 0, 255).astype(np.uint8))
    image.save(f"{out}/{name}.webp", quality=quality, method=6)


save(wall, "wall", 86)

low, fibres = split(wall, 14)
light = low @ [0.299, 0.587, 0.114]
span = (light - light.min()) / np.ptp(light)
calm = low * ((26 + 44 * span) / light)[..., None]
save(calm * [1, 1, 0.86] * fibres, "wall-quiet", 84)


def paint(flower_file, box, size, name):
    """The flower in front of one part of the wall, with the fibres of the canvas running through both."""
    ground = wall.crop(box).resize(size, Image.LANCZOS)
    flower = np.asarray(Image.open(flower_file).convert("RGBA").resize(size, Image.LANCZOS), float)
    alpha = flower[..., 3:] / 255
    black = flower[..., :3].max(-1) < 4
    shadow = Image.fromarray((black & (alpha[..., 0] < 0.995)).astype(np.uint8) * 255).filter(ImageFilter.MaxFilter(7))
    shadow = black & (np.asarray(shadow) > 0)  # also the last pixels beside a petal, or a dark line stays there
    alpha = np.where(shadow[..., None], alpha * 0.56, alpha)  # light from the room softens the shadow
    _, weave = split(ground, 14 * size[0] / (box[2] - box[0]))
    save(np.asarray(ground, float) * (1 - alpha) + flower[..., :3] * weave**0.9 * alpha, name, 80)


w, h = wall.size
paint(wide_file, (0, 0, w, h), (2560, 1440), "sunflower")
paint(still_file, (0, 0, w, h), (2560, 1440), "sunflower-still")
left = round(w * 0.5)
paint(tall_file, (left, 0, left + round(h * 1100 / 1320), h), (1100, 1320), "sunflower-tall")
