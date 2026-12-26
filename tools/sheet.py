# sheet.py <folder> <out> names... : pictures side by side, two across
import subprocess, sys
d, o, *names = sys.argv[1:]; a = []; f = ''; lay = []
for i, n in enumerate(names):
    a += ['-i', f'{d}/{n}.jpg']; f += f'[{i}]scale=1000:-1[s{i}];'; lay.append(('w0' if i % 2 else '0') + '_' + ('+'.join(['h0'] * (i // 2)) or '0'))
f += ''.join(f'[s{i}]' for i in range(len(names))) + f'xstack=inputs={len(names)}:layout={"|".join(lay)}:fill=black'
subprocess.run(['ffmpeg', '-v', 'error', '-y', *a, '-filter_complex', f, o], check=True)
