"""Optional live check of Wikimedia Commons metadata. No media files are fetched."""

from pathlib import Path
from time import sleep
from urllib.parse import urlencode, unquote
from urllib.request import Request, urlopen
import json
import re

ROOT = Path(__file__).resolve().parents[1]
AGENT = 'ElementMuseum/13.3.1 (https://github.com/Liuwei1125/element-museum) media metadata audit'
API = 'https://commons.wikimedia.org/w/api.php?'
WIKI = 'https://commons.wikimedia.org/wiki/'


def load(name):
    return json.loads((ROOT / name).read_text(encoding='utf-8'))


def batch(names):
    query = {
        'action': 'query',
        'format': 'json',
        'prop': 'imageinfo',
        'redirects': 1,
        'iiprop': 'extmetadata|sha1',
        'iiextmetadatafilter': 'LicenseShortName|LicenseUrl',
        'titles': '|'.join(names),
    }
    request = Request(API + urlencode(query), headers={'User-Agent': AGENT})
    with urlopen(request, timeout=30) as response:
        data = json.loads(response.read(200000))['query']
    aliases = {row['from']: row['to'] for key in ('normalized', 'redirects') for row in data.get(key, [])}
    pages = {row['title']: row for row in data['pages'].values()}
    for original in names:
        title = original
        for _ in range(5):
            title = aliases.get(title, title)
        page = pages.get(title, {})
        yield original, page.get('imageinfo', [{}])[0]


def normal(licence):
    key = re.sub('[^a-z0-9]', '', licence.lower())
    return 'cc0' if key == 'cc010' else key


def main():
    assets = load('docs/media-manifest.json')['files']
    hashes = {row['z']: row['originalSha1'] for row in load('src/specimen-photos/sources.json')}
    works = {}
    for row in assets:
        if row['source'].startswith(WIKI):
            name = unquote(row['source'][len(WIKI):]).replace('_', ' ')
            works.setdefault(name, []).append(row)

    errors = []
    names = sorted(works)
    for offset in range(0, len(names), 20):
        if offset:
            sleep(0.75)
        for name, info in batch(names[offset:offset + 20]):
            licence = info.get('extmetadata', {}).get('LicenseShortName', {}).get('value', '')
            for row in works[name]:
                if normal(licence) != normal(row['license']):
                    errors.append(f"{row['path']} — expected {row['license']}, found {licence or 'unknown'}")
                if row['kind'] == 'reference-photo':
                    if hashes[int(Path(row['path']).stem)] != info.get('sha1'):
                        errors.append(f"{row['path']} — current upstream file differs from the recorded revision")
    if errors:
        raise SystemExit('Review these changes manually before updating any file.\n' + '\n'.join(errors))
    print(f'Checked {len(works)} Commons licence labels and {len(hashes)} upstream specimen SHA-1 values.')


if __name__ == '__main__':
    main()
