# -*- coding: utf-8 -*-
from lib import *

from config import TRABALHO as ROOT
FIXES = {}  # palavras que a transcrição erra: {"errada": "certa"}


def render_final(workdir, base, overlays, audio_wav, ass_name, out, grade='', extras=()):
    cmd = ["ffmpeg", "-v", "error", "-y", "-i", base]
    fc = ["[0:v]format=yuv420p[v0]"]
    last = "v0"
    for k, o in enumerate(overlays, 1):
        t0, d = o["t0"], o["dur"]
        if o["kind"] == "logo":
            cmd += ["-loop", "1", "-framerate", str(FPS), "-t", f"{d + 0.2:.2f}", "-i", o["file"]]
            fc.append(f"[{k}:v]format=rgba,fade=t=in:st=0:d=0.35:alpha=1,fade=t=out:st={d - 0.35:.2f}:d=0.35:alpha=1,"
                      f"setpts=PTS-STARTPTS+{t0:.3f}/TB[o{k}]")
            pos = f"x=(W-w)/2:y={o['y']}-h/2"
        elif o["kind"] == "broll":
            cmd += ["-i", o["file"]]
            fc.append(f"[{k}:v]format=yuva420p,fade=t=in:st=0:d=0.10:alpha=1,fade=t=out:st={d - 0.10:.2f}:d=0.10:alpha=1,"
                      f"setpts=PTS-STARTPTS+{t0:.3f}/TB[o{k}]")
            pos = "x=0:y=0"
        else:  # card
            cmd += ["-i", o["file"]]
            fc.append(f"[{k}:v]format=rgba,setpts=PTS-STARTPTS+{t0:.3f}/TB[o{k}]")
            pos = f"x=(W-w)/2:y={o['y']}-h/2"
        fc.append(f"[{last}][o{k}]overlay={pos}:eof_action=pass:enable='between(t,{t0:.3f},{t0 + d + 0.05:.3f})'[v{k}]")
        last = f"v{k}"
    if grade:
        fc.append(f"[{last}]{grade}[vg]")
        last = "vg"
    nin = len(overlays) + 1
    for j, e in enumerate(extras):
        k = nin + j
        t0, d, op = e["t0"], e["dur"], e.get("op", 1.0)
        cmd += ["-ss", str(e.get("ss", 0)), "-t", f"{d + 0.1:.2f}", "-i", e["file"]]
        f_in = e.get("fade", 0)
        fd = f",fade=t=in:st=0:d={f_in}" if f_in else ""
        fd += f",fade=t=out:st={d - f_in:.2f}:d={f_in}" if f_in else ""
        fc.append(f"[{k}:v]scale=-2:1920,crop=1080:1920,{e.get('pre', '')}{',' if e.get('pre') else ''}format=gbrp{fd},setpts=PTS-STARTPTS+{t0:.3f}/TB[x{j}]")
        fc.append(f"[{last}]format=gbrp[bb{j}]")
        fc.append(f"[bb{j}][x{j}]blend=all_mode=screen:all_opacity={op}:eof_action=pass:"
                  f"enable='between(t,{t0:.3f},{t0 + d:.3f})',format=yuv420p[w{j}]")
        last = f"w{j}"
    fc.append(f"[{last}]ass=filename={ass_name}:fontsdir=fonts[vout]")
    ai = nin + len(extras)
    cmd += ["-i", audio_wav, "-filter_complex", ";".join(fc), "-map", "[vout]", "-map", f"{ai}:a",
            "-c:v", "libx264", "-crf", "17", "-preset", "medium", "-pix_fmt", "yuv420p", "-r", str(FPS),
            "-c:a", "aac", "-b:a", "192k", "-shortest", "-movflags", "+faststart", out]
    open(f"{workdir}/ffmpeg_cmd.txt", "w", encoding="utf-8").write(" ".join(map(str, cmd)))
    run(cmd, cwd=workdir)


def build_audio(workdir, base, total, music_tracks, sfx, lufs=-14):
    """music_tracks: lista de dict(arr=ndarray, points=[(t,dB)] relativo a voz); sfx: [(t, clip, gain_db rel)]"""
    voice = load_audio(base)
    n = int(total * SR)
    voice = np.pad(voice, (0, max(0, n - len(voice))))[:n]
    e = smooth_env(voice, 0.1)
    ref = float(np.sqrt(np.mean(voice[e > 0.02] ** 2))) if np.any(e > 0.02) else 0.1
    duck = duck_curve(voice)
    mix = voice.copy()
    for tr in music_tracks:
        a = tr["arr"]
        if len(a) < n:
            a = np.tile(a, int(np.ceil(n / len(a))))
        a = a[:n].astype(np.float32)
        a = a / (np.sqrt(np.mean(a ** 2)) + 1e-9) * ref
        g = env_from_points(tr["points"], n)
        d = duck if tr.get("duck", True) else 1.0
        mix += a * g * d
    for t, clip, gdb in sfx:
        place(mix, clip.astype(np.float32) / (np.max(np.abs(clip)) + 1e-9) * ref * 1.6, t, gdb)
    write_wav(f"{workdir}/mix_raw.wav", mix)
    run(["ffmpeg", "-v", "error", "-y", "-i", f"{workdir}/mix_raw.wav", "-af",
         f"loudnorm=I={lufs}:TP=-1.5:LRA=11,aresample={SR}", f"{workdir}/mix.wav"])
    return f"{workdir}/mix.wav"


def make_cards(workdir, cards, tm, mind=1.3):
    """cards: lista de dict(t0,t1 (src), kw=dict, y=1060). Devolve overlays prontos."""
    ovs, os_ = [], os.makedirs(f"{workdir}/cards", exist_ok=True)
    for i, c in enumerate(cards):
        t0, t1 = tm(c["t0"]), tm(c["t1"])
        d = t1 - t0
        if d < mind:
            print("  card pulado (curto):", c["kw"], round(d, 2))
            continue
        img = card_image(**c["kw"])
        mov = f"{workdir}/cards/card_{i:02d}.mov"
        cw, ch, total = animate_card(img, mov, hold=max(0.4, d - 0.32 - 0.22))
        ovs.append(dict(kind="card", file=mov, t0=t0, dur=total, y=c.get("y", 1060), tag=c["kw"].get("big") or c["kw"].get("title")))
    return ovs


def make_brolls(workdir, brolls, tm):
    ovs = []
    os.makedirs(f"{workdir}/broll", exist_ok=True)
    for i, b in enumerate(brolls):
        t0, t1 = tm(b["t0"]), tm(b["t1"])
        d = t1 - t0
        if d < 1.2:
            print("  broll pulado (curto)", b)
            continue
        out = f"{workdir}/broll/b_{i:02d}.mp4"
        prep_broll(b["file"], b["ss"], d + 0.1, out)
        ovs.append(dict(kind="broll", file=out, t0=t0, dur=d, tag=os.path.basename(b["file"])))
    return ovs


BAUD = BAU + ""
TR = BAUD + "Transições/"
OVL = BAUD + "Overlays/"
PART = OVL + "Golden Particles Overlay 4K-1.mp4"
FOG = OVL + "4K Fog Overlay Free Download   Smoke Overlay Effect Free Download   Royalty Free   No Copyright.mp4"
GRADE_WARM = "eq=contrast=1.06:saturation=1.1,colorbalance=rs=0.04:gs=0.01:bs=-0.04"


def burn(tm_t, name, d, op=0.95, lead=0.4):
    return dict(file=TR + name, t0=max(0, tm_t - lead), dur=d, op=op)
