import {S,sides as pick} from './lib.mjs';const sides=pick(process.argv[2]);// npm run audit -- <sides|all>   For every line of firing points: how much of the ground in front is in view, how near an enemy can come unseen, and whether the way back is covered
for(const nat of sides){const N=S.NATIONS[nat];if(!N)continue;let G;try{G=S.newGame(2,77,nat)}catch(e){console.log(nat,e.message);continue}
 const atk=G.atk,row={nat,geo:N.war,atk,l:[]},P=[0,1,2].map(b=>S.FPX[b].map(x=>[x,S.zAt(b,x)]));
 // the way the other side comes: straight lanes, or the floor of the pass where the map has one
 const lanes=[-300,0,300],hed=!!N.hedge;
 const see=(p,h,q,hq)=>S.los(G,{x:p[0],y:S.H(p[0],p[1])+h,z:p[1]},{x:q[0],y:S.H(q[0],q[1])+hq,z:q[1]},true);
 for(let b=0;b<3;b++){const pts=P[b],cx=S.CX[b],far=hed?600:2200,st=hed?20:75;let V=0,T=0,H=0,first=[],blind=[],pv=[0,0,0],back=0,bt=0;
  for(const l of lanes){let f=0,run=0,mx=0,mxAt=0;for(let d=far;d>=(hed?30:150);d-=st){const mid=pts[1],q=[cx+l*(hed?.6:1),mid[1]-d];const s=pts.map(p=>see(p,2.9,q,2.4));T++;const any=s.some(Boolean);s.forEach((v,i)=>{if(v)pv[i]++});if(any){V++;if(!f)f=d;if(!pts.some((p,i)=>s[i]&&see(q,2.4,p,1.3)))H++;run=0}else{run+=st;if(run>mx){mx=run;mxAt=d}}}first.push(f);blind.push(mx+'@'+mxAt)}
  // is the way back to the next line covered from where the enemy will be when you leave
  if(!atk&&b<2)for(const p of pts){const n=P[b+1].reduce((a,c)=>Math.hypot(c[0]-p[0],c[1]-p[1])<Math.hypot(a[0]-p[0],a[1]-p[1])?c:a);for(let k=1;k<10;k++){const q=[p[0]+(n[0]-p[0])*k/10,p[1]+(n[1]-p[1])*k/10];for(const l of lanes){bt++;if(see([cx+l*(hed?.6:1),pts[1][1]-(hed?150:700)],2.4,q,2))back++}}}
  const gap=b<2?Math.round(S.POS[b+1]-S.POS[b]):0,side=pts.map(p=>{const s=Math.hypot(S.H(p[0]+10,p[1])-S.H(p[0]-10,p[1]),S.H(p[0],p[1]+10)-S.H(p[0],p[1]-10))/20;return+(s).toFixed(2)});
  row.l.push({view:+(V/T).toFixed(2),pts:pv.map(v=>+(v/T).toFixed(2)),hulldown:+(H/Math.max(1,V)).toFixed(2),first,blind,exposedBack:bt?+(back/bt).toFixed(2):null,gap,slope:Math.max(...side),spread:Math.round(Math.max(...pts.map(p=>p[0]))-Math.min(...pts.map(p=>p[0])))})}
 console.log(nat.padEnd(4),N.war.padEnd(5),atk?'ATT':'DEF');row.l.forEach((q,i)=>console.log('   ',i,'view',q.view,q.pts.join('/'),'hd',q.hulldown,'first',q.first.join('/'),'blind',q.blind.join(' '),'back',q.exposedBack,'gap',q.gap,'slope',q.slope,'w',q.spread))}
