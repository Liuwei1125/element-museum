"""Maintainer archive gate. Only five exact filenames can enter the upload folder."""
import argparse
from datetime import datetime, timezone
from hashlib import sha256
import json
import os
from pathlib import Path
import re
import shutil
import subprocess
import sys
import tempfile

ROOT = Path(__file__).resolve().parents[1]
DEST = "个人文件/2026/models/元素博物馆/版本归档"
PREFIX = "Element-Museum-"


def now():
    return datetime.now(timezone.utc).isoformat()


def require(ok, reason):
    if not ok:
        raise ValueError(reason)


def names(version):
    require(re.fullmatch(r"\d+\.\d+\.\d+", version), "Expected a three-part release version")
    return [PREFIX + part + version + ".zip" for part in ("", "Offline-", "Web-", "Press-")] + [
        PREFIX + version + ".sha256"
    ]


def inspect(folder, version, exact=False):
    files = names(version)
    if exact:
        require({p.name for p in folder.iterdir()} == set(files), "Unexpected or missing upload files")
    observed = {}
    for name in files:
        path = folder / name
        require(path.is_file() and not path.is_symlink(), "Missing file or link: " + name)
        size = path.stat().st_size
        require(size > 0 and (name != files[-1] or size < 4096), "Invalid size: " + name)
        h = sha256()
        with path.open('rb') as src:
            for block in iter(lambda: src.read(1024 * 1024), b''):
                h.update(block)
        observed[name] = dict(bytes=size, sha256=h.hexdigest())
    lines = (folder / files[-1]).read_text('ascii').splitlines()
    require(sorted(lines) == sorted(observed[f]['sha256'] + '  ' + f for f in files[:-1]),
            "Four archive hashes do not match the exact release manifest")
    return observed


def save_once(path, data):
    with path.open('x', encoding='utf8') as out:
        json.dump(data, out, ensure_ascii=False, indent=2)
        out.write('\n')


def stage(base, release, version, revision):
    files = inspect(release, version)
    base.mkdir(parents=True, exist_ok=True)
    job = base / version
    if not job.exists():
        # Publish a complete job atomically. Never append to an older upload.
        with tempfile.TemporaryDirectory(dir=base) as tmp:
            scratch = Path(tmp)
            upload = scratch / 'upload' / version
            upload.mkdir(parents=True)
            (scratch / 'readback').mkdir()
            for name in files:
                source = release / name
                target = upload / name
                if sys.platform == 'darwin':
                    subprocess.run(['/bin/cp', '-c', source, target], check=True)
                else:
                    shutil.copyfile(source, target)
            require(inspect(upload, version, True) == files, 'Staging verification failed')
            save_once(scratch / 'request.json', dict(version=version, revision=revision, staged=now(),
                      destination=DEST + '/' + version, files=files))
            scratch.rename(job)
    req = json.loads((job / 'request.json').read_text())
    require(req['version'] == version and req['destination'] == DEST + '/' + version
            and req['files'] == files, "Existing archive request differs. Preserve both and investigate.")
    require(inspect(job / 'upload' / version, version, True) == files, "Staged files changed")
    return job, req


def verify(folder, job, release, req):
    version = req['version']
    remote = inspect(folder, version)
    for name in remote:
        for source in (release, job / 'upload' / version):
            require(not (folder / name).samefile(source / name), "Readback must be a separate download")
        require(remote[name] == req['files'][name], 'Readback mismatch: ' + name)
        print("OK", name, remote[name]['bytes'], remote[name]['sha256'])
    require(inspect(release, version) == req['files'], "Original files changed")
    receipt = job / 'verified.json'
    if receipt.exists():
        old = json.loads(receipt.read_text())
        require(old['readback'] == remote and old['destination'] == req['destination'],
                "Conflicting verification receipt")
    else:
        save_once(receipt, dict(**req, verified=now(), readback=remote))
    print('5/5 verified:', req['destination'], receipt)


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--postbundle', action='store_true')
    parser.add_argument('--version', default=json.loads((ROOT / 'package.json').read_text())['version'])
    parser.add_argument('--verify', type=Path)
    parser.add_argument('--require-verified', action='store_true')
    args = parser.parse_args()
    os.chdir(ROOT)
    if args.postbundle:
        active = subprocess.run(['git', 'config', '--local', '--bool', '--get', 'museum.archive'],
                                capture_output=True, text=True).stdout.strip()
        # Forks and CI build local artifacts without access to a maintainer's drive.
        if active != 'true':
            print('Local bundle only. Maintainer releases also require npm run archive.')
            return
    revision = subprocess.check_output(['git', 'rev-parse', 'HEAD'], text=True).strip()
    release = ROOT / 'release'
    job, req = stage(ROOT / '.work' / 'archive', release, args.version, revision)
    receipt = job / 'verified.json'
    if args.verify:
        verify(args.verify, job, release, req)
    elif receipt.is_file():
        old = json.loads(receipt.read_text())
        require(old['readback'] == req['files'] and old['destination'] == req['destination'],
                "Invalid receipt")
        print("Previously verified", old['verified'], receipt)
    else:
        if args.require_verified:
            sys.exit('Release incomplete. Missing readback receipt ' + str(receipt))
        upload = job / 'upload' / args.version
        destination = req['destination']
        print('PENDING', destination, '\nUpload only', upload, '\nDownload into', job / 'readback')
        # A site can supply an approved native client adapter. Never overwrite a
        # remote name, send secrets or invoke a shell. Each pull has a fresh path.
        driver = os.environ.get('MUSEUM_ARCHIVE_DRIVER')
        if driver:
            require(Path(driver).is_absolute() and os.access(driver, os.X_OK), 'Invalid archive driver')
            with tempfile.TemporaryDirectory(dir=job / 'readback') as tmp:
                for name in names(args.version):
                    remote = destination + '/' + name
                    subprocess.run([driver, 'put-if-absent', upload / name, remote], check=True)
                    subprocess.run([driver, 'get', remote, Path(tmp) / name], check=True)
                verify(Path(tmp), job, release, req)
        else:
            print('Agent must finish the signed-in desktop transfer and run npm run archive -- --verify <download-folder>. See AGENTS.md.')


if __name__ == '__main__':
    try:
        main()
    except (OSError, ValueError, KeyError, subprocess.CalledProcessError) as error:
        sys.exit('Archive incomplete: ' + str(error))
