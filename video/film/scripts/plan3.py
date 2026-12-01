"""Film v3 timing + audio.

Inputs : public/vo3/raw/take1.wav (one Gemini TTS take), scripts/vo3_phrases.json (per-pause transcription),
         src/vo3_paras.json (the voice-over paragraphs, verbatim from video/script-v3.md)
Outputs: src/edit3.json (scenes, cues, subtitles, sfx for the full and the 60 s cut),
         public/vo3/vo_full.wav, public/mix3_full.wav, public/mix3_short.wav
"""
import json, re, subprocess, difflib, os
import numpy as np
from scipy.io import wavfile
import scipy.signal as ss
from scipy.ndimage import uniform_filter1d

SR = 48000
TEMPO = 1.05                     # 2.07 -> ~2.2 words/s while speaking
SCRIPT_STARTS = [0, 9, 24, 32, 52, 70, 87, 101, 112]   # scene starts in video/script-v3.md
SCRIPT_END = 120.0
LEAD = [0.6, 0.6, None, 3.4, 0.6, 0.7, 0.6, 0.6, 0.6]   # VO start after scene start (scene 3: 1 s rule)
TAIL = [0.6, 0.6, 1.6, 1.6, 0.6, 1.2, 0.6, 0.6, None]  # picture after the last word of a scene
TAIL_MIN = 0.6
END_CARD = 3.2
GAP_SENT, GAP_COMMA, GAP_NUM, GAP_MID, GAP_HADHI = 0.42, 0.28, 0.5, 0.18, 1.0
SHORT_SCENES = [0, 2, 3, 4, 8]

def load(path, ch=1, filt=None):
    cmd = ["ffmpeg", "-v", "error", "-i", path]
    if filt: cmd += ["-af", filt]
    cmd += ["-f", "f32le", "-ac", str(ch), "-ar", str(SR), "-"]
    a = np.frombuffer(subprocess.run(cmd, capture_output=True, check=True).stdout, np.float32).copy()
    return a.reshape(-1, ch) if ch > 1 else a

def norm(x):
    x = re.sub(r"[ً-ْـ]", "", x)
    x = re.sub(r"[أإآ]", "ا", x).replace("ى", "ي").replace("ة", "ه").replace("ئ", "ي")
    return re.sub(r"[^\w]", "", x)
NUMRE = re.compile(r"^(و)?(\d|خمس|مي|ماي|اثن|عشر|الف|تسع|ست|اربع|ثلاث|ثمان|سبع|واحد|مييت|ميه)")
isnum = lambda t: bool(NUMRE.match(norm(t)))

ph = json.load(open("scripts/vo3_phrases.json", encoding="utf-8"))
paras = json.load(open("src/vo3_paras.json", encoding="utf-8"))
chunks = [{"s": c["s"] / TEMPO, "e": c["e"] / TEMPO, "text": c["text"]} for c in ph["phrases"]
          if not re.search("موسيقى|music", c["text"]) and c["e"] - c["s"] >= 0.25]   # drop a breath/noise blip

# ---------------------------------------------------------------- align whisper chunks to script tokens
S = [(pi, t) for pi, p in enumerate(paras) for t in p.split()]
W = [(ci, t) for ci, c in enumerate(chunks) for t in c["text"].split()]
n, m = len(S), len(W)
def score(a, b):
    na, nb = norm(a), norm(b)
    if isnum(a) and isnum(b): return 2
    r = difflib.SequenceMatcher(None, na, nb).ratio()
    return 2 if r >= 0.75 else (1 if r >= 0.5 else -1)
D = np.zeros((n + 1, m + 1)); P = np.zeros((n + 1, m + 1), int)
D[:, 0] = -np.arange(n + 1); D[0, :] = -np.arange(m + 1)
for i in range(1, n + 1):
    for j in range(1, m + 1):
        opts = (D[i - 1, j - 1] + score(S[i - 1][1], W[j - 1][1]), D[i - 1, j] - 1, D[i, j - 1] - 1)
        k = int(np.argmax(opts)); D[i, j] = opts[k]; P[i, j] = k
i, j, pairs = n, m, {}
while i > 0 and j > 0:
    k = P[i, j]
    if k == 0: pairs[i - 1] = j - 1; i -= 1; j -= 1
    elif k == 1: i -= 1
    else: j -= 1
tok_chunk = []
last = 0
for i in range(n):
    if i in pairs: last = W[pairs[i]][0]
    tok_chunk.append(last)
