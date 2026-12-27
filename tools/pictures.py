# python3 tools/pictures.py : copies the pictures the packed shapes use from raw/ to public/, shrunk to what a headset has room for
import gzip, json, os, re, shutil, struct, subprocess
from concurrent.futures import ThreadPoolExecutor
os.chdir(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))); b = gzip.open('public/shapes/shapes.gz').read(); n = struct.unpack('<I', b[:4])[0]; h = json.loads(b[4:4 + n])
b2 = gzip.open('public/shapes/deep.gz').read(); n2 = struct.unpack('<I', b2[:4])[0]; h2 = json.loads(b2[4:4 + n2]); h['list'] += h2['list']; h['models'].update(h2['models'])  # and the room underneath
used = {g['mat'] for g in h['list']}; mats = open('src/mats.js').read(); jobs = []; shutil.rmtree('public/assets', ignore_errors=True)  # only ever made by this script
def pic(a, w):
    a = 'raw/' + a; o = 'public/' + a[4:]; os.makedirs(os.path.dirname(o), exist_ok=True); jobs.append(['ffmpeg', '-v', 'error', '-y', '-i', a, '-vf', f"scale='min({w},iw)':-1:flags=lanczos"] + (['-q:v', '4', '-pix_fmt', 'yuvj420p'] if a.endswith('.jpg') else []) + [o])
for f in {m[k] for m in h['models'].values() for k in ('map', 'bumps', 'arm') if m.get(k)}: pic(f, 1024 if 'pachira' in f and 'leaves_diff' in f else 512)
tex = {t for m, body in re.findall(r"\b(\w+): \{ ([^}]*)\}", mats) if m in used for t in re.findall(r"(?:tex|bumpFrom): '([^']+)'", body)}
for f in os.listdir('raw/assets/tex'):
    if any(f.startswith(t + '_') for t in tex): pic(f'assets/tex/{f}', 512 if '_arm' in f else 1024)
with ThreadPoolExecutor(6) as p: list(p.map(lambda j: subprocess.run(j, check=True), jobs))
for d in ['sky', 'painted', 'view']: shutil.copytree(f'raw/assets/{d}', f'public/assets/{d}')
s = [os.path.getsize(os.path.join(r, f)) for r, _, fs in os.walk('public') for f in fs]; print(len(s), 'files', round(sum(s) / 1e6, 1), 'MB;', len(tex), 'surfaces')
