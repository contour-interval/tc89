"""What every picture script shares: the built game, a browser that draws without a graphics card, and a folder for the results (out/).

    pip install playwright pillow
    npm install && npm run build
A copy of Chrome is used if there is one. CHROME=/path/to/chrome picks another. Without either: python3 -m playwright install chromium
"""
import os,shutil,sys,contextlib
from pathlib import Path
ROOT=Path(__file__).resolve().parents[2];OUT=ROOT/'out';GAME=ROOT/'dist/index.html';THREE=ROOT/'node_modules/three/build/three.min.js'
ARGS=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']
PHONE=(844,390) if 'land' in sys.argv else (390,844)
argv=[a for a in sys.argv if a!='land']
OUT.mkdir(exist_ok=True)
for f,how in((GAME,'npm run build'),(THREE,'npm install')):
    if not f.exists():sys.exit(f'{f.relative_to(ROOT)} is missing. Run {how} first.')
lib=THREE.read_text()
def chrome():
    for c in(os.environ.get('CHROME'),*map(shutil.which,('google-chrome','google-chrome-stable','chromium')),'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'):
        if c and os.path.exists(c):return c
@contextlib.contextmanager
def browser():
    from playwright.sync_api import sync_playwright
    with sync_playwright() as p:
        b=p.chromium.launch(executable_path=chrome(),args=ARGS)
        try:yield b
        finally:b.close()
def game(b,errors=None,expose=None,size=PHONE,init=None):
    """a page with the game's menu. expose: names from inside the game to hand out as window.__v"""
    pg=b.new_page(viewport={'width':size[0],'height':size[1]},has_touch=True);pg.set_default_timeout(120000)
    pg.on('pageerror',lambda e:(errors.append if errors is not None else print)('ERROR '+str(e)[:300]))
    pg.route('**/three.min.js',lambda r:r.fulfill(body=lib,content_type='application/javascript'));url=GAME
    if init:pg.add_init_script(init)
    if expose:
        h=GAME.read_text();i=h.rindex('resize();requestAnimationFrame(frame);');url=ROOT/'dist/_open.html';url.write_text(h[:i]+'window.__v={'+expose+'};'+h[i:])
    pg.goto(url.as_uri());pg.wait_for_function('window.__v' if expose else 'window.__t')
    return pg
def watch(pg,side,level=2):
    """start a battle that the computer fights"""
    pg.evaluate("([s,l])=>{document.querySelector('#s_'+s).click();document.querySelector('#bWatch').click();document.querySelectorAll('#lv button')[l].click()}",[side,level])
def snap(pg):
    from PIL import Image;import io
    return Image.open(io.BytesIO(pg.screenshot())).convert('RGB')
def sheet(shots,cols,name):
    from PIL import Image
    w,h=shots[0].size;im=Image.new('RGB',(w*cols,h*-(-len(shots)//cols)))
    for i,s in enumerate(shots):im.paste(s,(i%cols*w,i//cols*h))
    im.save(OUT/name);print('out/'+name)