# token times: spread each chunk's span over its script tokens by character length
tok_time = [None] * n
for ci, c in enumerate(chunks):
    idx = [i for i in range(n) if tok_chunk[i] == ci]
    if not idx: continue
    lens = np.array([len(norm(S[i][1])) + 1 for i in idx], float)
    cum = np.concatenate([[0], np.cumsum(lens)]) / lens.sum()
    for k, i in enumerate(idx):
        tok_time[i] = (c["s"] + (c["e"] - c["s"]) * cum[k], c["s"] + (c["e"] - c["s"]) * cum[k + 1])
for i in range(n):            # tokens of a chunk that got nothing (rare) inherit neighbours
    if tok_time[i] is None: tok_time[i] = tok_time[i - 1]

# ---------------------------------------------------------------- re-time: new gap after each chunk
def chunk_last_token(ci):
    idx = [i for i in range(n) if tok_chunk[i] == ci]
    return idx[-1] if idx else None
def phrase_has_number(i_end):
    k = i_end
    while k >= 0 and (k == i_end or not re.search(r"[.،؟:,]$", S[k][1])):
        if isnum(S[k][1]): return True
        k -= 1
    return False
new_start = {}
para_of_chunk = [S[chunk_last_token(ci)][0] if chunk_last_token(ci) is not None else 0 for ci in range(len(chunks))]
first_chunk_of_para = {}
for ci in range(len(chunks)):
    first_chunk_of_para.setdefault(para_of_chunk[ci], ci)

scene_start = [0.0] * 9; vo_start = [0.0] * 9; vo_end = [0.0] * 9
t = 0.0
for ci, c in enumerate(chunks):
    pi = para_of_chunk[ci]
    if first_chunk_of_para[pi] == ci:                       # paragraph (scene) start
        if pi == 0:
            scene_start[0] = 0.0; t = LEAD[0]
        elif pi == 2:                                       # «هذه سيرة»: exactly one second after the previous line
            t = vo_end[1] + GAP_HADHI
            scene_start[2] = t - 0.5
        else:
            scene_start[pi] = vo_end[pi - 1] + TAIL[pi - 1]
            t = scene_start[pi] + LEAD[pi]
        vo_start[pi] = t
    else:
        li = chunk_last_token(ci - 1)
        tok = S[li][1] if li is not None else ""
        if re.search(r"[.؟!]$", tok): gap = GAP_SENT
        elif re.search(r"[،,:]$", tok): gap = GAP_COMMA
        else: gap = min(GAP_MID, chunks[ci]["s"] - chunks[ci - 1]["e"])
        if li is not None and re.search(r"[.،؟:,]$", tok) and phrase_has_number(li): gap = max(gap, GAP_NUM)
        t = new_start[ci - 1] + (chunks[ci - 1]["e"] - chunks[ci - 1]["s"]) + gap
    new_start[ci] = t
    vo_end[pi] = t + (c["e"] - c["s"])

# numbers inside a phrase with no pause after them in the take keep the take's own timing (see report)
scene_end = [0.0] * 9
for k in range(9):
    scene_end[k] = scene_start[k + 1] if k < 8 else vo_end[8] + END_CARD
# keep ≤ 2:00: pull scenes with slack earlier if needed
total = scene_end[8]
print("total before fit", round(total, 2))

def film_time(raw_t):
    """raw (tempo-scaled) take time -> film time"""
    for ci, c in enumerate(chunks):
        if c["s"] - 0.02 <= raw_t <= c["e"] + 0.02:
            return new_start[ci] + (raw_t - c["s"])
    # in a pause: map to the end of the previous chunk
    prev = max([ci for ci, c in enumerate(chunks) if c["e"] <= raw_t] or [0])
    return new_start[prev] + (chunks[prev]["e"] - chunks[prev]["s"])

tok_film = [(film_time(a), film_time(b)) for a, b in tok_time]

def cue(word, para, nth=0):
    hits = [i for i in range(n) if S[i][0] == para and norm(word) == norm(S[i][1])]
    i = hits[nth]
    return round(tok_film[i][0], 3), round(tok_film[i][1], 3)
