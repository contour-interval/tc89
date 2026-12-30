"""Phone-sized pictures of battles that the computer is fighting.

    python3 tools/pictures/battle.py side,level,seconds [side,level,seconds ...] [land]
Level 1 is Easy, 2 is Hard. For example: battle.py de,2,60 bg,2,120
"""
from common import *
if len(argv)<2:sys.exit(__doc__)
shots=[];er=[]
with browser() as b:
    for a in argv[1:]:
        s,l,t=a.split(',');pg=game(b,er);watch(pg,s,int(l))
        print(a,pg.evaluate('t=>{while(!__t.G.over&&__t.G.time<t)__t.tick(.05);return __t.U.lines.map(l=>l.t)}',float(t)));pg.wait_for_timeout(900);shots.append(snap(pg));pg.close()
sheet(shots,min(len(shots),2 if PHONE[0]>PHONE[1] else 4),'battle.png');print('errors:',er[:4])
