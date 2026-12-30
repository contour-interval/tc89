"""Vehicles side by side, to hold against photographs. Prints the triangles in each.

    python3 tools/pictures/models.py "BMD2F:vd,BMP2:sz" [yaws, for example .6,2.2,3.7,5.4] [columns]
TYPE:side, where the side decides the paint. The types are the names tested in shape() in src/ui.js. See docs/MODELS.md
"""
from common import *
if len(argv)<2:sys.exit(__doc__)
L=[x.split(':') for x in argv[1].split(',')];yaws=[float(x) for x in (argv[2] if len(argv)>2 else '.7,2.4').split(',')];C=int(argv[3]) if len(argv)>3 else 4
with browser() as b:
    pg=game(b,expose='nearby,nearGeo,nearMat,shape,vmat,THREE,ren,scene,VGEO,vehicle',size=(400,800))
    u=pg.evaluate("""([L,Y,C])=>{const{nearby,THREE,shape,nearGeo,nearMat}=__v,W=360,H=230,n=L.length*Y.length,R=Math.ceil(n/C),cv=document.createElement('canvas');cv.width=W*C;cv.height=H*R;const g=cv.getContext('2d'),ren=new THREE.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});ren.setSize(W,H);let k=0;const tri=[];
     for(const[t,w]of L){const S=new THREE.Scene();S.background=new THREE.Color(0xb8bfb4);S.add(new THREE.HemisphereLight(0xffffff,0x8a8470,.75));const d=new THREE.DirectionalLight(0xfff1dc,.8);d.position.set(4,9,6);S.add(d);let m;try{m=nearby(t,w||'us');m.parent.remove(m)}catch(e){tri.push(t+' FAIL '+e);k+=Y.length;continue}m.remove(m.userData.sh);S.add(m);let n=0;m.traverse(o=>{if(o.geometry)n+=o.geometry.attributes.position.count/3});tri.push(t+' '+Math.round(n));const B=new THREE.Box3().setFromObject(m),c=B.getCenter(new THREE.Vector3()),s=B.getSize(new THREE.Vector3()),r=s.length()/2;
      for(const y of Y){const cam=new THREE.PerspectiveCamera(24,W/H,.1,900),D=r/Math.sin(.2)*.88;cam.position.set(c.x+Math.sin(y)*D*.95,c.y+D*.27,c.z+Math.cos(y)*D*.95);cam.lookAt(c);ren.render(S,cam);const X=k%C*W,Yy=(k/C|0)*H;g.drawImage(ren.domElement,X,Yy);g.fillStyle='#000';g.font='13px monospace';g.fillText(t+' '+(w||''),X+6,Yy+16);k++}}
     return[cv.toDataURL('image/jpeg',.88),tri]}""",[L,yaws,C])
    import base64;open(OUT/'models.jpg','wb').write(base64.b64decode(u[0].split(',')[1]));print(' | '.join(u[1]));print('out/models.jpg')
