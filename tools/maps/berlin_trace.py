# reads buildings, roads, water and car parks off a picture of the OpenStreetMap map (work/map.png, zoom 17) and writes berlin_classes.npz
from paths import HERE,WORK
import cv2,numpy as np,math,json
A=cv2.imread(str(WORK/'map.png')).astype(int);M=np.load(WORK/'m.npy');X0,Y0=18020941,10990431;Z=256*2**17;H,W=M.shape
B,G,R=A[...,0],A[...,1],A[...,2]
def near(r,g,b,t=9):return (abs(R-r)<t)&(abs(G-g)<t)&(abs(B-b)<t)
K3=np.ones((3,3),np.uint8)
def u(m):return m.astype(np.uint8)
bld=near(217,208,201,8)&((R-B)>8)&((R-B)<24)
church=near(196,182,171,12);build2=near(199,199,180,8) # building sites on today's map
b=u(bld|church)
b=cv2.morphologyEx(b,cv2.MORPH_CLOSE,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(7,7)))
b=cv2.morphologyEx(b,cv2.MORPH_OPEN,np.ones((5,5),np.uint8))
# labels punched holes in them: fill any hole smaller than a courtyard
n,lab,st,_=cv2.connectedComponentsWithStats(1-b,connectivity=4)
for i in range(1,n):
    if st[i,4]<260:b[lab==i]=1
b=cv2.erode(cv2.dilate(b,np.ones((9,9),np.uint8)),np.ones((9,9),np.uint8)) if False else b
road=near(255,255,255,7)|near(247,250,191,14)|near(252,214,164,14);road=cv2.morphologyEx(u(road),cv2.MORPH_CLOSE,np.ones((9,9),np.uint8));road=cv2.morphologyEx(road,cv2.MORPH_OPEN,np.ones((5,5),np.uint8))
water=cv2.morphologyEx(u(near(170,211,223,9)),cv2.MORPH_OPEN,np.ones((5,5),np.uint8));water=cv2.morphologyEx(water,cv2.MORPH_CLOSE,np.ones((15,15),np.uint8))
park=u(near(238,238,238,5)) # car parks
green=u((G-R>12)&(G-B>12)|near(238,240,213,8)|near(205,235,176,14))
green=cv2.medianBlur(green*255,15)//255;park=cv2.medianBlur(park*255,9)//255
np.savez_compressed(HERE/'berlin_classes.npz',b=b,road=road,water=water,park=park,green=green,site=u(build2))
# metres: x runs south, -z runs east
la0,lo0=52.61065,13.3565;KK=111200;C=math.cos(math.radians(la0))
def lon(X):return (X+X0)/Z*360-180
def lat(Y):return math.degrees(math.atan(math.sinh(math.pi*(1-2*(Y+Y0)/Z))))
def w(X,Y):return (la0-lat(Y))*KK,-(lon(X)-lo0)*KK*C
n,lab,st,cen=cv2.connectedComponentsWithStats(b,connectivity=4);out=[]
s2=.7255**2
for i in range(1,n):
    a=st[i,4]*s2
    if a<45:continue
    x,y,ww,hh=st[i,:4];m=u(lab[y:y+hh,x:x+ww]==i);m=cv2.copyMakeBorder(m,2,2,2,2,cv2.BORDER_CONSTANT)
    big=cv2.resize(m,None,fx=3,fy=3,interpolation=cv2.INTER_LINEAR);big=u(cv2.GaussianBlur(big.astype(np.float32),(7,7),0)>.5)
    cs,_=cv2.findContours(big,cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_NONE);c=max(cs,key=cv2.contourArea)
    eps=(1.6 if a>400 else 2.0)*3
    if a<330:
        r=cv2.minAreaRect(c);p=cv2.boxPoints(r)
    else:p=cv2.approxPolyDP(c,eps,True)[:,0]
    P=[w(x-2+q[0]/3,y-2+q[1]/3) for q in p]
    out.append((round(a),[[round(q[0],1),round(q[1],1)] for q in P]))
print(len(out),sum(len(p) for _,p in out),w(0,0),w(W,H));json.dump(out,open(WORK/'poly.json','w'))
vis=np.full((H,W,3),(200,205,205),np.uint8);vis[green>0]=(150,200,160);vis[park>0]=(225,225,225);vis[road>0]=(90,90,90);vis[water>0]=(210,170,120);vis[b>0]=(60,70,160);vis[build2]=(60,160,200)
cv2.imwrite(str(WORK/'vis.jpg'),cv2.resize(vis,None,fx=.6,fy=.6,interpolation=cv2.INTER_AREA))
