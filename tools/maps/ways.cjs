// Where the attack really goes: run it against a defender who never shoots and steps back a ridge each time they come close, and keep the tracks.
const S=require('../../dist/sim.cjs'),fs=require('fs');const out={},only=process.argv[2]&&process.argv[2].split(',');
for(const n in S.NATIONS){if(S.NATIONS[n].attack||only&&!only.includes(n))continue;let G;const T=[[],[],[]];
 for(const seed of[3,4]){try{G=S.newGame(2,seed,n)}catch(e){G=null;break}G.plt=[];G.cars=[{dead:true,car:true}];G.reliefT=1;const last=new Map();let bp=0;
  for(let q=0;q<11000;q++){G.over=null;G.rout=null;G.gun=false;G.mob=true;G.missiles=[];G.arty=[];G.heliN=99;G.jetN=99;G.inf=[];G.footN=99;G.push=null;G.hold=null;G.shells=[];G.heli=G.jet=null;for(const k in G.hurt)G.hurt[k]=0;G.move=null;
   const f=S.lead(G);while(bp<2&&f>S.POS[bp]-420)bp++;G.x=S.FPX[bp][1];G.z=S.zAt(bp,G.x);G.h=G.hWant=0;try{S.step(G,.1)}catch(e){console.log('ERR',n,e.message);break}G.events.length=0;
   if(q%10===0){for(const e of G.en){if(e.dead||e.def)continue;let a=last.get(e);if(!a){last.set(e,a=[]);T[e.pl].push(a)}const l=a[a.length-1];if(!l||Math.hypot(l[0]-e.x,l[1]-e.z)>25)a.push([e.x,e.z])}if(f>S.POS[2]-60||G.time>1000)break}}}
 if(!G)continue;const end=S.POS[2]-60,L=[];for(const P of T){const row=[];for(let z=-4100;z<=end;z+=90){const xs=[];for(const a of P)for(let i=1;i<a.length;i++)if(a[i-1][1]<=z&&a[i][1]>z){xs.push(a[i][0]);break}if(xs.length>=Math.max(2,Math.min(4,P.length*.3))){xs.sort((a,b)=>a-b);row.push([xs[xs.length>>1],z])}}if(row.length>5){for(let k=0;k<(S.craggy()?0:2);k++)for(let i=1;i<row.length-1;i++)row[i][0]=(row[i-1][0]+2*row[i][0]+row[i+1][0])/4;L.push(row)}}
 // two platoons on one road are one arrow
 const K=[];for(const r of L){if(K.some(k=>{let s=0,c=0;for(const[x,z]of r){const q=k.find(p=>p[1]===z);if(q){s+=Math.abs(q[0]-x);c++}}return c&&s/c<70}))continue;K.push(r)}
 out[S.GEOID]=K.map(r=>r.flatMap(p=>[Math.round(p[0]),Math.round(p[1])]));let st=0;for(const r of K)for(let i=1;i<r.length;i++)if(!S.CT)st=Math.max(st,S.cliffs([{x:r[i-1][0],z:r[i-1][1]},{x:r[i][0],z:r[i][1]}]));console.log(n,S.GEOID,'arrows',K.length,'from',K.map(r=>r[0][1]).join(),'to',K.map(r=>r[r.length-1][1]).join(),'of',Math.round(end),'steepest',st.toFixed(2))}
if(!only)fs.writeFileSync('ways.json',JSON.stringify(out));
