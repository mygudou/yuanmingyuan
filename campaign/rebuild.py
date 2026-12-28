"""Rebuild the standalone game from the garden template and campaign sources."""
from pathlib import Path
import argparse, base64, hashlib, os, re, tempfile
folder=Path(__file__).resolve().parent
source=folder.parent/'public/game.html'
parts=['footwork','infantry', 'actors', 'mounting','steed', 'shunzi', 'throne', 'encounters', 'rout', 'crossing', 'ford', 'waters', 'lamplighter', 'lanterns', 'answerboat', 'boatfolk', 'eaves', 'swallow', 'ferry', 'streets','rest', 'watchhouse','album','shoe','fall','raiders','silkpaper','gallery', 'campaign_ui', 'whisper', 'sound', 'campaign_routes', 'extended_routes', 'chronicle', 'memory', 'remembrance', 'gardenwalk', 'voices', 'threads9', 'threads17', 'outposts','signals','range','director', 'fx', 'fps', 'fieldkit', 'combatfx','flyby','filecover','musket','evasion','support','salvage','saddleline','patrol','horsepass','inspection','ranks','inquiry','corner','mercy','relief','comrade','dressing','shoulder','stealth','skipping','openings','doorway','roads','bridle','escort','moments','stagecraft', 'options', 'checkpoints', 'ruins', 'coda','jump','guide','fork','willow','landing','westbell','knocker','parcel','papercut','shadowplay','survey','cartography','tinker','tea','bridgehound','paperboat','skimmer','ramble','lookout','saddlesight','ink','apricot','wind','wayside','compass','watertrail','palaceseek','breakout','passage','campaign', 'textures', 'facialRig', 'prologue', 'audience', 'westgate', 'counter', 'boarding']
def data(name):return base64.b64encode((folder/name).read_bytes()).decode('ascii')
def opening(html, encode=data):
    # The loading screen is visible before the game script is even downloaded.
    # Keep these small font subsets in the document head and reuse them in the UI.
    tag='<style id="campaignTypography">'
    css=(folder/'typography/opening.css').read_text(encoding='utf-8')
    for name in ('YuanMark','YuanText','YuanInscription'):
        path=name+'.woff2'
        css=css.replace('url('+path+')','url(data:font/woff2;base64,'+encode('typography/'+path)+')')
    still=(folder.parent/'web/parcel.js').read_text(encoding='utf-8')
    if '</script' in still.lower():raise ValueError('行囊脚本不可包含结束标签')
    sheet=tag+css+'</style>'
    # Keep the optional choice available before the big model and script.
    early='<script id="rider-parcel">'+still+'</script>'

    if '<script id="rider-parcel">' in html:
        prefix=html.index('<script id="rider-parcel">')
        html=html[:prefix]+html[html.index('</script>',prefix)+9:]
    sheet+=early
    if tag in html:
        first=html.index(tag)
        return html[:first]+sheet+html[html.index('</style>',first)+len('</style>'):]
    if '</head>' not in html:raise ValueError('找不到首屏字体插入位置')
    resources=''.join(f'<script type="application/octet-stream" id="rider-{name}">{encode(name)}</script>\n'
                      for name in ('infantry.glb','cartography.jpg'))
    return html.replace('</head>',sheet+'\n'+resources+'</head>',1)

def format_episode(js):
    if '</script' in js:raise ValueError('嵌入脚本不可包含结束标签')
    return """function createEscortEpisode(engine){
%s
const bytes=()=>unpackGardenAsset('infantry.glb').buffer;
const terrainMap="data:image/jpeg;base64,"+takeGardenAsset('cartography.jpg');
return createCampaign(d1,engine,bytes,terrainMap);
}
"""%js


def bundle():
    return format_episode('\n'.join((folder/(name+'.js')).read_text(encoding='utf-8') for name in parts))


def assemble():
    garden = folder.parent / 'garden'
    template = (garden / 'garden.html.in').read_text(encoding='utf-8')
    if template.count('@@CAMPAIGN@@') != 1:
        raise ValueError('园林模板应包含一个战役入口')
    head, tail = template.split('@@CAMPAIGN@@')

    def expand(match):
        raw = (garden / 'assets' / match[1]).read_bytes()
        return base64.b64encode(raw).decode('ascii')

    def embed(text):
        html = re.sub(r'@@ASSET:([A-Za-z0-9_-]+\.[a-z0-9]+)@@', expand, text)
        if '@@ASSET:' in html:
            raise ValueError('园林资源占位符格式有误')
        return html.encode('utf-8')

    return b''.join((embed(opening(head)), bundle().encode('utf-8'), embed(tail)))


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--check', action='store_true', help='只核对现有游戏文件')
    args = parser.parse_args()
    game = assemble()
    if args.check:
        if not source.is_file() or source.read_bytes() != game:
            raise SystemExit('游戏文件缺失或与源码不一致，请运行 python3 campaign/rebuild.py')
    else:
        source.parent.mkdir(parents=True, exist_ok=True)
        with tempfile.NamedTemporaryFile(dir=source.parent, delete=False) as output:
            temp = Path(output.name)
            output.write(game)
        try:
            temp.chmod(0o644)
            os.replace(temp, source)
        finally:
            if temp.exists():
                temp.unlink()
    print('圆明三园 · 最后一骑', hashlib.sha256(game).hexdigest())
