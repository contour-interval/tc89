# the pass north of Afabet and its road
import gzip,json,math,numpy as np,heapq,base64
from paths import WORK,tile
from PIL import Image,ImageDraw
a=tile('N16E038')
for _ in range(1):a=(a*2+np.roll(a,1,0)+np.roll(a,-1,0)+np.roll(a,1,1)+np.roll(a,-1,1))/6
TILE=a.copy();K=111200;xs=np.arange(-1200,3201,20.);zs=np.arange(-4200,2401,20.);X,Z=np.meshgrid(xs,zs);PLA,PLO=16.2721,38.65952
la=PLA+(-150)/K;lo=PLO-1000/(K*math.cos(math.radians(PLA)))
TH=math.radians(-29);U=X-1000;W=Z+150 # turn the map so that the defile runs straight at the pass
E_=U*math.cos(TH)-W*math.sin(TH);N_=-(U*math.sin(TH)+W*math.cos(TH))
r=(17-(PLA+N_/K))*3600;c=((PLO+E_/(K*math.cos(math.radians(PLA))))-38)*3600;r0=r.astype(int);c0=c.astype(int);fr=r-r0;fc=c-c0
h=a[r0,c0]*(1-fr)*(1-fc)+a[r0+1,c0]*fr*(1-fc)+a[r0,c0+1]*(1-fr)*fc+a[r0+1,c0+1]*fr*fc
gz,gx=np.gradient(h,20);sl=np.hypot(gx,gz);print('range',h.min(),h.max(),'pass height',h[int((-150+4200)/20),int(2200/20)],'slope p50 p90',np.percentile(sl,50),np.percentile(sl,90))
nz,nx=h.shape
def path(s,t):
    D=np.full(h.shape,1e18);P={};D[s]=0;q=[(0,s)]
    while q:
        d,(j,i)=heapq.heappop(q)
        if (j,i)==t:break
        if d>D[j,i]:continue
        for dj,di in((0,1),(0,-1),(1,0),(-1,0),(1,1),(1,-1),(-1,1),(-1,-1)):
            v,u=j+dj,i+di
            if 0<=v<nz and 0<=u<nx:
                l=20*math.hypot(dj,di);g=abs(h[v,u]-h[j,i])/l;w=l*(1+(g/.07)**2+(sl[v,u]/.3)**2)
                if d+w<D[v,u]:D[v,u]=d+w;P[v,u]=(j,i);heapq.heappush(q,(d+w,(v,u)))
    o=[t]
    while o[-1]!=s:o.append(P[o[-1]])
    return o[::-1],D[t]
ps=(int((-150+4200)/20),110)
best=min((path((2,i),ps) for i in range(20,200,12)),key=lambda q:q[1]);south=min((path(ps,(nz-3,i)) for i in range(20,200,12)),key=lambda q:q[1])
R=best[0]+south[0][1:];pts=np.array([[xs[i],zs[j]] for j,i in R])
for _ in range(6):pts[1:-1]=(pts[:-2]+2*pts[1:-1]+pts[2:])/4
np.save(WORK/'af_road.npy',pts);np.save(WORK/'af_h.npy',h);print(la,lo,len(pts),pts[::25].round())
t=(h-h.min())/np.ptp(h);sh=np.clip(.62+(-gx+gz)*1.1,0,1);im=np.stack([sh*(120+130*t),sh*(170+40*t),sh*(110+60*t)],-1).clip(0,255).astype('uint8');I=Image.fromarray(im).resize((nx*4,nz*4));d=ImageDraw.Draw(I)
d.line([((x+1200)/5,(z+4200)/5) for x,z in pts],fill=(200,30,20),width=3)
for z in range(-4000,2401,500):d.line((0,(z+4200)/5,880,(z+4200)/5),fill=(0,0,0));d.text((2,(z+4200)/5),str(z),fill=(0,0,200))
for x in range(-1000,3200,500):d.line(((x+1200)/5,0,(x+1200)/5,1320),fill=(0,0,0));d.text(((x+1200)/5+2,2),str(x),fill=(0,0,200))
I.save(WORK/'af2.png')

json.dump(dict(h=np.round(h,1).tolist(),road=pts.tolist()),open(WORK/'af.json','w'))
# firing points: standable ground that sees much of the road below
H=lambda x,z:h[min(nz-1,max(0,int(round((z+4200)/20)))),min(nx-1,max(0,int(round((x+1200)/20))))]
def los(x,z,x2,z2):
    y=H(x,z)+2.4;y2=H(x2,z2)+2;n=max(6,int(math.hypot(x2-x,z2-z)/25))
    return all(H(x+(x2-x)*i/n,z+(z2-z)*i/n)<y+(y2-y)*i/n for i in range(1,n))
def look(z0,z1,x0,x1,d0,d1,sgn):
    o=[]
    for z in range(z0,z1,40):
        for x in range(x0,x1,40):
            j,i=int((z+4200)/20),int((x+1200)/20)
            if sl[j,i]>.3:continue
            seg=[p for p in pts if d0<sgn*(z-p[1])<d1];v=[los(x,z,*p) for p in seg];o.append((sum(v)/len(v),x,z,round(H(x,z)-H(*pts[np.argmin(abs(pts[:,1]-z))]))))
    o.sort(reverse=True);return o[:14]
for nm,a in(('row0',(-900,-420,300,1900)),('row1',(-330,60,300,1900)),('row2',(400,1000,300,1900))):print(nm,look(*a,250,1500,1))
def pack(q):
    d=np.diff(np.diff(q,axis=0,prepend=0),axis=1,prepend=0).ravel();z=np.where(d>=0,2*d,-2*d-1);b=bytearray()
    for v in z.tolist():
        if v<255:b.append(v)
        else:b+=bytes((255,v&255,v>>8))
    return base64.b64encode(bytes(b)).decode()
