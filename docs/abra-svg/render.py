"""Render figure SVG sources to PNG with headless Chrome (faithful markers, dashes and fonts).

Usage: python docs/abra-svg/render.py <svg> [<svg> ...]  -> public/media/<name>.png at 2x scale.
Prints "<name> <width> <height>" (CSS pixel size) for assets.json.
"""
import pathlib, re, subprocess, sys, tempfile

CHROME = r"C:\Program Files\Google\Chrome\Application\chrome.exe"
SCALE = 2
repo = pathlib.Path(__file__).resolve().parents[2]
media = repo / "public" / "media"


def size_of(svg_text):
    match = re.search(r'<svg[^>]*\bwidth="([\d.]+)"[^>]*\bheight="([\d.]+)"', svg_text)
    if not match:
        raise SystemExit("svg needs numeric width and height attributes")
    return round(float(match.group(1))), round(float(match.group(2)))


for arg in sys.argv[1:]:
    svg = pathlib.Path(arg).resolve()
    width, height = size_of(svg.read_text(encoding="utf-8"))
    out = media / f"{svg.stem}.png"
    # Wrap in a page without margins so the screenshot is exactly the SVG.
    page = f'<!doctype html><html><body style="margin:0"><img src="{svg.as_uri()}" width="{width}" height="{height}" style="display:block"></body></html>'
    with tempfile.NamedTemporaryFile("w", suffix=".html", delete=False, encoding="utf-8") as handle:
        handle.write(page)
    subprocess.run([CHROME, "--headless=new", "--disable-gpu", "--hide-scrollbars", f"--force-device-scale-factor={SCALE}",
                    f"--window-size={width},{height}", f"--screenshot={out}", pathlib.Path(handle.name).as_uri()],
                   check=True, capture_output=True)
    print(svg.stem, width, height)
