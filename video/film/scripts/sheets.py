"""Pull review frames from the rendered film and tile them 2x2 into contact sheets."""
import subprocess, sys, os
from PIL import Image, ImageDraw

VIDEO = sys.argv[1] if len(sys.argv) > 1 else "out/seera-film.mp4"
OUT = sys.argv[2] if len(sys.argv) > 2 else "out/review"
TIMES = [float(x) for x in (sys.argv[3].split(",") if len(sys.argv) > 3 else
         "2,7.3,12,18.2,20.6,23.6,26.5,30,33.6,37.5,42,47.3,50,53.5,58.5,62.5,67,70,74,77,82,86.8,91,96".split(","))]
os.makedirs(OUT, exist_ok=True)
frames = []
for t in TIMES:
    p = os.path.join(OUT, f"f_{t:06.2f}.png")
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-ss", str(t), "-i", VIDEO, "-frames:v", "1", p], check=True)
    frames.append((t, p))
for i in range(0, len(frames), 4):
    sheet = Image.new("RGB", (1920, 1080), "black")
    for j, (t, p) in enumerate(frames[i:i + 4]):
        im = Image.open(p).convert("RGB").resize((960, 540))
        d = ImageDraw.Draw(im)
        d.rectangle([0, 0, 92, 30], fill="black")
        d.text((6, 6), f"{t:.1f}s", fill="yellow")
        sheet.paste(im, ((j % 2) * 960, (j // 2) * 540))
    sheet.save(os.path.join(OUT, f"sheet_{i // 4 + 1}.png"))
print("ok", len(frames))
