# records the other languages:   python3 tools/voices/record_others.py no,pl,es [--all]
import json,sys,os,subprocess,numpy as np,soundfile as sf,sherpa_onnx as so,difflib,unicodedata,glob,re
from paths import HERE,MODELS as T,WORK,out,todo,model
src=open(HERE/'record_first.py').read();SR=22050;W=model('sherpa-onnx-whisper-small')+'/'
from piper import PiperVoice,SynthesisConfig
V=lambda n:PiperVoice.load(model(f'{n}.onnx'));st=None;kk=None
def cast(l):
    global st,kk
    if l=='no':a=V('no_NO-nvcc-medium');b=V('no_NO-talesyntese-medium');return{'c':[(a,6)],'g':[(a,5),(b,None)],'l':[(a,7),(b,None)],'d':[(a,4)],'r':[(b,None)]}
    if l=='pl':a,b=V('pl_PL-darkman-medium'),V('pl_PL-mc_speech-medium');return{'c':[(a,None)],'g':[(b,None)],'l':[(b,None)],'d':[(a,None)],'r':[(b,None)]}
    if l=='es':a,b=V('es_ES-davefx-medium'),V('es_ES-carlfm-medium');return{'c':[(a,None)],'g':[(b,None)],'l':[(b,None)],'d':[(a,None)],'r':[(b,None)]}
    n={'sv':'sv_SE-nst-medium','bg':'bg_BG-dimitar-medium','fr':'fr_FR-gilles-medium','ar':'ar_JO-clartts-medium'}.get(l)
    if n:a=V(n);return{r:[(a,None)]for r in'cgldr'}
    if l=='zh':
        kp=model('kokoro-multi-lang*');kk=so.OfflineTts(so.OfflineTtsConfig(model=so.OfflineTtsModelConfig(kokoro=so.OfflineTtsKokoroModelConfig(model=kp+'/model.onnx',voices=kp+'/voices.bin',tokens=kp+'/tokens.txt',data_dir=kp+'/espeak-ng-data',dict_dir=kp+'/dict',lexicon=kp+'/lexicon-us-en.txt,'+kp+'/lexicon-zh.txt'),num_threads=1)));return{'c':[('k',49)],'g':[('k',50)],'l':[('k',51)],'d':[('k',49)],'r':[('k',52)]}
    from supertonic import TTS
    st=TTS(auto_download=True);return{'c':[('s','M1'),('s','M2')],'g':[('s','M3')],'l':[('s','M5')],'d':[('s','M2')],'r':[('s','M4')]}
def syn(l,v,sid,t,ls,ns):
    if v=='k':a=kk.generate(t,sid=sid,speed=1/ls);return np.array(a.samples),a.sample_rate
    if v=='s':
        w,_=st.synthesize(t,voice_style=st.get_voice_style(voice_name=sid),lang=l,speed=1.05/ls);return np.array(w,dtype='float32').squeeze(),st.sample_rate
    c=list(v.synthesize(t,SynthesisConfig(speaker_id=sid,length_scale=ls,noise_scale=ns,noise_w_scale=.7)));return np.concatenate([x.audio_float_array for x in c]),c[0].sample_rate
P0=src.index("PI={'c'");P1=src.index('bad=[]');tmp=str(WORK/f'temporary_{os.getpid()}_');A=None;exec(src[P0:P1])
for l in sys.argv[1].split(','):
    J=todo(l);print(l,len(J),'clips to record',flush=True)
    if not J:continue
    C=cast(l);A=so.OfflineRecognizer.from_whisper(encoder=W+'small-encoder.int8.onnx',decoder=W+'small-decoder.int8.onnx',tokens=W+'small-tokens.txt',language=l,num_threads=1);bad=[];sc_all=[]
    for i,j in enumerate(J):
        o=out(l,j);r,t=j['r'],j['text'];num=all(re.search(r':[rhnmu]\d*(e@|@|$)|:[rhn]\d',k)for k in j['k']);fast=(1.4 if j['u'] else 1.25)if r=='r' else 1.45
        short=len(t)<(5 if l in('zh','ja','ko')else 13);best=(-9,None)
        for ls in((1.,1.25,1.5)if short else(1.,1.15)):
            for v,sid in C[r]:
                try:y,sr=syn(l,v,sid,t,ls,.6)
                except Exception as e:print('ERR',l,t,str(e)[:90]);continue
                if len(y)<500:continue
                fx(y,sr,r,fast,tmp+'o.wav')
                if num or len(t)>(10 if l in('zh','ja','ko')else 22):best=(1,open(tmp+'o.wav','rb').read());break
                s=difflib.SequenceMatcher(None,n_(t),n_(hear(tmp+'o.wav'))).ratio()-abs(ls-1.1)*.1
                if s>best[0]:best=(s,open(tmp+'o.wav','rb').read())
                if best[0]>.72:break
            if best[0]>.68:break
        if best[1] is None:bad.append(t);continue
        open(o,'wb').write(best[1])
        if best[0]!=1:
            sc_all.append(best[0])
            if best[0]<.45:bad.append(t)
    print(l,'done',len(J),'mean %.2f'%(np.mean(sc_all) if sc_all else 0),'weak',len(bad),bad[:30],flush=True)
