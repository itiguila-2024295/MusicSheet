"""Rasterize the supplied SVG rectangle geometry into native branding assets."""
from pathlib import Path
import xml.etree.ElementTree as ET
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parent.parent
DEST = ROOT / "assets" / "branding"
DEST.mkdir(parents=True, exist_ok=True)

def render(name, filename, scale=1, monochrome=False, opaque=False):
    source = ROOT / "docs" / "AppIcon" / f"cancionero-icono-{name}.svg"
    elements = list(ET.parse(source).getroot())
    pixels = 3072
    image = Image.new("RGBA", (pixels, pixels), elements[0].attrib["fill"] if opaque else (0, 0, 0, 0))
    draw = ImageDraw.Draw(image)
    unit = pixels / 120 * scale
    offset_x = pixels * (1 - scale) / 2 + 2 * unit
    # Monochrome removes the black keys; its visible y bounds already center at 60.
    offset_y = pixels * (1 - scale) / 2 + (0 if monochrome else 3) * unit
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
            (offset_x + (x - stroke) * unit, offset_y + (y - stroke) * unit,
             offset_x + (x + width + stroke) * unit, offset_y + (y + height + stroke) * unit),
            radius=radius * unit, fill=fill)
    image.resize((1024, 1024), Image.Resampling.LANCZOS).save(DEST / filename)

render("guitarra", "app-icon.png", opaque=True)
render("guitarra", "adaptive-foreground.png", scale=0.66)
render("guitarra", "adaptive-monochrome.png", scale=0.66, monochrome=True)
render("piano", "splash-logo.png")
