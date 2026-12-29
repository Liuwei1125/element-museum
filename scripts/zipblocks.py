"""Optional APFS copy-on-write packaging. The output is an ordinary standalone ZIP."""
import ctypes
import os
import shutil
import struct
from zipfile import ZipFile, ZipInfo


class CompareWriter:
    """Write a complete stream, skipping only byte-identical spans in our private clone."""
    def __init__(self, file):
        self.file = file
        self.tell, self.seek, self.flush = file.tell, file.seek, file.flush

    def write(self, data):
        offset = self.tell()
        if self.file.read(len(data)) == data:
            return len(data)
        self.seek(offset)
        return self.file.write(data)


def overlay(base, temp, entries, prefix, replacement):
    # The old ZIP is only an alignment hint. Never import its data or metadata.
    with ZipFile(base) as old:
        order = [(i.filename.replace(prefix, replacement, 1) if i.filename.startswith(prefix)
                  else i.filename, i.header_offset, i.file_size, i.compress_size) for i in old.infolist()]
    clone = ctypes.CDLL(None, use_errno=True).clonefile
    # clonefile fails if the destination already exists or the volume lacks cloning.
    if clone(os.fsencode(base), os.fsencode(temp), 0):
        code = ctypes.get_errno()
        raise OSError(code, os.strerror(code), temp)
    pending = dict(entries)
    try:
        with temp.open('r+b') as file:
            with ZipFile(CompareWriter(file), 'w') as out:
                for name, offset, size, compressed in order:
                    if name not in pending:
                        continue
                    gap = offset - file.tell()
                    if gap < 0 or 0 < gap < 4:
                        # A previous entry grew. Append displaced entries at the end.
                        continue
                    if gap + compressed < 56000 and pending[name][0].stat().st_size != size:
                        # Move small changed entries out of the way of larger media.
                        continue
                    path, method = pending.pop(name)
                    info = ZipInfo.from_file(path, name)
                    info.compress_type = method
                    if 4 <= gap <= 60000:
                        # Valid opaque extra field, never retain stale bytes in a gap.
                        info.extra = struct.pack('<HH', 0x6D75, gap - 4) + bytes(gap - 4)
                    with path.open('rb') as src, out.open(info, 'w') as dst:
                        shutil.copyfileobj(src, dst, 256 * 1024)
                for name, (path, method) in pending.items():
                    out.write(path, name, compress_type=method)
            file.truncate()
    except BaseException:
        temp.unlink()
        raise
