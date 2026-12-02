"""Rasterize the supplied SVG rectangle geometry into native branding assets."""
from pathlib import Path
import shutil
import xml.etree.ElementTree as ET
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parent.parent
DEST = ROOT / "assets" / "branding"
DEST.mkdir(parents=True, exist_ok=True)

def render(name, filename, scale=1, monochrome=False):
    source = ROOT / "docs" / "AppIcon" / f"cancionero-icono-{name}.svg"
    elements = list(ET.parse(source).getroot())
    pixels = 3072
    image = Image.new("RGBA", (pixels, pixels))
    draw = ImageDraw.Draw(image)
    unit = pixels / 120 * scale
    offset = pixels * (1 - scale) / 2
    for element in elements:
        if not element.tag.endswith("}rect") or "x" not in element.attrib:
            continue
        attrs = element.attrib
        x, y, width, height = (float(attrs[key]) for key in ("x", "y", "width", "height"))
        stroke = float(attrs.get("stroke-width", 0)) / 2
        radius = float(attrs.get("rx", 0)) + stroke
        fill = attrs["fill"]
        if monochrome:
            fill = "#FFFFFF" if width == 24 else "#00000000"
        draw.rounded_rectangle(
            (offset + (x - stroke) * unit, offset + (y - stroke) * unit,
             offset + (x + width + stroke) * unit, offset + (y + height + stroke) * unit),
            radius=radius * unit, fill=fill)
    image.resize((1024, 1024), Image.Resampling.LANCZOS).save(DEST / filename)

shutil.copyfile(ROOT / "docs/AppIcon/cancionero-icono-guitarra-1024.png", DEST / "app-icon.png")
render("guitarra", "adaptive-foreground.png", scale=0.66)
render("guitarra", "adaptive-monochrome.png", scale=0.66, monochrome=True)
render("piano", "splash-logo.png")
