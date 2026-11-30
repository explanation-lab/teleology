"""Build a synchronized MP4 and an offline reviewer. Run with the output directory as an argument."""
import base64
import json
import os
from pathlib import Path
import shutil
import subprocess
import sys
from tempfile import TemporaryDirectory
from zipfile import ZIP_DEFLATED, ZipFile

HERE = Path(__file__).resolve().parent
STUDY = HERE.parents[1]
NAME = "Willow Valley - All Animal Comparisons"
LABELS = r"""
const fs=require('node:fs'),vm=require('node:vm');
const files=['stimuli.js','materials.js'].map(p=>fs.readFileSync(p,'utf8')).join('\n');
const records=vm.runInNewContext(files+'\n'+
  'ANIMALS.flatMap(a=>["E","H"].map(type=>{const f=a.properties.find(f=>f.id===type+a.id.slice(1));' +
  'return {animal:a.name,animalId:a.id,id:f.id,caption:PilotMaterials.clip(a,f)};}))');
console.log(JSON.stringify(records));
"""
def font_path():
    paths = [os.environ.get("REVIEW_FONT"), "/System/Library/Fonts/Supplemental/Trebuchet MS Bold.ttf",
             "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"]
    return next(Path(p) for p in paths if p and Path(p).exists())

def encode(args, directory):
    subprocess.run([os.environ.get("FFMPEG_PATH", "ffmpeg"), "-nostdin", "-loglevel", "error",
                    "-y", *args], check=True, cwd=directory)

def build(output):
    output.mkdir(parents=True, exist_ok=True)
    records = json.loads(subprocess.check_output(["node", "-e", LABELS], cwd=STUDY, text=True))
    with TemporaryDirectory() as scratch:
        temp = Path(scratch)
        shutil.copyfile(font_path(), temp / "title.ttf")
        for name in ["Before", "After"]:
            (temp / (name + ".txt")).write_text(name)
        def title(name, x, y, size, color):
            return f"drawtext=fontfile=title.ttf:textfile={name}.txt:x={x}:y={y}:fontsize={size}:fontcolor={color}"
        scale = "scale=928:522:flags=lanczos:out_range=tv,setsar=1,format=yuv420p"
        layout = (f"[0:v]{scale},pad=1920:654:24:112:white[page];"
                  f"[1:v]{scale}[new];[page][new]overlay=968:112,"
                  + ",".join([title("caption",24,13,42,"0x153d50"),
                              title("Before",24,76,26,"0x38576a"),title("After",968,76,26,"0x38576a")]))
        for record in records:
            shot = record["id"]
            source = STUDY / "media" / record["animalId"] / (shot + ".mp4")
            alternate = (HERE.parent / "zorp" if shot == "H1" else HERE) / (shot + "-after.mp4")
            film = temp / (shot + ".mp4")
            (temp / "caption.txt").write_text(record["caption"])
            encode(["-i", str(source), "-i", str(alternate), "-filter_complex", layout, "-an", "-frames:v", "144",
                    "-c:v", "libx264", "-preset", "medium", "-crf", "18", "-pix_fmt", "yuv420p",
                    "-movflags", "+faststart", str(film)], temp)
            record["bytes"] = base64.b64encode(film.read_bytes()).decode("ascii")
        (temp / "films.txt").write_text("".join(f"file {r['id']}.mp4\n" for r in records))
        encode(["-f", "concat", "-safe", "1", "-i", "films.txt", "-map", "0:v:0", "-c", "copy",
                "-movflags", "+faststart", str(output / (NAME + ".mp4"))], temp)
        template = (HERE / "viewer.html.in").read_text()
        assert template.count("@@FILMS@@") == 1
        html = template.replace("@@FILMS@@", json.dumps(records, separators=(",", ":")))
        with ZipFile(output / (NAME + ".zip"), "w", ZIP_DEFLATED, compresslevel=6) as archive:
            archive.writestr("index.html", html)

if __name__ == "__main__":
    build(Path(sys.argv[1]).resolve())
