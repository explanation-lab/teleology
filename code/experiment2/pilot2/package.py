"""Build an offline participant page and reviewer shortcut using the same study source."""
import base64
import json
import mimetypes
import re
import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent


def inline(tag):
    return "<script>" + re.sub(r"</script", r"<\\/script", tag, flags=re.I) + "</script>"


def build():
    assets = {}
    for path in sorted((ROOT / "assets").rglob("*")):
        if path.is_file() and not path.name.startswith(".") and not path.name.endswith("-view.jpg"):
            mime = mimetypes.guess_type(path)[0] or "application/octet-stream"
            assets[path.relative_to(ROOT).as_posix()] = "data:" + mime + ";base64," + base64.b64encode(path.read_bytes()).decode()
    html = (ROOT / "index.html").read_text()
    reviewer = (ROOT / "review.html").read_text()
    panel = re.search(r'<aside id="review-panel".*?</aside>', reviewer, re.S)[0]
    css = (ROOT / "study.css").read_text() + "\n" + (ROOT / "review.css").read_text()
    css = re.sub(r'url\("(assets/[^"]+)"\)', lambda m: 'url("' + assets[m[1]] + '")', css)
    html = re.sub(r'<link rel="stylesheet" href="study\.css(?:\?[^"]*)?">', "<style>" + css + "</style>", html)
    html = re.sub(r'<link rel="preload" [^>]+>', "", html)
    setup = '''
const offlineReview = [location.search, location.hash.slice(1)].some(p=>new URLSearchParams(p).get("mode")==="review");
if(offlineReview){
 document.title="Willow Valley · Reviewer";
 document.querySelector("#display-mode").outerHTML=PANEL;
}
'''.replace("PANEL", json.dumps(panel))
    # Fonts and the welcome backdrop are already embedded in the stylesheet.
    scene_assets = {k: v for k, v in assets.items() if not k.endswith(("nunito.woff2", "valley.jpg"))}
    setup += "\nwindow.valleyBundledAssets=" + json.dumps(scene_assets, separators=(",", ":")) + ";\n"
    setup += "if(offlineReview){\n" + (ROOT / "review.js").read_text() + "\n}"

    def embed_script(match):
        path = match[1].split("?", 1)[0]
        source = (ROOT / path).read_text()
        return inline(source)

    html = re.sub(r'<script src="([^"]+)"></script>', embed_script, html)
    html = html.replace("<script>", inline(setup) + "\n<script>", 1)
    shortcut = """<!doctype html><html lang="en"><meta charset="utf-8"><title>Willow Valley reviewer</title>
<p><a href="index.html#mode=review">Open the Willow Valley reviewer</a></p><script>
const next=new URL('index.html',location.href),params=new URLSearchParams(location.search);
for(const [k,v] of new URLSearchParams(location.hash.slice(1)))params.set(k,v);
params.set('mode','review');if(location.protocol==='file:')next.hash=params;else next.search=params;
location.replace(next.href);</script></html>"""
    out = ROOT / "share" / "Willow-Valley-Experiment-2-Pilot-2.zip"
    out.parent.mkdir(exist_ok=True)
    with zipfile.ZipFile(out, "w", compression=zipfile.ZIP_DEFLATED, compresslevel=9) as package:
        def put(name, data):
            info = zipfile.ZipInfo(name)
            info.compress_type = zipfile.ZIP_DEFLATED
            package.writestr(info, data, compresslevel=9)
        put("index.html", html)
        put("review.html", shortcut)
        put("guide.html", (ROOT / "guide.html").read_bytes())
        for name in ["three-license.txt", "nunito-license.txt"]:
            put("licenses/" + name, (ROOT / "vendor" / name).read_bytes())
    print(out)


if __name__ == "__main__":
    build()
