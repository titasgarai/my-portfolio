"""Build a single self-contained preview.html from the real site files.

Everything (CSS, JS, portfolio data, fonts, favicon) is inlined so the page
works from a local file or as one attachment, with no server and no network.
"""
import base64
import json
import pathlib

root = pathlib.Path(__file__).parent
html = (root / "index.html").read_text()
css = (root / "styles.css").read_text()
js = (root / "main.js").read_text()
data = json.loads((root / "data" / "portfolio.json").read_text())

# project screenshots become data URIs so the preview stays one file
for project in data.get("projects", []):
    image = project.get("image")
    if not image:
        continue
    raw = (root / image).read_bytes()
    project["image"] = "data:image/png;base64," + base64.b64encode(raw).decode()
for cert in data.get("certifications", []):
    image = cert.get("preview")
    if not image:
        continue
    raw = (root / image).read_bytes()
    cert["preview"] = "data:image/jpeg;base64," + base64.b64encode(raw).decode()
favicon = (root / "favicon.svg").read_text()

for name in ("instrument-serif-italic", "instrument-serif-regular"):
    raw = (root / "assets" / "fonts" / f"{name}.woff2").read_bytes()
    b64 = base64.b64encode(raw).decode()
    css = css.replace(f'url("./assets/fonts/{name}.woff2")', f'url("data:font/woff2;base64,{b64}")')

favicon_b64 = base64.b64encode(favicon.encode()).decode()

html = html.replace('<link rel="icon" href="./favicon.svg" type="image/svg+xml">',
                    f'<link rel="icon" href="data:image/svg+xml;base64,{favicon_b64}" type="image/svg+xml">')
for line in (
    '<link rel="preload" href="./assets/fonts/instrument-serif-italic.woff2" as="font" type="font/woff2" crossorigin>\n',
    '<link rel="preload" href="./assets/fonts/instrument-serif-regular.woff2" as="font" type="font/woff2" crossorigin>\n',
    '<link rel="preload" href="./data/portfolio.json" as="fetch" crossorigin>\n',
):
    html = html.replace("    " + line, "")

html = html.replace('    <link rel="stylesheet" href="./styles.css">\n', f"    <style>\n{css}\n    </style>\n")
html = html.replace('    <script src="./main.js" defer></script>\n', "")

inline = (
    "    <script>window.__PORTFOLIO__ = "
    + json.dumps(data, separators=(",", ":"))
    + ";</script>\n    <script>\n"
    + js
    + "\n    </script>\n"
)
html = html.replace("  </body>", inline + "  </body>")

out = root / "preview.html"
out.write_text(html)
print("wrote", out, len(html), "bytes")
