"""The line-up of both sides on the ground, as you see it when you walk there: three views for each side.

    python3 tools/pictures/lineup.py vd,no [land]
"""
from common import *
if len(argv)<2:sys.exit(__doc__)
VIEWS=[(5,3,104,.35),(0,75,140,.9),(20,40,60,2.2)];shots=[];er=[]   # sideways, forward, height above ground, turn
with browser() as b:
    for s in argv[1].split(','):
        pg=game(b,er);pg.evaluate("s=>document.querySelector('#s_'+s).click()",s);pg.evaluate("document.querySelector('#bStudy').click()");pg.wait_for_function('__t.U.study.done');pg.wait_for_timeout(9000)
        pg.evaluate("[...document.querySelector('#walk').children].find(b=>b.key==='show').click()");pg.wait_for_timeout(4000);at=pg.evaluate('({x:__t.U.walk.x-5,z:__t.U.walk.z})')
        for dx,dz,d,yaw in VIEWS:
            pg.evaluate('([x,z,d,yaw])=>Object.assign(__t.U.walk,{go:null,v:null,tl:0,x,z,d,yaw})',[at['x']+dx,at['z']+dz,d,yaw]);pg.wait_for_timeout(1800);shots.append(snap(pg))
        print(s);pg.close()
sheet(shots,3,'lineup.png');print('errors:',er[:4])
