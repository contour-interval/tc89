# the six maps that moved after elevation.py had cut them. The same machinery, other places
# writes work/geo4.js, from which the six maps were copied into src/geo.js
import zlib,json,math,base64,numpy as np
from paths import tile,WORK
SETS={ # id: tile, tile north lat, west lon, origin lat, origin lon, height above which it is wooded, places
 'fulda':('a025703a-N50E009.hgt.gz',51,9,50.720,9.915,440,[('Rasdorf',50.720,9.898),('Point Alpha',50.716,9.932),('Geisa',50.716,9.951)]),
 'graf':('f1933d84-N49E011.hgt.gz',50,11,49.700,11.815,None,[]),
 'sib':('5d6ccaf7-N52E009.hgt.gz',53,9,52.055,9.915,215,[('Sibbesse',52.056,9.901)]),
 'hohne':('5d6ccaf7-N52E009.hgt.gz',53,9,52.800,9.880,None,[]),
 'uij':('171c74ea-N37E127.hgt.gz',38,127,37.830,127.055,230,[('Deokjeong',37.843,127.061)]),
 'golan':('e8482f20-N33E035.hgt.gz',34,35,33.170,35.785,None,[('Hermonit',33.1857,35.7936),('Booster',33.1489,35.8075)]),
 # the Ussuri at Zhenbao: Chinese bluffs in the west, frozen marsh and the river, the Soviet shore in the east
 'zhen':('72332806-N46E133.hgt.gz',47,133,46.494,133.8097,60,[('Zhenbao',46.4858,133.8436)]),
 # Punjab plain east of Sialkot, dead flat, so canal banks are drawn in by hand
 'sial':('184b56e6-N32E074.hgt.gz',33,74,32.365,74.700,None,[('Chawinda',32.3442,74.7050)]),
 # the Kalix line: the enemy comes from Finland, in the east
 'kalix':('7bd7aff6-N65E023.hgt.gz',66,23,65.890,23.150,None,[]),
 # Angola: the high ground east of the Cuito river, Cuban line facing east, South Africans coming west
 'cui':('ee48d357-S16E019.hgt.gz',-15,19,-15.232,19.338,None,[]),
 # Kuwait: desert rises between Mutla ridge and Al Jahra, the enemy comes from the north
 'kuw':('f5aca610-N29E047.hgt.gz',30,47,29.388,47.702,None,[]),
 # Mehran at the foot of the Zagros: Iran faces west, so the playable side is the flipped one
 'mhx':('5ca2d1be-N33E046.hgt.gz',34,46,33.154,46.1747,None,[]),
 # III German Corps, the hills by Rotenburg an der Fulda
 'kas':('370a3bae-N51E009.hgt.gz',52,9,51.054,9.650,300,[]),
 # the French counterattack south of the Danube at Ingolstadt
 'ing':('2efc8ee3-N48E011.hgt.gz',49,11,48.700,11.422,None,[]),
 # Upper Franconia: the road from Bayreuth to Nuremberg, the enemy comes down it from the north
 'frk':('f1933d84-N49E011.hgt.gz',50,11,49.825,11.620,None,[('Creussen',49.844,11.626)]),
 # northern Hokkaido, dairy country behind Wakkanai: the landing comes down from the north
 'hok':('1ee6cf30-N45E141.hgt.gz',46,141,45.28,141.78,None,[]),
 # the Bruck gate between the Danube and Lake Neusiedl: the enemy comes from Hungary, in the east
 'bru':('e89c73c9-N48E016.hgt.gz',49,16,48.05,16.80,None,[]),
 # the Bulgarian side of the border above Svilengrad and Edirne: the enemy comes from the south
 'thr':('b07d04a3-N41E026.hgt.gz',42,26,41.80,26.25,None,[]),
 # where the Mongolian plateau breaks down to Zhangjiakou, the gate to Beijing
 'zjk':('edfcf67c-N40E114.hgt.gz',41,114,40.856,114.8753,None,[('Dajingmen',40.8444,114.886),('Zhangjiakou',40.8365,114.884)]),
 # Ouadi Doum in the north of Chad: the enemy comes out of the desert to the south
 'oua':('3aec40c5-N18E020.hgt.gz',19,20,18.55,20.35,None,[]),
 # the last high ground east of the Rhine, behind Remagen: the enemy comes from the Westerwald
 'rhn':('67c5d1ad-N50E007.hgt.gz',51,7,50.69,7.55,None,[]),
 # the border by Monte Aymond: Chile holds, Argentina comes from the north
 'pat':('d906b43d-S53W070.hgt.gz',-52,-70,-52.18,-69.60,None,[]),
 # the Focsani gate between the Carpathians and the Siret: the Soviet army comes from the north
 'foc':('19d14a42-N45E027.hgt.gz',46,27,45.86,27.20,None,[]),
 # east of the Evros: the Turkish side holds, the Greeks come over the river from the west
 'evr':('b07d04a3-N41E026.hgt.gz',42,26,41.32,26.62,None,[]),
 # the Karst above Gorizia: Yugoslavia holds, the Italians come from the west
 'kar':('722287ba-N45E013.hgt.gz',46,13,45.86,13.59,None,[]),
 # Angeln, south of the Danish border: small fields, hedges on banks. The enemy comes up from the south
 'ang':('98c2b162-N54E009.hgt.gz',55,9,54.64,9.76,None,[]),
 # the Zagros north of Khorramabad: the enemy comes down the valley from the north
 'zag':('0a26726a-N33E048.hgt.gz',34,48,33.887,48.129,None,[]),
 # the Moroccan wall in Western Sahara, east of Guelta Zemmur: the enemy comes from the east
 'sah':('72ba8da6-N25W013.hgt.gz',26,-13,25.22,-12.14,None,[]),
 'pocheon':('fe576912-N38E127.hgt.gz',39,127,38.035,127.250,None,[])}
