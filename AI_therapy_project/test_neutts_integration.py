import sys
import os

# Add project root to sys.path
sys.path.append(os.getcwd())

from app.services.tts import generate_speech

def test_tts():
    text = "Hello, I am now using NeuTTS Air for speech generation. How can I help you today?"
    print("Generating speech...")
    try:
        audio = generate_speech(text)
        output_file = "test_neutts_output.wav"
        with open(output_file, "wb") as f:
            f.write(audio)
        print(f"Success! Audio saved to {output_file} ({len(audio)} bytes)")
    except Exception as e:
        print(f"Error during TTS generation: {e}")
        import traceback
        traceback.print_exc()

if __name__ == "__main__":
    test_tts()
