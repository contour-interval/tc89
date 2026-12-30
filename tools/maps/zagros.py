# the Zagros north of Khorramabad: ground, both sides' firing points, and the real skyline
import json,re,math,numpy as np,os,sys
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)));import paths;paths.start()
P='mkgeo.py';s=open(P).read()
if "'zag'" not in s:
    def r(a,b):
        global s
        assert s.count(a)==1,(s.count(a),a);s=s.replace(a,b)
    r(" 'pocheon':("," # the Zagros north of Khorramabad: the enemy comes down the valley from the north\n 'zag':('0a26726a-N33E048.hgt.gz',34,48,33.887,48.129,None,[]),\n 'pocheon':(")
    r("'kuw':('kui',3),","'kuw':('kui',3),'zag':('zas',3),");r("'sial','kuw')","'sial','kuw','zag')");r("'frk','kuw','cui'","'frk','kuw','zag','cui'");r("'mhx':1}","'mhx':1,'zag':1}")
    r("    elif key=='kuw':wood","    elif key=='zag':wood=(noise(x,z,110)>.9)&(slope<.16)\n    elif key=='kuw':wood")
    open(P,'w').write(s)
i=s.index("SETS={");j=s.index("\nK=111200");m=re.search(r" 'zag':\(.*\n",s).group(0)
src=s[:i]+"SETS={\n"+m+"}"+s[j:s.index("js='const GEOS='")]
ns={};exec(compile(src,'mk','exec'),ns);out=ns['out']
a=ns['tile']('0a26726a-N33E048.hgt.gz');K=111200;la0,lo0=33.887,48.129;C=math.cos(math.radians(la0))
def el(x,z):
    r=(34-(la0-z/K))*3600;c=(lo0+x/(K*C)-48)*3600
    return a[int(r),int(c)] if 0<=r<3600 and 0<=c<3600 else None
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
print(sky)
g=open('geo.js').read();G,e=json.JSONDecoder().raw_decode(g[len('const GEOS='):])
for k in('kuw','kui'):G.pop(k,None)
G.update({k:out[k] for k in('zag','zas')});open('geo.js','w').write('const GEOS='+json.dumps(G)+g[len('const GEOS=')+e:]);json.dump(sky,open('zsky.json','w'));print(len(G))
