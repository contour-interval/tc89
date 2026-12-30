# the Märkisches Viertel: from the traced map to classes on a 4 m grid, building outlines with heights, and the Wall
import cv2,numpy as np,math,json,base64,sys
from paths import HERE,WORK
C_=np.load(HERE/'berlin_classes.npz');b,road,water,park,green,site=[C_[k].copy() for k in('b','road','water','park','green','site')]
A=cv2.imread(str(HERE/'berlin_map.webp')).astype(int);H,W=b.shape;S=.7255
# the frame: pixel -> metres is linear enough here
x0,z0,x1,z1=-13.15,862.84,1936.0,-1210.54;px2=lambda X,Y:(x0+(x1-x0)*Y/H,z0+(z1-z0)*X/W);inv=lambda x,z:((z-z0)/(z1-z0)*W,(x-x0)/(x1-x0)*H)
u=lambda m:m.astype(np.uint8)
sm=lambda pts:np.array([[p[0]/.6,p[1]/.6] for p in pts],np.int32)
# the border: the railway line, traced by eye. West of it the Wall, east of it seventy metres of cleared sand
rail=sm([(1716,440),(1690,560),(1640,720),(1590,860),(1535,985),(1450,1115),(1365,1240),(1270,1360),(1180,1478),(1090,1600),(1060,1640)])
strip=np.zeros((H,W),np.uint8);cv2.polylines(strip,[rail+np.array([62,12])],False,1,110)
east=np.zeros((H,W),np.uint8);cv2.fillPoly(east,[np.vstack([rail+np.array([-6,0]),[[0+W,H],[W,0]]]).astype(np.int32)],1)
strip&=east
b[strip>0]=0;park[strip>0]=0;green[strip>0]=0;road[(strip>0)]=0;water[strip>0]=0
# built since 1989: a discount shop and its car park, and the shops by the crossing
for q in([(1335,590),(1385,585),(1380,660),(1330,665)],[(1240,1255),(1300,1255),(1300,1295),(1240,1295)],[(1525,1245),(1575,1245),(1575,1285),(1525,1285)]):cv2.fillPoly(b,[sm(q)],0)
# where the shopping street is being rebuilt today there was a shopping street
s2=np.zeros((H,W),np.uint8);cv2.fillPoly(s2,[sm([(556,1118),(598,1115),(603,1212),(562,1216)]),sm([(606,1114),(644,1111),(645,1207),(611,1211)])],1);b|=s2
n,lab,st,cen=cv2.connectedComponentsWithStats(b,connectivity=4)
rng=np.random.RandomState(7);P=[];mask=np.zeros_like(b)
def ring(m,y,x,hh,ww):
    y0_,x0_=max(0,y-9),max(0,x-9);sub=A[y0_:y+hh+9,x0_:x+ww+9];mm=lab[y0_:y+hh+9,x0_:x+ww+9]==m;d=cv2.dilate(u(mm),np.ones((13,13),np.uint8))-cv2.dilate(u(mm),np.ones((5,5),np.uint8));q=sub[d>0];return np.median(q,0) if len(q) else np.array([223]*3)
def trace(m,ox,oy,a,eps):
    m=cv2.copyMakeBorder(u(m),3,3,3,3,cv2.BORDER_CONSTANT);big=cv2.resize(m.astype(np.float32),None,fx=3,fy=3,interpolation=cv2.INTER_LINEAR);big=u(cv2.GaussianBlur(big,(7,7),0)>.5)
    cs,_=cv2.findContours(big,cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_NONE)
    if not cs:return None
    c=max(cs,key=cv2.contourArea);p=cv2.boxPoints(cv2.minAreaRect(c)) if a<330 else cv2.approxPolyDP(c,eps*3,True)[:,0]
    if len(p)<3:return None
    return [[ox-3+q[0]/3,oy-3+q[1]/3] for q in p]