# a graded road: level the ground across it, and ease its gradient
rz=np.array([p[1] for p in pts]);ri=np.array([H(*p) for p in pts]);
for _ in range(14):ri[1:-1]=(ri[:-2]+2*ri[1:-1]+ri[2:])/4
for j in range(nz):
    for i in range(nx):
        x,z=xs[i],zs[j];k=np.argmin((pts[:,0]-x)**2+(pts[:,1]-z)**2);d=math.hypot(pts[k,0]-x,pts[k,1]-z)
        if d<46:w=max(0,min(1,(46-d)/26));h[j,i]=h[j,i]*(1-w)+ri[k]*w
def floor(z):
    k=np.argmin(abs(pts[:,1]-z));x0,y0=pts[k,0],H(pts[k,0],z);l=r_=0
    while l<420 and H(x0-l-20,z)-y0<32:l+=20
    while r_<420 and H(x0+r_+20,z)-y0<32:r_+=20
    return [round(x0+(r_-l)/2),max(45,round((l+r_)/2))]
axis=[floor(-4200+100*i) for i in range(67)];print([w for _,w in axis])
def pick(z0,z1,x0,x1,d0=250,d1=1500,s=1,top=.42):
    best=None
    for z in range(z0,z1,20):
        for x in range(x0,x1,20):
            j,i=int((z+4200)/20),int((x+1200)/20);k=np.argmin((pts[:,0]-x)**2+(pts[:,1]-z)**2);off=math.hypot(pts[k,0]-x,pts[k,1]-z)
            if sl[j,i]>top or off<45:continue
            seg=[p for p in pts[::2] if d0<s*(z-p[1])<d1];v=sum(los(x,z,*p) for p in seg)/len(seg);sc=v-abs(H(x,z)-ri[k]-45)/160-sl[j,i]*.5
            if best is None or sc>best[0]:best=(sc,x,z,round(v,2),round(H(x,z)-ri[k]),round(sl[j,i],2))
    return best
RR=[]
for nm,rows in(('0',[(-860,-480,560,860),(-700,-400,900,1060),(-760,-440,1080,1340)]),('1',[(-300,-60,560,840),(-420,-280,840,960),(-460,-180,1040,1320)]),('2',[(480,860,900,1180),(480,900,1180,1340),(480,860,1360,1700)])):
    q=[pick(*a) for a in rows];print(nm,q);RR.append([[p[1],p[2]] for p in q])
FF=[]
for nm,rows in(('b0',[(-300,40,560,860),(-300,40,880,1140),(-300,60,1160,1460)]),('b1',[(-1500,-1050,560,900),(-1500,-1050,920,1100),(-1500,-1050,1120,1420)]),('b2',[(-2900,-2400,800,1080),(-2900,-2400,1080,1220),(-2900,-2400,1240,1500)])):
    q=[pick(*a,200,1300,-1 if nm!='b0' else -1,.5) for a in rows];print(nm,q);FF.append([[2000-p[1],-1800-p[2]] for p in q][::-1])
base=math.floor(h.min());ds=[pts[0]]
for p in pts[1:]:
    if math.hypot(*(p-ds[-1]))>38:ds.append(p)
road=[[round(float(x)),round(float(z))] for x,z in ds];o={'X0':-1200,'Z0':-4200,'D':20,'nx':len(xs),'nz':len(zs),'base':base,'h':pack(np.round((h-base)*10).astype(int)),'w':base64.b64encode(np.packbits(np.zeros(len(xs)*len(zs),bool)).tobytes()).decode(),'ridges':RR,'rot':1,'axis':axis,'road':road,'places':[['Adi Shirum',1150,120],['Afabet road',1300,1500]]}
ax2=[[2000-axis[int(round((-1800-z+4200)/100))][0],axis[int(round((-1800-z+4200)/100))][1]] if 0<=round((-1800-z+4200)/100)<67 else [2000-axis[-1 if -1800-z>2400 else 0][0],90] for z in range(-4200,2401,100)]
f_={'flip':'afa','rot':3,'ridges':FF,'axis':ax2,'road':[[2000-x,-1800-z] for x,z in road][::-1],'places':[[n,2000-x,-1800-z] for n,x,z in o['places']]}
json.dump({'afa':o,'afs':{k:v for k,v in o.items() if k not in('h','w')}|f_},open(WORK/'afg.json','w'));print(len(road),[len(o['h'])],FF)
sky=[]
def el(x,z):
    U=x-1000;W=z+150;E=U*math.cos(TH)-W*math.sin(TH);N=-(U*math.sin(TH)+W*math.cos(TH));r=(17-(PLA+N/K))*3600;c=((PLO+E/(K*math.cos(math.radians(PLA))))-38)*3600
    return TILE[int(r),int(c)] if 0<=r<3600 and 0<=c<3600 else None
for lay in((2600,5200),(5200,9000),(9000,16000)):
    row=[]
    for dg in range(0,360,3):
        t=math.radians(dg);b=0
        for R in range(lay[0],lay[1],90):
            e=el(1000+math.sin(t)*R,-900-math.cos(t)*R)
            if e is None:break
            b=max(b,(e-el(1000,-900)-R*R/1.7e7)/R)
        row.append(round(b*1000))
    sky.append(row)
json.dump(sky,open(WORK/'afsky.json','w'))
