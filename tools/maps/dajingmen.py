# Yehuling: the real defile north-west of Zhangjiakou, with three galleries cut into its spurs for the defender's side and two for the attacker to face
import json,re,math,numpy as np,os,sys
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)));import paths;paths.start();LA,LO=map(float,sys.argv[1:3]) if len(sys.argv)>2 else (40.856,114.8753)
s=open(paths.HERE/'elevation_before_dajingmen.py').read();s=s.replace("'zjk':('edfcf67c-N40E114.hgt.gz',41,114,40.86,114.70,None,[])","'zjk':('edfcf67c-N40E114.hgt.gz',41,114,%s,%s,None,[('Dajingmen',40.8444,114.886),('Zhangjiakou',40.8365,114.884)])"%(LA,LO))
assert str(LA) in s;open('mkgeo.py','w').write(s)
i=s.index("SETS={");j=s.index("\nK=111200");m=re.search(r" 'zjk':\(.*\n",s).group(0)
cut=s.index("    ridges=search(H,at,clear,key);flip=None")
pre=s[:i]+"SETS={\n"+m+"}"+s[j:cut]
pre+='''
    # ---- galleries: pairs of mouths at the foot of a face that looks up the valley
    H1=lambda x,z,_H=H:_H(np.asarray(x,float),np.asarray(z,float)) if np.ndim(x)+np.ndim(z) else float(_H(np.array([float(x)]),np.array([float(z)]))[0])
    CUTS=[]
    def H(x,z):
        h=H1(x,z)
        for mx,mz,h0 in CUTS:
            u=np.abs(x-mx);v=z-mz;f=np.clip((v-22)/20,0,1)*np.clip((110-v)/45,0,1)*np.clip((60-u)/30,0,1);h=np.maximum(h,h0+30*f*(v>0)-1e4*(f<=0))
            g=np.clip((46-u)/20,0,1)*np.clip((v+70)/30,0,1)*np.clip((36-v)/12,0,1);h=h*(1-.97*g)+(h0)*.97*g   # the apron in front is levelled
        return h
    def clear2(x0,z0,h0,x1,z1,h1):
        px=x0[:,None]+(x1-x0)[:,None]*T;pz=z0[:,None]+(z1-z0)[:,None]*T;e0=H1(x0,z0)+h0;e1=H1(x1,z1)+h1
        return np.all(H1(px,pz)<e0[:,None]+(e1-e0)[:,None]*T,axis=1)
    def view(px,pz):
        tx=px+np.sin(B)*R;tz=pz-np.cos(B)*R;return clear2(np.full_like(tx,px),np.full_like(tz,pz),2.6,tx,tz,2.4).mean()
    FX,FZ=np.meshgrid(np.arange(-1200,3201,40.),np.arange(-4200,2401,40.));FH=H1(FX,FZ)
    def FLO(px,pz):
        i=int((px+1200)/40);j=int((pz+4200)/40);return FH[max(0,j-9):j+10,max(0,i-14):i+15].min()
    def pairs(z0,z1,near,mf=17,mr=11,mv=.1):
        c=[]
        for px in range(0,2101,30):
            for pz in range(z0,z1+1,30):
                a,b=H1(float(px),float(pz)),H1(float(px),float(pz+45));rise=b-a
                fl=abs(H1(float(px),float(pz-50))-a)
                if fl>mf or rise<mr or a-FLO(px,pz)>42:continue
                v=view(float(px),float(pz))
                if v>mv:c.append((3*v+min(rise,20)*.06-abs(px-near)/2600-fl*.02,px,pz,v,rise))
        c.sort(reverse=True);best=None
        for p in c[:160]:
            for q in c[:160]:
                if 120<=abs(q[1]-p[1])<=460 and q[1]>p[1] and abs(q[2]-p[2])<240 and 170<math.hypot(q[1]-p[1],q[2]-p[2])<480 and (best is None or p[0]+q[0]>best[0]):best=(p[0]+q[0],p,q)
        return best
    def build(bands,near):
        out=[]
        for z0,z1 in bands:
            b=pairs(z0,z1,near) or pairs(z0-80,z1+80,near,22,8,.06) or pairs(z0-120,z1+120,near,26,8,.03) or pairs(z0-250,z1+200,near,26,8,.03) or pairs(z0,z1,near,22,-4,.05) or pairs(z0-150,z1+150,near,40,-20,0);assert b,(z0,z1);_,p,q=b;near=(p[1]+q[1])/2;print('gallery',[tuple(round(float(v),2) for v in o) for o in(p,q)]);out.append([[p[1],p[2]],[q[1],q[2]]])
        return out
    galA=build([(-900,-420),(120,480),(1200,1500)],900);galB=build([(-1440,-1100),(-2100,-1650)],900)
    for g_ in galA+galB:
        for mx,mz in g_:CUTS.append((mx,mz,float(H1(float(mx),float(mz)))))
    h=H(x,z)
    for mx,mz,_ in CUTS:wood&=~((np.abs(x-mx)<130)&(np.abs(z-mz)<200))
'''
post=s[cut:s.index("js='const GEOS='")]
post=post.replace("flip=search(","flip=search(",1)
post=post.replace("    for p in ridges:\n","""    def third(H,g):
        best=None
        for px in range(0,1901,30):
            for pz in range(min(g[0][1],g[1][1])-60,max(g[0][1],g[1][1])+90,30):
                if min(abs(px-g[0][0]),abs(px-g[1][0]))<120 or min(abs(px-g[0][0]),abs(px-g[1][0]))>420:continue
                if abs(H1(px,pz-40)-H1(px,pz+40))>22:continue
                if H1(px,pz)-FLO(px,pz)>42:continue
                v=view(float(px),float(pz))
                if best is None or v>best[0]:best=(v,px,pz)
        return [best[1],best[2]]
    ridges=[sorted(g+[third(H,g)]) for g in galA];print('lines',ridges)
    for p in ridges:\n""",1)
