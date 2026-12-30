"""The menu screen with each side's story, to see that it fits on a phone.

    python3 tools/pictures/stories.py us,nk,mc,ca [land]
"""
from common import *
if len(argv)<2:sys.exit(__doc__)
shots=[]
with browser() as b:
    for s in argv[1].split(','):
        pg=game(b);pg.evaluate("s=>document.querySelector('#s_'+s).click()",s);pg.wait_for_timeout(900);shots.append(snap(pg));pg.close()
sheet(shots,min(len(shots),4),'stories.png')
