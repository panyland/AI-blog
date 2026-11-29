"""Narration for one Short: storyboard.yaml -> per-beat audio, timings and captions.

    python scripts/voice.py src/content/posts/<slug>/shorts/<nn-idea>

Writes into <short>/out/:
    tts/<beat>.mp3    generated speech, cached by narration text + voice settings
    timings.json      start and slot length of every beat (read by shortstyle.BeatScene)
    captions.ass      burned-in captions, a few words at a time
    narration.wav     the full soundtrack, beats padded to their slots

A file at <short>/audio/<beat>.wav (or .mp3/.m4a) is your own recording: it replaces the TTS
for that beat, and everything re-times to its length.

Voice providers (storyboard `voice.provider`):
    openai   OpenAI TTS, needs OPENAI_API_KEY (OPENAI_TTS_BASE_URL overrides OPENAI_BASE_URL)
    groq     Orpheus TTS on GroqCloud, needs GROQ_API_KEY; set model/voice in the storyboard, e.g.
             voice: {provider: groq, model: canopylabs/orpheus-v1-english, voice: troy}
    silent   silence sized to the word count, for checking timing without spending anything
The VOICE_PROVIDER environment variable overrides the storyboard (npm run shorts -- ... --silent).
"""

import hashlib
import json
import math
import os
import re
import subprocess
import sys
from pathlib import Path

import yaml

WORDS_PER_SEC = 2.4  # for the silent provider and sanity checks
BEAT_PAD = 0.35  # breathing room after each beat
OUTRO = 1.0  # seconds holding the payoff frame at the end
CAPTION_WORDS = 5
GROQ_MAX_CHARS = 200  # Orpheus on Groq rejects longer inputs
MAX_PAUSE = 0.15  # seconds of silence kept per pause in TTS speech (heard as ~0.25 s); None keeps the raw pauses
OVERRIDE_EXTS = (".wav", ".mp3", ".m4a", ".flac")
DEFAULT_VOICE = {"provider": "silent", "model": "gpt-4o-mini-tts", "voice": "onyx",
                 "instructions": "Calm, clear teacher explaining math to a curious friend. Natural pace."}


def run(*cmd):
    subprocess.run(cmd, check=True, stdout=subprocess.DEVNULL, stderr=subprocess.PIPE)


def duration(path):
    out = subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration",
                          "-of", "csv=p=0", str(path)], check=True, capture_output=True, text=True)
    return float(out.stdout.strip())


def tts(text, voice, dest):
    provider = voice["provider"]
    if provider == "silent":
        secs = max(1.0, len(text.split()) / WORDS_PER_SEC)
        run("ffmpeg", "-y", "-f", "lavfi", "-i", "anullsrc=r=48000:cl=mono", "-t", f"{secs:.2f}", str(dest))
    elif provider == "openai":
        from openai import OpenAI

        args = {"model": voice["model"], "voice": voice["voice"], "input": text, "response_format": "mp3"}
        if voice.get("instructions") and "tts-1" not in voice["model"]:
            args["instructions"] = voice["instructions"]
        client = OpenAI(base_url=os.environ.get("OPENAI_TTS_BASE_URL") or None)
        with client.audio.speech.with_streaming_response.create(**args) as resp:
            resp.stream_to_file(dest)
    elif provider == "groq":
        from openai import OpenAI

        if len(text) > GROQ_MAX_CHARS:
            sys.exit(f"Groq TTS takes at most {GROQ_MAX_CHARS} characters per beat; shorten: {text!r}")
        client = OpenAI(api_key=os.environ.get("GROQ_API_KEY"), base_url="https://api.groq.com/openai/v1")
        wav = Path(dest).with_suffix(".wav")
        with client.audio.speech.with_streaming_response.create(
                model=voice["model"], voice=voice["voice"], input=text, response_format="wav") as resp:
            resp.stream_to_file(wav)
        run("ffmpeg", "-y", "-i", str(wav), str(dest))
        wav.unlink()
    else:
        sys.exit(f"Unknown voice provider: {provider}")


def tighten(src, dest):
    """Cap every pause in TTS speech at about MAX_PAUSE and trim leading silence (not used on recordings)."""
    af = ("silenceremove=start_periods=1:start_threshold=-40dB:stop_periods=-1:stop_threshold=-40dB"
          f":stop_duration=0.1:stop_silence={MAX_PAUSE}:window=0.02")
    run("ffmpeg", "-y", "-i", str(src), "-af", af, str(dest))


