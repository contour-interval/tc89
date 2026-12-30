"""Fetches the elevation tiles that the maps were cut from, about 10 to 25 MB each.

    python3 tools/maps/tiles.py            all of them
    python3 tools/maps/tiles.py N50E009    only these
They are Mapzen Terrain Tiles in skadi format, on Amazon's public data sets. See the credits in the main README.
"""
import sys,urllib.request
from paths import TILES
NEED='N01E103 N16E038 N18E020 N20W075 N25W013 N29E047 N32E074 N33E035 N33E046 N33E048 N37E127 N38E127 N40E114 N41E026 N45E013 N45E027 N45E141 N46E133 N48E011 N48E016 N49E011 N50E007 N50E009 N51E009 N52E009 N54E009 N65E023 N69E018 S16E019 S53W070'.split()
TILES.mkdir(parents=True,exist_ok=True)
for t in sys.argv[1:] or NEED:
    p=TILES/(t+'.hgt.gz')
    if p.exists() or list(TILES.glob('*-'+p.name)):print(t,'is here');continue
    u=f'https://s3.amazonaws.com/elevation-tiles-prod/skadi/{t[:3]}/{t}.hgt.gz'
    try:
        with urllib.request.urlopen(u) as r:d=r.read()
        p.write_bytes(d);print(t,len(d)//1024,'KB')
    except Exception as e:print(t,'failed:',e)
