import math,json,base64,sys,numpy as np
from scipy.ndimage import gaussian_filter as gf,gaussian_filter1d as g1
from paths import WORK,tile
from cut import cut,draw
xs=np.arange(-1200,3201,20.);zs=np.arange(-4200,2401,20.);X,Z=np.meshgrid(xs,zs);nx,nz=len(xs),len(zs)
def pack(q):
    dd=np.diff(np.diff(q,axis=0,prepend=0),axis=1,prepend=0).ravel();z=np.where(dd>=0,2*dd,-2*dd-1);b=bytearray()
    for v in z.tolist():
        if v<255:b.append(v)
        else:b+=bytes((255,v&255,v>>8))
    return base64.b64encode(bytes(b)).decode()
class M:
    def __init__(s,h,bad=None):
        s.h=h;s.bad=np.zeros(h.shape,bool)if bad is None else bad;gz,gx=np.gradient(h,20);s.sl=np.hypot(gx,gz)
    def H(s,x,z):return float(s.h[min(nz-1,max(0,int(round((z+4200)/20)))),min(nx-1,max(0,int(round((x+1200)/20))))])
    def los(s,x,z,x2,z2):
        y=s.H(x,z)+2.4;y2=s.H(x2,z2)+1.6;n=max(6,int(math.hypot(x2-x,z2-z)/25));return all(s.H(x+(x2-x)*i/n,z+(z2-z)*i/n)<y+(y2-y)*i/n for i in range(1,n))
    def row(s,z0,z1,bands,d,d0=350,d1=1500,top=.2,near=0):
        out=[]
        for a,b in bands:
            best=None
            for z in range(z0,z1,40):
                for x in range(a,b,40):
                    j,i=int((z+4200)/20),int((x+1200)/20)
                    if s.bad[j,i]or s.sl[j,i]>top:continue
                    if max(s.H(x,z-d*q)-s.H(x,z)-q*.02 for q in(14,28,45))>1.2:continue
                    T=[(u,z-d*D)for D in range(d0,d1,190)for u in range(max(300,x-600),min(2100,x+601),200)];T=[t for t in T if -4100<t[1]<2300]
                    v=sum(s.los(x,z,*t)for t in T)/max(1,len(T))+min(.25,max(-.1,(s.H(x,z)-s.H(x,z+d*50))/30))-s.sl[j,i]*.4
                    if best is None or v>best[0]:best=(v,x,z,round(s.H(x,z)))
            out.append(best)
        print([(round(v,2),x,z,y)for v,x,z,y in out]);return[[x,z]for _,x,z,_ in out]
def flipR(F):return[[[2000-a,-1800-b]for a,b in q][::-1]for q in F]
def wood(thr,keep,seed,mask):
    n=gf(np.random.default_rng(seed).normal(size=(nz,nx)),3.6);n/=n.std();w=mask&(n>thr)
    for x,z in keep:w&=np.hypot(X-x,Z-z)>165
    return w
def out(ids,h,w,RR,FF,base,places,extra=None,ex2=None):
    a,b=ids;hh=np.round((h-base+300 if base!=300 else h)*10)if False else np.round(h*10)
    o={'X0':-1200,'Z0':-4200,'D':20,'nx':nx,'nz':nz,'base':base,'h':pack(hh.astype(int)),'w':base64.b64encode(np.packbits(w).tobytes()).decode(),'ridges':RR,'rot':1,'places':places}
    t={'X0':-1200,'Z0':-4200,'D':20,'nx':nx,'nz':nz,'base':base,'ridges':flipR(FF),'rot':3,'flip':a,'places':[[n,2000-x,-1800-z]for n,x,z in places]}
    o.update(extra or{});t.update(ex2 or{});return{a:o,b:t}
