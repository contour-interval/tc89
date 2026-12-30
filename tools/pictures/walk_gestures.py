"""Every gesture of the walk view, made with real touch events: drag, flick, pinch, tilt, twist, double tap, hold, compass.

    python3 tools/pictures/walk_gestures.py [side] [land]
"""
from common import *
shots=[];er=[];V=PHONE
with browser() as b:
    pg=game(b,er);cx=pg.context
    pg.evaluate("s=>document.querySelector('#s_'+s).click()",argv[1] if len(argv)>1 else 'us');pg.evaluate("document.querySelector('#bStudy').click()");pg.wait_for_function('__t.U.study.done');pg.wait_for_timeout(5000)
    c=cx.new_cdp_session(pg);st=lambda:pg.evaluate("(()=>{const w=__t.U.walk;return [w.x,w.z,w.d,w.yaw,w.tl||0,w.look||0].map(v=>+v.toFixed(2))})()")
    def T(t,P):c.send('Input.dispatchTouchEvent',{'type':t,'touchPoints':[{'x':x,'y':y,'id':i} for i,(x,y) in enumerate(P)]})
    def drag(A,B,n=10,hold=0):
        T('touchStart',A)
        for k in range(1,n+1):T('touchMove',[(a[0]+(q[0]-a[0])*k/n,a[1]+(q[1]-a[1])*k/n) for a,q in zip(A,B)]);pg.wait_for_timeout(25)
        if hold:pg.wait_for_timeout(hold)
        T('touchEnd',[])
    def shot(n):pg.wait_for_timeout(500);shots.append(snap(pg));print(n,st())
    X,Y=V[0]/2,V[1]/2
    print('start',st());drag([(X,Y)],[(X+80,Y+60)],hold=150);pg.wait_for_timeout(700);print('drag',st())
    drag([(X,Y)],[(X-90,Y)],n=4);a=st();pg.wait_for_timeout(700);print('flick',a,st())
    drag([(X-30,Y),(X+30,Y)],[(X-110,Y),(X+110,Y)]);print('pinch out',st())
    drag([(X-60,Y),(X+60,Y)],[(X-60,Y-90),(X+60,Y-90)]);shot('tilt')
    drag([(X-60,Y),(X+60,Y)],[(X,Y-60),(X,Y+60)],n=16);print('twist',st())
    for _ in 1,2:T('touchStart',[(X,Y)]);T('touchEnd',[]);pg.wait_for_timeout(90)
    pg.wait_for_timeout(1800);shot('double tap')
    T('touchStart',[(X,Y+40)]);pg.wait_for_timeout(700);T('touchEnd',[]);pg.wait_for_timeout(1700);shot('hold')
    drag([(X,Y)],[(X+120,Y-30)]);shot('look')
    T('touchStart',[(X,Y+90)]);T('touchEnd',[]);pg.wait_for_timeout(1900);shot('tap walk')
    drag([(X-110,Y),(X+110,Y)],[(X-30,Y),(X+30,Y)]);pg.wait_for_timeout(1800);shot('rise')
    w=pg.evaluate("__t.U.walk.comp");T('touchStart',[(w['x'],w['y'])]);T('touchEnd',[]);pg.wait_for_timeout(1800);print('compass',st())
    pg.evaluate("[...document.querySelector('#walk').children].find(b=>b.key==='show').click()");pg.wait_for_timeout(2500);shot('line-up')
sheet(shots,len(shots),'walk_gestures.png');print('errors:',er[:4])
