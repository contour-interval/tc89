# Mandai and Bukit Timah, Singapore
import zlib,json,math,numpy as np,re
from paths import WORK,tile
a=tile('N01E103')
for _ in range(3):a=(a+np.roll(a,1,0)+np.roll(a,-1,0)+np.roll(a,1,1)+np.roll(a,-1,1))/5
K=111200;xs=np.arange(-1200,3201,20.);zs=np.arange(-4200,2401,20.);X,Z=np.meshgrid(xs,zs)
def cut(la,lo):
    r=(2-(la-Z/K))*3600;c=((lo+X/(K*math.cos(math.radians(la))))-103)*3600;r0=r.astype(int);c0=c.astype(int);fr=r-r0;fc=c-c0
    return a[r0,c0]*(1-fr)*(1-fc)+a[r0+1,c0]*fr*(1-fc)+a[r0,c0+1]*(1-fr)*fc+a[r0+1,c0+1]*fr*fc
best=None
for la in np.arange(1.56,1.80,.02):
    for lo in np.arange(103.45,103.72,.02):
        h=cut(la,lo);q=h[120:300,60:160];gz,gx=np.gradient(q,20);s=np.hypot(gx,gz);sc=-abs(np.ptp(q)-34)-300*max(0,np.percentile(s,97)-.11)-(q.min()<8)*50
        if best is None or sc>best[0]:best=(sc,la,lo,np.ptp(q),np.percentile(s,97))
print(best);_,la,lo,*_=best;h=cut(la,lo);base=math.floor(h.min())
import base64
def pack(q):
    d=np.diff(np.diff(q,axis=0,prepend=0),axis=1,prepend=0).ravel();z=np.where(d>=0,2*d,-2*d-1);b=bytearray()
    for v in z.tolist():
        if v<255:b.append(v)
        else:b+=bytes((255,v&255,v>>8))
    return base64.b64encode(bytes(b)).decode()
R=[[[770.5,-300],[1029.5,-330],[1281.5,-290]],[[763.5,190],[1015.5,160],[1295.5,210]],[[784.5,680],[1022.5,660],[1274.5,700]]]
F=[[[2000-x,-1800-z] for x,z in p][::-1] for p in([[749.5,-1560],[1001.5,-1590],[1267.5,-1550]],[[756.5,-1110],[1015.5,-1130],[1288.5,-1090]],[[763.5,-690],[1008.5,-720],[1274.5,-680]])][::-1]
o={'X0':-1200,'Z0':-4200,'D':20,'nx':len(xs),'nz':len(zs),'base':base,'h':pack(np.round((h-base)*10).astype(int)),'w':base64.b64encode(np.packbits(np.zeros(len(xs)*len(zs),bool)).tobytes()).decode(),'ridges':R,'ice':0,'rot':1,'places':[['Estate office',1420,1180]]}
json.dump({'sgp':o,'sgs':{k:v for k,v in o.items() if k not in('h','w')}|{'flip':'sgp','rot':3,'ridges':F,'places':[[n,2000-x,-1800-z] for n,x,z in o['places']]}},open(WORK/'sg.json','w'));print(la,lo,h.min(),h.max(),F)