R={}
which=sys.argv[1]
if which in('hok','all'):
    h=cut('N45E141',45,141,45.434,141.850,135,2050,2)
    # the survey draws this coast in steps of 250 m: a straight beach stands there
    s=np.array([zs[np.max(np.nonzero(h[:,i]<=1)[0][zs[np.nonzero(h[:,i]<=1)[0]]<-1500])]for i in range(nx)]);s=g1(s,11,mode='nearest')-15
    d=Z-s[None,:];sea=d<=0
    g=np.maximum(h,1);k=np.clip((d-30)/260,0,1);g=np.where(d<300,np.minimum(.35+d*.022,g)*(1-k)+g*k,g);g=gf(g,1.0);h=np.where(sea,0,np.maximum(g,.35))
    m=M(h,sea|(d<120));print('shore',s[::20].astype(int))
    B=[(560,840),(900,1140),(1220,1520)]
    R0=m.row(-1100,-840,B,1);R1=m.row(-420,120,[(500,820),(960,1180),(1300,1640)],1);R2=m.row(500,1100,[(420,820),(880,1200),(1280,1700)],1)
    F0=m.row(-420,-200,[(420,820),(860,1200),(1240,1640)],-1,d0=300,d1=1200,top=.5);F1=m.row(-1000,-560,B,-1,d0=300,d1=1100,top=.3)
    F2=[[x,int(s[int((x+1200)/20)])+40]for x in(720,980,1240)]
    keep=[p for q in(R0,R1,R2,F0,F1,F2)for p in q];w=wood(.75,keep,5,(~sea)&(d>260)&(h>12))
    SH=[round(v)for v in s[::2]];R.update(out(('hok','hos'),h,w,[R0,R1,R2],[F0,F1,F2],300,[['Masuhoro',-300,-1200],['Koetoi',2300,-1650]],{'sea':SH},{'sea':[-1800-v for v in SH[::-1]]}))
    draw(h,WORK/'a_hok.png',0,160,[(*p,(255,0,0))for q in(R0,R1,R2)for p in q]+[(*p,(255,255,0))for q in(F0,F1,F2)for p in q],w,10)
if which in('nor','all'):
    h=cut('N69E018',69,18,69.060,18.555,180,1750,1)
    rw=lambda x:-1000+(x-420)*.08;d=np.abs(Z-rw(X));on=(X>-640)&(X<1400);lv=float(np.median(h[on&(d<60)]));q=np.clip((190-d)/110,0,1)*np.clip((X+800)/160,0,1)*np.clip((1560-X)/160,0,1);h=h*(1-q)+lv*q;print('runway',lv)
    m=M(h)
    B=[(420,700),(800,1060),(1150,1450)]
    R0=m.row(-420,60,B,1);R1=m.row(420,900,[(420,760),(840,1160),(1220,1560)],1);R2=m.row(1250,1800,[(420,800),(860,1200),(1280,1700)],1)
    F0=m.row(420,960,[(420,760),(840,1160),(1220,1560)],-1,top=.3);F1=m.row(-360,240,B,-1,top=.3);F2=[[640,-900],[900,-890],[1180,-880]]
    keep=[p for q in(R0,R1,R2,F0,F1,F2)for p in q];w=wood(.35,keep,9,(d>330)&(h>lv+4))|wood(1.35,keep,4,d>330)
    b0=300;R.update(out(('brd','brs'),h,w,[R0,R1,R2],[F0,F1,F2],b0,[['Bardufoss',200,-1650],['Andselv',2200,-900]],{'strip':[-640,rw(-640),1400,rw(1400)]},{'strip':[600,-1800-rw(1400),2640,-1800-rw(-640)]}))
    draw(h,WORK/'a_nor.png',40,250,[(*p,(255,0,0))for q in(R0,R1,R2)for p in q]+[(*p,(255,255,0))for q in(F0,F1,F2)for p in q],w,10)
    # skyline by direction, in thousandths, from the whole tile
    A=tile('N69E018');K=111200
    def ring(a,b):
        o=[]
        for i in range(180):
            t=i/180*2*math.pi;mx=0
            for dd in range(a,b,60):
                n=850+math.cos(t)*dd;e=math.sin(t)*dd;r=int((70-(69.060+n/K))*3600);c=int((18.555+e/(K*math.cos(math.radians(69.06)))-18)*3600)
                if 0<=r<3601 and 0<=c<3601:mx=max(mx,(A[r,c]-lv-20-dd*dd/1.7e7)/dd)
            o.append(max(0,int(mx*1000)))
        return o
    json.dump([ring(3300,7000),ring(7000,30000)],open(WORK/'norsky.json','w'))
if which in('hok','all'):
    A=tile('N45E141');K=111200
    def ring2(a,b):
        o=[]
        for i in range(180):
            t=i/180*2*math.pi;mx=0;th=math.radians(135)
            for dd in range(a,b,60):
                U=math.sin(t)*dd;W=1150-math.cos(t)*dd;e=-(U*math.cos(th)-W*math.sin(th));n=U*math.sin(th)+W*math.cos(th);r=int((46-(45.434+n/K))*3600);c=int((141.85+e/(K*math.cos(math.radians(45.43)))-141)*3600)
                if 0<=r<3601 and 0<=c<3601 and A[r,c]>4:mx=max(mx,(A[r,c]-60-dd*dd/1.7e7)/dd)
            o.append(max(0,int(mx*1000)))
        return o
    json.dump([ring2(3300,7000),ring2(7000,26000)],open(WORK/'hoksky.json','w'))
p=WORK/'new3.json'
import os
o=json.load(open(p))if os.path.exists(p)else{};o.update(R);json.dump(o,open(p,'w'));print({k:len(json.dumps(v))for k,v in o.items()},'wood',{k:1 for k in R})