C = {}
C["stamp"] = cue("ساريًا", 0)[0];          C["s1_2019"] = cue("2019", 0)[0]
C["n12"] = cue("اثنا", 1)[0];              C["y1996"] = cue("1996", 1)[0]; C["kayf"] = cue("فكيف", 1)[0]
C["hadhi"] = cue("هذه", 2)[0];             C["tagline"] = cue("لكل", 2)[0]
C["paste"] = cue("الصق", 3)[0];            C["paste_end"] = cue("معك", 3)[1]
C["oldv"] = cue("نسختك", 3)[0];            C["law14"] = cue("14", 3)[0]; C["s4_2019"] = cue("2019", 3)[0]
C["lens"] = cue("عدسة", 4)[0];             C["fine"] = cue("الغرامة", 4)[0]
C["n500"] = cue("خمسمئة", 4)[0];           C["n1000"] = cue("ألف", 4)[0]; C["equal"] = cue("التمييز", 4)[0]
C["plain"] = cue("وتحتها", 4)[0];          C["review"] = cue("موسوم", 4)[0]
C["page"] = cue("صفحة", 5)[0];             C["pick"] = cue("اختر", 5)[0]; C["ifnot"] = cue("وإذا", 5)[0]
C["uncertain"] = cue("غير", 5)[0]
C["between"] = cue("بين", 6)[0];           C["compared"] = cue("قارنّا", 6)[0]; C["n142"] = cue("مئة", 6)[0]
C["n33"] = cue("ثلاث", 6)[0];              C["n19"] = cue("وتسع", 6)[0]; C["differ"] = cue("تفرّق", 6)[0]
C["determ"] = cue("المقارنة", 7)[0];       C["source"] = cue("كل", 7)[0]; C["pagen"] = cue("ورقم", 7)[0]
C["began"] = cue("بدأنا", 8)[0];           C["road"] = cue("والطريق", 8)[0]; C["final"] = cue("سيرة.", 8)[0]
C["final_tag"] = cue("لكل", 8, 1)[0]

# ---------------------------------------------------------------- subtitles (exact script text, one line)
subs = []
for pi, p in enumerate(paras):
    toks = [i for i in range(n) if S[i][0] == pi]
    cur = []
    for i in toks:
        cur.append(i)
        end_punct = re.search(r"[.،؟:,]$", S[i][1])
        if end_punct or len(cur) >= 13:
            if not end_punct and len(cur) >= 8 and len(cur) > 1:
                pass
            subs.append(cur); cur = []
    if cur: subs.append(cur)
SUBS = []
for g in subs:
    a = tok_film[g[0]][0] - 0.12; b = tok_film[g[-1]][1] + 0.3
    SUBS.append({"s": round(a, 3), "e": round(b, 3), "text": " ".join(S[i][1] for i in g)})
for k in range(len(SUBS) - 1):          # no overlap
    SUBS[k]["e"] = round(min(SUBS[k]["e"], SUBS[k + 1]["s"] - 0.04), 3)

# ---------------------------------------------------------------- VO track
take = load("public/vo3/raw/take1.wav", 1, f"atempo={TEMPO}")
END = scene_end[8]
N = int((END + 1) * SR)
vo = np.zeros(N, np.float32)
def place(buf, sig, t0, g=1.0):
    i = int(round(t0 * SR)); k = min(len(sig), len(buf) - i)
    if k > 0: buf[i:i + k] += sig[:k] * g
for ci, c in enumerate(chunks):
    a, b = int(max(0, c["s"] - 0.03) * SR), int((c["e"] + 0.06) * SR)
    seg = take[a:b].copy()
    fl = int(0.012 * SR); seg[:fl] *= np.linspace(0, 1, fl); seg[-fl:] *= np.linspace(1, 0, fl)
    place(vo, seg, new_start[ci] - 0.03)
os.makedirs("public/vo3", exist_ok=True)
wavfile.write("public/vo3/vo_raw.wav", SR, vo)
subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", "public/vo3/vo_raw.wav", "-af",
                "highpass=f=70,acompressor=threshold=-22dB:ratio=2:attack=10:release=150:makeup=1.5,loudnorm=I=-16:TP=-2:LRA=8",
                "-ar", str(SR), "-ac", "1", "public/vo3/vo_full.wav"], check=True)
vo = load("public/vo3/vo_full.wav", 1)[:N]
if len(vo) < N: vo = np.concatenate([vo, np.zeros(N - len(vo), np.float32)])

# ---------------------------------------------------------------- sfx (synthesised: soft stamp, soft click)
def stamp():
    t = np.arange(int(0.5 * SR)) / SR
    thump = np.sin(2 * np.pi * (95 - 40 * t) * t) * np.exp(-t * 22)
    rng = np.random.default_rng(3)
    noise = rng.normal(0, 1, len(t)); b, a = ss.butter(2, [350 / (SR / 2), 2600 / (SR / 2)], "band")
    slap = ss.lfilter(b, a, noise) * np.exp(-t * 55)
    s = 0.9 * thump + 0.5 * slap
    return (s / np.abs(s).max() * 0.5).astype(np.float32)
