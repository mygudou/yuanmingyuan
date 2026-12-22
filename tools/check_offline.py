"""Audit the rebuilt local game, original notices and optional play records."""
import hashlib
from html.parser import HTMLParser
import json
from pathlib import Path
import re
import sys

root = Path(__file__).resolve().parents[1]
original_size = 132_711_042
# Checksums of the unaltered texts at 25b0338. This works outside a checkout.
originals = {
    'NOTICE.txt': 'c1b9e3100e82398723664ea5b809b9e62867f9bb6ee26147662044365b21e67c',
    'LICENSE-mediapipe.txt': '8707eef0533987efc5b155d64761eeb6e20793f50b9bd1a68dad1cf4719d0ed8',
    'typography/OFL.txt': '974bcc307b42efd1e4a9628c9ed83fbdcde561cecf4dbcc8fc523e06d84bae22',
    'chronicle.js': '25ab22a6d024693eea5f9d69f7d6a5783cb557eebdf485b81b9ebe3be9238f3e',
}
credits = '530c1105c5afe8d74a69fa4c21c3bc30b98db91c6ee43f13381c8b51e292e52a'


def require(ok, name):
    if not ok:
        raise ValueError(name)


def digest(raw):
    return hashlib.sha256(raw).hexdigest()


class Audit(HTMLParser):
    """Look for loading attributes, not URL literals in source citations."""
    scripts = 0

    def handle_starttag(self, tag, attrs):
        if tag == 'script' and dict(attrs).get('type') != 'application/octet-stream':
            self.scripts += 1
        for name, url in attrs:
            if name in {'src', 'srcset', 'poster', 'href', 'xlink:href', 'action'} and url:
                require(url.startswith(('data:', '#')), f'外部引用 {tag} {url[:80]}')


def check():
    data = (root / 'public/game.html').read_bytes()
    delta = len(data) - original_size
    sha = digest(data)
    require(delta <= 10_000_000, '文件增量超过 10 MB')
    require(b'@@CAMPAIGN@@' not in data and b'@@ASSET:' not in data, '仍有资源占位符')
    require(digest(data[data.rindex(b'</html>'):]) == credits, '包末署名有变化')
    for name, checksum in originals.items():
        content = (root / 'campaign' / name).read_bytes()
        require(digest(content) == checksum, f'{name} 有变化')
        if name == 'chronicle.js':
            require(content in data, '缺少原章稿')

    # Keep every tag for the parser. Elide only base64 in inert data blocks
    # and the body of the executable game script.
    start = data.index(b'<script>(()=>{') + len(b'<script>')
    end = data.index(b'</script>', start)
    bank = re.compile(rb'(<script type="application/octet-stream" id="rider-[\w.-]+">)[A-Za-z0-9+/=]+(?=</script>)')
    outer = (bank.sub(rb'\1', data[:start]) + data[end:]).decode()
    parser = Audit()
    parser.feed(outer)
    parser.close()
    require(parser.scripts >= 2, '缺少输入或游戏脚本')
    require(not re.search(r'@import\b|url\(\s*["\']?(?!["\']|data:|#)', outer, re.I), '外部样式或媒体')
    # The unchanged Three.js runtime contains generic loaders and the
    # garden contains bibliographic links. Check the game modules separately.
    network = re.compile(rb'\b(?:fetch|importScripts|import|WebSocket|EventSource|XMLHttpRequest|sendBeacon)\s*\(')
    sources = list((root / 'campaign').glob('*.js'))
    for source in sources:
        require(not network.search(source.read_bytes()), f'检查联网调用 {source.name}')
    for filename in sys.argv[1:]:
        record = json.loads(Path(filename).read_text())
        require(record['hash'] == sha, f'{filename} 不是本次构建的记录')
        require(record['end']['pass'] if 'end' in record else record.get('resumed'),
                f'{filename} 未通关或未完成唤马回归')
    print(sha, len(data), 'bytes', f'增量 {delta:+,} 字节')
    print(f'页面资源内嵌，{len(sources)} 份战役脚本无外部请求，原章稿及全部署名一致，核对记录 {len(sys.argv)-1} 份')


if __name__ == '__main__':
    check()
