require('fs').mkdirSync(require('path').join(__dirname,'../../out'),{recursive:true});const S=require('../../dist/sim.cjs');const P='us uk rok il cn se de jp ca bg bj ly dk sn ma sg er fa no nk'.split(' ');
const out={};for(const n of P){let G;try{G=S.newGame(1,5,n)}catch(e){continue}const N=G.N;const H=S.H,g=S.GEO;
 const rows=[];for(let b=0;b<3;b++){const xs=S.FPX[b];const r=xs.map(x=>{const z=S.zAt(b,x),h=H(x,z);let s=0,k=0,mx=-1e9;for(let i=-8;i<=8;i++)for(let j=-8;j<=8;j++){const u=H(x+i*75,z+j*75);s+=u;k++;mx=Math.max(mx,u)}
  let fr=0,c=0;for(const d of[300,600,900,1200,1500])for(const o of[-300,0,300]){fr+=H(x+o,z-d);c++}
  // crest: highest ground within 400 m front or back on the same line
  let best=h,bd=0;for(let d=-450;d<=450;d+=25){const u=H(x,z+d);if(u>best){best=u;bd=d}}
  // seen area
  let v=0,t=0;for(let d=400;d<=2200;d+=200)for(let o=-700;o<=700;o+=175){t++;if(S.los(null,{x,y:h+2.6,z},{x:x+o,y:H(x+o,z-d)+2.4,z:z-d},true))v++}
  return{x,z:Math.round(z),tpi:+(h-s/k).toFixed(1),over:+(h-fr/c).toFixed(1),crest:+(best-h).toFixed(1),bd,vis:+(v/t).toFixed(2)}});rows.push(r)}
 out[n]=rows;console.log(n,G.N.war,rows.map((r,i)=>'R'+(i+1)+' '+r.map(q=>`${q.tpi}/${q.over}/crest+${q.crest}@${q.bd}/v${q.vis}`).join('  ')).join('\n   '));
 const D=[];for(let z=-3400;z<=1700;z+=30){const l=[];for(let x=-1100;x<=3100;x+=30)l.push(+H(x,z).toFixed(1));D.push(l)}out[n+'_h']=D}
require('fs').writeFileSync(require('path').join(__dirname,'../../out/audit.json'),JSON.stringify(out));
