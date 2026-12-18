#!/usr/bin/env python3
"""Place generated high-frequency detail at the original panorama coordinates.
Usage: python tools/compose-shop-detail.py WIDE_DETAIL.png [EFFIGY_DETAIL.png]
Pillow is required only for asset authoring, not playing/building.
"""
import argparse
from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter

outdir = Path(__file__).resolve().parents[1] / "public/ghost-bridge/art"
p = argparse.ArgumentParser(description=__doc__)
p.add_argument("wide", type=Path)
p.add_argument("effigies", type=Path, nargs="?")
args = p.parse_args()
base = Image.open(outdir / "shop-gate.webp").convert("RGB")


# Keep the full reference panoramas outside the runtime. The browser projects
# only the non-empty part of each layer, using the same source coordinates.
master = outdir.parents[2] / "source-art"
master.mkdir(exist_ok=True)

def export(width, name, tiles):
    scale = width / base.width
    whole = base.resize((width, width // 2), Image.Resampling.LANCZOS)
    for path, bounds in tiles:
        if not path:
            continue
        x0, y0, x1, y1 = [round(z * scale) for z in bounds]
        w, h = x1 - x0, y1 - y0
        # The generated plate covers only these longitudes; retain original map alignment.
        detail = Image.open(path).convert("RGB").resize((w, h), Image.Resampling.LANCZOS)
        mask = Image.new("L", (w, h))
        edge = round(min(w, h) * .13)
        ImageDraw.Draw(mask).rounded_rectangle((edge, edge, w-edge-1, h-edge-1), radius=edge, fill=255)
        mask = mask.filter(ImageFilter.GaussianBlur(edge * .48))
        # Alpha must be zero on the outer border, even where blur reaches the edge.
        mask = mask.point(lambda v: max(0, round((v-8)*255/247)))
        whole.paste(detail, (x0, y0), mask)
        if width == 4608 or path == args.effigies:
            tag = "field" if width == 4608 else "effigies"
            detail.putalpha(mask)
            detail.save(outdir / f"shop-tile-{tag}.webp", "WEBP", quality=94, method=6)
    whole.save(master / name, "WEBP", quality=89, method=6)


wide = (args.wide, (592,247,1182,641))
if args.effigies:
    export(8192, "shop-gate-detail-8k.webp", [wide, (args.effigies, (744,340,1050,544))])
export(4608, "shop-gate-detail-field.webp", [wide])
