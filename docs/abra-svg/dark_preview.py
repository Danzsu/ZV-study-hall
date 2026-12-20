"""Approximate the site's dark-mode image filter, invert(.88) hue-rotate(180deg), for a PNG.

Usage: python docs/abra-svg/dark_preview.py <png> <out.png>
"""
import sys
from PIL import Image

P = 0.88
# CSS hue-rotate(180deg) colour matrix (Filter Effects spec), as PIL's 12-value RGB matrix.
HUE_180 = (-0.574, 1.430, 0.144, 0,
           0.426, 0.430, 0.144, 0,
           0.426, 1.430, -0.856, 0)

image = Image.open(sys.argv[1]).convert("RGB")
inverted = image.point(lambda c: round(c * (1 - P) + (255 - c) * P))
inverted.convert("RGB", HUE_180).save(sys.argv[2])
