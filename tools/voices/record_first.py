# records us, uk, ru and de:   python3 tools/voices/record_first.py ru [--all]
import json,sys,os,subprocess,numpy as np,soundfile as sf,sherpa_onnx as so,difflib,unicodedata,glob,re
from paths import MODELS as T,WORK,out,todo,model
l=sys.argv[1];J=todo(l);print(l,len(J),'clips to record',flush=True)
if not J:sys.exit()
SR=22050;tmp=str(WORK/f'temporary_{l}_')
en=l in('us','uk')
if en:
    kp=model('kokoro-multi-lang*');K=so.OfflineTts(so.OfflineTtsConfig(model=so.OfflineTtsModelConfig(kokoro=so.OfflineTtsKokoroModelConfig(model=kp+'/model.onnx',voices=kp+'/voices.bin',tokens=kp+'/tokens.txt',data_dir=kp+'/espeak-ng-data',dict_dir=kp+'/dict',lexicon=kp+f'/lexicon-{"us" if l=="us" else "gb"}-en.txt,'+kp+'/lexicon-zh.txt'),num_threads=1)))
    C={'us':{'c':16,'g':12,'l':18,'d':17,'r':14},'uk':{'c':26,'g':27,'l':25,'d':24,'r':24}}[l]
else:
    from piper import PiperVoice,SynthesisConfig
    V=lambda n:PiperVoice.load(model(f'{n}.onnx'))
    if l=='ru':a,b=V('ru_RU-dmitri-medium'),V('ru_RU-denis-medium');C={'c':[(a,None)],'g':[(b,None)],'l':[(b,None)],'d':[(a,None)],'r':[(b,None)]}
    if l=='de':a=V('de_DE-thorsten_emotional-medium');C={'c':[(a,1)],'g':[(a,1),(a,4)],'l':[(a,1)],'d':[(a,4)],'r':[(a,4)]}
    W=model('sherpa-onnx-whisper-small')+'/';A=so.OfflineRecognizer.from_whisper(encoder=W+'small-encoder.int8.onnx',decoder=W+'small-decoder.int8.onnx',tokens=W+'small-tokens.txt',language=l,num_threads=1)
PI={'c':1.,'g':1.04,'l':1.09,'d':.95,'r':.985}
def fx(y,sr,r,tempo,out):
    y=y/max(1e-6,abs(y).max())*.9;sf.write(tmp+'r.wav',y,sr);p=PI[r]
    f=f"asetrate={int(sr*p)},aresample=22050,atempo={tempo/p:.3f},"+("highpass=f=350,lowpass=f=3200,acompressor=threshold=-24dB:ratio=8:attack=3:release=60:makeup=8,volume=2,asoftclip=type=tanh,volume=.7" if r=='r' else "highpass=f=180,lowpass=f=5200,equalizer=f=1800:t=q:w=1:g=4,acompressor=threshold=-22dB:ratio=5:attack=4:release=80:makeup=6,asoftclip=type=tanh,volume=.78")
    subprocess.run(['ffmpeg','-y','-v','error','-i',tmp+'r.wav','-af','silenceremove=start_periods=1:start_threshold=-50dB,areverse,silenceremove=start_periods=1:start_threshold=-50dB,areverse,'+f,'-ac','1',out],check=True)
n_=lambda t:''.join(c for c in unicodedata.normalize('NFKD',t.lower())if c.isalnum())
def hear(p):
    z,_=sf.read(p,dtype='float32');q=np.concatenate([np.zeros(15000,'float32'),z,np.zeros(15000,'float32')]);s=A.create_stream();s.accept_waveform(SR,q);A.decode_stream(s);return s.result.text
bad=[]
for i,j in enumerate(J):
    o=out(l,j)
    r,t=j['r'],j['text'];long=len(t)>45;fast=(1.45 if j['u'] else 1.27)if r=='r' else 1.5
    if long and r!='r':fast=1.35
    if l=='ru':fast=1+(fast-1)*.62
    if en:
        a=K.generate(t if t[-1]in'.!?' else t+'.',sid=C[r],speed=1.);y=np.array(a.samples)
        if len(y)<100:bad.append(t);continue
        fx(y,a.sample_rate,r,fast,o)
    else:
        best=(-9,);num=bool(re.search(r':[rhn]\d',j['k']))
        for ls in((1.,1.2,1.4)if len(t)<16 else(1.,1.15)):
            for v,sid in C[r]:
                for ns in(.5,.75):
                    c=list(v.synthesize(t,SynthesisConfig(speaker_id=sid,length_scale=ls,noise_scale=ns,noise_w_scale=.7)));y=np.concatenate([x.audio_float_array for x in c]);fx(y,c[0].sample_rate,r,fast,tmp+'o.wav')
                    if num or '@' in j['k']:sc=-abs(ls-1.2)-abs(ns-.5)
                    else:sc=difflib.SequenceMatcher(None,n_(t),n_(hear(tmp+'o.wav'))).ratio()-abs(ls-1.1)*.1
                    if sc>best[0]:best=(sc,open(tmp+'o.wav','rb').read())
                if num or '@' in j['k'] or best[0]>.95:break
            if best[0]>.93:break
        open(o,'wb').write(best[1])
        if best[0]<.5 and not num and '@' not in j['k']:bad.append((round(best[0],2),t))
print(l,'done',len(J),'weak',len(bad),bad[:25])
