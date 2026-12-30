"""Where the map scripts find their elevation tiles and leave their work.

    pip install numpy scipy pillow        (and opencv-python for Berlin)
    python3 tools/maps/tiles.py           fetches the tiles into tools/maps/tiles/
Everything is written to tools/maps/work/, never into src/. TC89_TILES and TC89_WORK move the two folders.
"""
import os,sys,zlib,numpy as np
from pathlib import Path
HERE=Path(__file__).resolve().parent;ROOT=HERE.parents[1];TILES=Path(os.environ.get('TC89_TILES',HERE/'tiles'));WORK=Path(os.environ.get('TC89_WORK',HERE/'work'));WORK.mkdir(parents=True,exist_ok=True)
def find(name):
    """name can carry the eight letters that an upload once put in front of it"""
    n=name.split('-')[-1];n+='' if n.endswith('.gz') else '.hgt.gz'
    for p in(TILES/n,*TILES.glob('*-'+n)):
        if p.exists():return str(p)
    sys.exit(f'{n} is not in {TILES}. Run python3 tools/maps/tiles.py {n[:7]}')
def tile(name):
    """one square degree at one arc second, 3601 by 3601, north row first"""
    raw=zlib.decompressobj(31).decompress(open(find(name),'rb').read());a=np.frombuffer(raw[:len(raw)//7202*7202],'>i2').astype(float).reshape(-1,3601)
    return np.vstack([a,np.repeat(a[-1:],3601-a.shape[0],0)]) if a.shape[0]<3601 else a
def start():
    """the scripts for single maps cut one map and put it into a copy of geo.js. This makes the copies and goes there"""
    import shutil
    for a,b in((HERE/'elevation.py',WORK/'mkgeo.py'),(ROOT/'src/geo.js',WORK/'geo.js')):
        if not b.exists():shutil.copy(a,b)
    if str(HERE) not in sys.path:sys.path.insert(0,str(HERE))
    os.chdir(WORK)
