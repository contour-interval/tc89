# general cutter: python3 cut.py N45E141 LA0 LO0 lat lon TH zref out scale
import math,numpy as np,sys
from paths import tile
from PIL import Image,ImageDraw
def cut(f,LA0,LO0,LA,LO,TH,zr,sm=1):
    a=tile(f)
    for _ in range(sm):a=(a*2+np.roll(a,1,0)+np.roll(a,-1,0)+np.roll(a,1,1)+np.roll(a,-1,1))/6
    K=111200;xs=np.arange(-1200,3201,20.);zs=np.arange(-4200,2401,20.);X,Z=np.meshgrid(xs,zs);TH=math.radians(TH);U=X-1000;W=Z+zr
    E_=-(U*math.cos(TH)-W*math.sin(TH));N_=U*math.sin(TH)+W*math.cos(TH)
    r=(LA0+1-(LA+N_/K))*3600;c=((LO+E_/(K*math.cos(math.radians(LA))))-LO0)*3600
    r0=np.clip(r.astype(int),0,3599);c0=np.clip(c.astype(int),0,3599);fr=np.clip(r-r0,0,1);fc=np.clip(c-c0,0,1)
    return a[r0,c0]*(1-fr)*(1-fc)+a[r0+1,c0]*fr*(1-fc)+a[r0,c0+1]*(1-fr)*fc+a[r0+1,c0+1]*fr*fc
def draw(h,out,lo,hi,pts=(),w=None,step=20):
    gz,gx=np.gradient(h,20);t=np.clip((h-lo)/(hi-lo),0,1);sh=np.clip(.62+(-gx+gz)*1.6,0,1);im=np.stack([sh*(110+140*t),sh*(170+40*t),sh*(110+80*t)],-1);im[h<=.6]=[30,70,120]
    if w is not None:im[w]*=.6
    I=Image.fromarray(im.clip(0,255).astype('u1')).resize((663,993));d=ImageDraw.Draw(I);S=663/4400
    for z in range(-4000,2401,500):d.line((0,(z+4200)*S,663,(z+4200)*S),fill=(0,0,0));d.text((2,(z+4200)*S),str(z),fill=(255,255,0))
    for x in range(-1000,3200,500):d.line(((x+1200)*S,0,(x+1200)*S,993),fill=(0,0,0));d.text(((x+1200)*S+2,2),str(x),fill=(255,255,0))
    q=np.floor(h/step);e=(q!=np.roll(q,1,0))|(q!=np.roll(q,1,1));yy,xx=np.nonzero(e)
    for y,x in zip(yy,xx):I.putpixel((min(662,int(x*3+1)),min(992,int(y*3+1))),(90,40,20))
    for x,z,c in pts:d.ellipse([(x+1200)*S-4,(z+4200)*S-4,(x+1200)*S+4,(z+4200)*S+4],outline=c,width=2)
    I.save(out)
if __name__=='__main__':
    v=sys.argv;h=cut(v[1],*map(float,v[2:8]));draw(h,v[8],float(v[9]),float(v[10]),step=float(v[11]));print(h.min(),h.max())
