"""Verify the offline extraction or refresh it from an explicitly pinned original."""
from decimal import Decimal, ROUND_HALF_UP
from hashlib import sha256
from pathlib import Path
from urllib.request import urlopen
import json
import sys

# Adapted measurements. The source authors and original units are in docs/ASSETS.md.
# https://creativecommons.org/licenses/by-sa/3.0/
REV = 'a4859536499c2cb7ddf2666d8273e4ec98084d0a'
URL = f'https://raw.githubusercontent.com/Bowserinator/Periodic-Table-JSON/{REV}/PeriodicTableJSON.json'
HASH = 'e34d5ea4c20c3fd5c51cef52360d1527e4fbdcaebc141f3b74f4dabd3d910638'
OUT = Path(__file__).resolve().parents[1] / 'src/data/thermal.json'


def celsius(kelvin):
    if kelvin is None:
        return None
    k = Decimal(kelvin)
    place = Decimal(1).scaleb(k.as_tuple().exponent)
    return format((k - Decimal('273.15')).quantize(place, ROUND_HALF_UP), 'f').replace('-', '−')


def properties(s):
    z = s['number']
    if z in (85, 87) or z >= 99:
        return [None] * 3
    # Helium does not freeze at one atmosphere. Carbon & arsenic sublime there.
    m = None if z == 2 else celsius(s['melt'])
    b = None if z in (6, 33) else celsius(s['boil'])
    density = s['density_g_cm3']
    # The rendered carbon is diamond. NIST SCD Z00220 and UConn give 3.52 g/cm³.
    rho = '3.52' if z == 6 else format(Decimal(density), 'f') if density else None
    return [m, b, rho]


def main():
    assert sys.argv[1:] in ([], ['--update'])
    with urlopen(URL, timeout=30) as source:
        raw = source.read(500000)
    assert sha256(raw).hexdigest() == HASH, 'Unexpected upstream data'
    rows = json.loads(raw, parse_float=Decimal)['elements'][:118]
    assert [x['number'] for x in rows] == list(range(1, 119))
    triples = [properties(s) for s in rows]
    out = '[\n  ' + ',\n  '.join(json.dumps(t, ensure_ascii=False) for t in triples) + '\n]\n'
    if '--update' in sys.argv:
        OUT.write_text(out, encoding='utf-8')
    assert OUT.read_text(encoding='utf-8') == out
    print('Verified 118 thermal profiles against the pinned public dataset')


if __name__ == '__main__':
    main()
