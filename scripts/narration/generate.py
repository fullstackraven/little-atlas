"""Offline build tool. Run from repository root with a directory of pinned weights."""
import hashlib
import json
import subprocess
import sys
import time
import re
from pathlib import Path

import numpy as np
import onnxruntime as rt
from kokoro_onnx import Kokoro

if len(sys.argv) != 2:
    sys.exit('Usage: npm run narration:generate -- /path/to/model-directory')
weights = Path(sys.argv[1])
model = weights / 'kokoro-v1.0.int8.onnx'
voices = weights / 'voices-v1.0.bin'
for path, expected in [
    (model, '6e742170d309016e5891a994e1ce1559c702a2ccd0075e67ef7157974f6406cb'),
    (voices, 'bca610b8308e8d99f32e6fe4197e7ec01679264efed0cac9140fe9c29f1fbf7d')
]:
    if hashlib.sha256(path.read_bytes()).hexdigest() != expected:
        raise ValueError(f'Unexpected model file {path}')

catalog = json.loads(subprocess.check_output([
    'node', 'scripts/narration/check.mjs', '--pending'
]))
config = catalog['config']
folder = Path('public/narration')
folder.mkdir(exist_ok=True)
options = rt.SessionOptions()
options.intra_op_num_threads = 2
session = rt.InferenceSession(str(model), sess_options=options, providers=['CPUExecutionProvider'])
engine = Kokoro.from_session(session, str(voices))
start = time.monotonic()
for index, (key, text) in enumerate(catalog['clips'].items()):
    path = folder / (key + '.mp3')
    hints = catalog['hints'].get(key)
    prompt = text
    if hints:
        pattern = '(' + '|'.join(map(re.escape, hints)) + ')'
        segments = re.split(pattern, text)
        prompt = ' '.join(
            hints[part] if part in hints else engine.tokenizer.phonemize(part, config['language'])
            for part in segments if part.strip()
        )
        if engine.tokenizer.known(prompt) != prompt:
            raise ValueError(f'Unsupported pronunciation for {text}')
    # Paragraph breaks give the welcome a little breathing room between ideas.
    parts = []
    for paragraph in prompt.split('\n'):
        samples, rate = engine.create(paragraph, config['voice'], speed=config['speed'],
                                      lang=config['language'], is_phonemes=bool(hints))
        if parts:
            parts.append(np.zeros(round(1.15 * rate), dtype=samples.dtype))
        parts.append(samples)
    samples = np.concatenate(parts)
    peak = np.abs(samples).max()
    if not np.isfinite(peak) or peak < .02 or len(samples) < rate*.18:
        raise ValueError(f'Check {text}')
    audio = np.pad(samples * (.88 / peak), (720, 1680))
    temp = path.with_suffix('.tmp')
    subprocess.run(['ffmpeg','-loglevel','error','-y','-f','f32le','-ar',str(rate),'-ac','1','-i','pipe:0',
                    '-codec:a','libmp3lame','-b:a','56k','-f','mp3',str(temp)],
                   input=audio.astype('<f4').tobytes(), check=True)
    temp.replace(path)
    print(index+1, round(time.monotonic()-start,1), round(len(audio)/rate,2), text[:37], flush=True)

subprocess.run(['node', 'scripts/narration/check.mjs', '--write'], check=True)
