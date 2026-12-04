"""Render each official route-map PDF in full, before the Netlify build."""
import json
import tempfile
import time
from pathlib import Path
from urllib.request import Request, urlopen

import pypdfium2 as pdfium
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
MAX_PAGE_EDGE = 2200
MAX_PDF_BYTES = 40 * 1024 * 1024


def download_pdf(item_id):
    url = f"https://www.arcgis.com/sharing/rest/content/items/{item_id}/data"
    for attempt in range(3):
        try:
            request = Request(url, headers={"User-Agent": "MG251 route-map renderer"})
            with urlopen(request, timeout=45) as response:
                data = response.read(MAX_PDF_BYTES + 1)
            if len(data) > MAX_PDF_BYTES or b"%PDF-" not in data[:1024]:
                raise ValueError("Upstream response is not an acceptable PDF")
            return data
        except (OSError, ValueError):
            if attempt == 2:
                raise
            time.sleep(2 ** attempt)


def render_pdf(data):
    doc = pdfium.PdfDocument(data)
    images = []
    try:
        for index in range(len(doc)):
            page = doc[index]
            try:
                width, height = page.get_size()
                bitmap = page.render(scale=MAX_PAGE_EDGE / max(width, height))
                try:
                    images.append(bitmap.to_pil().convert("RGB").copy())
                finally:
                    bitmap.close()
            finally:
                page.close()
    finally:
        doc.close()
    if not images:
        raise ValueError("Empty map document")
    # Preserve every page, including legends and margins, without cropping.
    width = max(image.width for image in images)
    height = sum(image.height for image in images)
    full = Image.new("RGB", (width, height), "white")
    y = 0
    for image in images:
        full.paste(image, ((width - image.width) // 2, y))
        y += image.height
    return full


def main():
    items = json.loads((ROOT / "data/city-route-map-items.json").read_text())
    if set(items) != set("abcdefghi"):
        raise ValueError("Expected exactly routes A-I")
    output = ROOT / "public/route-maps"
    output.mkdir(parents=True, exist_ok=True)
    # Do not publish a partial set if any source cannot be downloaded/rendered.
    with tempfile.TemporaryDirectory(dir=output.parent) as temporary:
        staging = Path(temporary)
        for key, item_id in sorted(items.items()):
            image = render_pdf(download_pdf(item_id))
            path = staging / f"{key}.webp"
            image.save(path, "WEBP", lossless=True, method=4)
            with Image.open(path) as verified:
                verified.load()
                if verified.size != image.size or verified.format != "WEBP":
                    raise ValueError(f"Route {key.upper()} failed image verification")
            print(f"Route {key.upper()}: {image.width} x {image.height}, {path.stat().st_size} bytes", flush=True)
        for path in staging.glob("*.webp"):
            path.replace(output / path.name)


if __name__ == "__main__":
    main()
