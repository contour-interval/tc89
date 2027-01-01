import json,numpy as np
from PIL import Image,ImageDraw
D=json.load(open(__import__('pathlib').Path(__file__).resolve().parents[2]/'out/audit.json'));K=[k for k in D if not k.endswith('_h')];w,h=280,340;im=Image.new('RGB',(w*7,h*-(-len(K)//7)));
for i,k in enumerate(K):
    Z=np.array(D[k+'_h']);gy,gx=np.gradient(Z,30);sh=np.clip(.62+(-gx*.7-gy*.7)*3.2,0,1);e=(Z-Z.min())/(np.ptp(Z)+1e-9)
    C=np.stack([sh*(90+150*e),sh*(130+90*e),sh*(80+110*e)],-1).clip(0,255).astype('uint8');t=Image.fromarray(C).resize((w,h));d=ImageDraw.Draw(t);f=lambda x,z:((x+1100)/4200*w,(z+3400)/5100*h)
    for b,r in enumerate(D[k]):
        for q in r:
            X,Y=f(q['x'],q['z']);d.ellipse([X-3,Y-3,X+3,Y+3],fill=['#2060ff','#20c0ff','#ffffff'][b],outline='black')
    d.text((4,4),f'{k} relief {np.ptp(Z):.0f}m',fill='white',stroke_width=2,stroke_fill='black');im.paste(t,(i%7*w,i//7*h))
im.save(str(__import__('pathlib').Path(__file__).resolve().parents[2]/'out/audit.png'))