K=111200;X0,X1,Z0,Z1,D=-1200,3200,-4200,2400,20
R=np.arange(600,2001,200);B=np.radians(np.arange(-30,31,7.5));R,B=[q.ravel() for q in np.meshgrid(R,B)]
T=np.linspace(0,1,101)[1:-1]
def noise(x,z,s=260):
    xi,zi=np.floor(x/s),np.floor(z/s);fx,fz=x/s-xi,z/s-zi
    h=lambda i,j:np.modf(np.abs(np.sin(i*127.1+j*311.7)*43758.5453))[0]
    return h(xi,zi)*(1-fx)*(1-fz)+h(xi+1,zi)*fx*(1-fz)+h(xi,zi+1)*(1-fx)*fz+h(xi+1,zi+1)*fx*fz
def pack(q):
    d=np.diff(np.diff(q,axis=0,prepend=0),axis=1,prepend=0).ravel();z=np.where(d>=0,2*d,-2*d-1);b=bytearray()
    for v in z.tolist():
        if v<255:b.append(v)
        else:b+=bytes((255,v&255,v>>8))
    return base64.b64encode(bytes(b)).decode()
out={};BANKS=[-2700,-1700,-700,520,1720]
berm=lambda x:-880+55*np.sin(x/520)+30*np.sin(x/210+1)
bank=lambda l,x:l+26*np.sin(x/430+l*.013)
FLIP={'fulda':('su',2),'zhen':('zhs',2),'sial':('sin',3),'cui':('cuz',2),'kuw':('kui',3),'zag':('zas',3),'sah':('saw',2),'mhx':('meh',2),
 'sib':('sbs',2),'golan':('gos',2),'kalix':('klx',2),'kas':('kss',2),'ing':('ins',2),'uij':('uis',3),'frk':('frs',3),'hok':('hos',3),'thr':('ths',1),'ang':('ans',1),'evr':('evs',0),'kar':('krs',0),'rhn':('rhs',2),'pat':('pas',3),'foc':('fos',3),'zjk':('zjs',3),'oua':('ous',1),'bru':('brs',2)}   # the same ground seen by the other side
# whoever defends gets lines far enough apart to be set again before the enemy is on top of him: 1.2 to 1.4 km
DEEP=[(-900,-450),(380,980),(1600,2040)]
BAND={**{k:DEEP for k in('ang','evr','kar','rhn','pat','foc','thr','zjk','oua','hok','bru','fulda','sib','kas','golan','zhen','kalix','frk','kuw','zag','sah','cui','uis','ins','meh')},'zhs':[(-1800,-1250),(-750,-250),(720,1080)]}
HOME={'zhs':(300,1500)}

