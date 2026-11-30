"""Build an offline participant/reviewer ZIP. Usage: python3 author/package_study.py study.zip"""
import base64
from concurrent.futures import ThreadPoolExecutor
import json
import mimetypes
import os
from pathlib import Path
import re
import subprocess
import sys
from tempfile import TemporaryDirectory
from zipfile import ZipFile, ZIP_DEFLATED

ROOT = Path(__file__).resolve().parents[1]


def read(name):
    return (ROOT / name).read_text()


def script(code):
    code = re.sub(r"^//# sourceMappingURL=.*$", "", code, flags=re.M)
    return "<script>\n" + re.sub(r"</script", lambda m: r"<\/script", code, flags=re.I) + "\n</script>"


def inventory():
    # Ask the participant resolver for the exact movie and picture keys used in every framing.
    js = read("stimuli.js") + read("materials.js") + """
    const keys = ANIMALS.flatMap(a=>a.properties.flatMap(f=>[
      PilotMaterials.featureFile(a,f.id,"jpg"),
      ...["","portrait/",...(f.id.startsWith("B")?["tablet/"]:[])].map(v=>PilotMaterials.featureFile(a,f.id,"mp4",v))
    ]));
    console.log(JSON.stringify(keys.map(k=>k.split("?")[0])));
    """
    keys = set(json.loads(subprocess.check_output(["node", "-e", js], text=True)))
    for pattern in ["media/**/intro.jpg","media/world/**/travel-*.mp4","media/controls/*.webp","author/*.glb"]:
        keys.update(p.relative_to(ROOT).as_posix() for p in ROOT.glob(pattern))
    return sorted(keys)


def assets(scratch):
    def embed(key):
        path = ROOT / key
        if path.suffix == ".mp4" and key.startswith("media/"):
            # Keep the approved cuts byte-identical. Compress the older travel and feature movies for sharing.
            smaller = scratch / key
            smaller.parent.mkdir(exist_ok=True, parents=True)
            subprocess.run([os.getenv("FFMPEG_PATH", "ffmpeg"), "-nostdin", "-loglevel", "error", "-i", str(path),
                            "-vf", "scale='min(960,iw)':-2", "-an", "-c:v", "libx264", "-threads", "2",
                            "-preset", "fast", "-crf", "23", "-movflags", "+faststart", str(smaller)], check=True)
            path = smaller
        mime = mimetypes.guess_type(key)[0] or "application/octet-stream"
        payload = base64.b64encode(path.read_bytes()).decode("ascii")
        return f'<script type="application/octet-stream" id="asset/{key}" data-mime="{mime}">{payload}</script>'

    with ThreadPoolExecutor(4) as pool:
        return list(pool.map(embed, inventory()))


def build(output):
    participant = read("index.html")
    reviewer = read("review.html")
    sources = re.findall(r'<script defer src="([^"?]+)[^"]*"></script>', reviewer)
    page = re.sub(r'<script defer src="[^"]+"></script>|<link rel="(?:preload|stylesheet)"[^>]+>', "", participant)
    page = page.replace(' src="media/world/intro.jpg"', '')
    css = read("study.css").replace("vendor/nunito.woff2", "data:font/woff2;base64," +
                                    base64.b64encode((ROOT / "vendor/nunito.woff2").read_bytes()).decode("ascii"))
    page = page.replace("</head>", "<style>" + css + read("review.css") + "</style></head>")
    panel = re.search(r"<aside .*?</aside>", reviewer, re.S)[0]
    panel = panel.replace('href="script.html"', 'href="?script=1"').replace('href="index.html"', 'href="?"')
    transcript = read("script.html")
    transcript_style = re.search(r"<style>(.*?)</style>", transcript, re.S)[1]
    transcript_body, transcript_js = re.search(r"<body>(.*?)<script>(.*?)</script>", transcript, re.S).groups()
    transcript_template = ('<template id="transcript"><style>html,body{height:auto;overflow:visible}'
                           + transcript_style + '</style><a href="?review=1">Back to reviewer</a>' + transcript_body + '</template>')
    runtime = """
    const offlineQuery=new URLSearchParams(location.search),offlineReview=offlineQuery.has("review"),offlineScript=offlineQuery.has("script");
    window.ValleyAssets={
      cache:new Map(),
      url(path){
        const key=path.split("?")[0];
        if(!this.cache.has(key)){
          const node=document.getElementById("asset/"+key);
          if(!node)throw Error("Missing study media: "+key);
          const binary=atob(node.textContent),bytes=new Uint8Array(binary.length);
          for(let i=0;i<binary.length;i++)bytes[i]=binary.charCodeAt(i);
          this.cache.set(key, URL.createObjectURL(new Blob([bytes],{type:node.dataset.mime})));
        }
        return this.cache.get(key);
      }
    };
    if(offlineReview){
      document.title="Willow Valley · Reviewer";
      document.getElementById("display-mode").replaceWith(document.getElementById("reviewer").content.cloneNode(true));
    }
    document.getElementById("photo").src=ValleyAssets.url("media/world/intro.jpg");
    document.addEventListener("keydown",event=>{
      if(event.altKey&&event.shiftKey&&event.code==="KeyR"){
        const url=new URL(location.href);
        if(offlineReview)url.searchParams.delete("review");else url.searchParams.set("review","1");
        url.hash="";location.assign(url.href);
      }
    });
    """
    with TemporaryDirectory() as tmp:
        parts = assets(Path(tmp))
    parts.extend([transcript_template, '<template id="reviewer">'+panel+'</template>', script(runtime)])
    for file in sources:
        code = read(file)
        if file == "review.js":
            code = "if(offlineReview){"+code+"\n}"
        if file == "study.js":
            code = ('if(offlineScript){document.body.replaceChildren(document.getElementById("transcript").content.cloneNode(true));'
                    'document.title="Willow Valley · Recording script";\n' + transcript_js + '\n}else{\n' + code + '\n}')
        parts.append(script(code))
    notices = "\n".join(read("vendor/"+f) for f in ["three-LICENSE.txt","jspsych-LICENSE.txt","nunito-OFL.txt"])
    parts.append('<script type="text/plain" id="third-party-notices">'+notices+'</script>')
    with ZipFile(output, "w", ZIP_DEFLATED, compresslevel=6) as archive:
        archive.writestr("index.html", page.replace("</body>", "\n".join(parts)+"</body>"))


if __name__ == "__main__":
    build(Path(sys.argv[1]))