cnt={}
for i in range(1,n):
    a=st[i,4]*S*S
    if a<42:continue
    x,y,ww,hh=st[i,:4];bb,gg,rr=ring(i,y,x,hh,ww);mx,mz=px2(*cen[i])
    if a<330:kind='h' if a>=75 else 's'
    elif rr>248 and gg>248 and bb<240:kind='k'                       # schools stand on yellow
    elif rr>228 and gg<226 and bb>225 or (mz<-560 and mx<1010):kind='i'  # works on lilac
    elif rr>245 and gg<225:kind='m'                                 # shops on pink
    elif 1150<mx<1560 and 60<mz<330:kind='m'
    else:kind='r' if a>420 or True else 'h'
    cnt[kind]=cnt.get(kind,0)+1
    m=lab[y:y+hh,x:x+ww]==i
    if kind=='r' and a>900: # the long blocks climb and drop by a few floors along their length
        k=int(round(a/620));ys,xs=np.nonzero(m);pts=np.c_[xs,ys].astype(np.float32);cv2.setRNGSeed(5);_,lb,cc=cv2.kmeans(pts,k,None,(3,40,.5),3,cv2.KMEANS_PP_CENTERS);parts=[]
        for q in range(k):
            t=np.zeros_like(m);t[ys[lb[:,0]==q],xs[lb[:,0]==q]]=True;t=(cv2.dilate(u(t),np.ones((3,3),np.uint8))>0)&m;parts.append(t)
    else:parts=[m]
    north=mx<560;mid=560<=mx<1180 and -420<mz<330;base=6 if a<900 else 11 if north else 7 if mid else 13
    if kind=='r' and ww*S>150 and hh*S<45:base=6
    step=rng.randint(0,5)
    for q,t in enumerate(parts):
        p=trace(t,x,y,a,1.5 if a>400 else 2)
        if not p:continue
        pm=[px2(*v) for v in p];ar=sum(pm[j][0]*pm[(j+1)%len(pm)][1]-pm[(j+1)%len(pm)][0]*pm[j][1] for j in range(len(pm)))/2
        if abs(ar)<30:continue
        if ar<0:pm=pm[::-1];p=p[::-1]
        fl={'s':1,'h':2,'k':3,'i':3,'m':3}.get(kind) or max(4,min(17,base+[0,2,3,1,-1,0,3,-2][(q*3+step)%8]))
        P.append([kind,fl]+[c for v in pm for c in(round(v[0]),round(v[1]))]);cv2.fillPoly(mask,[np.round(np.array(p)).astype(np.int32)],1)
