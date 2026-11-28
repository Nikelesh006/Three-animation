import os
from PIL import Image, ImageFilter
import numpy as np
from rembg import remove

source_path = 'src/assets/dhoni.png'
output_path = 'src/assets/dhoni-cutout.png'
public_output_path = 'public/dhoni-cutout.png'

print(f"Loading {source_path}...")
img = Image.open(source_path)
print(f"Original format: {img.format}, size: {img.size}, mode: {img.mode}")

has_alpha = False
if img.mode == 'RGBA':
    extrema = img.getchannel('A').getextrema()
    if extrema[0] < 250:
        has_alpha = True

print(f"Has real transparency: {has_alpha}")

if not has_alpha:
    print("Removing background with rembg...")
    cutout = remove(img)
else:
    cutout = img.copy()

# Split channels
r, g, b, a = cutout.split()

# Erode alpha by 1px (MinFilter with kernel size 3 erodes radius 1)
print("Eroding alpha by 1px and feathering by 1px...")
a_eroded = a.filter(ImageFilter.MinFilter(3))

# Feather alpha by 1px (GaussianBlur radius ~0.8-1.0)
a_feathered = a_eroded.filter(ImageFilter.GaussianBlur(radius=0.9))

cutout_cleaned = Image.merge('RGBA', (r, g, b, a_feathered))

# Trim transparent margins (crop to alpha bounding box)
bbox = cutout_cleaned.getbbox()
print(f"Alpha bounding box: {bbox}")
if bbox:
    cutout_trimmed = cutout_cleaned.crop(bbox)
else:
    cutout_trimmed = cutout_cleaned

w, h = cutout_trimmed.size
print(f"Trimmed dimensions before resize: {w}x{h}")

# Resize so longest side is at most 1536 px
max_side = max(w, h)
if max_side > 1536:
    scale = 1536.0 / max_side
    new_w = round(w * scale)
    new_h = round(h * scale)
    print(f"Resizing from {w}x{h} to {new_w}x{new_h}...")
    cutout_trimmed = cutout_trimmed.resize((new_w, new_h), Image.Resampling.LANCZOS)
    w, h = cutout_trimmed.size

print(f"Final trimmed cutout dimensions: {w}w x {h}h")
print(f"Aspect ratio (width / height): {w / h:.6f}")

# Save results
cutout_trimmed.save(output_path, 'PNG', optimize=True)
cutout_trimmed.save(public_output_path, 'PNG', optimize=True)
print(f"Saved cleanly to {output_path} and {public_output_path}")

# Verify saved file exists and has size
print(f"Output file size: {os.path.getsize(output_path)} bytes")
