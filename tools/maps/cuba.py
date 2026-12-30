from paths import HERE,WORK
import math,json,base64,numpy as np
from scipy.ndimage import gaussian_filter as gf
h=None
import runpy,sys
sys.argv=['x','20.0650','-74.4905','0']
src=open(HERE/'cuba_ground.py').read().replace('W=Z+1750','W=Z+2050');exec(src)
xs=np.arange(-1200,3201,20.);zs=np.arange(-4200,2401,20.);nz,nx=h.shape
# the survey draws the coast in square steps: ease the shoreline, then keep the sea level
sea=gf((h<=1).astype(float),2.2)>.5
import scipy.ndimage as nd
lab,k=nd.label(sea);big=np.argmax(np.bincount(lab.ravel())[1:])+1;sea=lab==big
d=nd.distance_transform_edt(~sea)*20
g=np.where(h<1,1,h);g=np.where(d<130,np.minimum(g,.35+d*.03+np.maximum(0,g-6)*np.clip((d-20)/110,0,1)),g);g=gf(g,.8);g[sea]=0;h=np.where(sea,0,np.maximum(g,.35))
H=lambda x,z:float(h[min(nz-1,max(0,int(round((z+4200)/20)))),min(nx-1,max(0,int(round((x+1200)/20))))])
gz,gx=np.gradient(h,20);sl=np.hypot(gx,gz)
shore=[ -4200+20*int(np.max(np.nonzero(sea[:,i])[0])) if sea[:,i].any() else -4200 for i in range(nx)]
print('shore z',{int(xs[i]):shore[i] for i in range(60,nx,10)})
for x in range(300,2001,200):print(x,[round(H(x,z)) for z in range(-2000,2001,200)])
def los(x,z,x2,z2,y0=2.4,y1=1.6):
    y=H(x,z)+y0;y2=H(x2,z2)+y1;n=max(6,int(math.hypot(x2-x,z2-z)/25))
    return all(H(x+(x2-x)*i/n,z+(z2-z)*i/n)<y+(y2-y)*i/n for i in range(1,n))
def cand(z0,z1,x0,x1,s,d0=350,d1=1500,top=.2):
    o=[]
    for z in range(z0,z1,40):
        for x in range(x0,x1,40):
            j,i=int((z+4200)/20),int((x+1200)/20)
            if sea[j,i] or sl[j,i]>top:continue
            T=[(X_,z-s*D) for D in range(d0,d1,190) for X_ in range(max(300,x-600),min(2100,x+601),200)]
            T=[t for t in T if -4100<t[1]<2300];see=sum(los(x,z,*t) for t in T)/max(1,len(T));back=H(x,z)-H(x,z+s*50)
            o.append((see+min(.25,max(-.1,back/30))-sl[j,i]*.4,x,z,round(see,2),round(H(x,z)),round(back,1)))
    o.sort(reverse=True);return o
def row(z0,z1,bands,s,**k):
    out=[]
    for a,b in bands:out.append(cand(z0,z1,a,b,s,**k)[0])
    return out
B=[(600,860),(900,1120),(1180,1460)]
R0=row(-1240,-800,B,1);R1=row(-60,460,[(420,820),(860,1200),(1240,1640)],1);R2=row(1000,1500,[(500,900),(940,1200),(1360,1700)],1)
for q in(R0,R1,R2):print([tuple(np.round(v,2) for v in p) for p in q])
# the attacker's rows are read from the sea: his first line is the beach itself
A2=[(max(700,0),0)]
F0=row(-120,260,[(420,820),(860,1200),(1240,1640)],-1);F1=row(-860,-560,[(640,860),(900,1140),(1180,1460)],-1,d0=400,d1=1100,top=.3)
F2=[]
for x in(720,960,1240):
    i=int((x+1200)/20);F2.append((0,x,shore[i]+40))
for q in(F0,F1,F2):print([tuple(np.round(v,2) for v in p) for p in q])
RR=[[[int(p[1]),int(p[2])] for p in q] for q in(R0,R1,R2)]
FF=[[[2000-int(p[1]),-1800-int(p[2])] for p in q][::-1] for q in(F0,F1,F2)]
print(RR,FF)
# palms and plantain in the wet valley floor, thorn on the lower slopes
rng=np.random.default_rng(3);n1=gf(rng.normal(size=h.shape),3.2);n1/=n1.std();w=(~sea)&(d>110)&((h<34)&(n1>1.15)|(h>34)&(n1>1.5)&(sl<.4))
for q in RR+[[[2000-a,-1800-b] for a,b in r] for r in FF]:
    for x,z in q:
        zz,xx=np.mgrid[0:nz,0:nx];w&=np.hypot(xs[xx]-x,zs[zz]-z)>170
print('wood %.1f%%'%(100*w.mean()))
def pack(q):
    dd=np.diff(np.diff(q,axis=0,prepend=0),axis=1,prepend=0).ravel();z=np.where(dd>=0,2*dd,-2*dd-1);b=bytearray()
    for v in z.tolist():
        if v<255:b.append(v)
        else:b+=bytes((255,v&255,v>>8))
    return base64.b64encode(bytes(b)).decode()
SH=[round(v) for v in np.array(shore)[::2]]
o={'X0':-1200,'Z0':-4200,'D':20,'nx':nx,'nz':nz,'base':300,'h':pack(np.round(h*10).astype(int)),'w':base64.b64encode(np.packbits(w).tobytes()).decode(),'ridges':RR,'rot':1,'sea':SH,'places':[['Cajobabo',1650,150],['Playitas',820,-1800]]}
t={'X0':-1200,'Z0':-4200,'D':20,'nx':nx,'nz':nz,'base':300,'ridges':FF,'rot':3,'flip':'cba','sea':[-1800-v for v in SH[::-1]],'places':[['Cajobabo',350,-1950],['Playitas',1180,0]]}
json.dump({'cba':o,'cbs':t},open(WORK/'cuba.json','w'));print(len(o['h']),len(o['w']))
d2=ImageDraw.Draw(I:=Image.open(WORK/'cu.png'))
for q,c in((RR,(255,0,0)),([[[2000-a,-1800-b] for a,b in r] for r in FF],(255,255,0))):
    for r in q:
        for x,z in r:d2.ellipse([(x+1200)/5-5,(z+4200)/5-5,(x+1200)/5+5,(z+4200)/5+5],outline=c,width=3)
yy,xx=np.nonzero(w)
for y,x in zip(yy,xx):d2.point([(x*4+1,y*4+1),(x*4+2,y*4+2)],fill=(0,60,0))
I.save(WORK/'cu.png')
