# where could the desert wall go? Tries every place east of Guelta Zemmur, seen from both sides of the wall
from paths import HERE
import math,numpy as np
s=open(HERE/'elevation.py').read();i=s.index("\nK=111200")+10;exec(s[:i])
f,north,west=SETS['sah'][:3];a=tile(f);la0,lo0=25.15,-12.367;C=math.cos(math.radians(la0))
def H(x,z):
    lat=la0-x/K;lon=lo0-z/(K*C);r=(north-lat)*3600;c=(lon-west)*3600;r0=r.astype(int);c0=c.astype(int);fr=r-r0;fc=c-c0
    return a[r0,c0]*(1-fr)*(1-fc)+a[r0+1,c0]*fr*(1-fc)+a[r0,c0+1]*(1-fr)*fc+a[r0+1,c0+1]*fr*fc
X=np.arange(300,1701,140.);T=np.linspace(.04,.96,34)
def vis(x,z,sg):
    n=0;t=0
    for d in(350,600,900,1300):
        for o in(-250,0,250):
            h0=H(x,z)+2.7;tx=x+o;tz=z+sg*d;h1=H(tx,tz)+2.4;px=x[:,None]+(tx-x)[:,None]*T;pz=z[:,None]+(tz-z)[:,None]*T
            n+=np.all(H(px,pz)<h0[:,None]+(h1-h0)[:,None]*T,axis=1).mean();t+=1
    return n/t
R=[]
for oz in range(-17000,3001,150):   # negative z is east of the town
    for ox in range(-13000,13001,200):
        x=X+ox;b=(-880+55*np.sin(X/520)+30*np.sin(X/210+1))+oz
        s1=np.abs(H(x,b+60)-H(x,b-60)).mean()/120
        if s1>.16:continue
        e=vis(x,b+24,-1)
        if e<.62:continue
        w=vis(x,b-24,1)
        if w<.42:continue
        hb=H(x,b).mean();up=hb-H(np.tile(x,4),np.concatenate([b-d for d in(400,700,1000,1400)])).mean();uw=hb-H(np.tile(x,4),np.concatenate([b+d for d in(400,700,1000,1400)])).mean()
        R.append((e+w+min(up,25)*.015+min(uw,15)*.01,e,w,up,uw,s1,ox,oz))
R.sort(reverse=True);out=[]
for q in R:
    if all(math.hypot(q[6]-p[6],q[7]-p[7])>1200 for p in out):out.append(q);print('%.2f east %.2f west %.2f over east %.0f west %.0f slope %.2f  ox %d oz %d  lat %.4f lon %.4f'%(q+(la0-q[6]/K,lo0-q[7]/(K*C))))
    if len(out)>13:break
ox=-(25.22-la0)*K;oz=-(-12.14-lo0)*K*C;x=X+ox;b=(-880+55*np.sin(X/520)+30*np.sin(X/210+1))+oz;print('OLD',vis(x,b+24,-1),vis(x,b-24,1),ox,oz)
