# tries named places for a map and prints how well each could be defended
from paths import HERE
import re,io,contextlib
src=open(HERE/'elevation.py').read();src=src[:src.index("js='const GEOS='")]
i=src.index("SETS={");j=src.index("\nK=111200")
T='b07d04a3-N41E026.hgt.gz';Z='edfcf67c-N40E114.hgt.gz';O='3aec40c5-N18E020.hgt.gz'
import sys
L=[('thr',a,b,c,T,42,26) for a,b,c in [('Svilengrad N',41.80,26.25),('Matochina',41.85,26.52),('Mladinovo',41.86,26.30),('Studena',41.90,26.38),('Radovets',41.91,26.50),('Ustrem',41.93,26.44)]]+[('zjk',a,b,c,Z,41,114) for a,b,c in [('Wanquan N',40.86,114.70),('Yehuling',40.93,114.72),('Zhangjiakou N',40.88,114.88),('Guoleizhuang',40.80,114.55),('Huaian',40.72,114.45),('Kongjiazhuang',40.75,114.75),('Chahar',40.94,114.5),('Xuanhua',40.62,114.95)]]+[('oua',a,b,c,O,19,20) for a,b,c in [('Strip',18.53,20.18),('E',18.55,20.35),('S',18.42,20.25),('NE',18.65,20.30),('SE',18.35,20.5),('Mid',18.6,20.6),('N',18.8,20.4)]]
for k,name,la,lo,F,N,W in L:
    s=src[:i]+"SETS={'%s':('%s',%d,%d,%f,%f,None,[])}"%(k,F,N,W,la,lo)+src[j:];b=io.StringIO()
    try:
        with contextlib.redirect_stdout(b):exec(compile(s,'mk','exec'),{})
        t=b.getvalue();v=[tuple(map(float,m)) for m in re.findall(r'see ([\d.]+) hulldown ([\d.]+)',t)];print(k,name.ljust(14),v,re.search(r'height.*',t).group(0))
    except Exception as e:print(name,'fail',repr(e)[:120])
