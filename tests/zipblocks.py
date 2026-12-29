"""An optional packaging path must preserve history and remove every stale entry."""
import sys
import tempfile
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED, ZIP_STORED
import unittest

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'scripts'))
from zipblocks import overlay


@unittest.skipUnless(sys.platform == 'darwin', 'Requires APFS clonefile')
class CloneTest(unittest.TestCase):
    def test_standalone(self):
        with tempfile.TemporaryDirectory(dir='.') as work:
            folder = Path(work)
            base, target = folder / 'old.zip', folder / 'new.zip'
            stale = b'obsolete-' * 120000
            with ZipFile(base, 'x') as old:
                old.writestr('v1/old.txt', b'obsolete-' * 234)
                old.writestr('v1/图.jpg', b'keep' * 95000)
                old.writestr('v1/changed', b'x')
                old.writestr('v1/removed', stale)
            original = base.read_bytes()
            expected = {'图.jpg': b'keep' * 95000, 'changed': b'revised' * 250, 'new': b'n'}
            records = {}
            for name, value in expected.items():
                src = folder / name
                src.write_bytes(value)
                records['v2/' + name] = (src, ZIP_STORED if name.endswith('jpg') else ZIP_DEFLATED)
            overlay(base, target, records, 'v1/', 'v2/')
            self.assertEqual(base.read_bytes(), original)
            self.assertNotIn(b'obsolete-', target.read_bytes())
            self.assertNotEqual(base.stat().st_ino, target.stat().st_ino)
            with self.assertRaises(FileExistsError):
                overlay(base, target, records, 'v1/', 'v2/')
            base.unlink()
            with ZipFile(target) as z:
                self.assertCountEqual(records, z.namelist())
                for name, (src, method) in records.items():
                    self.assertEqual(z.getinfo(name).compress_type, method)
                    self.assertEqual(z.read(name), src.read_bytes())


if __name__ == '__main__':
    unittest.main()
