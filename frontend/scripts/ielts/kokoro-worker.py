# /// script
# requires-python = ">=3.10,<3.13"
# dependencies = [
#   "kokoro-onnx==0.6.1",
#   "numpy>=2.2.6,<2.6",
#   "soundfile==0.14.0",
# ]
# ///
"""Local-only, SHA-256-verified Kokoro-82M ONNX + ffmpeg IELTS audio worker."""

from __future__ import annotations

import hashlib
import json
import re
import subprocess
import sys
import tempfile
from pathlib import Path

import numpy as np
import soundfile as sf
from kokoro_onnx import Kokoro

KEBAB_RE = re.compile(r"^[a-z0-9]+(?:-[a-z0-9]+)*$")
SENTENCE_SPLIT_RE = re.compile(r"(?<=[.!?])\s+")

PRE_MASTER_FILTER = (
    "adeclick=w=25:o=75:t=2.5,"
    "highpass=f=70:poles=2,"
    "lowpass=f=11200:poles=2,"
    "equalizer=f=2800:t=q:w=1.2:g=1.5,"
    "equalizer=f=7500:t=q:w=1.8:g=-2.0"
)
LOUDNORM_TARGET = "I=-16:TP=-1.5:LRA=11"
TARGET_SAMPLE_RATE = 44100
TARGET_MP3_BITRATE = "160k"

EXPECTED_SHA256 = {
    "kokoro-v1.0.onnx": "7d5df8ecf7d4b1878015a32686053fd0eebe2bc377234608764cc0ef3636a6c5",
    "voices-v1.0.bin": "bca610b8308e8d99f32e6fe4197e7ec01679264efed0cac9140fe9c29f1fbf7d",
}

ALLOWED_VOICES = {
    "bf_emma",
    "bm_george",
    "bf_isabella",
    "bm_lewis",
    "af_heart",
    "am_michael",
    "af_bella",
    "am_adam",
}


def sha256_file(path: Path) -> str:
    h = hashlib.sha256()
    with path.open("rb") as f:
        for chunk in iter(lambda: f.read(1024 * 1024), b""):
            h.update(chunk)
    return h.hexdigest()


def verify_models(model_dir: Path) -> tuple[Path, Path]:
    model_path = model_dir / "kokoro-v1.0.onnx"
    voices_path = model_dir / "voices-v1.0.bin"
    for name, path in (("kokoro-v1.0.onnx", model_path), ("voices-v1.0.bin", voices_path)):
        if not path.is_file():
            raise SystemExit(
                f"Missing model file {path}. Download official model-files-v1.0 assets into {model_dir}."
            )
        actual = sha256_file(path)
        expected = EXPECTED_SHA256[name]
        if actual != expected:
            raise SystemExit(
                f"SHA-256 mismatch for {path}: expected {expected}, got {actual}. Refusing to load."
            )
    return model_path, voices_path


def accent_to_lang(accent: str) -> str:
    return "en-us" if accent.lower() == "en-us" else "en-gb"


def normalize_text(text: str) -> str:
    """Normalize punctuation that can trigger vocoder glitches or abrupt prosody."""
    cleaned = text.replace("\u2014", ", ").replace("\u2013", ", ")
    cleaned = re.sub(r"\s+", " ", cleaned).strip()
    return cleaned


def split_sentences(text: str) -> list[str]:
    parts = [p.strip() for p in SENTENCE_SPLIT_RE.split(text) if p.strip()]
    return parts or [text]


