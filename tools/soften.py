"""Takes the hard edge off the light on the globe's glass, once, after `bake.py world --big`:  python tools/soften.py public/toys/world-lens.webp"""
import sys
import numpy as np
from PIL import Image, ImageFilter
p = sys.argv[1]; i = Image.open(p).convert('RGBA'); a = np.asarray(i).astype(float) / 255; a[..., :3] *= a[..., 3:]
r = i.width / 480 * 9
b = np.dstack([np.asarray(Image.fromarray((a[..., c] * 255 + .5).astype('uint8')).filter(ImageFilter.GaussianBlur(r))).astype(float) / 255 for c in range(4)])
rgb = b[..., :3] / np.maximum(b[..., 3:], 1e-3)
Image.fromarray((np.clip(np.dstack([rgb, b[..., 3] * .8]), 0, 1) * 255 + .5).astype('uint8'), 'RGBA').save(p, quality=90, method=6)
