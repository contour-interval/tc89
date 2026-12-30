# the ground behind Playitas, eastern Cuba, turned by an angle: python3 cuba_ground.py LAT LON ANGLE
import math,numpy as np,sys
from PIL import Image,ImageDraw
from paths import tile,WORK
a=tile('N20W075');a=np.where(a<-60,-60,a);a=(a*2+np.roll(a,1,0)+np.roll(a,-1,0)+np.roll(a,1,1)+np.roll(a,-1,1))/6
K=111200;xs=np.arange(-1200,3201,20.);zs=np.arange(-4200,2401,20.);X,Z=np.meshgrid(xs,zs)
LA,LO,TH=float(sys.argv[1]),float(sys.argv[2]),math.radians(float(sys.argv[3]));U=X-1000;W=Z+1750
E_=-(U*math.cos(TH)-W*math.sin(TH));N_=U*math.sin(TH)+W*math.cos(TH)
r=(21-(LA+N_/K))*3600;c=((LO+E_/(K*math.cos(math.radians(LA))))+75)*3600
r0=np.clip(r.astype(int),0,3599);c0=np.clip(c.astype(int),0,3599);fr=np.clip(r-r0,0,1);fc=np.clip(c-c0,0,1)
h=a[r0,c0]*(1-fr)*(1-fc)+a[r0+1,c0]*fr*(1-fc)+a[r0,c0+1]*(1-fr)*fc+a[r0+1,c0+1]*fr*fc
gz,gx=np.gradient(h,20);t=np.clip(h/200,0,1);sh=np.clip(.62+(-gx+gz)*1.1,0,1);im=np.stack([sh*(130+120*t),sh*(170+40*t),sh*(110+80*t)],-1);im[h<=.6]=[30,70,120]
I=Image.fromarray(im.clip(0,255).astype('u1')).resize((884,1324));d=ImageDraw.Draw(I)
for z in range(-4000,2401,500):d.line((0,(z+4200)/5,880,(z+4200)/5),fill=(0,0,0));d.text((2,(z+4200)/5),str(z),fill=(255,255,0))
for x in range(-1000,3200,500):d.line(((x+1200)/5,0,(x+1200)/5,1320),fill=(0,0,0));d.text(((x+1200)/5+2,2),str(x),fill=(255,255,0))
for v in(20,60,100,150):
    m=(h>v);e=m^np.roll(m,1,0)|m^np.roll(m,1,1);yy,xx=np.nonzero(e)
    for y,x in zip(yy,xx):I.putpixel((min(883,int(x*4+2)),min(1323,int(y*4+2))),(90,40,20))
I.save(WORK/'cu.png');np.save(WORK/'cu_h.npy',h);print(h.min(),h.max(),np.percentile(np.hypot(gx,gz)[h>1],[50,90]))
