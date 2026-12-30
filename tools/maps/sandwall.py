# the wall east of Guelta Zemmur: the enemy comes from the east. The wall itself is not in the height data, it is added by the game
import json,re,os,sys,io,contextlib
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)));import paths;paths.start();P='mkgeo.py';s=open(P).read()
if "'sah'" not in s:
    def r(a,b):
        global s
        assert s.count(a)==1,(s.count(a),a);s=s.replace(a,b)
    r(" 'pocheon':("," # the Moroccan wall in Western Sahara, east of Guelta Zemmur: the enemy comes from the east\n 'sah':('72ba8da6-N25W013.hgt.gz',26,-13,25.187,-12.206,None,[]),\n 'pocheon':(")
    r("'zag':('zas',3),","'zag':('zas',3),'sah':('saw',2),");r("'kuw','zag','cui'","'kuw','zag','sah','cui'");r("'zag':1}","'zag':1,'sah':2}")
    r("    elif key=='kuw':wood","    elif key=='sah':wood=noise(x,z,60)>9\n    elif key=='kuw':wood")
    r("bank=lambda l,x:","berm=lambda x:-880+55*np.sin(x/520)+30*np.sin(x/210+1)\nbank=lambda l,x:")
    r("                    if key=='sin':pz","                    if key=='sah' and not ridges:pz=int(berm(px))+24\n                    if key=='saw' and not ridges:pz=int(-1800-berm(2000-px))+24\n                    if key=='sin':pz")
    open(P,'w').write(s)
i=s.index("SETS={");j=s.index("\nK=111200");m=re.search(r" 'sah':\(.*\n",s).group(0)
def make(la=None,lo=None):
    q=m if la is None else re.sub(r"26,-13,[\d.-]+,[\d.-]+","26,-13,%f,%f"%(la,lo),m);ns={};exec(compile(s[:i]+"SETS={\n"+q+"}"+s[j:s.index("js='const GEOS='")],'mk','exec'),ns);return ns['out']
if len(sys.argv)>1:
    for la in(25.337,25.30,25.26,25.22,25.187,25.15,25.10,25.05):
        for lo in(-12.52,-12.45,-12.27,-12.206,-12.14,-12.09):
            b=io.StringIO()
            with contextlib.redirect_stdout(b):make(la,lo)
            v=[tuple(map(float,q)) for q in re.findall(r'see ([\d.]+) hulldown ([\d.]+)',b.getvalue())];print('%.2f'%(min(x[0] for x in v)+sum(x[0] for x in v)/6),la,lo,v,re.search(r'height \S+ \S+',b.getvalue()).group(0),flush=True)
else:
    out=make();g=open('geo.js').read();G,e=json.JSONDecoder().raw_decode(g[len('const GEOS='):])
    for k in('kar','krs'):G.pop(k,None)
    for k in('sah','saw'):out[k]['wall']=1;G[k]=out[k]
    open('geo.js','w').write('const GEOS='+json.dumps(G)+g[len('const GEOS=')+e:]);print(len(G),G['sah']['ridges'],G['saw']['ridges'])
