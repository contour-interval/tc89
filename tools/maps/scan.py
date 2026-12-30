# looks for a better place for a map within a few kilometres: how much a defender could see, whether he is higher, whether he can leave unseen
import math,json,numpy as np
from paths import HERE,WORK
s=open(HERE/'elevation.py').read();i=s.index("for key,(f,north");exec(s[:i])
S=50.
def run(key,side,rng):
    f,north,west,lat0,lon0,wd,pl=SETS[key];a=tile(f);C=math.cos(math.radians(lat0));rot=key in('uij','zag')
    M=rng+4500;ax=np.arange(-M,M+1,S);x,z=np.meshgrid(ax+900,ax-900);n=len(ax)
    lat=lat0-(z if rot else x)/K;lon=lon0+(x if rot else -z)/(K*C);r=(north-lat)*3600;c=(lon-west)*3600;bad=(r<2)|(r>3597)|(c<2)|(c>3597);r=r.clip(0,3599);c=c.clip(0,3599);h=a[r.astype(int),c.astype(int)]
    for _ in range(3):h=(h+np.roll(h,1,0)+np.roll(h,-1,0)+np.roll(h,1,1)+np.roll(h,-1,1))/5
    if side>0:h=h[::-1,::-1];bad=bad[::-1,::-1]      # turn so that the enemy is always at -z
    sh=lambda dz,dx:np.roll(np.roll(h,-int(round(dz/S)),0),-int(round(dx/S)),1)  # height at z+dz,x+dx
    see=np.zeros_like(h);front=np.zeros_like(h);k=0
    for d in(500,800,1100,1400,1800):
        for t in(-.35,-.15,0,.15,.35):
            dz,dx=-d*math.cos(t),d*math.sin(t);T=sh(dz,dx);ok=np.ones_like(h,bool)
            for u in np.linspace(.12,.92,9):ok&=sh(dz*u,dx*u)<(h+2.6)*(1-u)+(T+2.4)*u
            see+=ok;front+=T;k+=1
    see/=k;front/=k;up=h-front;aheadmax=np.max([sh(-d,0) for d in(50,100,150,200,250,300)],0)-h
    back=h-sh(150,0);gz,gx=np.gradient(h,S);sl=np.hypot(gz,gx)
    q=3*see+np.clip(up,-20,40)*.045-np.clip(aheadmax,0,10)*.12+np.clip(back,-4,4)*.05-(sl>.22)*1.5-(sl>.3)*3
    q[bad]=-9
    # best trio-ish: a 300 m wide mean of the local best
    def best(z0,z1,oz,ox): # window origin offset in this turned frame
        j0=int(round((z0+oz+M)/S));j1=int(round((z1+oz+M)/S));i0=int(round((ox-650+M)/S));i1=int(round((ox+650+M)/S));w=q[j0:j1+1,i0:i1+1];p=np.sort(w.max(0))[-12:].mean();j,i=np.unravel_index(w.argmax(),w.shape);return p,(j+j0,i+i0)
    # in the turned frame map centre (900,-900) is array centre for both
    R=[]
    for oz in np.arange(-rng,rng+1,200.):
        for ox in np.arange(-rng,rng+1,200.):
            v=[];P=[]
            for z0,z1,w in((-900,-450,1.6),(380,980,1.),(1600,2040,.7)):
                b,p=best(z0+900,z1+900,oz,ox);v.append(b*w);P.append(p)
            # the road in must be drivable
            j0=int((-2900+900+oz+M)/S);j1=int((-600+900+oz+M)/S);i=int((ox+M)/S);st=np.min([sl[j0:j1,i+o].max() for o in range(-10,11,2)]);
            R.append((sum(v)-max(0,st-.25)*8,oz,ox,v,[(round(float(up[p]),0),round(float(see[p]),2),round(float(aheadmax[p]),0)) for p in P]))
    R.sort(key=lambda t:-t[0]);cur=[t for t in R if t[1]==0 and t[2]==0][0];print(key,'now %.2f'%cur[0],[round(v,1) for v in cur[3]],cur[4]);out=[]
    for t in R:
        if all(abs(t[1]-o[1])+abs(t[2]-o[2])>900 for o in out):out.append(t)
        if len(out)>5:break
    for t in out:print('  %.2f shift z%+d x%+d (true frame z%+d x%+d)'%(t[0],t[1],t[2],-t[1]*side,-t[2]*side),[round(v,1) for v in t[3]],t[4])
run('kas',-1,5000);run('uij',1,4000);run('zag',-1,6000)