def click():
    t = np.arange(int(0.12 * SR)) / SR
    rng = np.random.default_rng(5)
    n_ = rng.normal(0, 1, len(t)); b, a = ss.butter(2, 2500 / (SR / 2), "high")
    s = ss.lfilter(b, a, n_) * np.exp(-t * 280) * 0.6 + np.sin(2 * np.pi * 1850 * t) * np.exp(-t * 120) * 0.35
    return (s / np.abs(s).max() * 0.35).astype(np.float32)
SFX = [{"t": round(C["stamp"] + 0.05, 3), "kind": "stamp"}, {"t": round(C["oldv"] - 0.12, 3), "kind": "click"}]

def build_mix(windows, out_path, music_bloom):
    """windows: list of (film_start, film_end) pieces concatenated in order."""
    pieces_vo, pieces_fx, total = [], [], 0.0
    fx = np.zeros(N, np.float32)
    for s in SFX:
        place(fx, stamp() if s["kind"] == "stamp" else click(), s["t"], 0.55 if s["kind"] == "stamp" else 0.6)
    for a, b in windows:
        pieces_vo.append(vo[int(a * SR):int(b * SR)]); pieces_fx.append(fx[int(a * SR):int(b * SR)]); total += b - a
    v = np.concatenate(pieces_vo); f = np.concatenate(pieces_fx)
    subprocess.run(["python", "scripts/music3.py", f"{total:.2f}", "public/_music_tmp.wav", f"{music_bloom:.2f}"], check=True)
    mus = load("public/_music_tmp.wav", 2)[: len(v)]
    if len(mus) < len(v): mus = np.concatenate([mus, np.zeros((len(v) - len(mus), 2), np.float32)])
    # music 18 dB under the voice: compare RMS of voice (speech parts) and music
    sp = np.abs(v) > 0.01
    vrms = np.sqrt(np.mean(v[sp] ** 2)) if sp.any() else 0.1
    mrms = np.sqrt(np.mean(mus ** 2)) + 1e-9
    g = vrms / mrms * 10 ** (-18 / 20)
    env = np.abs(v); k = int(0.4 * SR)
    env = uniform_filter1d(env, k)
    speaking = np.clip(env / (vrms * 0.25), 0, 1)
    speaking = uniform_filter1d(speaking, int(0.6 * SR))
    gain = g * (1 + 1.0 * (1 - speaking))          # up to +6 dB where nobody speaks (logo, end card)
    mix = mus * gain[:, None] + (v + f)[:, None]
    wavfile.write("public/_mix_tmp.wav", SR, mix.astype(np.float32))
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", "public/_mix_tmp.wav", "-af",
                    "loudnorm=I=-14:TP=-1.5:LRA=9", "-ar", str(SR), out_path], check=True)
    os.remove("public/_mix_tmp.wav"); os.remove("public/_music_tmp.wav")
    return round(total, 3)

scenes = [{"id": f"s{k + 1}", "from": round(scene_start[k], 3), "to": round(scene_end[k], 3),
           "vo": [round(vo_start[k], 3), round(vo_end[k], 3)]} for k in range(9)]
full_len = build_mix([(0, END)], "public/mix3_full.wav", C["hadhi"])
short_windows = [(scenes[k]["from"], scenes[k]["to"]) for k in SHORT_SCENES]
short_windows[-1] = (short_windows[-1][0], short_windows[-1][1] - 0.55)   # 60 s cap
short_bloom = sum(b - a for a, b in short_windows[:1]) + (C["hadhi"] - scenes[2]["from"])
short_len = build_mix(short_windows, "public/mix3_short.wav", short_bloom)
os.remove("public/vo3/vo_raw.wav")

edit = {"fps": 30, "tempo": TEMPO, "scenes": scenes, "cues": C, "subs": SUBS, "sfx": SFX,
        "full": {"len": full_len, "frames": int(round(full_len * 30))},
        "short": {"len": short_len, "frames": int(round(short_len * 30)), "scenes": [scenes[k]["id"] for k in SHORT_SCENES], "windows": [[round(a, 3), round(b, 3)] for a, b in short_windows]}}
json.dump(edit, open("src/edit3.json", "w", encoding="utf-8"), ensure_ascii=False, indent=1)
print("full", full_len, "short", short_len)
for s in scenes: print(s["id"], s["from"], "->", s["to"], " vo", s["vo"], " len", round(s["to"] - s["from"], 2))
print("cues", C)
