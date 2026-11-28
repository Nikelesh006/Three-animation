import os
from PIL import Image

upload_dir = r"C:\Users\NIKELESH\.gemini\antigravity\brain\70e9ae02-e24a-4fef-bc5d-c54ec7a05041\.user_uploaded"
gallery_dir = r"c:\Users\NIKELESH\Documents\portfolio\src\assets\gallery"
web_dir = os.path.join(gallery_dir, "web")
os.makedirs(web_dir, exist_ok=True)

# Mapping from photo ID to uploaded filename:
# 01 portrait: man in a navy suit holding a large gold-and-silver world cup trophy
# 02 portrait: team/man in light-blue jersey with silver T20 trophy & confetti
# 03 4:5 portrait: man in yellow cap and jersey carrying gold cup
# 04 portrait: wicketkeeper in yellow kit and helmet, gloves raised
# 05 portrait: batter in blue jersey raising bat
# 06 portrait: two players in yellow hugging at boundary
# 07 SAVED SIDEWAYS: close-up of signed photo with trophy & team in yellow
# 08 portrait: team in yellow lifting trophy
# 09 low-res portrait (474x754): players in blue celebrating on field
# 10 duplicate: do not use

mapping = {
    1: "media_1795654233251_632eca64.jpg",
    2: "media_1795654475661_71fb47e5.jpg",
    3: "media_1795654397374_3bc63825.jpg",
    4: "media_1795654406686_cc7658fc.jpg",
    5: "media_1795654504907_24a8c493.jpg",
    6: "media_1795654286847_e20b2762.jpg",
    7: "media_1795654414925_c076cc5d.jpg",
    8: "media_1795654294879_6a6ef2aa.jpg",
    9: "media_1795654247909_6ee7ec6b.jpg",
    10: "media_1795654247909_6ee7ec6b.jpg", # duplicate of 09
}

# 1. Save originals as photo-01.png ... photo-10.png (unmodified)
for num, fname in mapping.items():
    src_path = os.path.join(upload_dir, fname)
    im = Image.open(src_path)
    dst_path = os.path.join(gallery_dir, f"photo-{num:02d}.png")
    im.save(dst_path)

print("Saved untouched original photos in src/assets/gallery/photo-01.png ... photo-10.png")

# 2. Process web/photo-01.webp ... photo-09.webp
final_dims = {}

for num in range(1, 10):
    src_path = os.path.join(gallery_dir, f"photo-{num:02d}.png")
    im = Image.open(src_path)

    if num == 7:
        # Rotate upright (90 degrees counter-clockwise)
        im = im.rotate(90, expand=True)
        w, h = im.size
        # Crop off non-photo border strips: top 24px, left 8px, right 10px, bottom 4px
        im = im.crop((8, 24, w - 10, h - 4))
    
    w, h = im.size
    longest = max(w, h)
    
    # Scale down if longest side > 1536 px (never upscale)
    if longest > 1536 and num != 9:
        scale = 1536.0 / longest
        new_w = int(round(w * scale))
        new_h = int(round(h * scale))
        im = im.resize((new_w, new_h), Image.Resampling.LANCZOS)
    
    out_path = os.path.join(web_dir, f"photo-{num:02d}.webp")
    im.save(out_path, "WEBP", quality=85)
    
    final_w, final_h = im.size
    final_dims[num] = (final_w, final_h, final_w / final_h)
    print(f"photo-{num:02d}.webp: {final_w}x{final_h} px (aspect ratio = {final_w/final_h:.4f})")

print("\nFinal Dimensions Summary:")
for num, (w, h, ar) in final_dims.items():
    print(f"Photo {num:02d}: width={w}, height={h}, aspect_ratio={ar:.4f}")