def ass_time(t):
    cs = round(t * 100)
    return f"{cs // 360000}:{cs // 6000 % 60:02d}:{cs // 100 % 60:02d}.{cs % 100:02d}"


def captions(beats):
    # Chunks of a few words, timed in proportion to their length within each beat's speech.
    header = """[Script Info]
ScriptType: v4.00+
PlayResX: 1080
PlayResY: 1920
WrapStyle: 0

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Default,DejaVu Sans,64,&H00E4EBE7,&H00E4EBE7,&H00232A1D,&H80232A1D,1,0,0,0,100,100,0,0,1,6,0,2,90,90,560,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
"""
    lines = []
    for b in beats:
        words = b["caption"].split()
        if not words:
            continue
        chunks = [words[i:i + CAPTION_WORDS] for i in range(0, len(words), CAPTION_WORDS)]
        weight = sum(len(" ".join(c)) for c in chunks)
        t = b["start"]
        for c in chunks:
            text = " ".join(c)
            dt = b["speech"] * len(text) / weight
            lines.append(f"Dialogue: 0,{ass_time(t)},{ass_time(t + dt)},Default,,0,0,0,,{text}")
            t += dt
    return header + "\n".join(lines) + "\n"


def main(short_dir):
    short = Path(short_dir)
    board = yaml.safe_load((short / "storyboard.yaml").read_text())
    voice = {**DEFAULT_VOICE, **(board.get("voice") or {})}
    if os.environ.get("VOICE_PROVIDER"):
        voice["provider"] = os.environ["VOICE_PROVIDER"]
    out = short / "out"
    (out / "tts").mkdir(parents=True, exist_ok=True)

    beats, t = [], 0.0
    for b in board["beats"]:
        bid, text = b["id"], " ".join(b["narration"].split())
        own = next((short / "audio" / f"{bid}{e}" for e in OVERRIDE_EXTS if (short / "audio" / f"{bid}{e}").exists()), None)
        if own:
            src, source = own, "recording"
        else:
            key = hashlib.sha1(json.dumps([text, voice], sort_keys=True).encode()).hexdigest()[:12]
            src, source = out / "tts" / f"{bid}.{key}.mp3", voice["provider"]
            if not src.exists():
                for old in (out / "tts").glob(f"{bid}.*.mp3"):
                    old.unlink()
                print(f"  tts  {bid}")
                tts(text, voice, src)
            if MAX_PAUSE is not None and voice["provider"] != "silent":
                tight = src.with_name(f"{src.stem}.pause{MAX_PAUSE}.mp3")  # raw clip stays cached for re-tuning
                if not tight.exists():
                    tighten(src, tight)
                src = tight
        speech = duration(src)
        slot = math.ceil((speech + BEAT_PAD) * 30) / 30  # whole frames at 30 fps
        caption = re.sub(r"\s+", " ", b.get("caption", text)).strip()
        beats.append({"id": bid, "start": round(t, 3), "slot": slot, "speech": round(speech, 3),
                      "source": source, "audio": str(src.relative_to(short)), "caption": caption})
        t += slot

    total = t + OUTRO
    (out / "timings.json").write_text(json.dumps({"beats": beats, "outro": OUTRO, "total": round(total, 3)}, indent=2))
    (out / "captions.ass").write_text(captions(beats))

    # Soundtrack: each beat padded to its slot, then the silent hold at the end.
    parts = []
    for i, b in enumerate(beats):
        seg = out / f".seg{i}.wav"
        run("ffmpeg", "-y", "-i", str(short / b["audio"]), "-af", f"apad=whole_dur={b['slot']}",
            "-t", str(b["slot"]), "-ar", "48000", "-ac", "1", str(seg))
        parts.append(seg)
    outro = out / ".outro.wav"
    run("ffmpeg", "-y", "-f", "lavfi", "-i", "anullsrc=r=48000:cl=mono", "-t", str(OUTRO), str(outro))
    parts.append(outro)
    listing = out / ".concat.txt"
    listing.write_text("".join(f"file '{p.name}'\n" for p in parts))
    run("ffmpeg", "-y", "-f", "concat", "-safe", "0", "-i", str(listing), "-c", "copy", str(out / "narration.wav"))
    for p in [*parts, listing]:
        p.unlink()

    print(f"  {len(beats)} beats, {total:.1f}s total" + ("  (over 60s!)" if total > 60 else ""))


if __name__ == "__main__":
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    main(sys.argv[1])