_c=lambda la:math.cos(math.radians(la))
def mv(k,dx,dz):
    f,n,w,la,lo,wd,pl=SETS[k];rot=k in('uij','zag')
    return (f,n,w,la-(dz if rot else dx)/K,lo+(dx if rot else -dz)/(K*_c(la)),wd,pl)
# where each map ended up. Golan first moved 400 m, then Kassel and the Zagros moved to better ground, then the last three went to the real battlefields
SETS={'golan':SETS['golan'][:3]+(33.170+400/K,35.785+800/(K*_c(33.17)),None,SETS['golan'][6]),'kas':mv('kas',600,1200),'zag':mv('zag',0,3800),
 'sah':SETS['sah'][:3]+(25.1554,-12.2786,None,[]),'oua':SETS['oua'][:3]+(18.5068,20.1946,None,[('Ouadi Doum airstrip',18.5284,20.1889)]),'uij':SETS['uij'][:3]+(37.7941,127.1188,230,[('Chukseokryeong',37.7905,127.1165),('Songu-ri',37.827,127.145)])}
for k_,v_ in SETS.items():print(k_,'%.4f %.4f'%v_[3:5])
for key,(f,north,west,lat0,lon0,woodh,places) in SETS.items():
    a=tile(f);C=math.cos(math.radians(lat0));SO=key in('ang','thr','oua');WE=key in('evr','kar');rot=SO or key in('pat','foc','zjk','hok','frk','uij','pocheon','sial','kuw','zag')   # Korea: the enemy is north, so -z is north and +x is east
    if key=='kalix': # data is in whole metres here: take the steps out
        a=(a+np.roll(a,1,0)+np.roll(a,-1,0)+np.roll(a,1,1)+np.roll(a,-1,1))/5;a=(a+np.roll(a,1,0)+np.roll(a,-1,0)+np.roll(a,1,1)+np.roll(a,-1,1))/5
    for _ in range({'cui':2,'kuw':2,'mhx':1,'zag':1,'sah':2}.get(key,0)):a=(a+np.roll(a,1,0)+np.roll(a,-1,0)+np.roll(a,1,1)+np.roll(a,-1,1))/5
    if key=='sial': # 30 m radar data is noisy on flat fields: smooth it, the banks are what matters
        for ax in(0,1):
            c_=np.cumsum(np.concatenate([np.repeat(np.take(a,[0],ax),6,ax),a,np.repeat(np.take(a,[-1],ax),5,ax)],ax),ax);a=(np.take(c_,range(11,c_.shape[ax]),ax)-np.take(c_,range(0,c_.shape[ax]-11),ax))/11
    def H0(x,z):
        lat=lat0-(-x if WE else -z if SO else z if rot else x)/K;lon=lon0+(z if WE else -x if SO else x if rot else -z)/(K*C);r=(north-lat)*3600;c=(lon-west)*3600;r0=r.astype(int);c0=c.astype(int);fr=r-r0;fc=c-c0
        return a[r0,c0]*(1-fr)*(1-fc)+a[r0+1,c0]*fr*(1-fc)+a[r0,c0+1]*(1-fr)*fc+a[r0+1,c0+1]*fr*fc
    H=H0 if key!='sial' else (lambda x,z:H0(x,z)+sum(2.3*np.exp(-((z-bank(l,x))/17)**2) for l in BANKS))
    xs=X0+D*np.arange((X1-X0)//D+1);zs=Z0+D*np.arange((Z1-Z0)//D+1);x,z=np.meshgrid(xs.astype(float),zs.astype(float));h=H(x,z)
    gz,gx=np.gradient(h,D);slope=np.hypot(gx,gz)
    if key=='uij':wood=(slope>.22)|(h>woodh)|(noise(x,z,240)>.74)
    elif key=='pocheon':wood=(slope>.2)|(noise(x,z,330)>.66)
    elif key=='fulda':wood=(slope>.15)|(h>440)
    elif key=='sib':wood=(slope>.13)|(h>woodh)
    elif key=='graf':wood=(slope>.13)|((noise(x,z,330)>.66))
    elif key=='zhen': # hills wooded, willow scrub on the island, ice bare
        ix,iz=-(46.4858-lat0)*K,-(133.8436-lon0)*K*C;wood=((h>woodh+6)&((slope>.16)|(noise(x,z,240)>.7)))|((((x-ix-180)/900)**2+((z-iz)/230)**2<1)&(noise(x,z,120)>.36))
    elif key=='kalix':wood=(noise(x,z,270)>.6)|(noise(x,z,110)>.84)|(slope>.16)
    elif key=='cui':wood=((noise(x,z,240)>.7)&(noise(x,z,70)>.3))|(noise(x,z,90)>.9)
    elif key=='zag':wood=(noise(x,z,110)>.9)&(slope<.16)
    elif key=='sah':wood=noise(x,z,60)>9
    elif key=='kuw':wood=noise(x,z,60)>9
    elif key=='mhx':wood=(noise(x,z,110)>.9)&(slope<.25)
    elif key=='rhn':wood=(slope>.17)|(noise(x,z,330)>.68)
    elif key=='pat':wood=noise(x,z,60)>9
    elif key=='foc':wood=(noise(x,z,230)>.74)&(noise(x,z,70)>.3)
    elif key=='evr':wood=(noise(x,z,280)>.72)|(noise(x,z,90)>.94)
    elif key=='kar':wood=(noise(x,z,150)>.66)&(slope<.3)
    elif key=='ang':wood=(noise(x,z,200)>.86)
    elif key=='thr':wood=(noise(x,z,260)>.66)|(noise(x,z,90)>.93)
    elif key=='zjk':wood=(noise(x,z,120)>.9)&(slope<.2)
    elif key=='oua':wood=noise(x,z,60)>9
    elif key=='hok':wood=(slope>.2)|(noise(x,z,300)>.68)
    elif key=='bru':wood=(slope>.13)|(noise(x,z,360)>.76)
    elif key=='frk':wood=(slope>.15)|(noise(x,z,320)>.7)
    elif key=='kas':wood=(slope>.15)|(noise(x,z,340)>.72)
    elif key=='ing':wood=(slope>.14)|(noise(x,z,300)>.7)
    elif key=='sial':wood=noise(x,z,130)>.8
    elif key=='golan':wood=(noise(x,z,210)>.86)&(slope<.2)
    else:wood=noise(x,z,300)>.64
    at=lambda px,pz:bool(wood[min(wood.shape[0]-1,max(0,int(round((pz-Z0)/D)))),min(wood.shape[1]-1,max(0,int(round((px-X0)/D))))])
    def clear(x0,z0,h0,x1,z1,h1):
        px=x0[:,None]+(x1-x0)[:,None]*T;pz=z0[:,None]+(z1-z0)[:,None]*T;e0=H(x0,z0)+h0;e1=H(x1,z1)+h1
        return np.all(H(px,pz)<e0[:,None]+(e1-e0)[:,None]*T,axis=1)
    def score(px,pz):
        tx=px+np.sin(B)*R;tz=pz-np.cos(B)*R;xx=np.full_like(tx,px);zz=np.full_like(tz,pz)
        see=clear(xx,zz,2.6,tx,tz,2.4);hull=see&~clear(tx,tz,2.4,xx,zz,1.3);back=~clear(tx,tz,2.4,xx,zz+70,2.4)
        return see.mean(),hull.mean(),back.mean()
    def search(H,at,clear,key):
        def clear(x0,z0,h0,x1,z1,h1):
            px=x0[:,None]+(x1-x0)[:,None]*T;pz=z0[:,None]+(z1-z0)[:,None]*T;e0=H(x0,z0)+h0;e1=H(x1,z1)+h1
            return np.all(H(px,pz)<e0[:,None]+(e1-e0)[:,None]*T,axis=1)
        def score(px,pz):
            tx=px+np.sin(B)*R;tz=pz-np.cos(B)*R;xx=np.full_like(tx,px);zz=np.full_like(tz,pz)
            see=clear(xx,zz,2.6,tx,tz,2.4);hull=see&~clear(tx,tz,2.4,xx,zz,1.3);back=~clear(tx,tz,2.4,xx,zz+70,2.4)
            return see.mean(),hull.mean(),back.mean()
        ridges=[];cx=900
        for z0,z1 in ([(l,l) for l in((-700,520,1720) if key=='sial' else(-1100,-100,900))] if key in('sial','sin') else BAND.get(key,[(-900,-450),(-100,300),(720,1080)])):
            cand=[]
            for px in range(0,1901,40):
                for pz in range(z0,z1+1,40):
                    if key=='sial':pz=int(bank(z0,px))+22
                    if key=='sah' and not ridges:pz=int(berm(px))+24
                    if key=='saw' and not ridges:pz=int(-1800-berm(2000-px))+24
                    if key=='sin':pz=int(-1800-bank(-1800-z0,2000-px))+22
                    if key in('fulda','uij','su','zhs','cui','cuz','kas','ing','kss','ins','sbs','uis','klx','frk','frs','hok','hos','bru','brs','ang','ans','evr','evs','kar','krs','rhn','rhs','pat','pas','foc','fos','thr','ths','zjk','zjs','oua','ous') and at(px,pz):continue
                    s,hd,bk=score(float(px),float(pz));u=np.arange(-600,601,100.);U,V=np.meshgrid(u,u);h0=float(H(np.array([float(px)]),np.array([float(pz)]))[0]);up=h0-float(H(px+U.ravel(),pz+V.ravel()).mean());v_=np.arange(50.,401,50);hi=float(H(np.full(8,float(px)),pz-v_).max())-h0;s-=(up<0)*.8*(key!='golan');s+=min(12,max(-12,up))*.03-max(0,hi)*.05;far=BAND.get(key) is DEEP and ridges;cand.append((3*s+hd+.4*bk if far else s+2*hd+.6*bk,px,pz,s,hd,bk)) # rear lines are chosen for their field of fire
            for mins,minh in [(.2,.07),(.12,.02),(.05,0),(0,0)]+[(-9,-1)]*(key!='golan'):
                c=sorted([q for q in cand if q[3]>=mins and q[4]>=minh],reverse=True);best=None
                for p in c[:300]:
                    if abs(p[1]-cx)>(850 if BAND.get(key) is DEEP else 650):continue
                    pts=[p]
                    for q in c:
                        if abs(q[2]-p[2])<=140 and all(130<=abs(q[1]-o[1]) for o in pts) and abs(q[1]-p[1])<=420:pts.append(q)
                        if len(pts)==3:break
                    if len(pts)==3:
                        v=sum(o[0] for o in pts)
                        if not best or v>best[0]:best=(v,sorted(pts,key=lambda o:o[1]))
                if best:break
            pts=best[1];cx=pts[1][1];ridges.append([[p[1],p[2]] for p in pts])
            print(key,'ridge',len(ridges),'see %.2f hulldown %.2f'%(np.mean([p[3] for p in pts]),np.mean([p[4] for p in pts])))
        return ridges
    ridges=search(H,at,clear,key);flip=None
    fk=FLIP.get(key)
    if fk:flip=search(lambda x,z:H(2000-x,-1800-z),lambda px,pz:at(2000-px,-1800-pz),None,fk[0])
    for p in ridges:
        for px,pz in p:wood&=~((np.abs(x-px)<160)&(z<pz+100)&(z>pz-450))
    for p in flip or []:
        for px,pz in p:wood&=~((np.abs(x-(2000-px))<130)&(z>-1800-pz-80)&(z<-1800-pz+350))
    if key=='cui': # open grass in front of both lines, with a few clumps of bush
        for ps,sg in((ridges,1),([[[2000-u,-1800-w] for u,w in p] for p in flip],-1)):
            for p in ps:
                for px,pz in p:
                    d=(pz-z)*sg;wood&=~((np.abs(x-px)<330+d*.12)&(d>-90)&(d<1500)&(noise(x,z,75)<.84))
    if key in('ang','evr','kar','rhn','pat','foc','thr','zjk','oua','hok','bru','frk','ing','uij','kalix','kas'): # thin the woods in front of the other side's line, so both have a view
        for p in flip:
            for u,w in p:
                px,pz=2000-u,-1800-w;d=z-pz;wood&=~((np.abs(x-px)<260+d*.12)&(d>-80)&(d<1400)&(noise(x,z,75)<.8))
    if key in('graf','hohne','pocheon'):   # ranges are kept clear: open fan in front of the firing points, a few clumps, woods round the edges
        cxm=np.mean([p[0] for r in ridges for p in r]);half=520+np.clip(-z,0,3000)*.25
        fan=(np.abs(x-cxm)<half)&(z<1200)&(z>-3200);wood=np.where(fan,noise(x,z,190)>.8,wood)
    wood=sum(np.roll(np.roll(wood,i,0),j,1).astype(int) for i in (-1,0,1) for j in (-1,0,1))>=5
    base=math.floor(h.min())
    out[key]={'X0':X0,'Z0':Z0,'D':D,'nx':len(xs),'nz':len(zs),'base':base,'h':pack(np.round((h-base)*10).astype(int)),'w':base64.b64encode(np.packbits(wood.ravel()).tobytes()).decode(),'ridges':ridges,
      'ice':(-246.5 if key=='zhen' else 0),'rot':2 if WE else 3 if SO else int(rot),'places':[[n,round((la-lat0)*K),round((lo-lon0)*K*C)] if WE else [n,round(-(lo-lon0)*K*C),round((la-lat0)*K)] if SO else [n,round((lo-lon0)*K*C),round(-(la-lat0)*K)] if rot else [n,round(-(la-lat0)*K),round(-(lo-lon0)*K*C)] for n,la,lo in places]}
    if flip:out[fk[0]]={k:v for k,v in out[key].items() if k not in('h','w')}|{'flip':key,'rot':fk[1],'ridges':flip,'places':[[n,2000-a_,-1800-b_] for n,a_,b_ in out[key]['places']]};print(fk[0],'ridges',flip)
    print(key,'height',int(h.min()),int(h.max()),'wood',wood.mean().round(2))
js='const GEOS='+json.dumps(out)+''';
const bytes=s=>typeof atob==='function'?Uint8Array.from(atob(s),c=>c.charCodeAt(0)):new Uint8Array(Buffer.from(s,'base64'));
function unpack(s,nx,nz){const b=bytes(s),q=new Int16Array(nx*nz);let p=0;for(let k=0;k<q.length;k++){let v=b[p++];if(v===255){v=b[p]|b[p+1]<<8;p+=2}const d=v&1?-(v+1)/2:v/2,i=k%nx;q[k]=d+(i?q[k-1]:0)+(k>=nx?q[k-nx]-(i?q[k-nx-1]:0):0)}return q}
let GEO,HG,WB,GEOID;const PLACES=[],FPX=[],POS=[],CX=[],HGC={};
function setGeo(id){if(id===GEOID)return;GEOID=id;GEO=GEOS[id];if(!HGC[id]){const f=GEO.flip,src=f?GEOS[f]:GEO,q=unpack(src.h,src.nx,src.nz);HGC[id]=[f?q.reverse():q,bytes(src.w)]}[HG,WB]=HGC[id];
 PLACES.splice(0,PLACES.length,...GEO.places);FPX.splice(0,3,...GEO.ridges.map(r=>r.map(p=>p[0])));POS.splice(0,3,...GEO.ridges.map(r=>(r[0][1]+r[1][1]+r[2][1])/3));CX.splice(0,3,...FPX.map(r=>r[1]))}
setGeo('fulda');
function H(x,z){const fx=Math.max(0,Math.min(GEO.nx-1.001,(x-GEO.X0)/GEO.D)),fz=Math.max(0,Math.min(GEO.nz-1.001,(z-GEO.Z0)/GEO.D)),i=fx|0,j=fz|0,a=fx-i,b=fz-j,k=j*GEO.nx+i;
 return GEO.base-300+((HG[k]*(1-a)+HG[k+1]*a)*(1-b)+(HG[k+GEO.nx]*(1-a)+HG[k+GEO.nx+1]*a)*b)/10}
function forest(x,z){const i=Math.round((x-GEO.X0)/GEO.D),j=Math.round((z-GEO.Z0)/GEO.D);if(i<0||j<0||i>=GEO.nx||j>=GEO.nz)return false;let k=j*GEO.nx+i;if(GEO.flip)k=GEO.nx*GEO.nz-1-k;return!!(WB[k>>3]&(128>>(k&7)))}
function zAt(bp,x){const r=GEO.ridges[bp];let a=r[0],b=r[1];if(x>b[0]){a=r[1];b=r[2]}const t=Math.max(0,Math.min(1,(x-a[0])/(b[0]-a[0]||1)));return a[1]+(b[1]-a[1])*t}
'''
open(WORK/'geo4.js','w').write(js);print('geo.js',len(js))
