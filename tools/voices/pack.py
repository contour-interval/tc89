"""Joins the clips of a language into voices/xx.mp3 with an index of where each one starts.

    python3 tools/voices/pack.py ru de
New recordings come from work/. Every other clip is copied from the file that the game already has, so one new line needs one recording."""
import json,sys,os,subprocess
from paths import VOICES,jobs,keys,out
for l in [a for a in sys.argv[1:] if a[0]!='-']:
    p,q=VOICES/f'{l}.mp3',VOICES/f'{l}.json';old=p.read_bytes() if p.exists() else b'';was=json.load(open(q)) if q.exists() else {};at={};b=bytearray();new=0;miss=[]
    for j in jobs(l):
        w=out(l,j);k0=next((k for k in keys(j) if k in was),None)
        if os.path.exists(w):
            d=subprocess.run(['ffmpeg','-v','error','-i',w,'-ac','1','-ar','22050','-c:a','libmp3lame','-b:a','24k','-reservoir','0','-write_xing','0','-id3v2_version','0','-map_metadata','-1','-f','mp3','-'],capture_output=True,check=True).stdout;new+=1
        elif k0:d=old[was[k0][0]:sum(was[k0])]
        else:miss.append(j['text']);continue
        for k in keys(j):at[k]=[len(b),len(d)]
        b+=d
    p.write_bytes(b);json.dump(at,open(q,'w'),ensure_ascii=False,separators=(',',':'));print(l,len(at),'keys',new,'new clips',len(b)//1024,'KB',('not recorded: '+'; '.join(miss)) if miss else '')