ns={};exec(compile(pre+post,'mk','exec'),ns);out=ns['out']
out['zjk']['gal']=ns['galA'];out['zjs']['gal']=[[[2000-a,-1800-b] for a,b in g][::-1] for g in ns['galB']]
# the floor of the pass, as an axis and half a width every hundred metres
h=ns['h'];cost=np.where(np.gradient(h,20)[1]**2+np.gradient(h,20)[0]**2>.02,60.,1.)+np.maximum(0,h-np.minimum.accumulate(h.min(1))[:,None])*.6
C_=cost[0].copy();C_[:]=cost[0];BK=[];N=h.shape[1]
for j in range(1,h.shape[0]):
    q=np.stack([np.concatenate([np.full(k,1e9),C_[:N-k]]) if k>=0 else np.concatenate([C_[-k:],np.full(-k,1e9)]) for k in(-2,-1,0,1,2)])+np.array([1.2,.4,0,.4,1.2])[:,None];b=q.argmin(0);BK.append(b);C_=q.min(0)+cost[j]
i_=int(C_.argmin());path=[i_]
for b in BK[::-1]:i_=i_-(int(b[i_])-2);path.append(i_)
path=path[::-1];ax=[]
for j in range(0,h.shape[0],5):
    i=path[j];l=r=i;ref=h[j,i]
    while l>0 and h[j,l-1]<ref+9:l-=1
    while r<N-1 and h[j,r+1]<ref+9:r+=1
    ax.append([round(-1200+20*(l+r)/2),round(10*(r-l))])
k=np.array([[1,2,3,2,1]])/9.;A=np.array(ax,float);A=np.stack([np.convolve(np.pad(A[:,q],2,'edge'),k[0],'valid') for q in(0,1)],1).round().astype(int).tolist();print('axis',A[::6])
out['zjk']['axis']=A;out['zjs']['axis']=[[2000-a,w] for a,w in A[int(0):]][::-1]
json.dump(out,open('yeh.json','w'));np.save('yeh_h.npy',ns['h'])
from PIL import Image,ImageDraw
h=ns['h'];gz,gx=np.gradient(h,20);sh=np.clip(.6-(gx*.7+gz*.7)*.9,0,1)*(.65+.35*(h-h.min())/np.ptp(h));im=Image.fromarray((sh*255).astype(np.uint8)).convert('RGB').resize((884,1324));d=ImageDraw.Draw(im);P=lambda x,z:((x+1200)/20*4,(z+4200)/20*4)
for k,c in((0,(255,80,60)),(1,(80,160,255))):
    for r in(ns['ridges'] if k==0 else [[[2000-a,-1800-b] for a,b in p] for p in ns['flip']]):
        for a,b in r:x,y=P(a,b);d.ellipse([x-5,y-5,x+5,y+5],fill=c)
for g in ns['galA']+ns['galB']:
    (a,b),(e,f)=g;d.line([P(a,b),P(e,f)],fill=(255,230,0),width=3)
for j,(q,w) in enumerate(A):
    x,y=P(q,-4200+100*j);d.line([(x-w/5,y),(x+w/5,y)],fill=(90,220,90))
im.save('yeh.png')
# the real mountains round it, for the horizon
a=ns['tile']('edfcf67c-N40E114.hgt.gz');K=111200;C=math.cos(math.radians(LA))
def el(x,z):
    r=(41-(LA-z/K))*3600;c=(LO+x/(K*C)-114)*3600
    return a[int(max(0,r)),int(c)] if r<3580 and 0<=c<3600 else None
sky=[]
for lay in((4600,11000),(11000,42000)):
    row=[]
    for d in range(0,360,3):
        t=math.radians(d);b=0
        for R in range(lay[0],lay[1],90):
            e=el(1000+math.sin(t)*R,-900-math.cos(t)*R)
            if e is None:break
            b=max(b,(e-el(1000,-900)-R*R/1.7e7)/R)
        row.append(round(b*1000))
    sky.append(row)
print('sky max',max(sky[0]),max(sky[1]));json.dump(sky,open('ysky.json','w'))
