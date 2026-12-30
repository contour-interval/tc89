"""Folders for the voice scripts, and which clips still have to be recorded.

models/  the speech models, see README.md        work/  recordings before they are packed
TC89_VOICE_MODELS and TC89_VOICE_WORK move the two folders."""
import os,json,glob,sys
from pathlib import Path
HERE=Path(__file__).resolve().parent;VOICES=HERE.parents[1]/'voices';MODELS=str(Path(os.environ.get('TC89_VOICE_MODELS',HERE/'models')))+'/';WORK=Path(os.environ.get('TC89_VOICE_WORK',HERE/'work'));WORK.mkdir(parents=True,exist_ok=True)
AGAIN='--all' in sys.argv
keys=lambda j:j['k'] if isinstance(j['k'],list) else [j['k']]
def jobs(l):return json.load(open(HERE/f'jobs/{l}.json'))
def have(l):
    """clips that the game already has. With --all nothing counts and every clip is recorded again"""
    p=VOICES/f'{l}.json';return json.load(open(p)) if p.exists() and not AGAIN else {}
def out(l,j):
    import hashlib
    d=WORK/l;d.mkdir(exist_ok=True);return str(d/(hashlib.md5((j['r']+'|'+j['text']+'|'+str(int(bool(j.get('u'))))).encode()).hexdigest()[:12]+'.wav'))
def todo(l):
    h=have(l);return [j for j in jobs(l) if not all(k in h for k in keys(j)) and not os.path.exists(out(l,j))]
def model(pattern):
    g=glob.glob(MODELS+pattern)
    if not g:sys.exit(f'no {pattern} in {MODELS}. tools/voices/README.md says which models to download')
    return g[0]
