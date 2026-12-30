// plays battles and writes down every line a crew says, so that we know what has to be recorded
//   npm run build && node tools/voices/lines.cjs [battles per side and difficulty] [sides]
const S=require('../../dist/sim.cjs'),fs=require('fs'),path=require('path'),out={},n0=+process.argv[2]||12,dir=path.join(__dirname,'work');fs.mkdirSync(dir,{recursive:true});
for(const n of process.argv[3]?process.argv[3].split(','):Object.keys(S.SK).filter(n=>S.NATIONS[n])){
  const M=out[n]={};
  for(const level of[1,2])for(let i=0;i<n0;i++){
    const G=S.newGame(level,i*131+9,n),bot=Object.assign(S.newBot(),{human:true});
    for(let q=0;q<12000&&!G.over;q++){S.step(G,.1);S.botStep(G,.1,bot);for(const e of G.events)if(e.type==='say')M[e.t]=(M[e.t]||0)+1;G.events.length=0}}
  console.log(n,Object.keys(M).length,'lines')}
fs.writeFileSync(path.join(dir,'lines.json'),JSON.stringify(out));
