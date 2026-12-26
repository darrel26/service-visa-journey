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

        for turn in part["turns"]:
            voice = str(turn.get("voice", ""))
            if voice not in ALLOWED_VOICES:
                raise SystemExit(f"Disallowed voice {voice!r} in part {part_id!r}.")
            lang = accent_to_lang(str(turn.get("accent", "en-GB")))
            text = str(turn["text"]).strip()
            if not text:
                continue
            samples, sr = kokoro.create(text, voice=voice, speed=0.96, lang=lang)
            sample_rate = sr
            chunks.append(np.asarray(samples, dtype=np.float32))
            # 450ms natural pause between turns
            chunks.append(np.zeros(int(sample_rate * 0.45), dtype=np.float32))

        if not chunks:
            raise SystemExit(f"No audio chunks synthesized for part {part_id}")

        combined = np.concatenate(chunks)
        with tempfile.NamedTemporaryFile(suffix=".wav", delete=True) as tmp_wav:
            sf.write(tmp_wav.name, combined, sample_rate)
            subprocess.run(
                [
                    "ffmpeg",
                    "-y",
                    "-loglevel",
                    "error",
                    "-i",
                    tmp_wav.name,
                    "-ac",
                    "1",
                    "-af",
                    "loudnorm=I=-16:TP=-1.5:LRA=11",
                    "-b:a",
                    "64k",
                    str(out_mp3),
                ],
                check=True,
                shell=False,
            )
        duration_s = round(len(combined) / sample_rate, 1)
        size_kb = round(out_mp3.stat().st_size / 1024, 1)
        print(f"Rendered {part_id} -> {out_mp3} ({duration_s}s, {size_kb} KB)")


if __name__ == "__main__":
    main()
