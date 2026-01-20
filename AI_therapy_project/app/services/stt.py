from faster_whisper import WhisperModel
import tempfile

model = None

def load_model():
    global model
    if model is None:
        model = WhisperModel(
            "base",
            device="cpu",
            compute_type="int8"
        )

def transcribe_audio(audio_bytes: bytes) -> str:
    if model is None:
        raise RuntimeError("Whisper model not loaded")

    # Save PCM WAV directly (already mono, 16kHz)
    print("Received bytes:", len(audio_bytes))
    with tempfile.NamedTemporaryFile(suffix=".wav", delete=False) as f:
        f.write(audio_bytes)
        wav_path = f.name

    segments, _ = model.transcribe(
        wav_path,
        vad_filter=False,   # 🔥 IMPORTANT: disable VAD
        language="en",
        beam_size=1
    )

    return " ".join(s.text for s in segments).strip()
