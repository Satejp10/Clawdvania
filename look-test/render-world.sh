#!/bin/sh
# Records the joins of the world (walk/world.js) as one video: each clip in render-world.js is a room drawn by
# render-walk25d.py, then ffmpeg puts them together with a short fade to black, as the page does between rooms.
#   OUT=<dir> sh look-test/render-world.sh            -> <dir>/world.mp4 (and one mp4 per clip)
set -e
HERE=$(cd "$(dirname "$0")" && pwd)
OUT=${OUT:-$HERE/../.claude/context/review/world}
mkdir -p "$OUT"
CLIPS=${CLIPS:-"rest oak gate hollow"}
for c in $CLIPS; do CLIP=$c FEED=render-world.js OUT="$OUT" xvfb-run -a python3 "$HERE/render-walk25d.py" video auto "$c"; done
python3 - "$OUT" $CLIPS <<'PY'
import subprocess, sys, json
out, clips = sys.argv[1], sys.argv[2:]
dur = [float(json.loads(subprocess.check_output(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'json', f'{out}/{c}.mp4']))['format']['duration']) for c in clips]
F = 0.4; args = []; filt = []; prev = '[0:v]'; t = 0
for i, c in enumerate(clips): args += ['-i', f'{out}/{c}.mp4']
for i in range(1, len(clips)):
    t += dur[i - 1] - F; lab = f'[v{i}]'
    filt.append(f'{prev}[{i}:v]xfade=transition=fadeblack:duration={F}:offset={t:.3f}{lab}'); prev = lab
subprocess.check_call(['ffmpeg', '-loglevel', 'error', '-y'] + args + ['-filter_complex', ';'.join(filt), '-map', prev, '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '21', '-movflags', '+faststart', f'{out}/world.mp4'])
print('world.mp4:', round(sum(dur) - F * (len(clips) - 1), 1), 's')
PY
