"""Local fixtures for release archive validation. Never touch a real drive."""
from hashlib import sha256
from pathlib import Path
from tempfile import TemporaryDirectory
import runpy
import shutil
import unittest

api = runpy.run_path(str(Path(__file__).resolve().parents[1] / 'scripts' / 'archive.py'))


class ArchiveTests(unittest.TestCase):
    def setUp(self):
        temp = TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.root = Path(temp.name)
        self.original = self.root / 'release'
        self.original.mkdir()
        self.version = '1.2.3'
        self.files = api['names'](self.version)
        lines = []
        for name in self.files[:4]:
            data = ('fixture-' + name).encode()
            (self.original / name).write_bytes(data)
            lines.append(sha256(data).hexdigest() + '  ' + name)
        (self.original / self.files[-1]).write_text('\n'.join(lines) + '\n')
        (self.original / 'Element-Museum-1.2.2.zip').write_bytes(b'old')
        self.job, self.req = api['stage'](self.root / 'queue', self.original, self.version, 'fixture')
        self.staged = self.job / 'upload' / self.version
        self.download = self.job / 'readback'
        for p in self.staged.iterdir():
            shutil.copyfile(p, self.download / p.name)

    def verify(self):
        return api['verify'](self.download, self.job, self.original, self.req)

    def test_only_five_and_idempotent(self):
        self.assertEqual(set(p.name for p in self.staged.iterdir()), set(self.files))
        self.verify()
        proof = self.job / 'verified.json'
        first = proof.read_bytes()
        self.verify()
        self.assertEqual(first, proof.read_bytes())
        self.assertTrue((self.original / 'Element-Museum-1.2.2.zip').exists())

    def test_missing_or_changed(self):
        p = self.download / self.files[1]
        p.unlink()
        self.assertRaises(ValueError, self.verify)
        p.write_bytes(b'broken download')
        self.assertRaises(ValueError, self.verify)
        self.assertFalse((self.job / 'verified.json').exists())

    def test_manifest_bytes(self):
        manifest = self.download / self.files[-1]
        manifest.write_bytes(manifest.read_bytes().replace(b'\n', b'\r\n'))
        self.assertRaises(ValueError, self.verify)

    def test_same_file(self):
        self.download = self.staged
        self.assertRaises(ValueError, self.verify)

    def test_no_replace(self):
        changed = self.staged / self.files[0]
        changed.write_text('conflict')
        self.assertRaises(ValueError, api['stage'], self.root / 'queue', self.original, self.version, 'new')
        self.assertEqual(changed.read_text(), 'conflict')
        self.assertRaises(ValueError, api['names'], '../old')


if __name__ == '__main__':
    unittest.main()
