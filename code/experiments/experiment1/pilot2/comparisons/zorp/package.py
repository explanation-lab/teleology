"""Build the two-film offline reviewer and a continuous, synchronized comparison MP4.

Usage: python3 package.py OUTPUT_DIRECTORY
FFMPEG_PATH and REVIEW_FONT can select the FFmpeg binary and a bold TrueType font.
"""
import base64
import json
import os
from pathlib import Path
import subprocess
import sys
from tempfile import TemporaryDirectory
from zipfile import ZIP_DEFLATED, ZipFile

here = Path(__file__).resolve().parent
study = here.parents[1]
output = Path(sys.argv[1]).resolve()
ffmpeg = os.environ.get("FFMPEG_PATH", "ffmpeg")
font = os.environ.get("REVIEW_FONT")
if not font:
    font = next((str(p) for p in map(Path, [
        "/System/Library/Fonts/Supplemental/Trebuchet MS Bold.ttf",
        "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf",
    ]) if p.exists()), None)
if not font:
    sys.exit("Set REVIEW_FONT to a local bold TrueType font.")
# Read the same three.js study material definitions that supply the participant captions.
read_labels = """
const fs=require('node:fs'),vm=require('node:vm');
const inputs=['stimuli.js','materials.js'].map(p=>fs.readFileSync(p,'utf8')).join('\\n');
const expr="const animal=ANIMALS.find(a=>a.id==='A1');"+
"['E1','H1'].map(id=>PilotMaterials.clip(animal,animal.properties.find(f=>f.id===id)))";
console.log(JSON.stringify(vm.runInNewContext(inputs+'\\n'+expr)));
"""
captions = json.loads(subprocess.check_output(["node", "-e", read_labels], cwd=study, text=True))

def encode(args, cwd):
    subprocess.run([ffmpeg, "-nostdin", "-hide_banner", "-loglevel", "error", "-y", *args], cwd=cwd, check=True)

def title(textfile, x, y, size, color):
    return f"drawtext=fontfile='title.ttf':textfile={textfile}:fontsize={size}:fontcolor={color}:x={x}:y={y}"

output.mkdir(parents=True, exist_ok=True)
with TemporaryDirectory() as directory:
    temp = Path(directory)
    (temp/"title.ttf").write_bytes(Path(font).read_bytes())
    (temp/"before.txt").write_text("Before")
    (temp/"after.txt").write_text("After")
    payloads = []
    for feature, caption in zip(["E1","H1"], captions, strict=True):
        (temp/"caption.txt").write_text(caption)
        normalize = "scale=928:522:flags=lanczos:out_range=tv,setsar=1,format=yuv420p"
        layout = (
            f"[0:v]{normalize},pad=1920:654:24:112:white[paper];"
            f"[1:v]{normalize}[right];[paper][right]overlay=968:112,"
            + ",".join([title("caption.txt",24,13,42,"0x153d50"),
                        title("before.txt",24,76,26,"0x38576a"),
                        title("after.txt",968,76,26,"0x38576a")])
        )
        film = temp/(feature+".mp4")
        encode(["-i",str(study/"media"/"A1"/(feature+".mp4")),
                "-i",str(here/(feature+"-after.mp4")), "-filter_complex",layout,
                "-an","-frames:v","144","-c:v","libx264","-preset","medium","-crf","18",
                "-pix_fmt","yuv420p","-movflags","+faststart",str(film)],temp)
        payloads.append({"caption": caption,"bytes": base64.b64encode(film.read_bytes()).decode("ascii")})
    (temp/"list.txt").write_text("file E1.mp4\nfile H1.mp4\n")
    combined = output/"Zorp - Before and After.mp4"
    encode(["-f","concat","-safe","1","-i","list.txt","-map","0:v:0","-c","copy","-movflags","+faststart",str(combined)],temp)
    template = (here/"viewer.html.in").read_text()
    assert template.count("@@FILMS@@")==1
    html = template.replace("@@FILMS@@",json.dumps(payloads,separators=(",",":")))
    archive = output/"Zorp - Before and After.zip"
    with ZipFile(archive, "w", ZIP_DEFLATED, compresslevel=7) as z:
        z.writestr("index.html", html)
    with ZipFile(archive) as z:
        assert z.namelist()==["index.html"] and z.testzip() is None
    print(combined,archive,sep="\n")
