"""Extract the static garden from a standalone game for a new source tree.

Run manually only when importing a new garden. Normal builds do not use this
tool. An existing destination is left alone, including its local edits.
"""
import argparse
import base64
from pathlib import Path
import re


def extension(data):
    if data.startswith(b'RIFF') and data[8:12] == b'WEBP':
        return 'webp'
    for signature, suffix in (
        (b'\xff\xd8\xff', 'jpg'), (b'\x89PNG\r\n\x1a\n', 'png'),
        (b'wOF2', 'woff2'), (b'x\xda', 'zlib'), (b'x\x9c', 'zlib'),
    ):
        if data.startswith(signature):
            return suffix
    return 'bin'


def extract(source, destination):
    game = source.read_text(encoding='utf-8')
    start = 'function createEscortEpisode(engine){'
    end = 'async function jKA(){'
    if game.count(start) != 1 or game.count(end) != 1:
        raise ValueError('Expected one campaign entry and one garden entry')
    prefix, tail = game.split(start)
    _, suffix = tail.split(end, 1)
    # The campaign builder supplies typography, the optional loadout panel
    # and both campaign-only assets. Never turn those into terrain files.
    prefix, removed = re.subn(
        r'<style id="campaignTypography">.*?</style>'
        r'(?:<script id="rider-parcel">.*?</script>)?\n'
        r'(?:<script type="application/octet-stream" id="rider-(?:infantry\.glb|cartography\.jpg)">[A-Za-z0-9+/=]+</script>\n){0,2}'
        r'(?=</head>)',
        '', prefix, flags=re.DOTALL,
    )
    if removed != 1 or '@@CAMPAIGN@@' in game or '@@ASSET:' in game:
        raise ValueError('Unsupported typography or reserved placeholder in input')

    destination.mkdir(parents=True, exist_ok=False)
    assets = destination / 'assets'
    assets.mkdir()
    number = 0

    def save(match):
        nonlocal number
        payload = match[0]
        raw = base64.b64decode(payload, validate=True)
        if base64.b64encode(raw).decode('ascii') != payload:
            raise ValueError('Asset is not canonical base64')
        number += 1
        name = f'{number:03d}.{extension(raw)}'
        (assets / name).write_bytes(raw)
        return f'@@ASSET:{name}@@'

    template = prefix + '@@CAMPAIGN@@' + end + suffix
    template = re.sub(r'[A-Za-z0-9+/]{10000,}={0,2}', save, template)
    (destination / 'garden.html.in').write_bytes(template.encode('utf-8'))
    print(f'{destination} ({number} assets)')


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('source', type=Path)
    parser.add_argument('destination', type=Path)
    args = parser.parse_args()
    extract(args.source, args.destination)
