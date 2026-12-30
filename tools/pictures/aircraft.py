"""Every aircraft in both line-ups of every map, as text. Catches a side that has been given the other side's helicopter.

    python3 tools/pictures/aircraft.py
"""
from common import *
with browser() as b:
    pg=game(b,expose='roster,MAPS,newGame,set:g=>{G=g}')
    for m,x in pg.evaluate("()=>__v.MAPS.map(([m,s])=>[m,s.map(n=>{__v.set(__v.newGame(1,7,s[0]));return n+': '+__v.roster(n).A.map(a=>a.name).join(', ')})])"):print(m.ljust(12),' | '.join(x))
