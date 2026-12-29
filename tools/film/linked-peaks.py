#!/usr/bin/env python3
"""Check the two local Lab Link cuts with Python 3 and FFmpeg on PATH.

Both cuts start at 0 s for picture and sound. At 25 fps, zero-based frame i
and its audio window cover [i/25, (i+1)/25) s. Ignore any trailing AAC padding.
Report the first maximum in a tie. No model phase or event label is assumed.
"""

from array import array
from math import log10, sqrt
from pathlib import Path
from subprocess import PIPE, Popen, check_output
import json
import sys

MEDIA = Path(__file__).resolve().parents[2] / 'src' / 'takes131'
FPS, RATE, SIZE = 25, 24000, 768 * 432
WINDOW = RATE // FPS
BRIGHT = bytes(range(237, 256))


def measure(stem, count):
    cmd = ['ffmpeg', '-nostdin', '-v', 'error', '-i', str(MEDIA / (stem + '.mp4'))]
    audio = array('f', check_output(cmd + ['-vn', '-f', 'f32le', '-ac', '1', '-ar', str(RATE), '-']))
    if sys.byteorder != 'little':
        audio.byteswap()
    if len(audio) < WINDOW * count:
        raise ValueError('Audio is shorter than the expected picture duration')

    rows = []
    with Popen(cmd + ['-an', '-pix_fmt', 'gray', '-f', 'rawvideo', '-'], stdout=PIPE) as video:
        for i in range(count):
            frame = video.stdout.read(SIZE)
            if len(frame) != SIZE:
                raise ValueError(f'{stem} missing or incomplete frame {i}')
            bright = SIZE - len(frame.translate(None, BRIGHT))
            samples = audio[i * WINDOW:(i + 1) * WINDOW]
            peak = max(map(abs, samples))
            rms = sqrt(sum(x * x for x in samples) / WINDOW)
            rows.append((bright, peak, rms))
        if video.stdout.read(1) or video.wait():
            raise ValueError(f'{stem} unexpected frame count or decode error')

    print(f'\n{stem} ({count} frames)')
    for k, name in enumerate(('Bright area', 'Sample peak', 'Window RMS')):
        i = max(range(count), key=lambda j: rows[j][k])
        value = rows[i][k]
        level = f'{value} px' if k == 0 else f'{20 * log10(value):.2f} dBFS'
        print(f'  {name:12} i={i:3}  [{i / FPS:.2f}, {(i + 1) / FPS:.2f}) s  {level}')
    return {'pixels': [r[0] for r in rows],
            'peakTenths': [round(200 * log10(max(1e-6, r[1]))) for r in rows]}


if __name__ == '__main__':
    print('Zero-based indices, 25 fps, full 768x432 frame, FFmpeg gray (8-bit) > 236.')
    print('Mono 24 kHz, 960 samples per 40 ms window. dBFS referenced to amplitude 1.')
    data = {'19': measure('k-side', 220), '12': measure('mg-front', 145)}
    if '--write' in sys.argv:
        target = MEDIA.parent / 'micro' / 'recorded.json'
        target.write_text(json.dumps(data, separators=(',', ':')) + '\n')
    print('\nThese maxima locate image highlights and recorded sounds in the edited cuts.')
    print('They cannot establish contact time, heat release, sound source or mechanism.')
