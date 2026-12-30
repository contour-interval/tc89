"""How much a phone has to draw: triangles from above, beside the line-up, and in battle.

    python3 tools/pictures/triangles.py us,vd
"""
from common import *
if len(argv)<2:sys.exit(__doc__)
COUNT="window.T=0;for(const P of[WebGL2RenderingContext.prototype,WebGLRenderingContext.prototype])for(const f of['drawArrays','drawElements']){const o=P[f];P[f]=function(...a){T+=(f==='drawArrays'?a[2]:a[1])/3;return o.apply(this,a)}}"
now=lambda pg:pg.evaluate('()=>new Promise(r=>requestAnimationFrame(()=>{T=0;__t.render();r(Math.round(T))}))')
with browser() as b:
    for s in argv[1].split(','):
        pg=game(b,init=COUNT);pg.evaluate("s=>document.querySelector('#s_'+s).click()",s);pg.evaluate("document.querySelector('#bStudy').click()");pg.wait_for_timeout(9000);o=[now(pg)]
        pg.evaluate("[...document.querySelector('#walk').children].find(b=>b.key==='show').click()");pg.wait_for_timeout(3500);o.append(now(pg));pg.evaluate("document.querySelector('#walk').lastChild.click()");pg.evaluate("document.querySelectorAll('#lv button')[1].click()");pg.wait_for_timeout(1500);o.append(now(pg));print(f'{s}  above {o[0]:,}  line-up {o[1]:,}  battle {o[2]:,}');pg.close()
