# `tauri icon` crops the adaptive layers for the Android 7 icons, which cuts the mark off on the round one.
# This redraws them from icons/icon.png with their own padding. Run from the repo root (needs Pillow).
from PIL import Image, ImageDraw

source = Image.open('src-tauri/icons/icon.png').convert('RGBA')
res = 'src-tauri/gen/android/app/src/main/res'
for density, size in {'mdpi': 48, 'hdpi': 72, 'xhdpi': 96, 'xxhdpi': 144, 'xxxhdpi': 192}.items():
    for name, margin, radius in (('ic_launcher', 1 / 12, 1 / 12), ('ic_launcher_round', 1 / 24, 1 / 2)):
        inner = size - 2 * round(size * margin)
        mask = Image.new('L', (inner * 4, inner * 4), 0)
        ImageDraw.Draw(mask).rounded_rectangle((0, 0, inner * 4 - 1, inner * 4 - 1), inner * 4 * radius, fill=255)
        tile = source.resize((inner, inner), Image.LANCZOS)
        tile.putalpha(mask.resize((inner, inner), Image.LANCZOS))
        icon = Image.new('RGBA', (size, size))
        icon.paste(tile, (round(size * margin),) * 2)
        icon.save(f'{res}/mipmap-{density}/{name}.png')