def clean_segment(samples: np.ndarray, sample_rate: int) -> np.ndarray:
    """Remove DC offset, gently trim excess silence with breathing margin, and apply Hann fades."""
    audio = np.asarray(samples, dtype=np.float32)
    if audio.size == 0:
        return audio

    # Remove DC offset
    audio = audio - float(np.mean(audio))
    peak = float(np.max(np.abs(audio)))
    if peak < 1e-6:
        return np.zeros(0, dtype=np.float32)

    # Frame-based silence trim (-50 dB relative to peak, minimum floor 0.0015)
    frame_len = max(1, int(sample_rate * 0.01))  # 10ms
    hop_len = max(1, frame_len // 2)  # 5ms
    threshold = max(peak * (10.0 ** (-50.0 / 20.0)), 0.0015)

    n_frames = max(1, (len(audio) - frame_len) // hop_len + 1)
    active_frames: list[int] = []
    for i in range(n_frames):
        start_i = i * hop_len
        frame = audio[start_i : start_i + frame_len]
        if float(np.sqrt(np.mean(frame * frame))) >= threshold:
            active_frames.append(i)

    if active_frames:
        margin = int(sample_rate * 0.025)  # 25ms safety margin for plosives/breaths
        start_sample = max(0, active_frames[0] * hop_len - margin)
        end_sample = min(len(audio), active_frames[-1] * hop_len + frame_len + margin)
        audio = audio[start_sample:end_sample].copy()
    else:
        audio = audio.copy()

    # Smooth 15ms raised-cosine fade-in and fade-out to eliminate boundary clicks/bips
    fade_samples = min(int(sample_rate * 0.015), len(audio) // 2)
    if fade_samples > 1:
        t = np.linspace(0.0, np.pi, fade_samples, dtype=np.float32)
        fade_in = 0.5 * (1.0 - np.cos(t))
        fade_out = 0.5 * (1.0 + np.cos(t))
        audio[:fade_samples] *= fade_in
        audio[-fade_samples:] *= fade_out

    return audio


def measure_loudness(wav_path: str) -> dict[str, str]:
    """Run pass 1 of EBU R128 two-pass loudnorm and parse measured stats."""
    proc = subprocess.run(
        [
            "ffmpeg",
            "-y",
            "-hide_banner",
            "-loglevel",
            "info",
            "-i",
            wav_path,
            "-ac",
            "1",
            "-af",
            f"{PRE_MASTER_FILTER},loudnorm={LOUDNORM_TARGET}:print_format=json",
            "-f",
            "null",
            "-",
        ],
        check=True,
        capture_output=True,
        text=True,
        shell=False,
    )
    stderr = proc.stderr
    json_start = stderr.rfind("{")
    json_end = stderr.rfind("}")
    if json_start < 0 or json_end <= json_start:
        raise RuntimeError(f"Failed to parse loudnorm pass-1 JSON output:\n{stderr[-500:]}")
    return json.loads(stderr[json_start : json_end + 1])


def master_to_mp3(wav_path: str, out_mp3: Path) -> None:
    """Apply speech mastering + two-pass linear EBU R128 loudnorm -> 160kbps 44.1kHz mono MP3."""
    stats = measure_loudness(wav_path)
    loudnorm_pass2 = (
        f"loudnorm={LOUDNORM_TARGET}:"
        f"measured_I={stats['input_i']}:"
        f"measured_LRA={stats['input_lra']}:"
        f"measured_TP={stats['input_tp']}:"
        f"measured_thresh={stats['input_thresh']}:"
        f"offset={stats['target_offset']}:"
        "linear=true"
    )
    filter_chain = f"{PRE_MASTER_FILTER},{loudnorm_pass2},aresample={TARGET_SAMPLE_RATE}"
    subprocess.run(
        [
            "ffmpeg",
            "-y",
            "-loglevel",
            "error",
            "-i",
            wav_path,
            "-ac",
            "1",
            "-ar",
            str(TARGET_SAMPLE_RATE),
            "-af",
            filter_chain,
            "-c:a",
            "libmp3lame",
            "-b:a",
            TARGET_MP3_BITRATE,
            "-compression_level",
            "0",
            str(out_mp3),
        ],
        check=True,
        shell=False,
    )


def main() -> None:
    if len(sys.argv) != 3:
        raise SystemExit("Usage: uv run kokoro-worker.py <manifest.json> <model-dir>")

    manifest_path = Path(sys.argv[1]).resolve()
    model_dir = Path(sys.argv[2]).resolve()
    if not manifest_path.is_file():
        raise SystemExit(f"Manifest file not found: {manifest_path}")
    if not model_dir.is_dir():
        raise SystemExit(f"Model directory not found: {model_dir}")

    out_dir = manifest_path.parent.resolve()
    manifest = json.loads(manifest_path.read_text(encoding="utf-8"))
    parts = manifest.get("parts") if isinstance(manifest, dict) else None
    if not isinstance(parts, list) or not parts:
        raise SystemExit("Manifest must contain a non-empty 'parts' list.")

    model_path, voices_path = verify_models(model_dir)
    kokoro = Kokoro(str(model_path), str(voices_path))

    seen_part_ids: set[str] = set()
    for part in parts:
        part_id = str(part.get("partId", ""))
        if not KEBAB_RE.fullmatch(part_id):
            raise SystemExit(f"Invalid partId in manifest: {part_id!r}")
        if part_id in seen_part_ids:
            raise SystemExit(f"Duplicate partId in manifest: {part_id!r}")
        seen_part_ids.add(part_id)

        candidate_mp3 = out_dir / f"{part_id}.mp3"
        if candidate_mp3.is_symlink():
            raise SystemExit(f"Refusing to overwrite symlink: {candidate_mp3}")
        out_mp3 = candidate_mp3.resolve()
        if not out_mp3.is_relative_to(out_dir) or out_mp3.suffix != ".mp3":
            raise SystemExit(f"Refusing unsafe output path: {out_mp3}")
        declared_mp3 = part.get("outputMp3")
        if declared_mp3 is not None and Path(declared_mp3).resolve() != out_mp3:
            raise SystemExit(
                f"Manifest outputMp3 {declared_mp3!r} does not match expected path {out_mp3}."
            )

        chunks: list[np.ndarray] = []
        sample_rate = 24000
        prev_speaker: str | None = None

        for turn in part["turns"]:
            voice = str(turn.get("voice", ""))
            if voice not in ALLOWED_VOICES:
                raise SystemExit(f"Disallowed voice {voice!r} in part {part_id!r}.")
            lang = accent_to_lang(str(turn.get("accent", "en-GB")))
            speaker = str(turn.get("speaker", ""))
            text = normalize_text(str(turn["text"]))
            if not text:
                continue

            if chunks:
                pause_s = 0.55 if (prev_speaker and prev_speaker != speaker) else 0.45
                chunks.append(np.zeros(int(sample_rate * pause_s), dtype=np.float32))

            sentences = split_sentences(text)
            for s_idx, sentence in enumerate(sentences):
                samples, sr = kokoro.create(
                    sentence,
                    voice=voice,
                    speed=0.96,
                    lang=lang,
                    trim=False,
                )
                sample_rate = sr
                cleaned = clean_segment(samples, sample_rate)
                if cleaned.size == 0:
                    continue
                if s_idx > 0:
                    chunks.append(np.zeros(int(sample_rate * 0.26), dtype=np.float32))
                chunks.append(cleaned)

            prev_speaker = speaker

        if not chunks:
            raise SystemExit(f"No audio chunks synthesized for part {part_id}")

        lead_in = np.zeros(int(sample_rate * 0.25), dtype=np.float32)
        tail_out = np.zeros(int(sample_rate * 0.50), dtype=np.float32)
        combined = np.concatenate([lead_in, *chunks, tail_out])
        with tempfile.NamedTemporaryFile(suffix=".wav", delete=True) as tmp_wav:
            sf.write(tmp_wav.name, combined, sample_rate, subtype="FLOAT")
            master_to_mp3(tmp_wav.name, out_mp3)
        duration_s = round(len(combined) / sample_rate, 1)
        size_kb = round(out_mp3.stat().st_size / 1024, 1)
        print(f"Rendered {part_id} -> {out_mp3} ({duration_s}s, {size_kb} KB)")


if __name__ == "__main__":
    main()
