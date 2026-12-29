"""Package the reviewed Git tree and two production builds. No network access."""
from hashlib import sha256
from pathlib import Path
from subprocess import check_output
from zipfile import ZipFile, ZIP_STORED, ZIP_DEFLATED
import json
import os
import re
import sys

os.chdir(Path(__file__).resolve().parents[1])
version = json.loads(Path('package.json').read_text())['version']
root = Path('release')
root.mkdir(exist_ok=True)
if check_output(['git', 'status', '--porcelain', '--untracked-files=normal']):
    sys.exit('Review and commit the source tree first.')
source = [Path(p) for p in check_output(['git', 'ls-files', '-z']).decode().split('\0') if p]
def collect(folder):
    return [p for p in sorted(Path(folder).rglob('*')) if p.is_file() and p.name != '.DS_Store']

web = collect('publish')
offline = Path('offline/Element-Museum.html')
press = [p for p in source if p.parts[0] == 'press']
assert len([p for p in press if p.parts[1] == 'atomic' and p.suffix == '.jpg']) == 16
press += [Path('site/media/hydrogen-cloud.jpg')]
press += [p for p in source if p.parts[:2] == ('docs', 'atomic-world')]
assert len([p for p in press if p.suffix == '.mp4' and p.parts[1] == 'video']) == 4
for version_id in ['linked151', 'linked152', 'linked153', 'linked154', 'linked155', 'linked156', 'linked157']:
    for lang in ['zh', 'en']:
        folder = Path('press', version_id, lang)
        assert folder / 'tour.mp4' in press
        assert len([p for p in press if p.parent == folder and p.suffix == '.jpg']) == 14
assert offline.is_file() and Path('publish/index.html') in web
hashes = []
def identity(files):
    return {p:p.as_posix() for p in files}

def digest(stream):
    h = sha256()
    for chunk in iter(lambda: stream.read(512*1024), b''):
        h.update(chunk)
    return h.hexdigest()

def archive(name, files):
    basename = 'Element-Museum-' + name + version
    target = root / (basename + '.zip')
    temp = target.with_suffix('.part')
    if target.exists():
        sys.exit('Archive already exists. Preserve it or move it to another directory first.')
    assert len(set(files.values())) == len(files)
    entries = {}
    for path, arc in files.items():
        assert not path.is_symlink() and '..' not in Path(arc).parts and not Path(arc).is_absolute()
        method = ZIP_STORED if path.suffix in {'.mp4','.mp3','.webp','.woff2','.jpg','.png'} else ZIP_DEFLATED
        entries[arc] = (path, method)
    previous = os.environ.get('MUSEUM_CLONE_FROM')
    if previous:
        if sys.platform != 'darwin' or not re.fullmatch(r'\d+\.\d+\.\d+', previous) or previous == version:
            sys.exit('MUSEUM_CLONE_FROM requires macOS and a distinct release number.')
        from zipblocks import overlay
        base = root / ('Element-Museum-' + name + previous + '.zip')
        if base.is_symlink() or not base.is_file():
            sys.exit('Missing local base archive: ' + str(base))
        overlay(base, temp, entries, 'Element-Museum-' + previous + '/', 'Element-Museum-' + version + '/')
    else:
        with ZipFile(temp, 'x', ZIP_DEFLATED, compresslevel=6) as z:
            for arc, (path, method) in entries.items():
                z.write(path, arc, compress_type=method)
    with ZipFile(temp) as z:
        assert sorted(z.namelist()) == sorted(entries)
        for path, arc in files.items():
            with z.open(arc) as stored, path.open('rb') as original:
                if digest(stored) != digest(original):
                    raise ValueError(arc)
    with temp.open('rb') as raw:
        hashes.append(digest(raw) + '  ' + target.name)
    temp.rename(target)
    print(target.name, len(files), 'entries', target.stat().st_size, 'bytes', flush=True)

archive('Offline-', {offline:offline.name})
archive('Web-', {p:p.relative_to('publish').as_posix() for p in web})
archive('Press-', identity(press + [Path('docs/LAUNCH.md'), Path('docs/ASSETS.md'),
                                  Path('LICENSE'), Path('public/licenses.txt'),Path('tools/film/README.md'),
                                  Path('docs/media-manifest.json'),Path('public/elements-font-OFL.txt')]))
archive('', {p:'Element-Museum-'+version+'/'+p.as_posix() for p in source+web+[offline]})
with (root/('Element-Museum-'+version+'.sha256')).open('x') as out:
    out.write('\n'.join(hashes)+'\n')