print(len(P),cnt,sum(len(p)-2 for p in P)//2)
# four-metre classes: 0 paving, 1 road, 2 car park, 3 grass, 4 water, 5 building, 6 the Wall, 7 raked sand
D=4;NX,NZ=480,516;ox,oz=0,-1206;T=np.zeros((NZ,NX),np.uint8)
wall=rail+np.array([-14,-4]);wm=[px2(*v) for v in wall]
def frac(m,x,z):
    X,Y=inv(x,z);X=int(X);Y=int(Y);q=m[max(0,Y-3):Y+3,max(0,X-3):X+3];return q.mean() if q.size else 0
for j in range(NZ):
    for i in range(NX):
        x,z=ox+(i+.5)*D,oz+(j+.5)*D
        T[j,i]=5 if frac(mask,x,z)>.45 else 1 if frac(road,x,z)>.4 else 4 if frac(water,x,z)>.5 else 7 if frac(strip,x,z)>.5 else 2 if frac(park,x,z)>.5 else 3 if frac(green,x,z)>.5 else 0
# the Wall: a line of posts, with the holes that were blown in it. Roads first
L=[];acc=0;holes=[]
for k in range(len(wm)-1):
    (ax,az),(bx,bz)=wm[k],wm[k+1];l=math.hypot(bx-ax,bz-az)
    for t in np.arange(0,l,2):L.append((ax+(bx-ax)*t/l,az+(bz-az)*t/l))
L=[p for p in L if 0<p[0]<1920 and oz<p[1]<oz+NZ*D]
def cut(p):holes.append(p)
near=lambda x:min(L,key=lambda p:abs(p[0]-x))
for x in(1000,1172,1335,1483,1640,1800,860):cut(near(x))
runs=[];cur=[]
for p in L:
    if min(math.hypot(p[0]-h[0],p[1]-h[1]) for h in holes)<(17 if True else 0):
        if len(cur)>4:runs.append(cur)
        cur=[];continue
    cur.append(p);i=int((p[0]-ox)/D);j=int((p[1]-oz)/D)
    if 0<=i<NX and 0<=j<NZ and T[j,i]!=5:T[j,i]=6
if len(cur)>4:runs.append(cur)
for h in holes:
    for dx in range(-14,15,3):
        for dz in range(-14,15,3):
            i=int((h[0]+dx-ox)/D);j=int((h[1]+dz-oz)/D)
            if 0<=i<NX and 0<=j<NZ and T[j,i]==5:pass
wl=[[round(c,0) for p in ([r[0]]+r[12:-1:25]+[r[-1]]) for c in p] for r in runs]
# the streets as outlines, with the holes that labels and bus-stop signs left in them closed
rd=cv2.morphologyEx(road,cv2.MORPH_CLOSE,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(33,33)));keep=cv2.dilate(road,np.ones((3,3),np.uint8));skel=((rd>0)&(cv2.distanceTransform(1-road,cv2.DIST_L2,3)<13));rd=u((keep>0)|skel)&(1-mask);rd[strip>0]=0
rd=cv2.morphologyEx(rd,cv2.MORPH_OPEN,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(7,7)));rd=u(cv2.GaussianBlur(rd.astype(np.float32),(9,9),0)>.5)
cs,hi=cv2.findContours(rd,cv2.RETR_CCOMP,cv2.CHAIN_APPROX_NONE);RO=[]
for q in cs:
    if cv2.contourArea(q)*S*S<130:continue
    a=cv2.approxPolyDP(q,1.5,True)[:,0]
    if len(a)>2:RO.append(','.join(str(int(round(c))) for v in a for c in px2(*v)))
print('road outlines',len(RO),sum(len(q) for q in RO))
for j in range(NZ):
    for i in range(NX):
        if T[j,i] in(0,2,3) and frac(rd,ox+(i+.5)*D,oz+(j+.5)*D)>.5:T[j,i]=1
# run lengths, a byte each: class in the top three bits
fl=T.ravel();by=bytearray();i=0
while i<len(fl):
    j=i
    while j<len(fl) and fl[j]==fl[i] and j-i<32:j+=1
    by.append(int(fl[i])<<5|(j-i-1));i=j
out={'D':D,'nx':NX,'nz':NZ,'x0':ox,'z0':oz,'c':base64.b64encode(bytes(by)).decode(),'b':';'.join(p[0]+str(p[1])+','+','.join(str(int(v)) for v in p[2:]) for p in P),'roads':';'.join(RO),'holes':[[int(h[0]),int(h[1])] for h in holes],'wall':[[int(v) for v in r] for r in wl]}
json.dump(out,open(WORK/'berlin_city.json','w'));np.save(WORK/'berlin_T.npy',T);print('classes',len(out['c']),'outlines',len(out['b']),'wall runs',len(wl),np.bincount(fl))
pal=np.array([[205,210,210],[80,80,80],[225,225,225],[150,195,160],[200,160,110],[60,60,150],[0,0,255],[140,200,230]],np.uint8);v=pal[T][::-1];v=np.rot90(v[::-1],0);cv2.imwrite(str(WORK/'T.png'),cv2.resize(np.transpose(pal[T][::-1],(1,0,2)),None,fx=2.4,fy=2.4,interpolation=cv2.INTER_NEAREST))
