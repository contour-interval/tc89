'use strict';
// Pure game logic: no DOM, no graphics. Distances in metres, -z is toward the enemy.
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
function mulberry(a){return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const LEVELS=[
 {name:'Gunnery range',range:true,blurb:'Start here. Pop-up and moving targets behind berms. Nobody shoots back.',n:0,waves:0,markers:true,bound:false,smoke:false,arty:0,cover:false,memory:false,share:0,react:false,flank:false,hunt:false},
 {name:'Easy',blurb:'Two companies using cover. Platoons bound, pop smoke, and call artillery if you linger.',n:10,waves:2,markers:true,bound:true,smoke:true,arty:4,cover:true,memory:false,share:0,react:false,flank:false,hunt:false},
 {name:'Hard',blurb:'Three companies. They flank, share what they see, remember your positions and shell them.',n:10,waves:3,markers:false,bound:true,smoke:true,arty:2,cover:true,memory:true,share:2,react:true,flank:true,hunt:true}];
// the two tanks. SABOT/HEAT are the slot names; a Chieftain calls them Fin and HESH
const NATIONS={
 us:{std:{avg:22,extra:0},me:'Two-Two',war:'fulda',grounds:'graf',V:{SABOT:1575,HEAT:1140},hurt:.35,load:6,slow:13,ready:17,rounds:{SABOT:28,HEAT:12},fwd:12,dash:13,rev:9,revDash:11,up:1.6,slew:.7,track:[.4,1.5],plt:[['Two-One',-120],['Two-Three',120],['Two-Four',200,'M3F']],
  hide:1,heatWindow:90,stall:0,village:'Rasdorf',corps:'V Corps',net:'Blackhorse Six'},
 uk:{std:{avg:30,extra:10},me:'11A',war:'sib',grounds:'hohne',V:{SABOT:1530,HEAT:670},hurt:.27,load:8,slow:14,ready:14,rounds:{SABOT:30,HEAT:20},fwd:8.5,dash:10,rev:5.5,revDash:6.5,up:2.1,slew:.45,track:[.6,2],plt:[['11',-120],['11B',140]],
  hide:.8,heatWindow:70,stall:.07,village:'Sibbesse',corps:'1st British Corps',net:'Zero'},
 // the counterattack: a South Korean K1 against dug-in North Korean armour
 rok:{std:{avg:22,extra:0},me:'Two-Two',war:'uij',grounds:'pocheon',V:{SABOT:1495,HEAT:1170},hurt:.3,load:7,slow:13,ready:12,rounds:{SABOT:31,HEAT:16},fwd:12,dash:14,rev:8,revDash:10,up:1.4,slew:.65,track:[.4,1.5],plt:[['Two-One',-120],['Two-Three',120],['Two-Four',200]],
  hide:.85,heatWindow:90,stall:0,village:'Deokjeong',corps:'I Corps',net:'Tiger Six',msl:115,attack:true,defs:[0,8,9],cnt:[0,9,10],tank:'T-62',carrier:'VTT-323',gun:'115 mm'},
 // the other side of the same hill: a T-80B company commander, three to a tank, fed by an autoloader, with one slow reverse gear
 su:{title:'T-80B',std:{avg:24,extra:4},me:'Buran',war:'su',grounds:'su',V:{SABOT:1700,HEAT:905},hurt:.3,load:7,slow:24,ready:28,rounds:{SABOT:22,HEAT:14},fwd:13,dash:15,rev:3,revDash:3.3,up:1.5,slew:.4,track:[.6,2],
  plt:[['Buran-1',-120],['Buran-2',120],['Buran-3',-210],['Buran-4',210],['Buran-5',-300],['Buran-6',300]],reserve:3,lead:true,auto:true,crewN:3,
  penR:1700,brew:.35,sideK:.6,bustle:.65,hide:.62,heatWindow:90,stall:0,village:'Geisa',corps:'the 8th Guards Army',net:'Groza',fsnet:'Groza',
  attack:true,defs:[0,6,8],cnt:[0,8,10],from:'the west',tank:'M1',carrier:'Bradley',gun:'120 mm',wq:.75,wr:1.7,frail:.5,guns:{he:[0,4,4],sm:[0,3,3],slow:16,r:115,no:[0,0,.08]},skin:{T72:'M1E',BMP:'M3'},wing:'T80F'},
 // the Golan, twice: the same ridge between Hermonit and Booster with the two tanks Israel really had there
 il:{title:'Merkava 2',std:{avg:24,extra:2},me:'Two-Alpha',war:'golan',grounds:'golan',V:{SABOT:1455,HEAT:1175},hurt:.23,load:6.5,slow:9,ready:6,rounds:{SABOT:32,HEAT:20},fwd:9.5,dash:11,rev:6,revDash:7,up:1.7,slew:.5,track:[.5,1.8],
  plt:[['Two',-130],['Two-Bravo',140]],engineFront:true,sideK:.25,bustle:.12,hide:.72,heatWindow:90,stall:0,village:'the Wasset junction',corps:'the reserve division',net:'Kodkod',msl:115,wq:1.25,wing:'MK2'},
 sho:{title:'Centurion',std:{avg:26,extra:4},me:'Three-Alpha',war:'golan',grounds:'golan',V:{SABOT:1455,HEAT:1175},hurt:.25,load:7,slow:10,ready:11,rounds:{SABOT:44,HEAT:28},fwd:8,dash:9.5,rev:3.4,revDash:3.6,up:2,slew:.42,track:[.6,2],
  plt:[['Three',-130],['Three-Bravo',140]],era:.5,sideK:.45,bustle:.35,hide:.85,heatWindow:90,stall:0,village:'the Wasset junction',corps:'the reserve division',net:'Kodkod',msl:115,wq:1.25,wing:'CENT'}};
const COY=n=>[[n+'-1',-120],[n+'-2',120],[n+'-3',-210],[n+'-4',210],[n+'-5',-300],[n+'-6',300]];
Object.assign(NATIONS,{
 // the Ussuri at Zhenbao, both banks: Type 69s on the bluffs, T-62s coming over the ice
 cn:{title:'Type 69',std:{avg:26,extra:4},me:'Songhua-2',war:'zhen',grounds:'zhen',V:{SABOT:1480,HEAT:900},hurt:.23,load:7.5,slow:13,ready:18,rounds:{SABOT:22,HEAT:12},fwd:8.5,dash:10,rev:2.6,revDash:2.8,up:1.9,slew:.36,track:[.7,2.2],
  plt:[['Songhua-1',-130],['Songhua-3',140]],sideK:.55,bustle:.5,hide:.68,heatWindow:90,stall:0,village:'the Harbin road',corps:'the group army',net:'Changbai',msl:115,tank:'T-62',carrier:'BMP',gun:'115 mm',wq:1.2,skin:{T72:'T62'},wing:'T59F'},
 so:{title:'T-62',std:{avg:26,extra:4},me:'Amur',war:'zhs',grounds:'zhs',V:{SABOT:1615,HEAT:900},hurt:.3,load:8.5,slow:14,ready:20,rounds:{SABOT:24,HEAT:14},fwd:10,dash:12,rev:2.2,revDash:2.4,up:1.8,slew:.36,track:[.7,2.2],plt:COY('Amur'),reserve:3,lead:true,
  sideK:.55,bustle:.5,hide:.66,heatWindow:90,stall:0,village:'the river',corps:'the 5th Army',net:'Taiga',fsnet:'Taiga',msl:115,
  attack:true,defs:[0,6,8],cnt:[0,8,8],from:'the west',tank:'Type 69',carrier:'Type 63',nomis:true,gun:'100 mm',wq:.75,wr:1.5,frail:.5,guns:{he:[0,4,4],sm:[0,3,3],slow:16,r:115,no:[0,0,.08]},skin:{T72:'T59',BMP:'YW531'},wing:'T62F'},
 // the Punjab plain by Chawinda, both sides of the same canal banks
 in:{title:'T-72M1',std:{avg:24,extra:4},me:'Trishul-2',war:'sin',grounds:'sin',V:{SABOT:1710,HEAT:905},hurt:.3,load:7.5,slow:24,ready:22,rounds:{SABOT:20,HEAT:14},fwd:11.5,dash:13,rev:1.3,revDash:1.4,up:1.8,slew:.36,track:[.6,2],auto:true,
  plt:[['Trishul-1',-130],['Trishul-3',130]],brew:.4,sideK:.6,bustle:.65,hide:.64,heatWindow:90,stall:0,village:'the border',corps:'the strike corps',net:'Garud',
  attack:true,defs:[0,7,9],cnt:[0,8,9],from:'the south',tank:'Type 59',carrier:'M901',gun:'100 mm',wq:1.35,skin:{T72:'T59',BMP:'M901'},wing:'T72F'},
 pk:{title:'Type 59',std:{avg:27,extra:4},me:'Khyber-2',war:'sial',grounds:'sial',V:{SABOT:1480,HEAT:900},hurt:.2,load:7.5,slow:13,ready:18,rounds:{SABOT:22,HEAT:12},fwd:8.5,dash:10,rev:2.6,revDash:2.8,up:1.9,slew:.34,track:[.8,2.4],
  plt:[['Khyber-1',-130],['Khyber-3',130],['Khyber-4',240]],penR:1500,sideK:.55,bustle:.5,hide:.66,heatWindow:90,stall:0,village:'Chawinda',corps:'the armoured division',net:'Shaheen',msl:115,gun:'125 mm',wq:1,wing:'T59F'}});
Object.assign(NATIONS,{
 // no turret: the gun is bolted to the hull, so the whole tank turns to aim and must stand still to shoot. It backs away as fast as it advances
 se:{ghost:true,heliMax:3,jetMax:3,foeAir:true,title:'Strv 103C',std:{avg:25,extra:4},me:'Kalle Bertil',war:'kalix',grounds:'kalix',V:{SABOT:1470,HEAT:730},hurt:.24,load:4,slow:20,ready:45,rounds:{SABOT:25,HEAT:20},fwd:11,dash:13,rev:11,revDash:13,up:1.5,slew:.5,track:[.8,2.5],fixed:true,auto:true,
  plt:[['Kalle Adam',-130],['Kalle Cesar',140]],sideK:.65,bustle:.4,hide:.52,heatWindow:70,stall:0,village:'the Kalix bridges',corps:'the armoured brigade',net:'Kalle Johan',msl:150,tank:'T-55',gun:'100 mm',wq:1.2,skin:{T72:'T59'},wing:'S103'},
 // the same canal banks with two descendants of the 105 mm L7 facing each other
 vj:{title:'Vijayanta',std:{avg:26,extra:4},me:'Falcon-2',war:'sin',grounds:'sin',V:{SABOT:1480,HEAT:730},hurt:.3,load:6.5,slow:12,ready:16,rounds:{SABOT:30,HEAT:14},fwd:9.5,dash:11.5,rev:4,revDash:4.8,up:1.8,slew:.45,track:[.7,2.1],hesh:true,
  plt:[['Falcon-1',-130],['Falcon-3',130],['Falcon-4',220]],penR:1500,sideK:.6,bustle:.4,hide:.8,heatWindow:70,stall:.05,village:'the border',corps:'the strike corps',net:'Garud',
  attack:true,defs:[0,7,9],cnt:[0,8,10],from:'the south',tank:'M48',carrier:'M901',gun:'105 mm',wq:1.2,skin:{T72:'M48',BMP:'M901'},wing:'VIJF'},
 pt:{title:'M48A5',std:{avg:25,extra:4},me:'Chenab-2',war:'sial',grounds:'sial',V:{SABOT:1500,HEAT:1170},hurt:.27,load:7,slow:12,ready:14,rounds:{SABOT:34,HEAT:20},fwd:9,dash:11,rev:4.5,revDash:5.2,up:1.8,slew:.42,track:[.7,2.1],
  plt:[['Chenab-1',-130],['Chenab-3',130]],penR:1400,sideK:.5,bustle:.4,hide:.95,heatWindow:90,stall:0,village:'Chawinda',corps:'the armoured division',net:'Shaheen',msl:115,tank:'Vijayanta',gun:'105 mm',wq:1.15,skin:{T72:'VIJ'},wing:'M48F'}});
Object.assign(NATIONS,{
 // Angola: the same rises seen from both sides
 cu:{title:'T-55',std:{avg:28,extra:5},me:'Guaso-2',war:'cui',grounds:'cui',V:{SABOT:1415,HEAT:900},hurt:.32,load:8,slow:14,ready:18,rounds:{SABOT:24,HEAT:16},fwd:9,dash:10.5,rev:1.9,revDash:2.1,up:1.8,slew:.3,track:[.9,2.9],
  plt:[['Guaso-1',-130],['Guaso-3',130],['Guaso-4',230]],penR:1500,sideK:.55,bustle:.5,hide:.68,heatWindow:90,stall:0,village:'Cuito Cuanavale',corps:'the armoured brigade',net:'Trueno',msl:200,tank:'Olifant',carrier:'Ratel',gun:'105 mm',wq:1.15,skin:{T72:'OLIE',BMP:'RATEL'},wing:'T59F'},
 za:{title:'Olifant Mk1A',std:{avg:25,extra:4},me:'Oscar-2',war:'cuz',grounds:'cuz',V:{SABOT:1480,HEAT:1170},hurt:.28,load:6.8,slow:12,ready:14,rounds:{SABOT:44,HEAT:28},fwd:8,dash:9.8,rev:3,revDash:3.4,up:1.9,slew:.4,track:[.65,2],
  plt:[['Oscar-1',-130],['Oscar-3',130],['Oscar-4',230]],penR:1200,sideK:.5,bustle:.35,hide:.9,heatWindow:90,stall:0,village:'the border',corps:'the task force',net:'Zulu',
  attack:true,defs:[0,7,10],cnt:[0,8,10],from:'the west',tank:'T-55',gun:'100 mm',msl:115,wq:1.2,skin:{T72:'T59'},wing:'OLI'},
 // Kuwait: the rises above Al Jahra
 kw:{title:'BMP-2',std:{avg:25,extra:4},me:'Dana-2',war:'kuw',grounds:'kuw',V:{SABOT:970,HEAT:215},hurt:.28,load:2.4,slow:16,ready:99,rounds:{SABOT:50,HEAT:8},fwd:15,dash:18,rev:3,revDash:3.4,up:1.1,slew:.6,track:[.5,1.5],ifv:true,auto:true,crewN:3,frail:.9,
  plt:[['Dana-1',-130],['Dana-3',140]],penR:4000,engineFront:true,sideK:.85,bustle:.5,hide:.48,heatWindow:70,stall:.06,village:'Al Jahra',corps:'the rest of the brigade',net:'Qasr',tank:'T-72',msl:115,wq:1.2,skin:{T72:'T72'},wing:'BMP2'},
 iq:{title:'T-72M1',std:{avg:25,extra:4},me:'Asad-2',war:'kui',grounds:'kui',V:{SABOT:1710,HEAT:905},hurt:.3,load:7.5,slow:24,ready:22,rounds:{SABOT:20,HEAT:14},fwd:11,dash:12.5,rev:1.3,revDash:1.4,up:1.8,slew:.36,track:[.65,2.1],auto:true,
  plt:[['Asad-1',-130],['Asad-3',130],['Asad-4',230]],brew:.4,sideK:.6,bustle:.65,hide:.64,heatWindow:90,stall:0,village:'the border',corps:'the armoured division',net:'Najm',
  attack:true,defs:[0,7,9],cnt:[0,8,9],from:'the south',tank:'Chieftain',carrier:'M901',gun:'120 mm',wq:1.2,skin:{T72:'CHE',BMP:'BMP'},wing:'T72F'},
 // Mehran, where the plain meets the Zagros
 ir:{title:'M60A1',std:{avg:27,extra:4},me:'Toofan-2',war:'meh',grounds:'meh',V:{SABOT:1480,HEAT:1170},hurt:.27,load:6.8,slow:12,ready:13,rounds:{SABOT:35,HEAT:28},fwd:8.5,dash:10,rev:4,revDash:4.6,up:1.9,slew:.42,track:[.95,3],
  plt:[['Toofan-1',-130],['Toofan-3',130]],penR:1300,sideK:.5,bustle:.4,hide:.97,heatWindow:90,stall:0,village:'Mehran',corps:'the armoured division',net:'Alvand',msl:115,tank:'T-62',gun:'115 mm',wq:1.1,skin:{T72:'T62'},wing:'M60'},
 // III German Corps. The commander has his own stabilised sight, so the next target is already found when he hands over: hk.
 // Most of the ammunition stands in the hull beside the driver
 de:{title:'Leopard 2A4',std:{avg:21,extra:3},me:'Hagen-2',war:'kas',grounds:'kas',V:{SABOT:1650,HEAT:1140},hurt:.25,load:6.5,slow:14,ready:15,rounds:{SABOT:27,HEAT:15},fwd:13,dash:15.5,rev:7.5,revDash:8.6,up:1.4,slew:.72,track:[.5,1.5],hk:true,
  plt:[['Hagen-1',-130],['Hagen-3',130]],hbrew:.4,sideK:.45,hide:.88,heatWindow:90,stall:0,village:'Rotenburg',corps:'the 5th Panzer Division',net:'Falke',wq:1,skin:{T72:'T72'},wing:'LEO2'},
 jp:{few:[0,13,10],sea:true,red:true,title:'Type 74',std:{avg:24,extra:3},me:'Yuki-2',war:'hok',grounds:'hok',V:{SABOT:1490,HEAT:730},hesh:true,kneel:true,hurt:.27,load:6.8,slow:12,ready:14,rounds:{SABOT:32,HEAT:22},fwd:10.5,dash:12.5,rev:5,revDash:5.8,up:1.8,slew:.45,track:[.6,1.8],
  plt:[['Yuki-1',-130],['Yuki-3',130],['Yuki-4',230]],penR:1500,sideK:.55,bustle:.4,hide:.64,heatWindow:80,stall:0,village:'the Wakkanai road',corps:'the 2nd Division',net:'Taisetsu',msl:115,tank:'T-55',gun:'100 mm',carrier:'BTR',wq:1.15,skin:{T72:'T59',BMP:'BTR60'},wing:'T74'},
 at:{title:'Kürassier',std:{avg:25,extra:4},me:'Enzian-2',war:'bru',grounds:'bru',V:{SABOT:800,HEAT:700},heat:true,hurt:.27,load:5,slow:26,ready:12,rounds:{SABOT:28,HEAT:14},fwd:13.5,dash:17,rev:6.5,revDash:7.5,up:1.2,slew:.6,track:[.7,2.2],auto:true,crewN:3,
  plt:[['Enzian-1',-130],['Enzian-3',130],['Enzian-4',230]],penR:3500,sideK:.7,bustle:.6,hide:.55,heatWindow:90,stall:0,village:'the Vienna road',corps:'the Panzergrenadier division',net:'Adler',msl:115,tank:'T-55',gun:'100 mm',wq:1.2,skin:{T72:'T59'},wing:'SK105'},
 ca:{title:'Leopard C1',std:{avg:23,extra:3},me:'21A',war:'frk',grounds:'graf',V:{SABOT:1490,HEAT:730},hesh:true,hurt:.27,load:6.6,slow:12,ready:13,rounds:{SABOT:33,HEAT:22},fwd:12.5,dash:15,rev:6,revDash:6.7,up:1.4,slew:.52,track:[.55,1.7],
  plt:[['21',-120],['21B',140],['21C',230]],penR:1700,sideK:.6,bustle:.35,hide:.76,heatWindow:80,stall:0,village:'Pegnitz',corps:'the 1st Canadian Division',net:'Niner',msl:200,tank:'T-72',wq:1.12,skin:{T72:'T72'},wing:'LEO1'},
 fr:{title:'AMX-30B2',std:{avg:24,extra:4},me:'Rouge-2',war:'ing',grounds:'ing',V:{SABOT:1525,HEAT:1000},hurt:.3,load:6.8,slow:12,ready:19,rounds:{SABOT:27,HEAT:20},fwd:12.5,dash:15,rev:6,revDash:7,up:1.4,slew:.5,track:[.6,1.8],
  plt:[['Rouge-1',-130],['Rouge-3',130],['Rouge-4',230]],penR:1700,sideK:.62,bustle:.4,hide:.74,heatWindow:90,stall:0,village:'the Danube',corps:'the 2nd French Corps',net:'Vert',
  attack:true,defs:[0,7,9],cnt:[0,8,10],from:'the east',msl:200,tank:'T-72',wq:1.15,skin:{T72:'T72'},wing:'AMX'}});
for(const[k,t,sk,wg]of[['us','M1A1',{T72:'T80'},'M1'],['uk','Chieftain',{T72:'T80'},'CH'],['rok','K1',{T72:'T62',BMP:'APC'},'K1']])Object.assign(NATIONS[k],{title:t,skin:sk,wing:wg});
const tankName=(G,e)=>e.aa?aaName(G):e.sea&&!e.sea.swim&&!e.sea.air?'hovercraft':e.light?'PT-76':e.relic?'old turret':e.trk?'truck':e.type==='TEAM'?'missile team':e.type==='HELO'?'helicopter':e.type==='T72'?'tank':(G.N.carrier||'BMP');
// The other side of every remaining map. Same crews and tanks as elsewhere, different ground, platoon and opponent
const three=n=>[[n+'-1',-130],[n+'-3',130],[n+'-4',230]],two=n=>[[n+'-1',-130],[n+'-3',130]];
const other=(base,o)=>Object.assign({},NATIONS[base],{lead:false,reserve:0,guns:undefined,frail:undefined,wr:undefined,fsnet:undefined},o);
Object.assign(NATIONS,{
 sk:other('su',{me:'Vulkan-2',plt:three('Vulkan'),war:'kss',grounds:'kss',defs:[0,5,6],cnt:[0,7,8],from:'the west',corps:'the 1st Guards Tank Army',net:'Zenit',tank:'Leopard 2',carrier:'Marder',gun:'120 mm',wq:1.15,skin:{T72:'LEO2E',BMP:'MARDER'},}),
 sb:other('su',{me:'Granit-2',plt:three('Granit'),war:'sbs',grounds:'sbs',defs:[0,5,6],cnt:[0,7,8],from:'the west',corps:'the 3rd Shock Army',net:'Almaz',tank:'Chieftain',carrier:'Striker',gun:'120 mm',msl:185,wq:.95,skin:{T72:'CHE',BMP:'STRK'},}),
 // sj is defined below, once the light tank it borrows from exists
 hu:other('cu',{title:'T-55',me:'Tisza-2',plt:three('Tisza'),war:'brs',grounds:'brs',attack:true,defs:[0,7,9],cnt:[0,8,10],from:'the west',village:'Bruck',corps:'the 5th Army',net:'Balaton',tank:'Kürassier',carrier:'Saurer',gun:'105 mm',msl:200,wq:1.2,skin:{T72:'SK105E',BMP:'M113'},}),
 // Thrace. The Bulgarians have old German turrets dug into the hillside; the Turks have to get past them
 bg:other('cu',{title:'T-55',me:'Rila-2',plt:three('Rila'),war:'thr',grounds:'thr',village:'Svilengrad',corps:'the 3rd Army',net:'Pirin',tank:'M48',carrier:'M113 TOW',gun:'105 mm',msl:185,wq:1.15,bunk:true,skin:{T72:'M48',BMP:'M113T'},}),
 tr:other('pt',{title:'M48A5T1',me:'Kartal-2',plt:three('Kartal'),war:'ths',grounds:'ths',attack:true,defs:[0,6,6],cnt:[0,8,9],from:'the north',village:'the Maritsa',corps:'the 1st Army',net:'Ergene',tank:'T-55',gun:'100 mm',msl:115,wq:1.15,relics:true,skin:{T72:'T59'},}),
 // the pass above Zhangjiakou, where the firing positions were cut into the hill twenty years before
 bj:other('cn',{title:'Type 59-II',me:'Juyong-2',plt:three('Juyong'),war:'zjk',grounds:'zjk',village:'the Beijing road',corps:'the group army',net:'Yanshan',tank:'T-72',gun:'125 mm',msl:200,wq:1.15,tunnel:true,penR:1700,rounds:{SABOT:24,HEAT:14},skin:{T72:'T72'},}),
 mg:other('iq',{title:'T-72A',me:'Kerulen-2',plt:three('Kerulen'),war:'zjs',grounds:'zjs',defs:[0,6,7],cnt:[0,7,8],from:'the south',village:'the Beijing road',corps:'the 39th Army',net:'Selenga',tank:'Type 59',carrier:'Type 63',nomis:true,gun:'105 mm',msl:120,wq:1.12,holes:true,skin:{T72:'T59',BMP:'YW531'},}),
 // Ouadi Doum. Fast wheels against tanks that turn their turrets slowly
 ly:other('cu',{title:'T-55',me:'Saqr-2',plt:three('Saqr'),war:'oua',grounds:'oua',village:'the airstrip',corps:'the garrison',net:'Sirte',tank:'AML-90',carrier:'Toyota',gun:'90 mm',msl:200,wq:1.15,ev:1.45,penR:3000,skin:{T72:'AMLE',BMP:'TOYO'},}),
 td:{title:'AML-90',std:{avg:27,extra:4},me:'Ennedi-2',war:'ous',grounds:'ous',V:{SABOT:760,HEAT:640},heat:true,hurt:.3,load:7.5,slow:15,ready:10,rounds:{SABOT:14,HEAT:6},fwd:19,dash:24,rev:5,revDash:6,up:1,slew:.55,track:[.7,2.3],crewN:3,tcl:true,quick:true,escort:'TOYOF',
  plt:three('Ennedi'),penR:4000,sideK:.8,bustle:.6,hide:.42,heatWindow:90,stall:0,frail:.9,village:'the airstrip',corps:'the column',net:'Tibesti',
  attack:true,defs:[0,6,7],cnt:[0,7,8],from:'the north',tank:'T-55',gun:'100 mm',msl:115,wq:1.2,skin:{T72:'T59'},wing:'AML'},
 // the last line east of the Rhine, two days after the first flash. Nobody opens a hatch
 be:other('ca',{title:'Leopard 1BE',me:'Ardenne-2',plt:three('Ardenne'),war:'rhn',grounds:'rhn',village:'the Rhine bridges',corps:'Another brigade',net:'Escaut',tank:'T-64',carrier:'BMP',gun:'125 mm',msl:200,wq:1.25,hesh:false,nbc:true,penR:2000,skin:{T72:'T64'},wing:'LEO1C',}),
 sr:other('su',{title:'T-64B',me:'Oka-2',plt:three('Oka'),war:'rhs',grounds:'rhs',defs:[0,6,7],cnt:[0,7,8],from:"the west",village:"the Rhine",corps:'the tank army',net:'Volga',tank:'Leopard',carrier:'M113 TOW',gun:'105 mm',msl:200,wq:1.1,nbc:true,penR:1500,skin:{T72:'LEO1CE',BMP:'M113T'},wing:'T64F',}),
 // the Focsani gate. The whole village is in it
 ro:other('cu',{title:'TR-85',me:'Vrancea-2',plt:three('Vrancea'),war:'foc',grounds:'foc',village:'the Bucharest road',corps:'the 2nd Army',net:'Carpati',tank:'T-64',carrier:'BMP',gun:'125 mm',msl:200,wq:1.15,V:{SABOT:1460,HEAT:900},load:7.5,slow:13,ready:18,rounds:{SABOT:26,HEAT:15},fwd:10.5,dash:12.5,rev:3.6,revDash:4.2,slew:.42,track:[.65,2],penR:1700,village2:true,stockN:[0,5,4],skin:{T72:'T64'},wing:'TR85F',}),
 sm:other('su',{title:'T-64B',me:'Dnestr-2',plt:three('Dnestr'),war:'fos',grounds:'fos',defs:[0,6,7],cnt:[0,7,8],from:'the south',village:'the Bucharest road',corps:'the 14th Guards Army',net:'Prut',tank:'TR-85',carrier:'BMP',gun:'100 mm',msl:115,wq:1.1,militia:true,penR:1500,skin:{T72:'TR85'},wing:'T64F',}),
 // Patagonia. The wind never stops, and smoke does not last in it
 cl:other('pt',{title:'M-51',me:'Paine-2',plt:three('Paine'),war:'pat',grounds:'pat',V:{SABOT:800,HEAT:700},heat:true,hurt:.28,load:7.5,slow:13,ready:12,rounds:{SABOT:28,HEAT:19},fwd:8,dash:9.6,rev:2.6,revDash:2.9,slew:.42,track:[.9,2.8],penR:3500,sideK:.72,bustle:.45,hide:.95,village:'the Punta Arenas road',corps:'the 5th Division',net:'Austral',tank:'AMX-13',carrier:'AMX-VCI',gun:'105 mm',msl:140,wq:1.25,wind:true,skin:{T72:'AMX13E',BMP:'VAB'},wing:'M51',}),
 ar:other('ca',{title:'AMX-13',me:'Puma-2',plt:three('Puma'),war:'pas',grounds:'pas',attack:true,defs:[0,6,7],cnt:[0,8,9],from:'the south',village:'the Punta Arenas road',corps:'the brigade',net:'Andes',tank:'M-51',carrier:'M113',gun:'105 mm',msl:140,wq:1.2,wind:true,hk:false,hesh:false,heat:true,auto:true,crewN:3,V:{SABOT:800,HEAT:700},load:5,slow:26,ready:12,rounds:{SABOT:20,HEAT:12},track:[.85,2.6],slew:.5,up:1.2,fwd:11.5,dash:14.5,rev:5.5,revDash:6.3,engineFront:true,penR:3500,sideK:.7,bustle:.55,hide:.55,skin:{T72:'M51E',BMP:'M113T'},wing:'AMX13',}),
 // the Evros, or the Meric: two allies with the same tank from the same factory. Nobody shoots until he is sure
 tk:other('ca',{title:'Leopard 1A3T1',me:'Simsek-2',plt:three('Simsek'),war:'evr',grounds:'evr',village:'the Edirne road',corps:'the 1st Army',net:'Trakya',tank:'Leopard',carrier:'M113 TOW',gun:'105 mm',msl:185,wq:.78,hesh:false,twin:true,penR:1800,skin:{T72:'LEO1E',BMP:'M113T'},wing:'LEO1',}),
 gr:other('ca',{title:'Leopard 1A3GR',me:'Nestos-2',plt:three('Nestos'),war:'evs',grounds:'evs',attack:true,defs:[0,6,8],cnt:[0,8,9],from:'the east',village:'the Edirne road',corps:'the brigade',net:'Rodopi',tank:'Leopard',carrier:'M113 TOW',gun:'105 mm',msl:185,wq:1.2,hesh:false,twin:true,penR:1800,skin:{T72:'LEO1E',BMP:'M113T'},wing:'LEO1',}),
 // the Karst above Gorizia: bare rock full of hollows. It hides a tank anywhere, and it splinters
 yu:other('iq',{title:'M-84',me:'Soca-2',plt:three('Soca'),war:'kar',grounds:'kar',attack:false,defs:undefined,cnt:undefined,village:'the Ljubljana road',corps:'the 14th Corps',net:'Triglav',tank:'Leopard',carrier:'M113 TOW',gun:'105 mm',msl:185,wq:.88,rock:true,skin:{T72:'LEO1CE',BMP:'M113T'},wing:'T72F',}),
 it:other('ca',{title:'Leopard 1A2',me:'Lupo-2',plt:three('Lupo'),war:'krs',grounds:'krs',attack:true,defs:[0,5,7],cnt:[0,7,8],from:'the east',village:'the Ljubljana road',corps:'the 5th Corps',net:'Isonzo',tank:'M-84',carrier:'M-80',gun:'125 mm',msl:120,wq:1.2,hesh:false,rock:true,penR:2000,skin:{T72:'T72'},wing:'LEO1C',}),
 // Angeln: a tank of 1953 behind a hedge, against T-55s that have to come through it
 dk:other('sho',{title:'Centurion Mk V',me:'Hejre-2',plt:three('Hejre').concat([['Hejre-5',-240]]),war:'ang',grounds:'graf',hedge:true,V:{SABOT:1430,HEAT:600},load:5.5,slow:9,ready:12,rounds:{SABOT:40,HEAT:24},fwd:7.5,dash:9,rev:3.4,revDash:4,slew:.6,track:[.35,.9],penR:900,era:0,hide:.8,village:'the border',corps:'the Jutland Division',net:'Falster',tank:'T-55',carrier:'BMP',gun:'100 mm',msl:300,wq:1.7,ev:.8,skin:{T72:'T59'},wing:'OLI',}),
 pl:other('cu',{title:'T-55AM',me:'Wisla-2',plt:three('Wisla'),war:'ans',grounds:'graf',hedge:true,attack:true,defs:[0,4,4],cnt:[0,5,4],from:'the north',load:6.5,rev:2.4,revDash:2.6,slew:.5,track:[.4,1.1],village:'the border road',corps:'the Pomeranian army',net:'Baltyk',tank:'Centurion',carrier:'M113',gun:'84 mm',msl:300,wq:1.9,skin:{T72:'OLIE',BMP:'M113T'},wing:'T59F',}),
 dd:other('iq',{title:'T-72M',me:'Elbe-2',plt:three('Elbe'),war:'kss',grounds:'kss',defs:[0,6,7],cnt:[0,7,8],from:'the west',corps:'the 7th Panzer Division',net:'Saale',tank:'Leopard 2',carrier:'Marder',gun:'120 mm',penR:2300,wq:1.12,skin:{T72:'LEO2E',BMP:'MARDER'},}),
 // the Zagros above Khorramabad. The Sheridan has one short fat tube for two things: a guided missile that is no use close in, and a slow shell that is no use far out. The Iranians on the next hill are nobody's allies
 sn:other('kw',{title:'M551A1 Sheridan',me:'Razor-2',plt:three('Razor'),war:'zag',grounds:'zag',para:true,V:{SABOT:683,HEAT:320},hurt:.3,load:8,ready:99,rounds:{SABOT:20,HEAT:9},fwd:12.5,dash:16,rev:4,revDash:4.8,up:1.2,slew:.5,track:[.6,1.7],ifv:true,gl:true,sh:true,auto:false,crewN:4,frail:.8,engineFront:false,penR:4000,sideK:.85,bustle:.5,brew:.25,hide:.58,heatWindow:80,village:'the Khorramabad road',corps:'the 82nd Airborne',net:'Stiletto',tank:'T-72',carrier:'BMP',gun:'125 mm',msl:200,wq:1.25,neu:6,skin:{T72:'T72'},wing:'M551',}),
 sz:other('kw',{title:'BMP-2',ac:true,mix:2,load:1.9,slew:.7,rounds:{SABOT:50,HEAT:0},me:'Arax-2',plt:three('Arax'),attack:true,war:'zas',grounds:'zas',defs:[0,6,7],cnt:[0,7,8],from:'the south',village:'the Khorramabad road',corps:'the 4th Army',net:'Kazbek',tank:'Chieftain',carrier:'Sheridan',gun:'120 mm',msl:300,wq:1.15,skin:{T72:'CHE',BMP:'M551E'},wing:'BMP2',}),
 // the wall in Western Sahara: Moroccan M48s behind it, the Polisario coming at it in BMP-1s
 ma:other('pt',{title:'M48A5',me:'Toubkal-2',plt:three('Toubkal'),war:'sah',grounds:'sah',village:'Guelta Zemmur',corps:'the southern command',net:'Draa',tank:'T-55',carrier:'BMP',gun:'100 mm',msl:115,wq:1.1,ev:1.25,skin:{T72:'T59'},}),
 ws:other('kw',{title:'BMP-1',me:'Tiris-2',plt:three('Tiris'),war:'saw',grounds:'saw',attack:true,defs:[0,6,7],cnt:[0,7,8],from:'the west',village:'the wall',corps:'the military region',net:'Saguia',V:{SABOT:520,HEAT:118},hurt:.3,load:5.5,slow:18,ready:99,rounds:{SABOT:36,HEAT:4},fwd:14,dash:18,rev:2.6,revDash:3,up:1.1,slew:.55,track:[.6,1.9],ifv:true,b1:true,sh:true,auto:true,crewN:3,frail:.7,engineFront:true,penR:4000,sideK:.85,bustle:.45,hide:.46,heatWindow:80,tank:'M48',carrier:'M113 TOW',gun:'105 mm',msl:185,wq:1.35,skin:{T72:'M48',BMP:'M113T'},wing:'BMP1',}),
 // Johor, north of Singapore: the rubber estates along the road to Kulai
 sg:other('ca',{title:'AMX-13 SM1',ev:.6,me:'Kilat-2',plt:three('Kilat'),war:'sgp',grounds:'graf',hedge:true,rubber:true,V:{SABOT:1000,HEAT:750},hesh:false,heat:false,ap:true,auto:true,crewN:3,load:4.4,slow:26,ready:12,rounds:{SABOT:22,HEAT:15},fwd:12.5,dash:15,rev:5.5,revDash:6.3,up:1.1,slew:.55,track:[.5,1.4],engineFront:true,penR:3000,sideK:.7,bustle:.55,hide:.6,village:'the Kulai road',corps:'the division',net:'Temasek',tank:'Scorpion',carrier:'SIBMAS',gun:'90 mm',msl:180,wq:1.2,wind:false,skin:{T72:'SC90E',BMP:'SIBMAS'},cgun:true,wing:'AMX13',}),
 my:other('ca',{title:'Scorpion 90',me:'Harimau-2',plt:three('Harimau'),war:'sgs',grounds:'graf',hedge:true,rubber:true,attack:true,defs:[0,4,5],cnt:[0,4,6],from:'the south',V:{SABOT:900,HEAT:750},hesh:true,heat:true,auto:false,tcl:true,crewN:3,load:7,slow:13,ready:8,rounds:{SABOT:22,HEAT:12},fwd:16,dash:20,rev:6,revDash:7,up:1.1,slew:.6,track:[.5,1.4],engineFront:true,penR:3000,sideK:.7,bustle:.4,hide:.55,village:'the causeway road',corps:'the brigade',net:'Rimba',tank:'AMX-13',carrier:'M113',gun:'75 mm',msl:180,wq:1.3,skin:{T72:'AMX13E',BMP:'M113'},wing:'SC90',}),
 // Eritrea, March 1988: a column of the 29th Mechanized Brigade on the road over the Adi Shirum pass, and the captured tanks that waited for it
 er:other('cu',{title:'T-55',me:'Wedi-2',plt:three('Wedi'),war:'afa',grounds:'afa',convoy:true,twin:true,village:'Afabet',corps:'the 70th Division',net:'Sahel',tank:'T-55',carrier:'BTR',gun:'100 mm',msl:300,wq:1,sam:.5,skin:{T72:'T59',BMP:'VAB'},wing:'T59F'}),
 et:other('cu',{title:'T-55',me:'Anbessa-2',plt:three('Anbessa'),war:'afs',grounds:'afs',escortee:true,twin:true,attack:true,defs:[0,5,7],cnt:[0,5,7],from:'the south',village:'the river road',corps:'the brigade',net:'Zeray',tank:'T-55',carrier:'BTR',gun:'100 mm',msl:300,wq:1,skin:{T72:'T59',BMP:'VAB'},wing:'T59F'}),
 // Playitas de Cajobabo, on the south coast of Cuba: the second Marine division comes ashore by hovercraft under the guns of the fleet, and the Cubans are dug in on the hill behind the beach
 mc:other('ir',{title:'M60A1',me:'Nomad-2',plt:three('Nomad'),war:'cbs',grounds:'cbs',sea:true,attack:true,defs:[0,7,8],cnt:[0,8,9],from:'the north',village:'the Baracoa road',corps:'the 2nd Marine Division',net:'Breaker',tank:'T-55',carrier:'BMP',gun:'100 mm',msl:115,wq:1.1,relics:true,skin:{T72:'T59'},digZ:[[-170,110],[-40,520]],bigs:[['Naval guns','s'],['Harriers','j','c','Harrier']],stockN:[0,3,2]}),
 fa:other('so',{title:'T-62',me:'Ceiba-2',plt:three('Ceiba'),war:'cba',grounds:'cba',sea:true,attack:false,defs:undefined,cnt:undefined,from:undefined,reserve:0,lead:false,village:'the Baracoa road',corps:'the Eastern Army',net:'Yateras',fsnet:undefined,tank:'M60',carrier:'Amtrac',gun:'105 mm',msl:115,wq:1.05,wr:undefined,frail:undefined,guns:undefined,skin:{T72:'M60E',BMP:'AAV'}}),
 // Bardufoss, north Norway. The airfield is what the Soviets need, so it cannot be bombed flat, and they have to come for it out of the sky
});
Object.assign(NATIONS,{
 no:other('my',{few:[0,13,9],title:'NM-116',me:'Rype-2',plt:three('Rype'),war:'brd',grounds:'brd',air:true,attack:false,defs:undefined,cnt:undefined,from:undefined,hedge:undefined,rubber:undefined,tcl:undefined,ev:undefined,engineFront:undefined,crewN:undefined,V:{SABOT:640,HEAT:640},rounds:{SABOT:26,HEAT:15},load:6,slow:12,ready:10,fwd:12,dash:14.5,rev:5,revDash:6,hide:.62,penR:3000,village:'the Setermoen road',corps:'Brigade North',net:'Fjell',tank:'BMD',carrier:'BTR-D',gun:'73 mm',msl:186,wq:1.2,jetMax:2,skin:{T72:'BMD1',BMP:'BTRD'},wing:'NM116',}),
 vd:other('kw',{title:'BMD-2',ac:true,quickHull:true,heatWindow:80,me:'Grom-2',plt:three('Grom'),war:'brs',grounds:'brs',air:true,attack:true,defs:[0,7,9],cnt:[0,7,10],from:'the south',village:'the airfield',corps:'the 76th Guards Airborne Division',net:'Pskov',tank:'NM-116',carrier:'M113 TOW',gun:'90 mm',msl:185,wq:1.2,fwd:15,dash:19,rev:3,revDash:3.6,load:1.9,slew:.75,hide:.46,frail:.7,rounds:{SABOT:30,HEAT:0},skin:{T72:'NM116E',BMP:'M113T'},wing:'BMD2F',guns:{sm:[0,1,1],slow:12,r:75,no:[0,.12,.22],he:[0,1,1]}}),
 sj:other('my',{title:'PT-76',me:'Tayfun-2',plt:[['Tayfun-1',-90],['Tayfun-3',95],['Tayfun-4',215],['Okean-1',-250,'T59F'],['Okean-2',-330,'T59F'],['Okean-3',330,'T59F']],war:'hos',grounds:'hos',sea:true,red:true,swims:true,digZ:[[-60,190],[-260,40]],attack:true,defs:[0,7,9],cnt:[0,7,10],from:'the south',hedge:undefined,rubber:undefined,tcl:undefined,ev:undefined,engineFront:undefined,V:{SABOT:325,HEAT:680},rounds:{SABOT:24,HEAT:16},load:5,slow:11,ready:9,fwd:10,dash:12.2,rev:2.6,revDash:3,hide:.6,penR:3000,village:'Wakkanai',corps:'the 55th Naval Infantry Division',net:'Amur',tank:'Type 74',carrier:'Type 60',cgun:1100,gun:'105 mm',msl:200,wq:1.25,skin:{T72:'T74E',BMP:'SPR60'},wing:'PT76F',bigs:[['Naval guns','s'],['Su-24s','j','c','Su-24']],fc:.5,mv:.22,stockN:[0,3,2],}),
 // West Berlin, the French sector: the Märkisches Viertel. Nothing is far away and nothing is in view for long
 bm:other('cu',{title:'T-55AM2',me:'Havel-2',plt:three('Havel'),war:'bes',grounds:'graf',hedge:true,city:true,attack:true,defs:[0,4,5],cnt:[0,4,6],from:'the west',load:6.5,rev:2.4,revDash:2.6,slew:.5,track:[.4,1.1],penR:900,village:'the Eichhorster Weg',corps:'the 1st Motor Rifle Division',net:'Spree',tank:'AMX-30',carrier:'VAB',gun:'105 mm',msl:240,wq:1.7,skin:{T72:'AMXE',BMP:'VAB'},wing:'T59F',}),
 sv:other('cu',{title:'T-55',foeGhost:true,bigs:[['MiG-27s','j','c','MiG-27'],['Grads','s']],me:'Iney-2',plt:three('Iney'),war:'klx',grounds:'klx',attack:true,defs:[0,5,6],cnt:[0,6,7],from:'the west',village:'the river',corps:'the 6th Army',net:'Sever',tank:'Strv 103',carrier:'Pvrbv 551',gun:'105 mm',msl:185,wq:.9,skin:{T72:'S1E',BMP:'PVRB'},}),
 sy:other('iq',{title:'T-72M1',me:'Qasim-2',plt:three('Qasim'),war:'gos',grounds:'gos',defs:[0,6,8],cnt:[0,8,9],from:'the west',corps:'the armoured division',net:'Barq',tank:'Merkava',carrier:'M113 TOW',gun:'105 mm',msl:185,wq:1.2,skin:{T72:'MK2E',BMP:'M113T'},}),
 im:other('so',{title:'T-62',me:'Saif-2',plt:three('Saif'),war:'mhx',grounds:'mhx',defs:[0,7,9],cnt:[0,8,9],from:'the east',corps:'the armoured division',net:'Rumh',tank:'M60',carrier:'M113 TOW',gun:'105 mm',msl:185,wq:1.2,skin:{T72:'M60E',BMP:'M113T'},}),
 nk:other('so',{title:'Chonma-ho',me:'Paektu-2',plt:three('Paektu'),war:'uis',grounds:'uis',attack:false,defs:undefined,cnt:undefined,village:'the Imjin crossings',corps:'the mechanised corps',net:'Myohyang',tank:'K1',carrier:'M113 TOW',gun:'105 mm',msl:185,wq:.78,hurt:.2,skin:{T72:'K1E',BMP:'M113T'},})});
// Attack helicopters each side had in 1989, with the average speed of the missile in m/s. South Africa had none in service
const HIND=['Mi-24',330],HINDX=['Mi-25',220],COBRA=['Cobra',190],AIR={er:[['Mi-24',330],null],et:[null,null],sg:[null,null],no:[null,null],my:[null,null],bm:[null,null],fr:[['Mi-24',330],null],ma:[null,['Gazelle',235]],vd:[null,null],ws:[['Gazelle',235],null],sn:[HIND,COBRA],sz:[COBRA,HIND],dk:[null,null],pl:[null,null],tk:[null,COBRA],gr:[COBRA,null],yu:[null,['Gazelle',220]],it:[['Gazelle',220],null],be:[['Mi-24',330],null],sr:[null,null],ro:[HIND,null],sm:[null,HIND],cl:[null,null],ar:[null,null],bg:[COBRA,['Mi-24',220]],tr:[['Mi-24',220],COBRA],bj:[HIND,['Gazelle',235]],mg:[['Gazelle',235],HIND],ly:[null,['Mi-24',220]],td:[['Mi-24',220],null],jp:[HIND,COBRA],sj:[COBRA,HIND],at:[['Mi-24',220],null],hu:[null,['Mi-24',220]],ca:[null,null],dd:[['Bo 105',235],['Mi-24',220]],us:[HIND,['Apache',380]],su:[['Apache',380],HIND],de:[HIND,['Bo 105',235]],sk:[['Bo 105',235],HIND],cz:[['Gazelle',235],HINDX],uk:[HIND,['Lynx',190]],sb:[['Lynx',190],HIND],
 se:[HIND,['Hkp 9',190]],sv:[['Hkp 9',190],HIND],il:[['Gazelle',235],COBRA],sy:[COBRA,['Gazelle',235]],kw:[HINDX,['Gazelle',235]],iq:[['Gazelle',235],HINDX],mc:[null,['Cobra',190]],ir:[HINDX,COBRA],im:[COBRA,HINDX],za:[HINDX,null],fa:[['Cobra',190],null],cu:[null,HINDX],
 vj:[COBRA,HINDX],pt:[HINDX,COBRA],in:[COBRA,HINDX],pk:[HINDX,COBRA],cn:[["Mi-24",330],null],so:[null,["Mi-24",330]],rok:[HINDX,COBRA],nk:[COBRA,HINDX],sho:[['Gazelle',235],COBRA]};
// Infantry anti-tank missiles: what the other side's teams carry, then what your own infantry has when you are defending: name, m/s, reach
const FAGOT=['Fagot',186,2000],MILAN=['Milan',200,1950],TOW=['TOW',185,2400],SAG=['Malyutka',115,2500],HJ=['HJ-73',120,2500],FOOT={er:[['SPG-9',430,900]],et:[['SPG-9',430,900],['RPG-7',115,330]],sg:[['Carl Gustaf',250,400],['Armbrust',210,300]],no:[['Fagot',186,2000],['TOW',185,2400]],my:[['Carl Gustaf',250,400]],bm:[['LRAC',300,350],['RPG-7',115,330]],ma:[SAG,['Dragon',100,1000]],vd:[['TOW',185,2400],['Fagot',186,2000]],ws:[['Dragon',100,1000]],sn:[FAGOT,['Dragon',100,1000]],sz:[TOW],dk:[['RPG-7',115,330],['Carl Gustaf',250,400]],pl:[['Carl Gustaf',250,400]],tk:[MILAN,TOW],gr:[MILAN],yu:[TOW,SAG],it:[SAG],be:[FAGOT,MILAN],sr:[MILAN],ro:[FAGOT,['AG-7',115,330]],sm:[SAG],cl:[['Mamba',140,2000],['Carl Gustaf',250,700]],ar:[['Mamba',140,2000]],bg:[TOW,SAG],tr:[SAG],bj:[FAGOT,HJ],mg:[HJ],ly:[MILAN,SAG],td:[SAG],jp:[FAGOT,['Type 79',200,2400]],sj:[['Type 79',200,2400]],at:[SAG,['PAR 66',80,300]],hu:[['Carl Gustaf',250,700]],ca:[FAGOT,TOW],dd:[MILAN],us:[FAGOT,['Dragon',100,1000]],su:[TOW],de:[FAGOT,MILAN],sk:[MILAN],fr:[['RPG-7',115,330],['LRAC',300,350]],cz:[MILAN,FAGOT],uk:[FAGOT,MILAN],sb:[MILAN],se:[FAGOT,['Robot 55',185,2400]],sv:[TOW],il:[FAGOT,TOW],sy:[TOW],
 kw:[MILAN,TOW],iq:[TOW],mc:[['Malyutka',115,2500],['Dragon',100,1000]],ir:[MILAN,TOW],im:[TOW],za:[SAG],fa:[['Dragon',100,1000],['Malyutka',115,2500]],cu:[MILAN,SAG],vj:[TOW],pt:[MILAN,TOW],in:[TOW],pk:[MILAN],cn:[FAGOT,HJ],so:[HJ],rok:[SAG],nk:[TOW,SAG],sho:[SAG]};
// Jets each side could send in 1989: name, then what it brings. g a guided missile, r rockets and cannon, c cluster bombs, b bombs. Theirs, then yours
const FROG=['Su-25','gc'],FROGX=['Su-25','cc'],HOG=['A-10','gc'],F4=['Phantom','gc'],JETS={er:[['MiG-23','c'],null],et:[null,null],sg:[null,null],no:[['Su-24','gc'],['F-16','c']],my:[null,null],bm:[null,null],ma:[null,['Mirage F1','c']],vd:[['F-16','c'],['Su-24','g']],ws:[['Mirage F1','c'],null],sn:[FROG,['A-10','gc']],sz:[['Phantom','c'],['Su-25','c']],dk:[['Su-22','c'],['F-16','c']],pl:[['F-16','c'],['Su-22','c']],tk:[['Mirage F1','cc'],['Phantom','c']],gr:[['Phantom','cc'],['Corsair','c']],yu:[['G.91','cc'],['Orao','c']],it:[['Orao','cc'],['Tornado','c']],be:[['Su-24','gc'],['F-16','c']],sr:[['Phantom','cc'],['Su-24','g']],ro:[FROG,['IAR-93','c']],sm:[['IAR-93','cc'],['Su-25','g']],cl:[['Skyhawk','cc'],['Hunter','c']],ar:[['Hunter','cc'],['Skyhawk','c']],bg:[F4,['Su-25','c']],tr:[FROG,['Phantom','c']],bj:[FROG,['Q-5','c']],mg:[['Q-5','cc'],['Su-25','g']],ly:[['Jaguar','cc'],['Su-22','c']],td:[['Su-22','cc'],['Jaguar','c']],jp:[['Su-24','gc'],['F-1','c']],sj:[['F-1','cc'],['Su-24','g']],at:[['MiG-23','cc'],['Saab 105','b']],hu:[['Saab 105','b'],['MiG-23','c']],ca:[['Su-24','gc'],['Phantom','c']],dd:[['Alpha Jet','cc'],['Su-22','c']],us:[FROG,['A-10','g']],su:[HOG,['Su-25','c']],de:[FROG,['Alpha Jet','c']],sk:[['Alpha Jet','cc'],['Su-25','g']],fr:[FROGX,['Jaguar','c']],cz:[['Jaguar','cc'],['Su-25','c']],uk:[FROG,['Harrier','c']],sb:[['Harrier','cc'],['Su-25','g']],
 se:[['MiG-27','gc'],['Viggen','g']],sv:[['Viggen','gr'],['MiG-27','c']],il:[['Su-22','cc'],['Phantom','g']],sy:[F4,['Su-22','c']],kw:[FROGX,['Skyhawk','c']],iq:[['Skyhawk','cc'],['Su-25','c']],mc:[['MiG-23','c'],['Harrier','c']],ir:[FROGX,['Phantom','g']],im:[F4,['Su-25','c']],za:[['MiG-23','cc'],['Mirage F1','c']],fa:[['Harrier','c'],null],cu:[['Mirage F1','cc'],['MiG-23','c']],
 vj:[['Fantan','cc'],['MiG-27','c']],pt:[['MiG-27','cc'],['Fantan','c']],in:[['Fantan','cc'],['MiG-27','c']],pk:[['MiG-27','cc'],['Fantan','c']],cn:[FROG,['Q-5','c']],so:[['Q-5','cc'],['Su-25','c']],rok:[FROGX,['A-10','g']],nk:[HOG,['Su-25','c']],sho:[['Su-22','cc'],['Phantom','g']]};
// The one thing worth waiting for: a single call each battle to somebody much bigger than you. j jets, two passes; h a pair of attack helicopters; s a rocket or heavy gun salvo.
// Berlin has none: nobody will put forty rockets into a housing estate, and there is no flying into it either
const BIG={mc:['Naval guns','s'],er:['Captured guns','s'],et:['MiG-23s','j','c','MiG-23'],us:['A-10s','j','g','A-10'],bm:['Mi-24s','h',330],su:['Grads','s'],de:['Bo 105s','h',200],dd:['Mi-24s','h',330],uk:['Lynx','h',190],sb:['Su-25s','j','c','Su-25'],ca:['Brigade guns','s'],sr:['Corps guns','s'],dk:['F-16s','j','c','F-16'],pl:['Grads','s'],se:['Viggens','j','r','Viggen'],sv:['Grads','s'],
 at:['Corps guns','s'],hu:['Mi-24s','h',330],bg:['Grads','s'],tr:['Phantoms','j','c','Phantom'],ma:['Mirages','j','c','Mirage F1'],vd:['Su-24s','j','c','Su-24'],ws:['Grads','s'],il:['Cobras','h',190],sy:['Gazelles','h',235],sn:['Cobras','h',190],sz:['Mi-24s','h',330],ly:['Grads','s'],td:['Jaguars','j','c','Jaguar'],
 cl:['Hunters','j','c','Hunter'],ar:['Skyhawks','j','c','Skyhawk'],za:['G5 battery','s'],fa:['Rocket launchers','s'],cu:['MiG-23s','j','c','MiG-23'],sg:['Skyhawks','j','c','Skyhawk'],no:['F-16s','j','c','F-16'],my:['Skyhawks','j','c','Skyhawk'],bj:['Rocket launchers','s'],mg:['Mi-24s','h',330],cn:['Rocket launchers','s'],so:['Mi-24s','h',330],jp:['Cobras','h',190],sj:['Naval guns','s'],rok:['Rocket launchers','s'],nk:['Rocket launchers','s']};
// What each side opens a battle with. g: every gun and rocket launcher it can line up. j: aircraft, and which. Anybody not here has some guns and uses them.
// The Warsaw Pact, North Korea, Syria and China had the tubes; NATO, South Korea, Israel and Singapore were counting on their air forces to make up for it
const OPEN={us:['j','F-16'],uk:['j','Harrier'],de:['j','Phantom'],dk:['j','F-16'],no:['j','F-16'],se:['j','Viggen'],ca:['j','Phantom'],tr:['j','Phantom'],il:['j','Phantom'],rok:['j','Phantom'],sn:['j','Intruder'],sg:['j','Skyhawk'],ma:['j','Mirage F1'],td:['j','Jaguar'],ar:['j','Skyhawk'],cl:['j','Hunter'],et:['j','MiG-23'],cu:['j','MiG-23'],mc:['j','Harrier'],jp:['j','F-1'],so:['j','Su-24'],mg:['j','Su-24'],
 su:['g'],sb:['g'],dd:['g'],sr:['g'],pl:['g'],sv:['g'],bg:['g'],hu:['g'],sy:['g'],nk:['g'],sz:['g'],ly:['g'],ws:['g'],za:['g'],cn:['g'],bj:['g']};
Object.assign(BIG,{uk:['Harriers','j','c','Harrier'],de:['Phantoms','j','c','Phantom'],il:['Phantoms','j','c','Phantom'],rok:['Phantoms','j','c','Phantom'],sn:['Intruders','j','c','Intruder'],mg:['Su-24s','j','c','Su-24'],sb:['Grads','s'],dd:['Rocket launchers','s'],sy:['Grads','s'],sz:['Grads','s']});
// the 82nd has no guns to speak of on the first day, and the carriers in the Gulf of Oman instead
Object.assign(NATIONS.sn,{bigN:2,noGuns:true,guns:Object.assign({slow:0,r:90,no:[0,.12,.22]},NATIONS.sn.guns||{},{he:[0,0,0],sm:[0,0,0]})});
// How well each tank shoots: chance of a first-round hit at 1500 m, halted and then rolling across country at speed.
// Estimates, ordered by what each one had: laser and computer, laser only, optical rangefinder, stadia lines;
// and two-plane stabiliser with a director sight, a plain stabiliser, or none at all (0: the gunner cannot use the gun until the tank stops)
const SHOOT={er:[.64,.12],et:[.6,.12],sg:[.74,.2],no:[.74,.08],my:[.8,.2],bm:[.76,.2],ma:[.7,0],vd:[.72,.5],ws:[.5,.05],sn:[.7,.08],sz:[.74,.5],dk:[.7,.2],pl:[.78,.2],tk:[.86,.3],gr:[.86,.3],yu:[.86,.42],it:[.74,.28],be:[.9,.32],sr:[.84,.42],ro:[.8,.22],sm:[.84,.42],cl:[.62,0],ar:[.72,0],bg:[.56,.1],tr:[.72,.12],bj:[.72,.16],mg:[.76,.32],ly:[.54,.08],td:[.74,0],jp:[.86,.3],sj:[.62,.16],at:[.84,0],hu:[.58,.1],ca:[.86,.3],dd:[.75,.3],us:[.94,.8],de:[.95,.82],rok:[.92,.74],il:[.88,.45],sho:[.78,.25],uk:[.88,.35],kw:[.86,.55],su:[.82,.4],in:[.76,.32],iq:[.75,.3],so:[.62,.16],cn:[.62,.14],pk:[.54,0],fa:[.62,.16],cu:[.56,.1],
 sk:[.82,.4],sb:[.82,.4],cz:[.75,.3],sv:[.56,.1],sy:[.75,.3],im:[.62,.16],nk:[.6,.15],
 vj:[.68,.25],pt:[.66,0],za:[.78,.25],mc:[.72,.1],ir:[.62,0],fr:[.86,0],se:[.88,0]};
Object.assign(NATIONS.fr,{title:'AMX-30B',war:'ber',grounds:'graf',hedge:true,city:true,attack:false,defs:undefined,cnt:undefined,from:undefined,plt:[['Rouge-1',-130],['Rouge-3',130],['Charlie-3',-240,'CH','bb']],V:{SABOT:1000,HEAT:1000},heat:true,load:6,slow:10,ready:18,rounds:{SABOT:35,HEAT:12},fwd:11.5,dash:15,rev:5.5,revDash:6.5,slew:.55,track:[.35,1],penR:2500,village:'the Eichhorster Weg',corps:'the garrison',net:'Quartier Napoléon',tank:'T-55',carrier:'BMP',gun:'100 mm',msl:115,hurt:.2,wq:1.05,ev:1.3,skin:{T72:'T59'},});
for(const[n,he]of[['fr',2],['ws',2],['td',1],['ca',2],['sr',2]])NATIONS[n].guns=Object.assign({sm:[0,2,2],slow:0,r:90,no:[0,.12,.22]},NATIONS[n].guns||{},{he:[0,he,he]});
for(const n of['at','ar','sg'])Object.assign(NATIONS[n],{drum:true,load:4.4,ready:12});
{const b=NATIONS.be;Object.assign(NATIONS.ca,{war:b.war,grounds:b.grounds,village:b.village,corps:'the brigade',tank:b.tank,carrier:b.carrier,gun:b.gun,msl:b.msl,wq:b.wq,nbc:true,penR:b.penR,skin:b.skin,pk:b.pk});delete NATIONS.be}
NATIONS.sr.skin={T72:'LEO1E',BMP:'TUA'};
for(const n of['us','de','uk','se','bg','il','ly','nk'])NATIONS[n].bigN=2;
for(const N of Object.values(NATIONS))if(N.attack&&!N.lead){const own=[N.me,...N.plt.map(p=>p[0])],more={'Rouge-2':['Bleu-1','Bleu-2','Bleu-3'],'Two-Two':['Three-One','Three-Two','Three-Three']}[N.me]||[4,5,6,7,8].map(i=>N.me.replace(/-\d+$/,'-'+i)).filter(n=>!own.includes(n)).slice(0,3);N.plt=N.plt.concat(more.map((n,i)=>[n,[-240,320,-340][i]]));N.mass=true;N.defs=[0,N.defs[1]+1,N.defs[2]+3];N.cnt=[0,N.cnt[1]+1,N.cnt[2]+4]}
for(const k in NATIONS)[NATIONS[k].fc,NATIONS[k].mv]=SHOOT[k];
// an enemy that shoots while rolling is worse off too, by what he is
const ROLL={LEO1CE:.3,T64:.6,TR85:.25,AMX13E:.02,TAME:.35,M51E:.03,AMLE:.04,TOYO:.02,LEO1E:.35,T74E:.35,SK105E:0.02,T80:.7,M1E:.9,K1E:.8,CHE:.5,OLIE:.4,VIJ:.4,M48:.15,T59:.3,T62:.35,LEO2E:.75,AMXE:.1,S1E:.05,MK2E:.5,M60E:.1};
// ---------- guns and armour ----------
// What each side's two kinds of round can go through at 1000 m, in millimetres of plain steel, and what stands in the way. Public estimates, rounded, and only good for comparing one with another.
// K: a long thin dart, which loses a little with distance. D: an older shot, which loses nearly three times as much. H: a shaped charge, the same at any distance. S: squash head, which breaks things but seldom goes through. E: high explosive
const GUN={mc:['K360','H400'],er:['D240','H380'],et:['D240','H380'],us:['K540','H600'],su:['K460','H500'],de:['K480','H500'],dd:['K360','H440'],fr:['H400','E40'],bm:['K300','H380'],at:['H360','E40'],hu:['K290','H380'],uk:['K420','S120'],sb:['K460','H500'],ca:['K350','S105'],sr:['K460','H500'],dk:['D300','H400'],pl:['K300','H380'],se:['K330','E40'],sv:['K290','H380'],bg:['K290','H380'],tr:['K340','H400'],ma:['K330','H400'],vd:['H300','H400'],ws:['H300','H430'],il:['K400','H420'],sy:['K360','H450'],sn:['H380','H430'],sz:['K420','H480'],ly:['D240','H380'],td:['H320','E40'],cl:['H400','E40'],ar:['H360','E40'],za:['K330','H400'],fa:['K330','H440'],cu:['D240','H380'],bj:['K340','H400'],mg:['K420','H480'],cn:['K300','H380'],so:['K330','H440'],jp:['K340','H400'],sj:['H280','S60'],rok:['K410','H420'],nk:['K300','H430'],sg:['D170','E40'],no:['H320','S70'],my:['H310','S90'],
// armour: turret front and hull front against darts, the same two against shaped charges, then turret side and hull side; and how often going through is the end of it
},ARM={er:[205,200,205,200,150,80,.75],et:[205,200,205,200,150,80,.75],us:[430,380,750,650,190,70,.5],su:[480,430,560,500,190,80,.85],de:[480,420,800,650,200,70,.6],dd:[380,350,450,410,180,80,.85],fr:[150,140,150,140,55,40,.75],bm:[330,300,400,350,150,80,.75],at:[60,45,60,45,25,18,.8],hu:[205,200,205,200,150,80,.75],uk:[480,390,560,400,160,60,.7],sb:[480,430,560,500,190,80,.85],ca:[190,130,200,130,60,40,.7],sr:[430,420,510,470,180,80,.88],dk:[200,180,200,180,90,55,.7],pl:[330,300,400,350,150,80,.75],se:[320,320,560,560,60,40,.6],sv:[205,200,205,200,150,80,.75],bg:[205,200,205,200,150,80,.75],tr:[235,200,235,200,80,75,.7],ma:[235,200,235,200,80,75,.7],vd:[28,22,28,22,16,14,.85],ws:[30,25,30,25,20,18,.85],il:[310,330,420,460,140,70,.55],sy:[380,400,480,470,180,80,.85],sn:[50,45,50,45,25,20,.88],sz:[400,410,490,480,180,80,.85],ly:[205,200,205,200,150,80,.75],td:[18,14,18,14,10,10,.85],cl:[95,85,95,85,65,45,.85],ar:[50,40,50,40,25,20,.85],za:[205,185,210,190,90,55,.7],fa:[240,205,240,205,150,80,.78],cu:[205,200,205,200,150,80,.75],bj:[205,200,240,230,150,80,.75],mg:[400,410,490,480,180,80,.85],cn:[205,200,205,200,150,80,.75],so:[240,205,240,205,150,80,.78],jp:[195,190,195,190,80,45,.7],sj:[20,18,20,18,14,12,.85],rok:[420,380,620,520,150,60,.65],nk:[260,230,280,250,150,80,.78],sg:[50,40,50,40,25,20,.85],no:[45,40,45,40,25,20,.8],my:[28,25,28,25,15,14,.88]},
 LIGHT={Amtrac:40,BTR:14,BMP:33,Bradley:58,Marder:55,M113:38,'M113 TOW':38,M901:38,VAB:12,Saurer:22,Striker:22,'Pvrbv 551':25,Ratel:20,'AMX-VCI':30,'Type 73':25,'Type 60':12,'Type 63':14,'Type 86':30,'VTT-323':32,Toyota:1,Sheridan:36,SIBMAS:14};
// a side that has changed its own vehicle keeps its old one as the enemy of the other side
const AS={no:'vd0',sn:'sz0',sz:'ir0'},AIM0={no:.52,sn:.78};GUN.vd0=['H300','H400'];ARM.vd0=[28,22,28,22,16,14,.85];GUN.sz0=['K420','H480'];ARM.sz0=[400,410,490,480,180,80,.85];GUN.ir0=['K400','S120'];ARM.ir0=[390,380,420,390,150,50,.7];GUN.vd=GUN.sz=['D52','H480'];ARM.sz=[33,26,33,26,19,17,.85];
Object.assign(NATIONS.no,{fw:'BMD1F'});Object.assign(NATIONS.sn,{fw:NATIONS.iq.wing});NATIONS.sz.plt=NATIONS.sz.plt.map((p,i)=>i%2?[p[0].replace('Arax','Terek'),p[1],NATIONS.iq.wing]:p);
const FOE={};for(const n in NATIONS){const w=NATIONS[n].war;FOE[n]=Object.keys(NATIONS).find(k=>k!==n&&GUN[k]&&GEOS[w]&&(GEOS[w].flip===NATIONS[k].war||GEOS[NATIONS[k].war]&&GEOS[NATIONS[k].war].flip===w))||n}
const erf=x=>{const t=1/(1+.3275911*Math.abs(x)),y=1-(((((1.061405429*t-1.453152027)*t)+1.421413741)*t-.284496736)*t+.254829592)*t*Math.exp(-x*x);return x<0?-y:y},within=(half,s)=>erf(half/s/1.4142);
// does it go through? Better than even once the round is worth more than the plate; the plate is never quite the same twice
const through=(g,arm,r)=>{const k=g[0],p=+g.slice(1)*(k==='K'?1-.055*(r-1000)/1000:k==='D'?1-.15*(r-1000)/1000:1);return clamp(1/(1+Math.exp(-(p/Math.max(1,arm)-1)*8)),.02,.97)};
// how much harder a turret alone is to hit than a whole tank, for this gun at this distance: hardly at all close in, about three times at two kilometres
const smaller=(fc,r)=>{const s=err(fc)*Math.pow(r/1500,1.3);return clamp(within(.45,s)/within(1.15,s),.25,1)};
// what of a vehicle can be seen from there: all of it, or the turret only. Behind its own bank, or with the ground in between, the hull is out of sight; from the flank a bank does not help
function wholeOf(G,from,at,bank,face){const hull={x:at.x,y:H(at.x,at.z)+1,z:at.z};if(bank&&Math.abs(wrap(bearing(at,from)-(face||0)))<1.1)return false;return los(G,from,hull,true)}
// sideways error in metres at 1500 m that gives a chance P of landing within two metres
const err=P=>{let a=.01,b=6;for(let i=0;i<40;i++){const m=(a+b)/2,t=1/(1+.2316419*m),q=Math.exp(-m*m/2)*.3989423*t*(.31938153+t*(-.356563782+t*(1.781477937+t*(-1.821255978+t*1.330274429))));1-2*q<P?a=m:b=m}return 2/a};
// forward positions: a place on either flank, ahead of the first ridge, that looks into the side of the approach. Found once for each map
const FWD={};
{const n=LEVELS.map(l=>l.n||0);NATIONS.nk.few=[0,n[1],n[2]-1]}
function forward(){if(FWD[GEOID])return FWD[GEOID];const out=[],R=mulberry(11);for(const sd of[-1,1]){let best=null,bs=0;for(let i=0;i<260;i++){const x=clamp(CX[0]+sd*(380+R()*330),-780,2900),z=POS[0]-140-R()*330;if(Math.abs(x-CX[0])<330||forest(x,z)||FPX[0].some(q=>Math.hypot(q-x,zAt(0,q)-z)<210))continue;let see=0,hull=0;
   for(const lx of[-300,0,300])for(const d of[800,1050,1300,1600]){const q={x:CX[0]+lx,z:POS[0]-d};q.y=H(q.x,q.z)+2.4;if(los(null,{x,y:H(x,z)+2.8,z},q,true)){see++;if(!los(null,{x,y:H(x,z)+1.1,z},q,true))hull++}}
   const sc=see>4?see+hull*1.4:0;if(sc>bs){bs=sc;best={x,z}}}if(best)out.push(best)}return FWD[GEOID]=out}
const isFwd=G=>!!G.solo&&Math.hypot(G.solo.x-G.x,G.solo.z-G.z)<130||!!G.fw&&G.fw.some(q=>Math.hypot(q.x-G.x,q.z-G.z)<130);
function newGame(level,seed,nat){const R=mulberry(seed||1),L=NATIONS[nat]&&NATIONS[nat].convoy&&level?Object.assign({},LEVELS[level],{waves:2}):LEVELS[level],N=NATIONS[nat||'us'];setGeo(L.range?N.grounds:N.war);
 // whoever built the wall left two gates in it, and whoever attacks it cut one hole during the night
 FELL=null;GAPS=GEO.wall&&N.attack&&!L.range?[{x:CX[0]-250,w:9,gate:true},{x:CX[0]+250,w:9,gate:true}]:GEO.wall&&!L.range?[{x:CX[0]+(R()<.5?-1:1)*(240+R()*150),w:10,night:true}]:[];hedgeRows();
 const atk=!!N.attack&&!L.range,home=atk?2:0;
 const G=Object.assign({gaps:GAPS,level,L,N,nat:nat||'us',R,atk,obj:1,clear:false,counter:false,defs:0,time:0,bp:home},newTank(N,FPX[home][1],zAt(home,FPX[home][1])),{mates:0,arty:[],smoke:[],marks:new Map(),events:[],
  res:N.reserve||0,fs:{he:(N.guns?N.guns.he:[0,3,3])[level],sm:(N.guns?N.guns.sm:[0,2,2])[level]},mission:null,en:[],rg:{task:0,wait:6,limit:30,shown:0,hits:0,missed:0,times:[]},plt:[],mate:30,over:null,waveIn:0,wave:0,total:0,dead:0,nextWing:0,hold:null,sector:null,secT:0,mom:null});
 setSkill(G,(SK[G.nat]||[1,1,1])[level]);
 if(!L.range)for(const[id,dx,kind,who]of N.plt)G.plt.push({id,dx,kind,who,x:G.x+dx,z:G.z,tx:G.x+dx,tz:G.z,gun:true,mob:true,dead:false,up:false,t:rnd(G,2,6),load:0,think:0,shot:0});placePlatoon(G);for(const w of G.plt){w.x=w.tx;w.z=w.tz}if(atk)dig(G);else spawn(G);G.fw=atk||L.range||N.hedge||GEO.wall?null:forward();G.jet=null;G.jetN=0;G.jetT=rnd(G,95,210)*(N.nbc?1.5:1)*({j:.8,g:1.3}[opening(G,false)[0]]||1);G.cas=null;G.bigN=BIG[nat]&&!L.range?(N.bigs?99:N.bigN||1):0;G.inf=[];G.footN=0;G.footT=atk?rnd(G,14,32):rnd(G,26,55);G.ours=null;G.oursN=(N.stockN||[0,3,2])[level];G.heli=null;G.heliN=0;G.heliT=rnd(G,95,170);G.lift=null;G.airN=!L.range&&AIR[G.nat][1]?1:0;if(N.hedge&&!L.range){G.jetT=G.casT=1e9;if(nat!=='fr')G.heliT=1e9}if(!L.range){arm(G);giveSector(G);embark(G);jump(G)}return G}
const rnd=(G,a,b)=>a+G.R()*(b-a);
// ---------- two people in one platoon ----------
// G is the battle and, at the same time, the one tank that somebody sits in. With two people in it each has a seat, which is
// everything in G that belongs to one tank and not to the battle. sit() puts one of them in G and keeps the other, so every rule
// below goes on talking about "the" tank. Alone there are no seats, and nothing here does anything.
// To everybody else your friend's tank is a body in G.pals: it is not one of the platoon, because nobody but him drives it
const newTank=(N,x,z)=>({x,z,hdg:0,ovr:null,h:1,hWant:1,move:null,popping:0,yaw:0,pitch:0,gs:{e:null,phase:'idle',t:0,blind:0},queue:[],cleared:false,lase:null,track:0,
  load:0,loaded:'SABOT',ready:N.ready,stow:0,mob:true,gun:true,hurt:{gunner:false,loader:false,driver:false,tc:false},assist:0,nr:'SABOT',rounds:Object.assign({},N.rounds),fired:0,hits:0,kills:0,shells:[],missiles:[],
  spots:[],pop:2,callT:4,called:{},alert:null,hatch:false,nextEnemyShot:0,laid:null,laidT:-9,hot:-99});
const SEAT=('x z hdg ovr h hWant move popping yaw pitch gs queue cleared lase track load loaded ready stow mob gun hurt assist nr rounds fired hits kills shells missiles spots pop callT called alert hatch nextEnemyShot laid laidT hot '+
 'bp cv cvAt side0 fresh wantFire popAt adj mload mup msOut swT dr fm fmT brs solo soloS free fwSaid fwWarn warned asked stayT look hid stopT px pz showed old rocket lowT noK noC noS sick dose foulT aboard swim call mslT smoked dusted airK teams goal scan there').split(' '),NOBODY=[];
// what the others see of a tank that somebody sits in
function shape9(o,w){w.x=o.x;w.z=o.z;w.hd=o.hdg;w.tyaw=o.yaw;w.h=o.h;w.up=o.h>.9;w.mob=o.mob;w.gun=o.gun;w.tx=o.move?o.move.x:o.x;w.tz=o.move?o.move.z:o.z;w.hot=o.hot}
const fit=(G,i)=>!G.seats[i].lost&&!G.seats[i].ride,down=G=>!!G.over||!!G.seats&&!!G.seats[G.sat].lost;
function knit(G){const L=G.seats.filter((s,i)=>i!==G.sat&&fit(G,i)).map(s=>s.body);if(L.length!==G.pals.length||L.some((w,i)=>w!==G.pals[i]))G.pals=L}
function sit(G,i){if(!G.seats||G.sat===i)return;const a=G.seats[G.sat],b=G.seats[i];for(const k of SEAT){a[k]=G[k];G[k]=b[k]}if(!a.lost&&!a.ride)shape9(a,a.body);G.sat=i;knit(G)}
// do something in one seat, or in every seat in turn. What is said there is said to that crew only
function inSeat(G,i,fn,aloud){if(!G.seats)return fn();const b=G.sat,s=G.scoped;sit(G,i);G.scoped=aloud?0:1;const r=fn();sit(G,b);G.scoped=s;return r}
function each(G,fn){if(!G.seats)return fn();for(let i=0;i<G.seats.length&&!G.over;i++)if(fit(G,i))inSeat(G,i,fn)}
const every=(G,fn)=>{if(!G.seats)return fn();let n=0,k=0;each(G,()=>{n++;if(fn())k++});return n>0&&k===n};
function aloud(G,fn){const s=G.scoped;if(s)G.scoped=0;fn();if(s)G.scoped=s}
const tell=(G,t)=>{const s=G.scoped;if(G.seats)G.scoped=1;radio(G,t);if(G.seats)G.scoped=s};
const pals=G=>G.pals||NOBODY,others=G=>pals(G).length?G.plt.concat(G.pals):G.plt,tanks=G=>up(G).length+1+pals(G).length,palEye=w=>({x:w.x,y:H(w.x,w.z)+[.9,1.9,2.8][Math.round(w.h==null?1:w.h)],z:w.z});
// the platoon keeps to the first of you who can still move
const first=G=>!G.seats||G.sat===G.leadS;
function leadSeat(G){let b=-1;for(let i=0;i<G.seats.length;i++){if(!fit(G,i))continue;const m=i===G.sat?G.mob:G.seats[i].mob;if(m)return i;if(b<0)b=i}return b<0?G.sat:b}
const callsign=G=>G.seats?G.seats[G.sat].body.id:G.N.me;
// a place next to the other tank, when the one asked for is his
function beside(G,x,z){const d=SOFT()?14:38,g=SOFT()?16:48,w=pals(G).find(w=>taken(w,x,z,d));if(!w)return x;const u=Math.hypot(w.tx-x,w.tz-z)<d?w.tx:w.x;return u+(G.x<u?-1:1)*g}
// where the people are, for whoever is steering at them
const drift=G=>{if(!pals(G).length)return isFwd(G)?0:clamp(G.x-CX[0],-900,900);let s=0,n=0;each(G,()=>{s+=isFwd(G)?0:clamp(G.x-CX[0],-900,900);n++});return s/n};
const taken=(w,x,z,d)=>Math.hypot(w.tx-x,w.tz-z)<d||!!w.man&&Math.hypot(w.x-x,w.z-z)<d,busy=(G,x,z,d)=>pals(G).some(w=>taken(w,x,z,d))?1:0;
const OWN={fire:1,burst:1,mfire:1,coax:1,hit:1,glance:1,lost:1,seat:1};
// who hears it. Your own gun is a bang in your ears, and to your friend it is the tank next door
function address(G,e){if(OWN[e.type]||e.type==='say'&&G.scoped||e.near)e.to=G.sat;const w=G.seats[G.sat].body,o=1-G.sat;
 if(e.type==='fire'||e.type==='burst'||e.type==='mfire'){shape9(G,w);const t=G.gs.e;G.events.push({type:'pfire',w,e:t?t:{x:G.x-Math.sin(G.yaw)*1000,z:G.z-Math.cos(G.yaw)*1000},to:o})}
 else if(e.type==='flash'&&!e.far){e.to=G.sat;G.events.push({type:'flash',e:e.e,far:true,tw:w,to:o})}}
// each of them fights one of you at a time, as a rule the nearer one that he can see
const onMe=(G,e)=>!G.seats||e.foc===G.sat;
function turnTo(G,e,i){if(e.foc===i)return;e.foc=i;e.fix=null;e.lay=0;e.see=0;e.acq=Math.min(e.acq||0,.2)}
function focus(G,dt){const L=G.seats.map((s,i)=>i).filter(i=>fit(G,i));if(!L.length)return;const at=i=>i===G.sat?G:G.seats[i];G.foT=(G.foT||0)-dt;const look=G.foT<=0;if(look)G.foT=1.5;
 for(const e of G.en.concat(G.inf)){if(e.dead)continue;const ok=L.includes(e.foc);if(ok&&(!look||L.length<2||e.lay>0||e.fix&&e.acq>.5||at(e.foc).missiles.some(m=>m.e===e)))continue;let b=-1,bs=1e9;
  for(const i of L){const o=at(i),r=range(e,o),s=r+((+e.id*37+i*61)%10||0)*25-(i===e.foc?120:0)-(r<3000&&los(G,topOf(e),eyeAt(null,o.x,o.z,o.h))?500:0);if(s<bs){bs=s;b=i}}turnTo(G,e,b)}}
const spare=G=>up(G).filter(w=>!w.man&&!w.relief&&!w.who&&w.mob&&w.gun&&!w.tow&&!w.pulls);
const spareNear=G=>spare(G).sort((a,b)=>(a.kind?1:0)-(b.kind?1:0)||Math.hypot(a.x-G.x,a.z-G.z)-Math.hypot(b.x-G.x,b.z-G.z))[0];
// somebody takes over one of the platoon's tanks. While it is still on its craft or under its parachutes it stays with the platoon, and he rides in it
function man(G,i,w){const s=G.seats[i],o=i===G.sat?G:s,t=Object.assign(newTank(G.N,w.x,w.z),{kills:o.kills||0,fired:o.fired||0,hits:o.hits||0,hdg:w.hd||0,aboard:w.aboard,swim:w.swim,hatch:o.hatch||0});for(const k of SEAT)o[k]=t[k];
 s.body=w;s.lost=null;w.man=true;if(w.kind)w.kind=null;w.leg=null;s.ride=w.aboard||w.swim?w:null;if(!s.ride){G.plt=G.plt.filter(q=>q!==w);if(G.split)G.split=G.split.filter(q=>q!==w)}for(const e of G.events)if(e.type==='say'&&e.t.startsWith(w.id+': ')&&boss(G)!==w.id)e.t=boss(G)+e.t.slice(w.id.length);o.bp=[0,1,2].sort((a,b)=>Math.abs(zAt(a,w.tx)-w.tz)-Math.abs(zAt(b,w.tx)-w.tz))[0];knit(G);return w}
// your friend climbs into one of the platoon's tanks, at the start or in the middle of it
function join(G,die){if(G.over||G.L.range||G.seats)return false;const w=spareNear(G);if(!w)return false;G.mom=null;G.coop=true;G.die=die||'take';G.scoped=0;G.sat=G.leadS=0;G.pals=NOBODY;
 const b={id:G.N.me,dx:0,man:true,dead:false,t:9,load:0,think:0,shot:0};shape9(G,b);G.seats=[{body:b},{}];for(const e of G.en.concat(G.inf))e.foc=0;man(G,1,w);if(!G.seats[1].ride)inSeat(G,1,()=>{if(Math.hypot(w.tx-G.x,w.tz-G.z)>9){const x=w.tx,z=w.tz;G.free=true;moveTo(G,x,z,false,true);G.free=false}});G.scoped=1;return true}
// he has gone home. The computer has his tank, and if yours is lost you have it
function leave(G){if(!G.seats)return;sit(G,0);const h=G.seats[0],s=G.seats[1],w=s.body;if(h.lost&&!s.lost){sit(G,1);G.pals=NOBODY;w.man=false}
 else if(!s.lost){w.man=false;if(!s.ride){Object.assign(w,{up:false,t:3,load:Math.max(0,s.load||0),tyaw:null,dx:w.dx||120});G.plt.push(w)}}
 for(const e of G.en.concat(G.inf))turnTo(G,e,0);G.seats=null;G.sat=0;G.pals=NOBODY;G.scoped=0;if(!G.L.range&&!G.aboard)placePlatoon(G)}
// your tank is finished. Alone, so is the battle
function lose(G,why,bail){if(!G.seats){end(G,false,why);if(bail)G.over.bail=true;return}const s=G.seats[G.sat],w=s.body;if(s.lost||G.over)return;cancel(G);G.missiles=[];G.shells=[];G.move=null;shape9(G,w);s.lost=wd(G.N,why);s.bail=!!bail;w.man=false;w.dead=true;w.up=false;w.out=!!bail;if(!s.ride)G.plt.push(w);s.ride=null;
 ev(G,'lost',{why:s.lost,bail:!!bail});aloud(G,()=>{if(!bail)ev(G,'wing',{w});ev(G,'say',{t:boss(G)+': '+w.id+(bail?' is finished. The crew are out.':' is burning!'),v:1})})}
// whoever has lost his tank gets the next one, as long as there is one
function muster(G){if(G.over)return;let why='';G.seats.forEach((s,i)=>{if(!s.lost)return;why=s.lost;const w=G.die==='watch'?null:inSeat(G,i,()=>spareNear(G));if(!w)return;man(G,i,w);inSeat(G,i,()=>{ev(G,'seat',{id:w.id,why});radio(G,'get into this one. You have '+w.id+' now.')})});
 if(!G.seats.some(s=>!s.lost))end(G,false,why)}
// a tank on a landing craft or under a parachute carries the man who will fight it
function boarded(G){G.seats.forEach((s,i)=>{const w=s.ride;if(!w)return;inSeat(G,i,()=>{G.x=w.x;G.z=w.z;G.aboard=w.aboard;G.swim=w.swim;G.h=G.hWant=w.swim?2:1;if(w.dead){s.lost='Your tank never got ashore.';s.ride=null;return}if(w.aboard||w.swim)return;s.ride=null;G.plt=G.plt.filter(q=>q!==w);G.px=null;G.hdg=0;const z=w.tz,x=pals(G).length?beside(G,w.tx,z):w.tx;G.free=true;moveTo(G,x,z,false,true);G.free=false;ev(G,'say',{t:'Driver: we can move!',v:1})});knit(G)})}
function step(G,dt){if(!G.seats)return turn(G,dt);if(G.over)return;G.scoped=0;boarded(G);G.leadS=leadSeat(G);sit(G,G.leadS);focus(G,dt);turn(G,dt);muster(G);sit(G,0);G.scoped=1}
function ev(G,type,data){if(type==='say'&&data.t.includes('hovercrafts'))data.t=data.t.replace('hovercrafts','hovercraft');if(type==='say'&&G.dawn!=null&&!G.dawnDone&&/contact|you have the|hold fire/.test(data.t))return;const e=Object.assign({type},data);if(G.seats)address(G,e);G.events.push(e)}
// they form up where you cannot see them: behind a crest, or failing that in the trees or far back in the murk
function hide(G,x0,z0){if(GEO.axis){const[a,w]=axisAt(z0);x0=a+clamp((x0-CX[0])/650,-1,1)*w*.8}const eyes=[eyeAt(G,G.x,G.z,2)].concat(others(G).filter(w=>!w.dead).map(w=>({x:w.x,y:H(w.x,w.z)+2.8,z:w.z})));eyes[0].y+=.9;let best=null,bs=1e9;
 for(let i=0;i<90;i++){const k=Math.min(1,i/60),x=x0+rnd(G,-60,60)*(1+k*2),z=Math.min(G.z-(G.N.hedge?G.counter?520:640:G.counter?1400:1600),z0+rnd(G,-350,550)*(.4+k)*(G.N.hedge?.3:1)),q={x,y:H(x,z)+2.6,z};if(!onFloor(x,z,0)&&i<89)continue;let v=0;for(const p of eyes)if(los(G,p,q,true))v++;
  if(CT&&(!canStand(x,z)||solidAt(x,z))||G.en.some(e=>!e.dead&&Math.hypot(e.x-x,e.z-z)<28))continue;const sc=v*3000-(v?(z0-z)*2+(forest(x,z)?1500:0):0)+(CT?0:Math.max(0,steepAt(x,z)-.22)*6000)+Math.hypot(x-x0,(z-z0)*.5);if(sc<bs){bs=sc;best={x,z}}if(!v&&i>25)break}return best||freeNear(x0,z0)}
const MASS=[1,1.4,1.5];
function lastPush(G,live){if(G.push||G.wave<G.L.waves||G.hold||G.time<(SOFT()?270:G.N.hedge?225:430))return;const n=live.filter(e=>!e.mk&&!e.def).length;if(n<3)return;G.push=G.time;G.pushN=n;G.pushD=G.dead;G.fs.he=Math.max(G.fs.he,G.N.noGuns?0:1);G.fs.sm=Math.max(G.fs.sm,G.N.noGuns?0:1);if(BIG[G.nat]&&G.bigN>0)G.massT=G.time;for(const e of live){e.pause=0;e.halt=0;e.wait=0}radio(G,'they are all coming at once. That is everything they have left. Break this one and it is over.');ev(G,'push',{})}
function spawn(G){const L=G.L,W=G.N.hedge;let num=G.N.convoy?[0,5,7][G.level]:isRubber()?[0,8,9][G.level]:CT?[0,8,9][G.level]:W?[0,6,7][G.level]:G.N.few?G.N.few[G.level]:L.n;const LN=isRubber()?[-120,0,120]:W?[-190,0,190]:[-300,0,300];if(L.range)return;G.wave++;if(G.N.convoy&&G.wave===2)return column(G);const mass=!!BIG[G.nat]&&G.wave===2;if(mass){num=Math.round(num*MASS[G.level]);G.massT=G.time;radio(G,G.N.sea?'the main landing is on its way in, and they are close together. This is what the '+BIG[G.nat][0].toLowerCase()+' have been waiting for. Keep them in sight.':'a whole battalion is coming at us, close together. This is what the '+BIG[G.nat][0]+' have been waiting for. Keep them in sight.')}
 if(mass&&AAV[G.nat]&&!G.atk&&!G.N.sea&&!G.N.air)G.aaDue=true;
 if((G.N.sea||G.N.air)&&!G.atk){(G.N.air?parachutes:seaborne)(G,num,mass);G.total+=num;G.waveIn=0;return}
 for(let i=0;i<num;i++){const pl=Math.min(2,Math.floor(i/(num/3))),type=(G.N.mix?i%2:i%4===3)?'BMP':'T72';
  let lane=LN[pl]*(mass?.55:1)+((i%4)-1.5)*(mass?46:65)+rnd(G,-20,20);
  lane+=CX[0];
  if(L.cover)lane=bestLane(G,CX[0]+LN[pl]*(mass?.55:1))+((i%4)-1.5)*(isRubber()?28:45);
  if(L.flank&&!mass&&pl!==1&&i%4>1)lane=CX[0]+(pl===0?-1:1)*rnd(G,isRubber()?190:W?300:650,isRubber()?260:W?420:900);
  const h=hide(G,lane+rnd(G,-20,20),POS[0]-(W?760:2000)-rnd(G,0,W?120:400));G.en.push({id:G.en.length,type,pl,x:h.x,z:h.z,lane,wait:mass?rnd(G,2,5):G.wave>1?rnd(G,2,8):(W?1:clamp((2150-(G.z-h.z))/18,1,32))+pl*4+i%4*2,v:rnd(G,6,8.5)*(G.N.ev||1),vx:0,vz:0,halt:0,go:rnd(G,12,22),acq:0,reload:rnd(G,3,9),dead:false,jink:0,smoked:0,fix:null,lay:0,shock:0,supp:0,tw:null,wt:0,think:0,tyaw:0})}
 G.total+=num;G.waveIn=0;if(ROUND(G)&&!mass&&!G.fj){if(G.fwv==null)G.fwv=G.R()<.5?1:3;if(G.wave===G.fwv){const pl=G.R()<.5?0:2,L=G.en.slice(-num).filter(e=>e.pl===pl&&!e.aa&&!e.dead);if(L.length>1)wayRound(G,L)}}drill(G,G.en.slice(-num))}
// defenders sit hull down on the objective ridge, each able to see some part of the ground you must cross from
// ---------- the landing ----------
// Hovercraft bring the tanks in at forty knots, stop on the sand, drop the ramp and go back for more. The amtracs swim. A tank on its craft cannot shoot, and a craft that is hit takes its tank with it
const BTRW=2.8,seaZ=x=>{const a=GEO.sea,t=clamp((x+1200)/40,0,a.length-1.001),i=Math.floor(t);return a[i]+(a[i+1]-a[i])*(t-i)},inland=()=>GEO.flip?-1:1,atSea=(x,z)=>!!GEO.sea&&(z-seaZ(x))*inland()<-3;
const RUNIN=33;
function embarkRed(G){const mk=(x,o)=>{const c=Object.assign({x,z:seaZ(x)+620,v:19,s:-1,stop:seaZ(x)+74,st:'run',t:0,who:o[0],load:o,me:o[0]===G},{});G.craft.push(c);o.forEach((w,i)=>{w.aboard=c;w.x=x;w.z=c.z+(i?2:-5.4);w.off=i?2:-5.4});return c};
 const L=G.plt,t55=L.filter(w=>w.kind),pt=L.filter(w=>!w.kind);mk(G.x,[G].concat(pt.slice(0,1)));if(pt.length>1)mk(G.x+130,pt.slice(1,3));if(t55.length){const x=G.x-210,c={x,z:seaZ(x)+560,v:9.5,vm:9.5,lst:true,s:-1,stop:seaZ(x)+66,st:'run',t:0,who:t55[0],load:t55,side:1};G.craft.push(c);t55.forEach((w,i)=>{w.aboard=c;w.x=x;w.z=c.z;w.off=0;w.q=i})}
 G.prep=RUNIN+14;G.prepN=.6;G.h=G.hWant=1;for(let i=0;i<5;i++){let x=CX[2]+(i-2)*120+40;for(const c of G.craft)if(Math.abs(c.x-x)<(c.lst?28:16))x=c.x+(x<c.x?-30:30);G.amt.push({x,z:seaZ(x)+80+(i*37)%60,go:70+(i*53)%75,dead:false})}}
function embark(G){G.craft=G.craft||[];if(G.N.red&&G.N.sea&&G.atk&&!G.L.range){G.amt=[];return embarkRed(G)}G.amt=[];if(!G.N.sea||!G.atk)return;const all=[G,...G.plt];all.forEach((o,i)=>{const x=o.x,c={x,z:seaZ(x)+660+(i?18+i%3*26:0),v:20,s:-1,stop:seaZ(x)+1,st:'run',t:0,who:o,me:!i};G.craft.push(c);o.aboard=c;o.x=c.x;o.z=c.z});G.prep=RUNIN+9;G.prepN=.6;G.h=G.hWant=1;for(let i=0;i<6;i++){let x=CX[2]+(i-2.5)*98+12;for(const c of G.craft)if(Math.abs(c.x-x)<20)x=c.x+(x<c.x?-21:21);G.amt.push({x,z:seaZ(x)+62+(i*37)%60,go:70+(i*53)%75,dead:false})}}
function craftStep(G,dt){for(const c of G.craft||[]){if(c.gone)continue;if(c.dead){c.v=Math.max(0,c.v-dt*9);c.z+=c.s*c.v*dt;continue}
  if(c.st==='run'){const left=(c.stop-c.z)*c.s,v=Math.min(c.vm||(c.hurt?14:20),Math.max(1.2,left*.42));c.v+=clamp(v-c.v,-9*dt,5*dt);c.z+=c.s*c.v*dt;if(left<.8){c.st='ramp';c.t=0;c.v=0}}
  else if(c.st==='ramp'){c.t+=dt}
  else if(c.st==='off'&&!c.lst){c.t+=dt;if(c.t>7){c.st='back';c.v=0}}
  else if(c.st==='back'){c.v=Math.min(16,c.v+dt*2.2);c.z-=c.s*c.v*dt;if(Math.abs(c.z-c.stop)>900)c.gone=true}}
 G.craft=(G.craft||[]).filter(c=>!c.gone)}
// out of the hovercraft into the water: a light tank swims at the speed of a man running, and it can shoot while it does
function swim(G,o,dt){if(atSea(o.x,o.z)){o.z+=BTRW*inland()*dt;return true}o.swim=false;return false}
function ashoreRed(G,dt){for(const c of G.craft){if(c.dead||!c.load)continue;for(const o of c.load){if(o.aboard!==c)continue;o.x=c.x;o.z=c.z+o.off;if(c.st!=='ramp')continue;
   if(c.lst){if(c.t>4+o.q*5){o.aboard=null;o.z=seaZ(c.x)-6;placePlatoon(G);if(!G.lstS){G.lstS=1;radio(G,'the ship is on the beach. The heavy tanks are coming off.')}}}
   else if(c.t>1.8+(o.off>0?2.6:0)){o.aboard=null;o.swim=true;o.z=c.z-15;if(o===G){ev(G,'say',{t:'Driver: we are swimming. Gunner, you can shoot whenever you like',v:1});G.h=G.hWant=2}}}
  if(!c.lst&&c.st==='ramp'&&!c.load.some(o=>o.aboard===c)){c.st='off';c.t=0}}
 for(const w of G.plt)if(w.swim&&!w.dead)if(swim(G,w,dt)){w.up=true;w.tx=w.x;w.tz=w.z}else placePlatoon(G);
 if(G.swim&&!swim(G,G,dt)){G.landed=true;G.px=null;moveTo(G,FPX[2][1],zAt(2,FPX[2][1])-26,false,true);ev(G,'say',{t:'Driver: tracks are on the bottom. We are ashore!',v:1});placePlatoon(G)}
 if(G.aboard||G.swim){const cue=(k,t,fn)=>{if(G.time>t&&!(G.cues||(G.cues={}))[k]){G.cues[k]=1;fn()}};
  cue('a',2.5,()=>radio(G,'the light tanks go in first. The ships cannot put their bows on the sand until that hill stops shooting.'));
  cue('b',9,()=>{strikeAt(G,'Su-24s','Su-24','b',10);radio(G,'Su-24s are going in on the hill, ten seconds.')});
  cue('c',21,()=>{strikeAt(G,'The fleet','Naval guns','s',9);ev(G,'say',{t:'Driver: there is water coming in round my feet. Is that usual?',v:1})});opposed(G,dt)}
 return!!G.aboard}
function ashore(G,dt){if(G.N.red)return ashoreRed(G,dt);for(const c of G.craft){const o=c.who;if(!o||o.aboard!==c||c.dead)continue;o.x=c.x;o.z=c.z;if(o!==G){o.tx0=c.x}
  if(c.st==='ramp'&&c.t>2.6){c.st='off';c.t=0;o.aboard=null;if(o===G){G.landed=true;G.px=null;moveTo(G,FPX[2][1],zAt(2,FPX[2][1])-26,false,true);ev(G,'say',{t:'Driver, go! Off the ramp and up the beach!',v:1});placePlatoon(G)}}}
 if(!G.aboard)return false;const n=G.time;
 const cue=(k,t,fn)=>{if(n>t&&!(G.cues||(G.cues={}))[k]){G.cues[k]=1;fn()}};
 cue('a',2.5,()=>radio(G,'the amtracs are ahead of us with the infantry. The hill is ours to deal with. Stay buttoned up until the ramp drops.'));
 cue('b',9,()=>{strikeAt(G,'Intruders','Intruder','b',10);radio(G,'Intruders are going in on the hill, ten seconds.')});
 cue('c',21,()=>{strikeAt(G,'The fleet','Naval guns','s',9);ev(G,'say',{t:'Gunner: I cannot see that hill for the dust',v:1})});
 opposed(G,dt);
 return true}
// The hill shoots back at the boats. Guns and mortars walk in the water all the way, and tanks take the craft one at a time. Shells and smoke on the hill keep them quiet. Yours can be damaged but it will get you there
const veil=(G,e)=>e.supp>0||G.smoke.some(s=>Math.hypot(s.x-e.x,s.z-e.z)<130);
function opposed(G,dt){const L=G.level;G.spl=(G.spl||4)-dt;if(G.spl<=0){G.spl=rnd(G,.25,.6);const x=G.x+rnd(G,-125,125),z=G.z-rnd(G,-40,170);if(atSea(x,z)&&!G.craft.some(c=>Math.hypot(c.x-x,c.z-z)<19))ev(G,'boom',{x,z,s:rnd(G,1,1.8)})}
 G.opp=(G.opp==null?8:G.opp)-dt;if(G.opp>0)return;G.opp=rnd(G,.8,1.7)*(G.time<20?1.5:1);const A=G.en.filter(e=>e.def&&!e.dead&&!e.fk&&!e.relic&&!veil(G,e));if(!A.length)return;if(!G.oppS){G.oppS=true;radio(G,'they are shooting at the boats from the hill!')}
 const e=A[Math.floor(G.R()*A.length)],T=G.craft.filter(c=>!c.dead&&!c.lst&&c.st==='run').concat(G.amt.filter(a=>!a.dead));if(!T.length)return;const c=T[Math.floor(G.R()*T.length)],amt=!c.who,me=c.me||!!(c.who&&c.who.man||c.load&&c.load.some(w=>w.man)),hit=G.R()<(amt?.17:me?.12:.1)&&(amt?(G.amtL||0)<[0,1,2][L]:me?!c.hurt:(G.boatL||0)<[0,1,2][L]);
 e.vs=Math.max(e.vs||0,.6);e.vt=G.time;ev(G,'seafire',{e,x:c.x+(hit?0:rnd(G,-16,16)),z:c.z+(hit?0:rnd(G,-26,26)),hit});if(!hit)return;
 if(amt){c.dead=true;G.amtL=(G.amtL||0)+1;return}
 if(me){c.hurt=true;ev(G,'say',{t:G.N.red?'Driver: something has hit the engine room. The sailor says that he can still get us close':'Loader: they have hit one of our engines! The craftmaster says that he can still get us there',v:1});return}
 c.dead=true;for(const w of c.load||[c.who])if(w!==G)w.dead=true;G.boatL=(G.boatL||0)+1;radio(G,c.who.id+' is hit and stopped in the water. The crew are getting off.')}
// the first wave: infantry in amtracs, who swim at seven knots and have been in the water since before you started
function firstWave(G,dt){if(!G.atk&&G.veil==null){G.veil=G.level>1?735:560;ev(G,'say',{t:boss(G)+': they are laying smoke along the water. Watch where it stops.'})}for(const a of G.amt||[]){if(a.dead)continue;if(atSea(a.x,a.z))a.z+=3.7*inland()*dt;else if((a.go-=dt*6)>0)a.z+=6*inland()*dt}}
// ---------- the helicopters: infantry set down behind the hill at the same hour that the boats reach the beach ----------
function flight(G){if(G.air3||!G.N.sea)return;const k=inland(),sd=G.atk?-1:G.R()<.5?-1:1,x0=CX[G.atk?1:0]+sd*(G.atk?330:420);G.air3={t:0,sd,L:[]};for(let i=0;i<6;i++){const gun=i>3;G.air3.L.push({gun,x:x0+(gun?(i-4.5)*190:(i%2)*62),z:(G.atk?G.z:seaZ(x0))-k*(gun?620:700+i*75),alt:gun?52:44,dead:false})}
 radio(G,G.atk?'that is our infantry overhead. The helicopters are going for the road behind the hill.':'helicopters, coming in low! They are going over us, for the road.')}
function airborne(G,dt){const A=G.air3;if(!A||A.done)return;A.t+=dt;const k=inland(),end=G.atk?POS[0]-330:POS[1]+330;let live=0;A.aa=(A.aa||0)-dt;
 for(const h of A.L){if(h.gone)continue;if(h.dead){h.alt-=dt*17;h.z+=k*24*dt;if(h.alt<=0){h.gone=true;ev(G,'boom',{x:h.x,z:h.z,s:2.4})}continue}const left=(end-h.z)*k;live++;h.z+=k*Math.min(58,Math.max(9,left*.4))*dt;if(left<420)h.alt=Math.max(1,Math.min(h.alt,left*.12));if(left<12){h.gone=true;if(!h.gun)A.n=(A.n||0)+1;continue}
  const H4=G.atk?POS[1]:POS[0];if(!h.gun&&!h.risk&&(h.z-H4)*k>-260){h.risk=true;if(G.R()<(G.atk?[0,.06,.2]:[0,.4,.22])[G.level]){h.dead=true;ev(G,'boomair',{h});ev(G,'say',{t:G.atk?'Loader: they have got one of the helicopters':'Loader: got one! The missile teams have got one!',v:1})}}}
 if(A.aa<=0&&live){A.aa=.16;const h=A.L[Math.floor(G.R()*6)],b=G.atk?1:0;if(!h.gone&&!h.dead&&Math.abs(h.z-POS[b])<1300)ev(G,'aa',{x:CX[b]+(G.R()<.5?-230:270),z:zAt(b,CX[b])+(G.atk?60:150),to:h,j:rnd(G,8,34)})}
 if(A.L.every(h=>h.gone)){A.done=true;const n=A.n||0;if(G.atk)radio(G,n?'the infantry are down behind the hill, and they have the road. Less will come up it at us.':'none of the helicopters got through.');else if(n){radio(G,n>2?'they have put infantry down behind us. Some of them are working round to our front.':'a few of them are down. '+(G.N.red?'The infantry':'The militia')+' are looking for them.');if(n>1){const q=footSpot(G);if(q)G.inf.push({type:'TEAM',id:'air'+G.wave,x:q.x,z:q.z,vx:0,vz:0,found:false,seen:0,told:false,dead:false,supp:0,see:0,idle:0,age:0,shots:0,reload:rnd(G,14,22),m:null})}}else radio(G,'not one of the helicopters got down.')}}
// a defender's own guns do the same to the boats that are coming in
function harbour(G,dt){const L=(G.craft||[]).filter(c=>!c.dead&&c.st==='run'&&(c.stop-c.z)*c.s<1100);if(!L.length)return;G.spl=(G.spl||0)-dt;if(G.spl>0)return;G.spl=rnd(G,.4,.9);const c=L[Math.floor(G.R()*L.length)];ev(G,'boom',{x:c.x+rnd(G,-42,42)+(G.R()<.5?-14:14),z:c.z+rnd(G,-60,60)+c.s*20,s:rnd(G,1.1,1.9)})}
const strikeAt=(G,who,name,mode,t)=>{const L=G.en.filter(e=>e.def&&!e.dead&&!e.relic);if(!L.length||G.cas)return;const e=L[Math.floor(G.R()*L.length)];G.cas={phase:'in',t,tof:t,x:e.x+rnd(G,-70,70),z:e.z+rnd(G,-60,60),name,who,mode,pass:1,k:0}};
// the other side of it: what comes at the defender
const enemy=(G,o)=>Object.assign({id:G.en.length,wait:0,v:rnd(G,6,8.5)*(G.N.ev||1),vx:0,vz:0,halt:0,go:rnd(G,12,22),acq:0,reload:rnd(G,3,9),dead:false,jink:0,smoked:0,fix:null,lay:0,shock:0,supp:0,tw:null,wt:0,think:0,tyaw:0,hd:0},o);
function fromShips(G,num){const first=G.wave<2,nB=Math.max(2,Math.round(num*.3)),nT=num-nB;for(let i=0;i<nB;i++){const x=CX[0]+(i-(nB-1)/2)*150+rnd(G,-20,20);G.en.push(enemy(G,{type:'BMP',pl:i%3,x,z:seaZ(x)-(first?230:320)-rnd(G,0,170),lane:x,sea:{swim:true}}))}
 if(first)for(let i=0;i<nT;i+=2){const x=CX[0]+(i/2-(Math.ceil(nT/2)-1)/2)*170+rnd(G,-20,20),c={x,z:seaZ(x)-950-(i/2%3)*150-rnd(G,0,120),v:19,s:1,stop:seaZ(x)-60,st:'run',t:0,load:[]};for(let k=0;k<2&&i+k<nT;k++){const e=enemy(G,{type:'T72',light:true,pl:i%3,x,z:c.z,lane:x+(k?26:-26),sea:c,off:k?-2:5.4,q:k});c.load.push(e);G.en.push(e)}c.who=c.load[0];G.craft.push(c)}
 else{const nS=nT>7?3:2;for(let s=0;s<nS;s++){const x=CX[0]+[-330,360,20][s],c={x,z:seaZ(x)-760-s*120,v:9.5,vm:9.5,lst:true,s:1,stop:seaZ(x)-66,st:'run',t:0,load:[]};for(let i=s;i<nT;i+=nS){const e=enemy(G,{type:'T72',pl:s,x,z:c.z,lane:x+((c.load.length%4)-1.5)*48,sea:c,off:0,q:c.load.length});c.load.push(e);G.en.push(e)}c.who=c.load[0];G.craft.push(c)}radio(G,'landing ships! They are coming straight for the sand. You will not sink one of those. Kill the tanks as they come out of the bow.')}}
function seaborne(G,num,mass){G.craft=G.craft||[];if(G.N.red)return fromShips(G,num);for(let i=0;i<num;i++){const pl=Math.min(2,Math.floor(i/(num/3))),type=(G.N.mix?i%2:i%4===3)?'BMP':'T72',tank=type==='T72',n3=Math.ceil(num/3),j=i-Math.ceil(pl*num/3),lane=CX[0]+[-360,20,400][pl]+(j-(n3-1)/2)*Math.min(78,330/n3)+rnd(G,-5,5);
  const z=seaZ(lane)-(tank?900+pl*330+j%3*130+rnd(G,0,110):260+pl*90+rnd(G,0,160)),e={id:G.en.length,type,pl,x:lane,z,lane,wait:0,v:rnd(G,6,8.5)*(G.N.ev||1),vx:0,vz:0,halt:0,go:rnd(G,12,22),acq:0,reload:rnd(G,3,9),dead:false,jink:0,smoked:0,fix:null,lay:0,shock:0,supp:0,tw:null,wt:0,think:0,tyaw:0,hd:0};
  if(tank){const c={x:lane,z,v:19,s:1,stop:seaZ(lane)-1,st:'run',t:0,who:e};G.craft=(G.craft||[]);G.craft.push(c);e.sea=c}else e.sea={swim:true};G.en.push(e)}}
function wade(G,e,dt){const c=e.sea;if(c.air)return hang(G,e,dt);e.vx=0;if(c.swim){e.vz=3.7;e.z+=3.7*dt;e.hd=0;e.halt=0;if(e.z>seaZ(e.x)+6)e.sea=null;return true}
 if(c.load){e.x=c.x;e.vz=(c.z+e.off-e.z)/Math.max(dt,.001);e.z=c.z+e.off;e.hd=0;if(c.st==='ramp'){e.vz=0;if(c.lst){if(c.t>4+e.q*4.5){e.sea=null;e.z=seaZ(c.x)+8;e.vz=0;if(!G.ashore1){G.ashore1=true;radio(G,'the bow doors are open. Tanks on the sand!')}}}else if(c.t>1.8+e.q*2.4){e.sea={swim:true};e.z=c.z+15;if(!c.load.some(o=>o.sea===c)){c.st='off';c.t=0}}}return true}
 e.x=c.x;e.vz=(c.z-e.z)/Math.max(dt,.001);e.z=c.z;e.hd=0;e.halt=c.v<.2?Math.max(e.halt,.1):0;if(c.st==='ramp'&&c.t>3.5){c.st='off';c.t=0;e.sea=null;if(!G.ashore1){G.ashore1=true;radio(G,'the first of their tanks is on the sand.')}}return true}
const big=G=>(G.cas||G.lift)&&G.bigNow||G.N.bigs&&G.N.bigs[(G.bigC||0)<6?(G.bigC||0)%G.N.bigs.length:0]||BIG[G.nat];
const facing=(b,x,z)=>CT||isHedge()||isRubber()||GEO.wall?0:clamp(Math.atan2(CX[b+1]-x,zAt(b+1,CX[b+1])-z),-.75,.75);
function dig(G){const b=G.obj,n=(G.N.defs||[0,8,11])[G.level],from=[0,1,2].map(f=>eyeAt(G,FPX[b+1][f],zAt(b+1,FPX[b+1][f]),2)),taken=[];
 // a belt of old turrets, sunk to the ring: some low on the front of the ridge, some out on the flanks where they look at your sides
 if(G.N.relics){const belt=!G.N.sea,A=belt?[[-380,150],[360,160],[-150,95],[140,100],[-560,40],[540,30],[10,170]].slice(0,[0,5,7][G.level]):b?[[-260,430],[250,430],[20,520],[430,380]].slice(0,[0,3,4][G.level]):[];
  A.forEach(([dx,dz],i)=>{let best=null,bs=-1;for(let k=0;k<24;k++){const x=clamp(CX[b]+dx+rnd(G,-55,55),BOUNDS.x0,BOUNDS.x1),z=zAt(b,clamp(x,FPX[b][0]-200,FPX[b][2]+200))+dz+rnd(G,-45,45);if(forest(x,z)||taken.some(q=>Math.hypot(q.x-x,q.z-z)<60)||GEO.sea&&atSea(x,z+40))continue;let s=G.R();for(const p of from)if(los(G,p,{x,y:H(x,z)+1.3,z},true))s+=1;if(s>bs){bs=s;best={x,z}}}if(!best)return;const{x,z}=best;taken.push({x,z});
  G.en.push({id:G.total++,type:'T72',relic:true,old:i%2||G.N.sea?85:75,mk:true,pl:i%3,def:true,x,z,lane:x,v:0,vx:0,vz:0,halt:1,go:0,acq:0,reload:rnd(G,4,10),dead:false,jink:0,smoked:0,fix:null,lay:0,shock:0,supp:0,tw:null,wt:0,think:0,tyaw:0})})}
 for(let i=0;i<n;i++){let best=null,bs=-1e9;for(let k=0;k<60;k++){let x=CX[b]+rnd(G,-520,520)*(G.N.hedge?.62:1),z=GEO.wall&&!b?wallZ(x)-rnd(G,20,28):zAt(b,x)+rnd(G,...((G.N.digZ||[])[b]||[-260,60]));if(GEO.wall&&!b&&gapAt(x))continue;if(G.N.hedge){var cq=behind(x,z,-1);if(!cq)continue;x=cq.x;z=cq.z}if(forest(x,z)||taken.some(q=>Math.hypot(q.x-x,q.z-z)<70))continue;
    let see=0,hull=0;for(const p of from){if(los(G,p,{x,y:H(x,z)+2.4,z},true)){see++;if(!los(G,p,{x,y:H(x,z)+1.2,z},true))hull++}}
    const up3=CT||G.N.hedge||isRubber()?0:Math.max(...[14,28,45].map(q=>{const a=facing(b,x,z);return H(x+Math.sin(a)*q,z+Math.cos(a)*q)-H(x,z)-q*.02}))-.5,sc=(see?3:0)+see+hull*1.5+G.R()*2-Math.max(0,up3)*2.5;if(sc>bs){let sc2=sc;if(!CT&&!G.N.hedge&&!isRubber()){const a=facing(b,x,z),p={x,y:H(x,z)+2.5,z};let f=0;for(const q of[280,480,700])for(const o of[-.3,0,.3]){const X=x+Math.sin(a+o)*q,Z=z+Math.cos(a+o)*q;if(los(null,p,{x:X,y:H(X,Z)+2.4,z:Z},true))f++}sc2-=f<3?(3-f)*2:0}if(sc2>bs){bs=sc2;best={x,z,cv:cq&&cq.c}}}}
  if(!best)continue;taken.push(best);const type=(G.N.mix?i%2:i%4===3)?'BMP':'T72',gal=G.N.holes&&GEO.gal&&i===0?GEO.gal[b]:null;if(gal){best.x=gal[0][0];best.z=gal[0][1]}G.defs++;
  G.en.push({id:G.total++,type,gal,gk:0,hd:gal?0:facing(b,best.x,best.z),cv:best.cv,pl:i%3,def:true,x:best.x,z:best.z,lane:best.x,v:rnd(G,6,8.5)*(G.N.ev||1),vx:0,vz:0,halt:1,go:0,acq:0,reload:rnd(G,4,10),dead:false,jink:0,smoked:0,fix:null,lay:0,shock:0,supp:0,tw:null,wt:0,think:0,tyaw:0})}}
// ---------- the convoy ----------
// Everything on the road goes in single file. A wreck stops whoever is behind it until somebody heavy enough has pushed it over the edge
let ROADG=null,ROADS=null;
function roadS(){if(ROADG!==GEOID){ROADG=GEOID;ROADS=[0];const R=GEO.road;for(let i=1;i<R.length;i++)ROADS.push(ROADS[i-1]+Math.hypot(R[i][0]-R[i-1][0],R[i][1]-R[i-1][1]))}return ROADS}
function onRoad(s){const S=roadS(),R=GEO.road;let a=0,b=S.length-1;while(b-a>1){const m=(a+b)>>1;S[m]<=s?a=m:b=m}const t=clamp((s-S[a])/(S[b]-S[a]||1),0,1),dx=R[b][0]-R[a][0],dz=R[b][1]-R[a][1],l=Math.hypot(dx,dz)||1;return{x:R[a][0]+dx*t,z:R[a][1]+dz*t,dx:dx/l,dz:dz/l}}
function roadAt(z){const S=roadS(),R=GEO.road;let b=0,bd=1e9;for(let i=0;i<R.length;i++){const d=Math.abs(R[i][1]-z);if(d<bd){bd=d;b=i}}return S[b]}
const COLN=[0,24,28],PASSED=[0,9,7];
function column(G){const n=COLN[G.level],s0=roadAt(-2350);G.col=[];for(let i=0;i<n;i++){const tank=i%5===0||i===n-1,s=s0-i*30,p=onRoad(Math.max(2,s)),e={id:G.en.length,type:tank?'T72':'BMP',trk:!tank,col:{s,i},pl:Math.min(2,Math.floor(i/(n/3))),x:p.x,z:p.z,lane:p.x,wait:0,v:8.2,vx:0,vz:0,halt:0,go:99,acq:0,reload:rnd(G,3,9),dead:false,jink:0,smoked:9,fix:null,lay:0,shock:0,supp:0,tw:null,wt:0,think:0,tyaw:0};G.col.push(e);G.en.push(e)}
 G.total+=n;G.colN=n;G.through=0;G.massT=G.time;radio(G,'here is the column. Two dozen vehicles or more, nose to tail on the road. Stop the first one and the rest have nowhere to go.')}
function march(G,e,dt){const c=e.col,ps=onRoad(c.s);let v=e.v*(e.supp>0?.55:1),a=null;for(const o of G.col){if(o===e||!o.col||o.col.s<=c.s||o.col.off||o.gone)continue;if(!a||o.col.s<a.col.s)a=o}
 if(e.wait>0){e.wait-=dt;v=0}const gap=a?a.col.s-c.s:1e9;if(gap<24){v=0;if(a.dead||a.mk){a.col.push=(a.col.push||0)+dt*(e.type==='T72'?1:.42)*(e.supp>0?.3:1);const wide=axisAt(a.z)[1]>155;if(wide&&!G.wideS&&a.col.push>2){G.wideS=true;radio(G,'they are driving round it. The valley is too wide down there. Stop them where the road is squeezed, just below us.')}if(a.col.push>(wide?5:[0,24,17][G.level])){a.col.off=true;a.x+=ps.dz*8;a.z-=ps.dx*8;if(!wide&&!(G.pushS>G.time)){G.pushS=G.time+25;ev(G,'say',{t:'Gunner: they have shoved the wreck off the road. They are moving again',v:1})}}else if(!wide&&!G.jam&&a.col.push>3){G.jam=true;radio(G,'the road is blocked! They cannot get past him. Work along the column!')}}}else if(gap<34)v*=.5;
 if(v<.1){c.held=(c.held||0)+dt;if(e.type==='T72'&&c.held>9&&!e.mk&&(e.fix||e.acq>.4||c.held>30)&&e.z>-2300){e.col=null;e.lane=e.x+rnd(G,-160,160);e.go=rnd(G,8,14);if(!(G.leaveS>G.time)){G.leaveS=G.time+40;ev(G,'say',{t:'Gunner: their tanks are leaving the road. They are coming for us',v:1})}return false}}else c.held=0;
 c.s+=v*dt;const q=onRoad(c.s);e.vx=q.dx*v;e.vz=q.dz*v;e.x=q.x;e.z=q.z;e.hd=Math.atan2(q.dx,q.dz);e.lane=e.x;e.halt=v<.1?Math.max(e.halt,.1):0;
 if(q.z>POS[1]+330){e.gone=true;e.dead=true;e.col=null;e.z=9e3;G.marks.delete(e.id);G.through++;if(G.gs.e===e)nextTarget(G);if(G.through===1||G.through%3===0)radio(G,(G.through===1?'one of them has':G.through+' of them have')+' got through to Afabet.')}return v>.1}
// yours, when you are the escort: ten trucks that come up behind you as the way is opened, and stop when one of them is burning in the road
const TRUCKS=10;
function trucks(G,dt){if(!G.N.escortee||G.L.range)return;if(!G.trucks){const s=roadAt(Math.min(1700,G.z+260));G.trucks=[];for(let i=0;i<TRUCKS;i++){const p=onRoad(Math.max(2,s-i*26));G.trucks.push({id:'Truck '+(i+1),car:true,truck:true,s:Math.max(2,s-i*26),x:p.x,z:p.z,dead:false,hdg:0})}G.trT=20}
 const L=G.trucks,lim=roadAt(G.counter?POS[0]+90:Math.min(1700,G.z+230));L.forEach((t,i)=>{if(t.dead)return;let a=null;for(let j=0;j<i;j++)if(!L[j].off&&!(L[j].dead&&L[j].gone))a=L[j];if(a&&a.dead){a.push=(a.push||0)+dt*.5;if(a.push>14){a.off=true;const p=onRoad(a.s);a.x+=p.dz*8;a.z-=p.dx*8}}const room=Math.min(lim-i*26,a?a.s-24:1e9);if(t.s<room){t.s+=Math.min(7*dt,room-t.s);const q=onRoad(t.s);t.x=q.x;t.z=q.z;t.hdg=Math.atan2(-q.dx,-q.dz);t.go=true}else t.go=false});
 G.trT-=dt;if(G.trT<=0){G.trT=rnd(G,...(G.level<2?[9,15]:[6,11]));const e=G.en.filter(e=>fighting(e)&&!(e.supp>0))[Math.floor(G.R()*G.en.filter(e=>fighting(e)&&!(e.supp>0)).length)],t=e&&L.filter(t=>!t.dead&&range(t,e)<2300&&los(G,topOf(e),{x:t.x,y:H(t.x,t.z)+2.4,z:t.z})).sort((a,b)=>range(a,e)-range(b,e))[0];
  if(t){ev(G,'flash',{e});if(G.R()<(G.level<2?.42:.6)){t.dead=true;ev(G,'boom',{x:t.x,z:t.z,s:1.4});const n=L.filter(t=>!t.dead).length;radio(G,'they have hit a truck. '+n+' left. Find who is doing it!')}else ev(G,'boom',{x:t.x+rnd(G,-12,12),z:t.z+rnd(G,-12,12),s:.6});mark(G,e,false,e.type)}}}
function counter(G){G.counter=true;G.cntT=G.time;G.clear=false;const n=Math.max(4,(G.N.cnt||[0,9,12])[G.level]-(G.level<2?1:0))+(BIG[G.nat]?[0,2,3][G.level]:0)-Math.min(3,G.air3&&G.air3.n||0);if(BIG[G.nat]&&G.bigN>0)G.massT=G.time;G.trp=registered(false);G.fs.he=Math.max(G.fs.he,2);G.fs.sm=Math.max(G.fs.sm,1);G.pop=Math.max(G.pop,1);if(!G.N.lead&&tanks(G)<G.N.plt.length+1){G.res=Math.max(G.res,Math.max(1,3-up(G).filter(w=>w.mob&&w.gun).length));if(up(G).filter(w=>w.mob&&w.gun).length<2)radio(G,'there is not much left of us. The second company is driving up onto the hill to hold it with you.');reinforce(G)}
 for(let i=0;i<n;i++){const pl=Math.min(2,Math.floor(i/(n/3))),lane=bestLane(G,CX[0]+[-300,0,300][pl])+((i%4)-1.5)*(isRubber()?28:45);
  const h=hide(G,lane+rnd(G,-20,20),POS[0]-(G.N.hedge?620:1650)-rnd(G,0,G.N.hedge?90:400));G.en.push({id:G.total++,type:(G.N.mix?i%2:i%4===3)?'BMP':'T72',pl,x:h.x,z:h.z,lane,v:rnd(G,6,8.5)*(G.N.ev||1),vx:0,vz:0,halt:0,go:rnd(G,12,22),acq:0,reload:rnd(G,3,9),dead:false,jink:0,smoked:0,fix:null,lay:0,shock:0,supp:0,tw:null,wt:0,think:0,tyaw:0})}
 drill(G,G.en.slice(-n));radio(G,'they are counterattacking from '+(G.N.from||'the north')+'. Hold this ridge!');arm(G);giveSector(G)}
// the way is open but your own track is gone: your war stops here. The platoon goes on, and whether it is enough depends on who is left
function goOn(G){G.afoot=-1e9;const n=up(G).filter(w=>w.mob&&w.gun).length,win=n>=Math.max(1,G.plt.length*(G.obj?.6:.4));end(G,win,win?'Your track was gone, so the platoon went on and took the ridge without you.':'The ridge was open, but your track was gone and too few of the others were left to take it.')}
// the attack's own rules: clear a ridge, move onto it, then keep it
function assault(G,dt){const live=G.en.filter(fighting);
 if(G.counter){if(live.filter(e=>!e.def).length<=Math.floor((G.N.cnt||[0,9,12])[G.level]*[0,.35,G.N.hedge?.42:.25][G.level]))return rout(G,'The counterattack broke. The ridge is yours.'+(G.N.lead?' You brought '+tanks(G)+' of '+(G.plt.length+1+pals(G).length)+' tanks through.':''));
  if(CT&&G.time-G.cntT>[0,170,200][G.level])return end(G,true,'They came for the block and could not take it back. It is yours.');if(lead(G)>POS[1])return end(G,false,'They retook the ground behind you.');let on=1e9;each(G,()=>{on=Math.min(on,live.filter(e=>!e.def&&Math.hypot(e.x-G.x,e.z-G.z)<(G.N.hedge?45:220)).length)});G.onUs=on?(G.onUs||0)+dt*on:0;if(G.onUs>(G.level<2?CT?26:14:6))return end(G,false,'They overran your position.')}
 else{const held=live.filter(e=>e.def),k=G.defs+held.length*100;if(!G.beltS&&!G.N.sea&&G.en.some(e=>e.relic&&e.flash!=null)){G.beltS=true;radio(G,'old turrets, dug into the slope! They have been there since the last war. Keep your front to them and break them one at a time.')}if(G.N.rubber&&held.length&&!G.clear&&!(G.press>G.time)){const first=!G.press;G.press=G.time+15;const w=G.plt.filter(w=>!w.dead&&w.mob&&w.gun&&!w.tow&&!w.pulls&&Math.hypot(w.tx-w.x,w.tz-w.z)<4)[(G.pressN=(G.pressN||0)+1)%Math.max(1,up(G).length)];if(w&&!first){const e=held.slice().sort((a,b)=>range(a,w)-range(b,w))[0],q=inRow(midRow(e.x),range(e,w)>230?w.z-60:w.z);if(q&&Math.hypot(q.x-G.x,q.z-G.z)>40&&G.plt.every(o=>o===w||o.dead||Math.hypot(o.tx-q.x,o.tz-q.z)>40)){w.tx=q.x;w.tz=q.z;if(!(G.pressS>G.time)){G.pressS=G.time+70;ev(G,'say',{t:w.id+': nothing in this row. Moving over to the next',v:1})}}}}if(G.quietK!==k||held.some(e=>e.lay>0)||G.missiles.length){G.quietK=k;G.quietT=G.time}
  if(!G.clear&&!(G.N.swims&&G.time<75)&&held.length<=Math.floor(G.defs*Math.min(.75,[0,.4,.35][G.level]+Math.max(0,G.time-G.quietT-[0,G.N.hedge?22:60,G.N.hedge?32:110][G.level])/(G.N.hedge?85:G.level<2?130:240)))){G.clear=true;for(const e of live)if(e.def){e.fk=true;G.dead++}each(G,()=>{for(const m of G.missiles)if(m.e.fk)m.done=true;cancel(G)});
    radio(G,G.obj?'the ridge is breaking. Advance to the next one.':'they are pulling off the last ridge. Take it.')}
  if(G.clear&&!G.mob&&!G.move&&G.bp>G.obj){G.afoot=(G.afoot||0)+dt;if(G.afoot>9)goOn(G);else if(!G.afS){G.afS=true;radio(G,'stay where you are. You cannot follow, so cover us from there.')}}
  if(G.clear&&arrived(G,dt)){ev(G,'say',{t:boss(G)+': we are on the objective.',v:1});G.clear=false;G.defs=0;G.called={};reinforce(G);if(G.obj){G.obj--;dig(G);radio(G,'next ridge is held. Clear it before we move.');arm(G);giveSector(G)}else counter(G)}}
 if(G.time>(G.N.hedge?780:1080)*(G.level<2?1.35:1))return end(G,false,'Daylight is gone and the ridge is still theirs.')}
// with two of you the next ridge waits until both are there, but not for ever
function arrived(G,dt){const there=()=>!G.move&&G.bp<=G.obj;if(!G.seats)return there();let n=0,m=0;each(G,()=>{if(there())G.there=G.obj;const q=G.there===G.obj;if(q)n++;if(q||G.mob)m++});G.waitT=n?(G.waitT||0)+dt:0;if(!n||n<m&&G.waitT<30)return false;G.waitT=0;return true}
// the third platoon comes up to fill the gaps, once
function reinforce(G){const lost=G.plt.filter(w=>w.dead||!w.gun||!w.mob).length,n=Math.min(G.res,lost);if(!n)return;G.res-=n;for(let i=0;i<n;i++){const k=G.plt.length;G.plt.push({id:G.N.me+'-'+(k+1),dx:(i%2?1:-1)*(150+i*70),x:G.x+(i-1)*60,z:G.z+260,tx:G.x,tz:G.z,gun:true,mob:true,dead:false,up:false,t:3,load:0,think:0,shot:0})}
 placePlatoon(G);radio(G,G.N.lead?'third platoon is up with you, '+n+(n>1?' tanks.':' tank.'):'one more tank is coming up to join you.')}
// covered approach: pick the lane that is hidden from the player's ridge for the most of its length
function bestLane(G,c){let best=c,bs=-1;for(let o=-160;o<=160;o+=80){let s=0;for(let z=POS[0]-2400;z<POS[0]-500;z+=150)if(!los(G,eyeAt(G,G.x,G.z,2),{x:c+o,y:H(c+o,z)+2.4,z}))s++;s+=G.R();if(s>bs){bs=s;best=c+o}}return best}
function eyeAt(G,x,z,h){if(G&&G.cv&&h<1&&x===G.x&&z===G.z){x+=G.cv.x*(1-h);z+=G.cv.z*(1-h)}return{x,y:H(x,z)+[.9,1.9,2.8][Math.round(h)],z}}
const eye=G=>eyeAt(G,G.x,G.z,G.h);
const lineOf=z=>z<(POS[0]+POS[1])/2?0:z<(POS[1]+POS[2])/2?1:2;
const topOf=e=>({x:e.x,y:H(e.x,e.z)+(e.type==='TEAM'?1.1:e.relic?1.35:e.duck>0?e.gal?-6:.7:2.4)+(e.alt||0)+(e.sea&&!e.sea.swim?e.sea.air?e.sea.alt:1.6:0),z:e.z});
function segCircle(a,b,cx,cz,r){const dx=b.x-a.x,dz=b.z-a.z,t=clamp(((cx-a.x)*dx+(cz-a.z)*dz)/(dx*dx+dz*dz||1),0,1),px=a.x+dx*t-cx,pz=a.z+dz*t-cz;return px*px+pz*pz<r*r?t:-1}
// ---------- hedgerow country ----------
// fields between wobbling lines, some missing, each with a gateway. A hedge stands on a bank: it hides everything beyond it unless you are right up against it, looking through
const isHedge=()=>/^an[gs]$/.test(GEOID),hh=(a,b,c)=>{const s=Math.sin(a*127.1+b*311.7+c*74.7)*43758.5453;return s-Math.floor(s)},RZ=232,CW=214;
const rowAt=(i,x)=>i*RZ+hh(i,3,1)*64+14*Math.sin(x*.009+i*2.1)+5*Math.sin(x*.023+i),colAt=(j,z)=>j*CW+hh(j,7,2)*56+12*Math.sin(z*.011+j*1.7);
const rowOf=(x,z)=>{let i=Math.floor(z/RZ);while(z<rowAt(i,x))i--;while(z>=rowAt(i+1,x))i++;return i},colOf=(x,z)=>{let j=Math.floor(x/CW);while(x<colAt(j,z))j--;while(x>=colAt(j+1,z))j++;return j};
const canon=(x,z)=>GEO.flip?[2000-x,-1800-z]:[x,z];
const rowHedge=(i,x)=>{const j=colOf(x,rowAt(i,x));return hh(i,j,5)>.2&&Math.abs(x-(colAt(j,rowAt(i,x))+CW*(.25+.5*hh(i,j,6))))>7},colHedge=(j,z)=>{const i=rowOf(colAt(j,z),z);return hh(i,j,8)>.3&&Math.abs(z-(rowAt(i,colAt(j,z))+RZ*(.25+.5*hh(i,j,9))))>7};
// ---------- the rubber estate: blocks of trees in dead straight rows, seven metres between them, with red earth roads round each block ----------
// Along a row you can see for half a kilometre. Across the rows it is a hundred metres and a bit. In a few blocks the trees have just been replanted and hide nobody
const EVEN=175,isRubber=()=>/^sg/.test(GEOID),BW=266,BD=240,ROWGAP=7,modu=(a,b)=>((a%b)+b)%b,SOFT=()=>!!CT||isRubber();
function rub(x,z){[x,z]=canon(x,z);if(modu(x,BW)<11||modu(z,BD)<11)return 0;const i=Math.floor(x/BW),j=Math.floor(z/BD);if(GEO.rowsAt&&GEO.rowsAt.has(i+':'+j))return 1;const h=hh(i,j,21);return h<.56?1:h<.84?2:3}
const midRow=x=>{const c=GEO.flip?2000-x:x,m=Math.floor(modu(c,BW)/ROWGAP)*ROWGAP+ROWGAP/2+Math.floor(c/BW)*BW;return GEO.flip?2000-m:m};
function rubberStops(a,b){const dx=Math.abs(b.x-a.x),dz=Math.abs(b.z-a.z),l=Math.hypot(dx,dz);if(l<10)return false;const n=Math.ceil(l/6),st=l/n,ns=EVEN+560*Math.exp(-Math.pow(Math.atan2(dx,dz)/.1,2)),ew=EVEN+560*Math.exp(-Math.pow(Math.atan2(dz,dx)/.1,2));let c=0;for(let i=1;i<n;i++){const k=rub(a.x+(b.x-a.x)*i/n,a.z+(b.z-a.z)*i/n);if(k===1)c+=st/ns;else if(k===2)c+=st/ew;if(c>1)return true}return false}
function rubRows(){if(GEO.rows)return;GEO.rows=true;const S=GEO.flip?GEOS[GEO.flip]:GEO;if(!S.rowsAt){S.rowsAt=new Set();for(const[id,f]of[[GEO.flip||GEOID,false],[Object.keys(GEOS).find(k=>GEOS[k].flip===(GEO.flip||GEOID)),true]])for(const r of GEOS[id].ridges)for(const[x,z]of r){const u=f?2000-x:x,v=f?-1800-z:z;S.rowsAt.add(Math.floor(u/BW)+':'+Math.floor(v/BD))}}GEO.rowsAt=S.rowsAt;GEO.ridges=GEO.ridges.map(r=>r.map(([x,z])=>{const q=behind(x,z,1)||{x,z};return[q.x,q.z]}));const id=GEOID;GEOID='';setGeo(id)}
// a place in the middle of a row, with the row running towards the enemy
function inRow(x,z){for(const dz of[0,40,-40,90,-90])for(const dx of[0,14,-14,40,-40,90,-90,150,-150]){const u=midRow(x+dx),v=z+dz;if(rub(u,v)===1&&rub(u,v-30)===1&&rub(u,v+18)===1)return{x:u,z:v,c:{x:hh(Math.round(u),Math.round(v),3)<.5?-14:14,z:3}}}return null}
// along the row to the road, down the road, and in again. Short hops go straight through between two trees
function rubPath(a,b){if(Math.abs(b.x-a.x)<75||Math.hypot(b.x-a.x,b.z-a.z)<90)return[{x:a.x,z:a.z},b];const A=canon(a.x,a.z)[1],B=canon(b.x,b.z)[1];let best=null;for(let k=Math.floor(Math.min(A,B)/BD)-1;k<=Math.ceil(Math.max(A,B)/BD)+1;k++){const z=k*BD+5.5,s=Math.abs(A-z)+Math.abs(B-z);if(!best||s<best.s)best={s,z}}const z=GEO.flip?-1800-best.z:best.z;return[{x:a.x,z:a.z},{x:a.x,z},{x:b.x,z},b]}
// a column on its way through: down its own row, and round by the road where the rows run the wrong way
function alley(G,e){const v=Math.hypot(e.vx,e.vz),s=Math.sign(e.vz)||1,c=canon(e.x,e.z),onRoad=modu(c[1],BD)<11,ahead=rub(e.x,e.z+s*(onRoad?16:26)),road=Math.round(c[0]/BW)*BW+5.5,want=ahead===2?(GEO.flip?2000-road:road):midRow(e.lane+(G.counter||!e.lane?0:0)),d=want-e.x;
 if(onRoad&&Math.abs(d)>2.5){e.vx=Math.sign(d)*v;e.vz=.05*s;return}const near=midRow(e.x),q=rub(e.x,e.z)===1?near-e.x:d;e.vx=clamp(q*.9,-v*.35,v*.35);e.vz=v*s}
// how far along from a to b (0 to 1) the first hedge stands, or -1. Points no more than a field apart
function hedgeOn(ax,az,bx,bz){if(isRubber()){const a=canon(ax,az)[1]/BD,b=canon(bx,bz)[1]/BD;return Math.floor(a)===Math.floor(b)?-1:a<b?(Math.ceil(a)-a)/(b-a):(a-Math.floor(a))/(a-b)}[ax,az]=canon(ax,az);[bx,bz]=canon(bx,bz);let best=-1;const r0=rowOf(ax,az),r1=rowOf(bx,bz),c0=colOf(ax,az),c1=colOf(bx,bz);
 for(let i=Math.min(r0,r1)+1;i<=Math.max(r0,r1);i++){const p=az-rowAt(i,ax),q=bz-rowAt(i,bx),t=p/(p-q);if(rowHedge(i,ax+(bx-ax)*t)&&(best<0||t<best))best=t}
 for(let j=Math.min(c0,c1)+1;j<=Math.max(c0,c1);j++){const p=ax-colAt(j,az),q=bx-colAt(j,bz),t=p/(p-q);if(colHedge(j,az+(bz-az)*t)&&(best<0||t<best))best=t}return best}
// a place close behind the nearest hedge across the front. s=1 looks towards -z, s=-1 looks back
function behind(x,z,s){if(CT)return corner(x,z,s);if(isRubber())return inRow(x,z);const[cx,cz]=canon(x,z),i0=rowOf(cx,cz),k=(GEO.flip?-1:1)*s;let best=null,bd=170;for(let i=i0-1;i<=i0+2;i++){const h=rowAt(i,cx);if(!rowHedge(i,cx))continue;const[wx,wz]=canon(cx,h+k*9);if(hedgeOn(wx-11,wz,wx+11,wz)>=0)continue;const d=Math.abs(wz-z);if(d<bd){bd=d;best={x:wx,z:wz}}}return best}
// the numbered points for these maps are looked for among the hedges, once
function hedgeRows(){if(CT)return cityRows();if(isRubber())return rubRows();if(!isHedge()||GEO.rows)return;GEO.rows=true;const cx=1240,rows=[-330,90,520].map(z0=>[-240,0,240].map(o=>{let best=null,bs=-1;for(let dx=-95;dx<=95;dx+=10)for(const dz of[-60,0,60]){const q=behind(cx+o+dx,z0+dz,1);if(!q||forest(q.x,q.z))continue;const a={x:q.x,y:H(q.x,q.z)+2.8,z:q.z};let s=0;for(const d of[140,220,300,380,460])for(let b=-.75;b<=.76;b+=.25){const x=q.x+Math.sin(b)*d,z=q.z-Math.cos(b)*d;if(los(null,a,{x,y:H(x,z)+2.4,z},true))s+=d>250?1.4:1}s-=Math.abs(dz)*.02;if(s>bs){bs=s;best=q}}return[Math.round(best.x),Math.round(best.z)]}));
 GEO.ridges=rows;const id=GEOID;GEOID='';setGeo(id)}
let VEIL=560;const veiled=(x,z)=>!!GEO.sea&&(seaZ(x)-z)*inland()>VEIL;
function los(G,a,b,ignoreSmoke){if(G&&G.veil&&(veiled(a.x,a.z)||veiled(b.x,b.z)))return false;if(G&&G.move&&G.move.tun&&(Math.hypot(a.x-G.x,a.z-G.z)<4||Math.hypot(b.x-G.x,b.z-G.z)<4))return false;const len=Math.hypot(b.x-a.x,b.z-a.z),n=Math.max(30,Math.ceil(len/25));
 if(CT){if(a.y-H(a.x,a.z)<1||b.y-H(b.x,b.z)<1||seeCity(a.x,a.z,b.x,b.z)<1)return false}
 if(isRubber()&&(a.y-H(a.x,a.z)<1||b.y-H(b.x,b.z)<1||rubberStops(a,b)))return false;
 if(isHedge()&&len>20){let px=a.x,pz=a.z;const m=Math.ceil(len/60);for(let i=1;i<=m;i++){const x=a.x+(b.x-a.x)*i/m,z=a.z+(b.z-a.z)*i/m,t=hedgeOn(px,pz,x,z);if(t>=0){const u=(i-1+t)/m,hx=a.x+(b.x-a.x)*u,hz=a.z+(b.z-a.z)*u,y=a.y+(b.y-a.y)*u-H(hx,hz),near=Math.min(u,1-u)*len<14;if(y<(near?1.25:5.2))return false}px=x;pz=z}}
 if(GEO.wall&&wallHides(a,b))return false;
 for(let i=1;i<n;i++){const t=i/n,x=a.x+(b.x-a.x)*t,z=a.z+(b.z-a.z)*t,y=a.y+(b.y-a.y)*t,g=H(x,z);if(g>y)return false;
  if(t*len>90&&(1-t)*len>45&&y<g+9&&forest(x,z))return false}
 if(!ignoreSmoke)for(const s of G.smoke){const t=segCircle(a,b,s.x,s.z,s.r);if(t>0&&t<=1)return false}return true}
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
const bearing=(a,b)=>Math.atan2(-(b.x-a.x),-(b.z-a.z));
const range=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const elev=(a,e)=>Math.atan2(H(e.x,e.z)+(e.type==='TEAM'?.8:1.5)+(e.alt||0)-a.y,range(a,e));
const alive=G=>G.en.filter(e=>!e.dead);
// everything out there that you could lay a gun on
const foes=G=>G.en.concat(G.heli&&!G.heli.dead?G.heli:[],G.inf.filter(t=>t.found&&!t.dead));
function mark(G,e,exact,type){const old=G.marks.get(e.id);G.marks.set(e.id,{fk:!!e.fk||!!e.sea&&shoreOr(G),mk:!!e.mk,x:e.x+(exact?0:rnd(G,-70,70)),z:e.z+(exact?0:rnd(G,-70,70)),t:G.time,type:type||(old&&old.type)||null,dead:e.dead})}
// ---------- orders ----------
function bail(G){if(down(G)||(G.mob&&G.gun))return false;lose(G,'You bailed out. The crew is alive to fight another day.',true);return true}
function designate(G,e){if(G.blind>0){ev(G,'say',{t:'Gunner: I cannot see anything yet',v:1});return false}if(G.over||!e||e.dead)return false;
 if(!G.gun&&e.type==='TEAM'&&range(G,e)<=COAX&&!G.hurt.gunner){if(G.gs.e===e)return false;e.found=true;e.seen=G.time;comeUp(G);engage(G,e);ev(G,'say',{t:'Gun is out. Coax on him!',v:1});return true}
 if(!G.gun){mark(G,e,true,e.type);const w=G.plt.filter(w=>!w.dead&&w.gun).pop();if(!w){ev(G,'say',{t:'Nobody left to take him',v:1});return false}if(G.assist>0){ev(G,'say',{t:w.id+' is still busy'});return false}G.assist=14;G.call={e,t:6,w};w.fired3=G.time;ev(G,'pfire',{w,e});ev(G,'say',{t:w.id+', my gun is out — take this one!',v:1});return true}
 if(G.hurt.gunner){mark(G,e,true);ev(G,'say',{t:'Gunner is down — take the gun yourself',v:1});return false}if(G.gs.e===e||G.queue.includes(e))return false;mark(G,e,true);comeUp(G);G.nr=e.type==='T72'?'SABOT':'HEAT';if(e.type==='TEAM'){e.found=true;e.seen=G.time;if(!G.N.ifv&&range(e,G)>COAX&&G.loaded==='SABOT'&&G.rounds.HEAT>0){G.loaded='HEAT';G.load=Math.max(G.load,G.N.load*.7)}}
 engage(G,e);ev(G,'say',{t:'Gunner, '+callout(G,e)+'!',v:1});return true}
// how a commander would say it: what, where on the clock from the hull, and in what
function callout(G,e){const a=wrap(bearing(eye(G),e)-G.hdg),h=((12-Math.round(a/(Math.PI/6)))%12+12)%12||12;
 let trees=false;for(const[x,z]of[[0,0],[30,0],[-30,0],[0,30],[0,-30]])if(forest(e.x+x,e.z+z))trees=true;return tankName(G,e)+', '+h+" o'clock"+(trees?', in the trees':'')}
// nothing picked out: lay the gun where the commander is looking and let the gunner search
function look(G,yaw,pitch){if(G.over||!G.gun)return false;cancel(G);comeUp(G);G.ovr={yaw,pitch,t:4};ev(G,'say',{t:'Gunner, look there!',v:1});return true}
function comeUp(G){if(!G.move&&G.mob&&G.hWant<1){G.hWant=1;ev(G,'say',{t:'Driver, up'})}}
// gunner's seat: one press creeps up, fires and backs down
function fireAuto(G){if(fire(G))return true;if(!G.move&&G.mob&&G.gun&&G.load<=0&&G.h<1.95){G.hWant=2;G.wantFire=3;ev(G,'say',{t:'Driver, up!'})}return false}
const need=(G,e)=>G.N.track[Math.hypot(e.vx,e.vz)>.5?1:0];
function engage(G,e){G.gs={e,phase:'slew',t:0,blind:0};G.lase=null;G.track=0;G.cleared=false}
function cancel(G){G.gs={e:null,phase:'idle',t:0,blind:0};G.queue=[];G.cleared=false;G.lase=null;G.track=0}
function nextTarget(G){const e=G.queue.shift();G.gs={e:null,phase:'idle',t:0,blind:0};G.cleared=false;G.lase=null;if(e){if(e.dead)return nextTarget(G);engage(G,e);ev(G,'say',{t:'Gunner, next target',v:1})}}
function order(G){if(G.over||!G.gs.e||G.cleared)return false;G.cleared=true;ev(G,'say',{t:'FIRE!',v:1});return true}
function setHeight(G,h){if(G.aboard)return;if(G.over||G.move||!G.mob)return;G.hWant=clamp(h,0,2);G.popping=0}
const BOUNDS={x0:-900,x1:3000,get z0(){return Math.min(-1000,POS[0]-800)},z1:2300};
const aloft=e=>!!e.sea&&!!e.sea.air&&e.sea.alt>6,fighting=e=>!e.dead&&!e.fk&&!aloft(e);
const lead=G=>Math.max(...G.en.filter(e=>fighting(e)&&!e.col&&!(e.fl&&!e.fl.done)).map(e=>e.z),-9999);
// short of dead: an immobile vehicle still shoots; one that has lost its gun or sights pulls out and counts as beaten
function disable(G,e,kind){if(e.sea&&!e.sea.swim&&!e.sea.air&&!e.dead){kill(G,e,false);return true}if(e.trk)kind='m';if(e.dead)return false;
 if(kind==='m'){if(e.mk)return false;e.mk=true;e.jink=0;e.vx=e.vz=0}
 else{if(e.fk)return false;e.fk=true;G.dead++;each(G,()=>{for(const m of G.missiles)if(m.e===e)m.done=true;if(G.gs.e===e)nextTarget(G)})}
 mark(G,e,true,e.type);return true}
// covered route: of a few dog-legs, take the one the enemy can see least of
// ---------- open water ----------
// Shells break the ice. Whatever stands there may go through, and nobody crosses the hole for the rest of the battle
const onIce=(x,z)=>!!GEO.ice&&H(x,z)<GEO.ice;
function openIce(G,x,z,r){if(!onIce(x,z)||(G.water||(G.water=[])).length>=14)return 0;G.water.push({x,z,r,t:G.time});ev(G,'ice',{x,z,r});let k=0;const out=o=>{const d=Math.hypot(o.x-x,o.z-z)||1;if(d<r+6){o.x=x+(o.x-x)/d*(r+7);o.z=z+(o.z-z)/d*(r+7)}};
 for(const e of G.en){if(e.dead||Math.hypot(e.x-x,e.z-z)>r)continue;if(e.type==='T72'&&G.R()<.55){kill(G,e,false);e.sunk=true;k++}else{out(e);if(G.R()<.4)disable(G,e,'m')}}
 for(const w of G.plt){if(w.dead||Math.hypot(w.x-x,w.z-z)>r)continue;if(G.R()<(G.level<2?.25:.45)){w.dead=true;w.up=false;ev(G,'say',{t:w.id+' has gone through the ice. The crew are getting out',v:1})}else out(w)}
 if(G.cars)for(const c of G.cars)if(!c.dead)out(c);each(G,()=>{if(Math.hypot(G.x-x,G.z-z)<r){out(G);if(G.mob&&G.R()<(G.level<2?.2:.4))mkill(G);else ev(G,'say',{t:'Driver: the ice is opening! Hold on, I have us off it',v:1})}});
 return k}
// nobody drives into it by accident
function shore(G,o){for(const h of G.water){const dx=o.x-h.x,dz=o.z-h.z,d=Math.hypot(dx,dz)||1;if(d<h.r+3){o.x=h.x+dx/d*(h.r+3);o.z=h.z+dz/d*(h.r+3)}}}
// is the straight way from a point clear of open water? A hole you are already beside does not count
const wet=(G,x,z,ux,uz,l)=>{for(const h of G.water){const dx=h.x-x,dz=h.z-z,d=Math.hypot(dx,dz),R=h.r+7;if(d<R){if(dx*ux+dz*uz>0)return true;continue}const t=dx*ux+dz*uz;if(t<0||t>l+R)continue;const q=Math.min(t,l);if(Math.hypot(dx-ux*q,dz-uz*q)<R)return true}return false};
// the direction to steer in instead: the smallest turn that finds firm ice, and once a driver has picked a side he keeps to it
function skirt(G,o,dx,dz){if(!G.water||!G.water.length)return[dx,dz];const l=Math.hypot(dx,dz);if(l<.01)return[dx,dz];const a=Math.atan2(dx,dz),look=l>20?Math.min(l,140):140;for(const q of[0,.25,.5,.8,1.1,1.45,1.8,2.2])for(const s of(o.sk||1)>0?[1,-1]:[-1,1]){const b=a+q*s;if(!wet(G,o.x,o.z,Math.sin(b),Math.cos(b),look*(q>1.4?.5:1))){if(q)o.sk=s;return[Math.sin(b)*l,Math.cos(b)*l]}}return[dx,dz]}
// the same for a whole journey: walk it in short steps and remember the corners
function round(G,a,b){for(let i=0;i<3;i++)for(const h of G.water){const d=Math.hypot(b.x-h.x,b.z-h.z);if(d<h.r+9){const k=(h.r+10)/(d||1);b={x:h.x+(b.x-h.x)*k||h.x+h.r+10,z:h.z+(b.z-h.z)*k}}}
 const o={x:a.x,z:a.z},pts=[{x:a.x,z:a.z}];for(let i=0;i<300;i++){const dx=b.x-o.x,dz=b.z-o.z,l=Math.hypot(dx,dz);if(l<14)break;const[u,v]=skirt(G,o,dx,dz),k=14/l;o.x+=u*k;o.z+=v*k;if(i%3===2)pts.push({x:o.x,z:o.z})}pts.push(b);return pts}
// their guns know this river. While you are out on the ice they keep opening it in front of you
function iceFire(G,dt){if(!GEO.ice||!G.atk||G.counter||G.L.range||!onIce(G.x,G.z))return;if(G.iceT==null){G.iceT=rnd(G,16,24);G.iceN=[0,3,5][G.level]}G.iceT-=dt;if(G.iceQ){G.iceQ.t-=dt;if(G.iceQ.t<=0){const q=G.iceQ;G.iceQ=null;for(let i=0;i<5;i++)ev(G,'boom',{x:q.x+rnd(G,-34,34),z:q.z+rnd(G,-34,34),s:1.5});openIce(G,q.x,q.z,q.r)}return}
 if(G.iceT>0||G.iceN<=0)return;G.iceT=rnd(G,34,55);G.iceN--;for(let i=0;i<30;i++){const x=G.x+rnd(G,-260,260),z=G.z-rnd(G,130,520);if(!onIce(x,z)||(G.water||[]).some(h=>Math.hypot(h.x-x,h.z-z)<h.r+50))continue;G.iceQ={x,z,r:rnd(G,44,60),t:6};radio(G,'their guns are on the ice, '+side(G,{x,z})+'. Do not drive over there!');break}}
function route(G,x,z){if(G.water&&G.water.length){const l=Math.hypot(x-G.x,z-G.z)||1;if(wet(G,G.x,G.z,(x-G.x)/l,(z-G.z)/l,l))return round(G,{x:G.x,z:G.z},{x,z})}if(CT)return cityPath(G,{x,z});if(isRubber())return rubPath(G,{x,z});const a={x:G.x,z:G.z},b={x,z},len=Math.hypot(x-a.x,z-a.z)||1,nx=-(z-a.z)/len,nz=(x-a.x)/len,look=alive(G).sort((p,q)=>q.z-p.z).slice(0,5);let best=[a,b],bs=1e9;
 if(len<150)return best;
 for(const o of[0,-.2,.2,-.4,.4]){const m={x:clamp((a.x+x)/2+nx*o*len,BOUNDS.x0,BOUNDS.x1),z:clamp((a.z+z)/2+nz*o*len,BOUNDS.z0,BOUNDS.z1)},pts=[a,m,b];let seen=0;
  for(let i=1;i<10;i++){const p=along(pts,i/10),q={x:p.x,y:H(p.x,p.z)+2.4,z:p.z};for(const e of look)if(los(G,topOf(e),q,true))seen++}
  const sc=seen+Math.abs(o)*4;if(sc<bs){bs=sc;best=pts}}return best}
function pathLen(p){let s=0;for(let i=1;i<p.length;i++)s+=Math.hypot(p[i].x-p[i-1].x,p[i].z-p[i-1].z);return s}
function along(p,k){let d=pathLen(p)*clamp(k,0,1);for(let i=1;i<p.length;i++){const a=p[i-1],b=p[i],l=Math.hypot(b.x-a.x,b.z-a.z);if(d<=l||i===p.length-1){const t=l?Math.min(1,d/l):1;return{x:a.x+(b.x-a.x)*t,z:a.z+(b.z-a.z)*t,dx:(b.x-a.x)/(l||1),dz:(b.z-a.z)/(l||1)}}d-=l}}
// within a tank's length or two of where the commander points: a dug pit, a corner, a bank, or the place where the ground hides the hull and not the gun
function coverAt(G,x,z){x=clamp(x,BOUNDS.x0,BOUNDS.x1);z=clamp(z,BOUNDS.z0,BOUNDS.z1);if(CT){const q=freeNear(x,z);return{x:q.x,z:q.z,k:tuckIn(q.x,q.z,1)?'CORNER':'STREET'}}
 const own=G.atk&&!G.counter?[]:nests(),n=own.concat(G.fw||[]).concat(FPX.flatMap((r,b)=>r.map(u=>({x:u,z:zAt(b,u)})))).map(q=>({x:q.x,z:q.z,d:Math.hypot(q.x-x,q.z-z)})).filter(q=>q.d<48).sort((a,b)=>a.d-b.d)[0];if(n)return{x:n.x,z:n.z,k:own.some(q=>Math.hypot(q.x-n.x,q.z-n.z)<40)?'PIT':'FIRING POINT'};
 if(isRubber()){const q=inRow(x,z);return q?{x:q.x,z:q.z,k:'ROW'}:{x,z,k:'OPEN'}}if(isHedge()||G.N.hedge){const q=behind(x,z,1);if(q&&Math.hypot(q.x-x,q.z-z)<60)return{x:q.x,z:q.z,k:'BANK'}}
 if(GEO.wall&&Math.abs(z-wallZ(x)-24)<45)return{x,z:wallZ(x)+24,k:'WALL'};
 let best={x,z,k:'OPEN'},bs=.9;for(let i=-3;i<4;i++)for(let j=-3;j<4;j++){const u=x+i*14,v=z+j*14,d=Math.hypot(u-x,v-z);if(d>46||forest(u,v)||atSea(u,v)||tooSteep(u,v))continue;const y=H(u,v);let n=0,h=0;for(const a of[-.6,-.3,0,.3,.6])for(const r of[450,800,1200]){const p={x:u-Math.sin(a)*r,z:v-Math.cos(a)*r};p.y=H(p.x,p.z)+2;let top=true,low=true;for(let q=20;q<r*.96;q+=q<120?14:45){const g=H(u-Math.sin(a)*q,v-Math.cos(a)*q),t=q/r;if(g>y+2.4+(p.y-y-2.4)*t){top=false;break}if(g>y+1.1+(p.y-y-1.1)*t)low=false}if(top){n++;if(!low)h++}}const s=(h*1.5+n*.25)/9-d/110;if(n>3&&h>3&&s>bs-.9+.35){bs=s+.55;best={x:u,z:v,k:'HULL DOWN'}}}return best}
// go there. The only thing he will not do is park on top of them
function driveTo(G,x,z){if(G.over||!G.mob||G.aboard||G.swim||G.hold&&false)return null;let q=coverAt(G,x,z);if(Math.hypot(q.x-G.x,q.z-G.z)<14&&!CT)q={x:clamp(x,BOUNDS.x0,BOUNDS.x1),z:clamp(z,BOUNDS.z0,BOUNDS.z1),k:'OPEN'};if(Math.hypot(q.x-G.x,q.z-G.z)<9)return null;const near=CT||isRubber()?22:70;if(G.en.some(e=>fighting(e)&&!e.sea&&Math.hypot(e.x-q.x,e.z-q.z)<near))return null;
 const solo=!G.atk&&q.z<POS[Math.min(G.bp,2)]-140,was=G.solo;part(G,q);G.solo=solo?{x:q.x,z:q.z}:null;G.free=true;const ok=moveTo(G,q.x,q.z,false);if(ok&&G.move){const m=G.move,d=Math.hypot(m.x-q.x,m.z-q.z);if(d>45){q={x:m.x,z:m.z,k:'SLOPE'};ev(G,'say',{t:'Driver: it is too steep past here. I will get you as close as I can.'})}else if(Math.hypot(x-clamp(x,BOUNDS.x0,BOUNDS.x1),z-clamp(z,BOUNDS.z0,BOUNDS.z1))>60)ev(G,'say',{t:'Driver: past here is another battalion\'s ground. I will stop at the edge.'})}G.free=false;if(ok&&G.les)G.les.held=true;if(!ok){G.solo=was;return null}if(solo&&!G.soloS){G.soloS=1;radio(G,'you are on your own out there. We stay on the ridge.')}return q}
function part(G,q){if(!first(G)||!G.atk||G.counter||G.clear||CT||isRubber()||G.split||G.N.gaps||!G.pltAt||G.time<5||G.landed===false)return;const c=CX[G.bp]==null?G.pltAt.x:CX[Math.min(2,G.bp)];if(Math.abs(q.x-c)<(G.N.hedge?170:330)&&Math.abs(q.x-G.pltAt.x)<(G.N.hedge?170:330))return;const L=up(G).filter(w=>w.mob&&!w.aboard&&!w.relief);if(L.length<2)return;L.sort((a,b)=>Math.hypot(a.x-q.x,a.z-q.z)-Math.hypot(b.x-q.x,b.z-q.z));const go=L.slice(0,Math.max(1,Math.floor(L.length/2))),stay=L.slice(go.length);G.split=stay;const N=l=>l.length>2?l[0].id+' and '+['','','','two','three','four','five'][l.length]+' others':l.map(w=>w.id).join(' and ');radio(G,'then we do it from two sides. '+N(stay)+' will stay and keep their heads down. '+N(go)+(go.length>1?' are':' is')+' coming with you.')}
const CLIMB=.5,tooSteep=(x,z)=>steepAt(x,z)>CLIMB;
function cliffs(p){let w=0;for(let i=1;i<p.length;i++){const a=p[i-1],b=p[i],l=Math.hypot(b.x-a.x,b.z-a.z);for(let d=24;d<=l;d+=12)w=Math.max(w,steepAt(a.x+(b.x-a.x)*d/l,a.z+(b.z-a.z)*d/l))}return w}
// the easiest way on a coarse net, the way a driver reads a hillside. If there is none it ends as near as he can get
function easyWay(a,b){const D=32,nx=Math.floor((BOUNDS.x1-BOUNDS.x0)/D)+1,z0=Math.min(BOUNDS.z0,a.z,b.z),nz=Math.floor((BOUNDS.z1-z0)/D)+1,X=i=>BOUNDS.x0+i*D,Z=j=>z0+j*D,id=(x,z)=>clamp(Math.round((z-z0)/D),0,nz-1)*nx+clamp(Math.round((x-BOUNDS.x0)/D),0,nx-1),s=id(a.x,a.z),e=id(b.x,b.z),cost=new Float32Array(nx*nz).fill(1e9),from=new Int32Array(nx*nz).fill(-1),sl=new Float32Array(nx*nz).fill(-1),done=new Uint8Array(nx*nz),H9=[],push=(k,f)=>{let i=H9.length;H9.push([f,k]);while(i){const p=i-1>>1;if(H9[p][0]<=H9[i][0])break;[H9[p],H9[i]]=[H9[i],H9[p]];i=p}},pop=()=>{const t=H9[0],l=H9.pop();if(H9.length){H9[0]=l;let i=0;for(;;){let c=2*i+1;if(c>=H9.length)break;if(c+1<H9.length&&H9[c+1][0]<H9[c][0])c++;if(H9[c][0]>=H9[i][0])break;[H9[c],H9[i]]=[H9[i],H9[c]];i=c}}return t[1]},far=k=>Math.hypot(k%nx-e%nx,(k/nx|0)-(e/nx|0));
 cost[s]=0;push(s,far(s));let near=s,nd=far(s);while(H9.length){const k=pop();if(done[k])continue;done[k]=1;const d0=far(k);if(d0<nd){nd=d0;near=k}if(k===e)break;const i=k%nx,j=k/nx|0;for(let u=-1;u<2;u++)for(let v=-1;v<2;v++){if(!u&&!v||i+u<0||j+v<0||i+u>=nx||j+v>=nz)continue;const q=(j+v)*nx+i+u;if(done[q])continue;if(sl[q]<0)sl[q]=Math.max(steepAt(X(i+u),Z(j+v)),steepAt(X(i)+u*D/2,Z(j)+v*D/2)*.98);if(sl[q]>CLIMB*.94||atSea(X(i+u),Z(j+v)))continue;const c=cost[k]+Math.hypot(u,v)*(1+sl[q]*sl[q]*9);if(c<cost[q]){cost[q]=c;from[q]=k;push(q,c+far(q))}}}
 const end=done[e]?e:near,L=[];for(let k=end;k>=0;k=from[k])L.unshift({x:X(k%nx),z:Z(k/nx|0)});L[0]={x:a.x,z:a.z};if(done[e]&&!tooSteep(b.x,b.z)&&cliffs([L[L.length-1],b])<=CLIMB)L.push({x:b.x,z:b.z});
 const P=[L[0]];for(let i=0;i<L.length-1;){let j=L.length-1;while(j>i+1&&cliffs([L[i],L[j]])>CLIMB*.94)j--;P.push(L[j]);i=j}return P}
function plan(G,x,z,dash){x=clamp(x,BOUNDS.x0,BOUNDS.x1);z=clamp(z,BOUNDS.z0,BOUNDS.z1);if(CT){const q=freeNear(x,z);x=q.x;z=q.z}let path=dash&&!CT&&!(G.water&&G.water.length)?[{x:G.x,z:G.z},{x,z}]:route(G,x,z);if(!CT&&!isRubber()&&!(G.water&&G.water.length)&&cliffs(path)>CLIMB+.02){const w=easyWay({x:G.x,z:G.z},{x,z});if(w.length>1)path=w}{const q=path[path.length-1];x=q.x;z=q.z}const len=pathLen(path);
 return{x,z,path,len,dash:!!dash,dur:Math.max(3,len/(z>G.z+5&&len<=(CT?70:400)?(dash?G.N.revDash:G.N.rev):(dash?G.N.dash:G.N.fwd)))*(G.hurt.driver?1.7:1)}}
function moveTo(G,x,z,dash,quiet){if(G.over||!G.mob||G.aboard||G.swim)return false;if(pals(G).length)x=beside(G,x,z);if(GEO.sea&&atSea(x,z))z=seaZ(x)+inland()*14;if(GEO.wall&&z<wallZ(x)+30)z=wallZ(x)+24;let m=plan(G,x,z,dash);{const a=G.N.tunnel&&!G.L.range&&mouthAt(G.x,G.z),b=a&&mouthAt(x,z);if(b&&b.g===a.g&&b.k!==a.k){const l=Math.hypot(b.x-G.x,b.z-G.z);m={x:b.x,z:b.z,path:[{x:G.x,z:G.z},{x:b.x,z:b.z}],len:l,dur:clamp(l/12,8,20)*(G.hurt.driver?1.5:1),tun:true};m.t=0;m.v=1;G.move=m;G.popping=0;G.h=G.hWant=0;cancel(G);for(const e of G.en)if(onMe(G,e)){e.fix=null;e.lay=0;e.acq*=.2}ev(G,'say',{t:'Driver, back into the hill. Take us through to the other door!',v:1});return true}}if(m.len<8||!G.free&&m.z<lead(G)+(G.N.hedge?40:220)&&!isFwd(G)||m.len>2600)return false;if(!G.free)G.solo=null;
 m.t=0;if(G.N.stall&&m.len>300&&!G.L.range&&G.R()<G.N.stall){m.dur+=9;ev(G,'say',{t:'Driver: engine\'s dropped to limp. Nursing it!',v:1})}m.back=m.z>G.z+5;m.short=m.len<150;G.move=m;G.popping=0;if(m.len>170&&!G.L.range&&!isFwd(G)&&!G.solo&&!(G.fw&&Math.hypot(m.x-G.fw.x,m.z-G.fw.z)<60)&&G.plt.length&&first(G))together(G,m);G.h=G.hWant=m.short?0:2;if(m.short)cancel(G);
 if(!quiet)ev(G,'say',{t:m.short?(m.back?'Driver, back up!':'Driver, move!'):dash?'Driver, move out, fast!':'Driver, move, stay low',v:1});
 if(G.L.hunt&&dash&&m.len>400)callArty(G,m.x,m.z,m.dur+6);else if(G.L.hunt&&G.atk&&m.len>400&&G.R()<.6)callArty(G,m.x,m.z,m.dur+rnd(G,12,24));return true}
function halt(G){if(!G.move||G.move.tun)return;G.move=null;G.hWant=G.h=1;ev(G,'say',{t:'Driver, halt',v:1})}
// short orders, relative to where the tank faces the enemy
function jockey(G,side,back){if(G.N.tunnel&&!back&&!G.L.range){const a=mouthAt(G.x,G.z);if(a)return moveTo(G,a.o[0],a.o[1],false)}if(G.N.hedge&&!G.L.range&&!back){for(const a of isRubber()?[28,42,56,21]:CT?[62,95,130,170,40]:[62,80,98,46]){const q=behind(G.x+side*a,G.z,1);if(q&&Math.abs(q.z-G.z)<(CT?95:60)&&!forest(q.x,q.z)&&(!CT||Math.hypot(q.x-G.x,q.z-G.z)>28))return moveTo(G,q.x,q.z,false)}}if(atWall(G.x,G.z)&&!back&&!G.L.range)return moveTo(G,G.x+side*80,wallZ(G.x+side*80)+24,false);if(!back&&side&&dug(G)&&inNest(G.x,G.z,40))for(const s of[side,-side]){const n=nests().filter(n=>(n.x-G.x)*s>40&&(n.x-G.x)*s<230&&Math.abs(n.z-G.z)<110&&!others(G).some(w=>!w.dead&&taken(w,n.x,n.z,40))).sort((a,b)=>Math.abs(a.x-G.x)-Math.abs(b.x-G.x))[0];if(n&&moveTo(G,n.x,n.z,false))return true}return moveTo(G,G.x+side*80,G.z+(back?70:side?(G.N.rev<5?4:12):0),false)}
// "fall back": the driver picks the least used firing point on the next ridge
function fallBack(G,dash){if(G.atk?!G.clear:G.bp>=2)return false;const b=G.atk?G.obj:isFwd(G)?0:G.bp+1;const used=f=>G.spots.filter(q=>Math.hypot(q.x-FPX[b][f],q.z-zAt(b,FPX[b][f]))<60).length;
 const f=[0,1,2].sort((p,q)=>busy(G,FPX[b][p],zAt(b,FPX[b][p]),30)-busy(G,FPX[b][q],zAt(b,FPX[b][q]),30)||foul(G,FPX[b][p],zAt(b,FPX[b][p]))-foul(G,FPX[b][q],zAt(b,FPX[b][q]))||used(p)-used(q)||Math.abs(FPX[b][p]-G.x)-Math.abs(FPX[b][q]-G.x))[0];return moveTo(G,FPX[b][f],zAt(b,FPX[b][f]),dash)}
function askBack(G){if(G.atk||G.L.range||G.bp>=2||G.move)return fallBack(G,false);
 const go=t=>{const ok=fallBack(G,false);if(ok&&t&&up(G).length)radio(G,t);return ok};if(!up(G).length||G.N.lead||G.warned>G.bp||isFwd(G))return go(G.warned>G.bp?'go. We will cover you.':'');
 const p=eye(G);let near=1e9;for(const m of G.marks.values())if(!m.dead&&!m.fk&&G.time-m.t<12)near=Math.min(near,range(p,m));const lim=brk(G)[G.bp]*(brk(G)===BREAK?1.18:1.35);
 if(!G.gun||G.hurt.gunner||G.ready===0||G.laid&&G.time-G.laid.t<9||G.arty.some(a=>Math.hypot(a.x-G.x,a.z-G.z)<120)||near<lim)return go('go. We will cover you.');
 if(G.asked&&G.time-G.asked<30){G.asked=null;G.stayT=G.time+50;return go('then go. We are staying until they are closer.')}
 G.asked=G.time;radio(G,'not yet. They are too far out to give up this ridge. Shift along it if somebody has found you.');return true}
// the commander's override handle: the turret follows where he points it, the gunner waits
function override(G,yaw,pitch){if(G.over||!G.gun)return;if(!G.ovr){cancel(G);comeUp(G);ev(G,'say',{t:G.N.fixed?'Override! I have the gun':'Override! I have the turret',v:1})}G.ovr={yaw,pitch}}
function release(G){if(!G.ovr)return;G.ovr=null;const p=eye(G);let best=null,bd=.07;
 for(const e of G.en){if(e.dead||!gunCanSee(G,e))continue;const d=Math.hypot(wrap(bearing(p,e)-G.yaw),(elev(p,e)-G.pitch)*.4);if(d<bd){bd=d;best=e}}
 if(!best&&!G.hurt.gunner){const n=third(G).find(n=>{const t=wingTop(n);return Math.abs(wrap(bearing(p,n)-G.yaw))<.05&&los(G,p,t)});if(n){ev(G,'say',{t:'Gunner: Chieftain. That is an Iranian, boss, not one of theirs',v:1});return true}}
 if(!best&&!G.hurt.gunner&&!G.hold&&!G.L.range){const q=gunPoint(G);let t=null,td=140;for(const e of G.inf){const d=Math.hypot(e.x-q.x,e.z-q.z);if(!e.dead&&d<td&&gunCanSee(G,e)){td=d;t=e}}
  if(t&&(t.found||G.R()<.55)){best=t;t.found=true;t.seen=G.time}else if(q.d<=COAX&&(q.wood||t)){G.lase=null;ev(G,'coax',{x:q.x,z:q.z,dur:2.6});ev(G,'say',{t:'Gunner: raking it with the coax',v:1});for(const e of G.inf)if(!e.dead&&Math.hypot(e.x-q.x,e.z-q.z)<110)e.supp=Math.max(e.supp,15);return true}}
 if(!best||G.hurt.gunner){ev(G,'say',{t:G.hurt.gunner?'No gunner — take the seat':'Gunner: nothing in my sight',v:1});return false}
 mark(G,best,true,best.type);engage(G,best);G.gs.phase='id';G.gs.t=.5;ev(G,'say',{t:'Gunner: I see him',v:1});return true}
// ---------- gunnery ----------
const COAX=1000; // metres: beyond this the machine gun beside the main gun is only noise
// where the gun is pointing: the first ground or treetops along that line
function gunPoint(G){const p=eye(G);for(let d=80;d<2600;d+=15){const x=p.x-Math.sin(G.yaw)*d,z=p.z-Math.cos(G.yaw)*d,y=p.y+Math.tan(G.pitch)*d,g=H(x,z),w=forest(x,z);if(CT&&wallsAt(x,z))return{x:x+Math.sin(G.yaw)*8,z:z+Math.cos(G.yaw)*8,d,wood:false};if(y<g-.4||w&&y<g+10&&d>90){for(const f of[0,30,60,90,120]){const u=x-Math.sin(G.yaw)*f,v=z-Math.cos(G.yaw)*f;if(nearWood(u,v))return{x:u,z:v,d:d+f,wood:true}}return{x,z,d,wood:false}}}return{x:p.x,z:p.z-3000,d:3000,wood:false}}
// men on foot: the gunner does not wait for an order, he puts the machine gun on them until they stop
function coax(G,e,dt){const q=G.gs;if(q.phase!=='coax'){q.phase='coax';q.b=.2;q.n=0}q.b-=dt;if(q.b>0)return;q.b=2.3;
 if(++q.n>5){ev(G,'say',{t:'Gunner: their heads are down, I have lost them'});e.found=false;return nextTarget(G)}
 const d=range(G,e);if(q.n===1)ev(G,'say',{t:'Gunner: coax, on them!',v:1});ev(G,'coax',{x:e.x,z:e.z,dur:1.7});e.supp=Math.max(e.supp,14);e.seen=G.time;
 if(G.R()<clamp(.6*(1.3-d/1150),.12,.6)*(q.n>1?1:.6)){teamDown(G,e,'Gunner: launcher is down');G.teams=(G.teams||0)+1}}
function teamDown(G,e,t){e.dead=true;each(G,()=>{for(const m of G.missiles)if(m.e===e)m.done=m.wild=true});const m=G.marks.get(e.id);if(m)m.dead=true;ev(G,'say',{t,v:1});each(G,()=>{if(G.gs.e===e)nextTarget(G)})}
function gunCanSee(G,e){return G.h>=.95&&known(G,e)&&los(G,eyeAt(G,G.x,G.z,Math.max(1,Math.floor(G.h+.05))),topOf(e))}
function onTarget(G,e){const p=eye(G),r=range(p,e);return Math.abs(wrap(bearing(p,e)-G.yaw))*r<4&&Math.abs(elev(p,e)-G.pitch)*r<4}
function lase(G){if(G.over||G.h<.95||!G.gun)return null;let best=null,bd=1e9;for(const e of G.en){const p=eye(G),r=range(p,e),d=Math.hypot(wrap(bearing(p,e)-G.yaw)*r,(elev(p,e)-G.pitch)*r);if(d<6&&r<bd&&gunCanSee(G,e)){best=e;bd=r}}
 G.lase={e:best,r:best?bd:0,t:G.time};G.track=0;if(!best){const p=eye(G);for(let d=50;d<4000;d+=20){const x=p.x-Math.sin(G.yaw)*d,z=p.z-Math.cos(G.yaw)*d;if(H(x,z)>p.y+Math.tan(G.pitch)*d){G.lase.r=d;break}}}
 return G.lase}
// the BMP has two weapons at once. The missile is for tanks: it flies slowly, the gunner steers it the whole way, and a new one goes on the rail by hand with the turret down out of sight. Everything else, and every wait, is the cannon's
const rail=G=>G.rounds.HEAT>0&&!(G.mload>0)&&!G.move&&!G.msOut,isTank=G=>{const e=G.gs.e||G.lase&&G.lase.e;return!e||e.type==='T72'};
const flying=G=>G.shells.some(s=>s.wire&&!s.cut);
// the Sheridan's loader has one breech. Beyond about 850 m he puts a missile in it, closer than that a shell, because the missile needs distance before the sight can catch it. Changing his mind takes time
const NEAR=850;
function oneTube(G){const e=G.gs.e||G.lase&&G.lase.e,has=G.rounds.HEAT>0&&!G.msOut;let w=!has?'SABOT':G.rounds.SABOT<=0?'HEAT':!e||e.dead?(G.time<1?'HEAT':G.loaded):e.type==='T72'&&range(G,e)>(G.loaded==='HEAT'?NEAR-60:NEAR+60)?'HEAT':'SABOT';
 if(w===G.loaded||flying(G))return;G.loaded=w;if(G.time<1)return;G.load=Math.max(G.load,4.5*(G.hurt.loader?1.8:1));if(!(G.swT>G.time)){G.swT=G.time+6;ev(G,'say',{t:w==='HEAT'?'Loader: missile going in':'Loader: too close for a missile, shell going in',v:1})}}
function twoGuns(G,dt){if(G.N.gl)return oneTube(G);if(G.mload==null)G.mload=0;if(G.mload>0&&G.rounds.HEAT>0){if(G.h<1.3&&!G.move){G.mload-=dt*(G.hurt.gunner?.5:1);G.mup=0;if(G.mload<=0)ev(G,'say',{t:'Gunner: missile is on the rail',v:1})}else if((G.mup=(G.mup||0)+dt)>7){G.mup=-14;ev(G,'say',{t:'Gunner: get us down, I have to put the next missile on',v:1})}}
 if(G.N.b1){const e=G.gs.e||G.lase&&G.lase.e;G.loaded=G.rounds.SABOT<=0||rail(G)&&e&&!e.dead&&e.type==='T72'&&range(G,e)>(G.loaded==='HEAT'?820:900)?'HEAT':'SABOT';return}
 G.loaded=isTank(G)&&rail(G)||G.rounds.SABOT<=0?'HEAT':'SABOT'}
// thirty millimetre against a tank: nothing goes through the front, but it strips sights and tracks and nobody inside can see or think. Into the flank it can do more
function burst(G,e,side){const q=G.R(),K=side?.14:0,M=K+(side?.2:.07),F=M+(side?.2:.09);if(q<K){kill(G,e,true);ev(G,'say',{t:'Gunner: into his side. He is burning!',v:1});return}
 if(q<M&&disable(G,e,'m')){ev(G,'say',{t:'Gunner: that took his track off',v:1});return}if(q>=M&&q<F&&disable(G,e,'f')){ev(G,'say',{t:'Gunner: his sights are gone, he is pulling back',v:1});return}
 e.supp=Math.max(e.supp||0,side?5:3.5);e.lay=0;e.acq*=.55;if(!(G.brs>G.time)){G.brs=G.time+9;ev(G,'say',{t:'Gunner: it bounces, but he is blind for now',v:1})}}
// ten rounds of thirty millimetre arriving together. Where the plate is thin they go in, and after a burst or two something burns. Where it is thick they strip the outside and nobody inside can aim
function cannon(G,e,side,in_,arm){const q=G.R(),K=in_?(side?.42:.36):0,d=range(G,e),near=d<500?3.5:d<800?1.6:1,M=K+(in_?.1:.008*near),F=M+(in_?.12:.014*near);if(q<K){kill(G,e,true);ev(G,'say',{t:side?'Into his side. Target destroyed!':'Target destroyed!',v:1});return}
 if(q<M&&disable(G,e,'m')){ev(G,'say',{t:'Gunner: that took his track off',v:1});return}if(q>=M&&q<F&&disable(G,e,'f')){ev(G,'say',{t:'Gunner: his sights are gone, he is pulling back',v:1});return}
 // the first bursts frighten him. After that he knows that they do not come through, and he shoots back between them
 if(G.time-(e.bzT||-99)>25)e.bz=0;e.bzT=G.time;e.bz=(e.bz||0)+1;if(G.R()<(in_?.8:Math.max(.25,1.05-.13*e.bz))){e.supp=Math.max(e.supp||0,3);e.lay=0;e.acq*=.55}if(!(G.brs>G.time)){G.brs=G.time+9;ev(G,'say',{t:in_?'Gunner: hits, he is still moving':arm>100?'Gunner: it bounces, but he is blind for now':'Gunner: hits, no kill',v:1})}}
// can this gun do anything to that one from here?
const useful=(G,e)=>e.type!=='T72'||(ARM[AS[G.nat]||FOE[G.nat]]||ARM.hu)[0]<100||Math.abs(wrap(Math.atan2(G.x-e.x,G.z-e.z)-(e.def&&!e.vx?0:Math.atan2(e.vx,e.vz||1))))>.6;
const awake=(e,p)=>{const o=Math.abs(wrap(Math.atan2(p.x-e.x,p.z-e.z)-(e.tyaw||0)));return o<1?1:o<1.9?.6:.35};
// Men stand a great deal from the front. What they do not stand is their neighbour burning when there was nothing in front of him. For some seconds nobody aims at anything, and if it goes on they leave
function nerve(G,e,from){if(!from||G.L.range||e.relic||e.col||e.sea||e.trk||e.type==='TEAM'||e.type==='HELO'||G.rout)return;const a=Math.abs(wrap(Math.atan2(from.x-e.x,from.z-e.z)-(e.def&&!e.vx?0:Math.atan2(e.vx,e.vz||1)))),side=a>.8;let n=0;
 for(const o of alive(G)){if(o===e||o.fk||o.relic||o.gal||o.sea||Math.hypot(o.x-e.x,o.z-e.z)>330)continue;o.nv=(o.nv||0)+(side?1:.2);if(!side)continue;o.shock=Math.max(o.shock||0,rnd(G,4,8));o.lay=0;o.acq*=.5;o.tw=null;if(o.nv>=(o.ln?3:2)&&G.R()<.3){if(disable(G,o,'f'))n++}}
 if(n&&!(G.nvS>G.time)){G.nvS=G.time+20;radio(G,n>1?'they are backing out, '+n+' of them! They cannot take it from the side.':'one of them is backing out and there is not a mark on him. They cannot take it from the side.')}else if(side&&!G.nvF){G.nvF=1;ev(G,'say',{t:'Gunner: the ones beside him have no idea where that came from',v:1})}}
function fire(G){if(G.aboard)return false;if(G.N.fixed&&G.move)return false;if(G.over||G.h<1.95||G.load>0||!G.gun)return false;if(G.N.ifv&&(G.loaded==='HEAT'&&!rail(G)||flying(G)))return false;const a=G.loaded;if(G.rounds[a]<=0)return false;
 if(G.hold){if(G.N.lead)openFire(G,G.time-G.hold.t>8);else{moment(G,'early');openFire(G,false)}}
 const p=eye(G),l=G.lase&&G.time-G.lase.t<20?G.lase:null;let yaw=G.yaw,R=l&&l.r?l.r:1200;
 if(l&&l.e&&!l.e.dead&&G.track>=need(G,l.e)){const e=l.e,tof=R/G.N.V[a],f={x:e.x+e.vx*tof,z:e.z+e.vz*tof};yaw=bearing(p,f);R=range(p,f)}
 // the round goes where this tank, this gunner and this ground send it. A miss he can see is corrected
 const T=l&&l.e||null,seen2=T&&G.adj&&G.adj.e===T&&!G.move?G.adj.n:0,wire=!!G.N.ifv&&a==='HEAT',m=(wire?0:1)*err(G.move?Math.max(.03,G.N.mv):G.N.fc)*Math.pow(R/1500,1.3)*(T&&T.type==='HELO'?1.5:a==='HEAT'?1.15:1)*Math.pow(.6,Math.min(2,seen2));
 yaw+=Math.sqrt(-2*Math.log(1-G.R()*.9999))*Math.cos(6.2832*G.R())*m/R;
 if(wire&&T)R=range(p,T);G.shells.push({e:T,a,yaw,R,x:p.x,z:p.z,t:R/G.N.V[a],wire,T:R/G.N.V[a],burst:!!G.N.ifv&&!G.N.sh&&a==='SABOT'});G.rounds[a]--;G.fired++;G.hot=G.time;
 if(G.N.gl){G.load=(wire?R/G.N.V.HEAT:0)+G.N.load*(G.hurt.loader?1.8:1)*(G.hurt.gunner&&wire?1.3:1);ev(G,wire?'mfire':'fire',{});ev(G,'say',{t:wire?'Missile away. Keep her still!':'On the way!',v:1});
  // the shell kicks a fifteen-ton tank off its front wheels, and what guides the missile is bolted to the same turret
  if(!wire&&!G.msOut&&G.rounds.HEAT>0&&!G.L.range&&G.R()<.12){G.msOut=true;ev(G,'say',{t:'Gunner: that one shook the missile sight to pieces. We only have shells now',v:1})}}
 else if(G.N.b1){G.load=wire?R/G.N.V.HEAT+.8:G.N.load*(G.hurt.gunner?1.6:1);if(wire)G.mload=G.N.slow;ev(G,wire?'mfire':'fire',{});ev(G,'say',{t:wire?'Missile away. Keep her still!':'On the way!',v:1})}
 else if(G.N.ac){G.fm=Math.max(0,(G.fm||0)-(G.time-(G.fmT||0))*.15)+1;const first=G.time-(G.fmT==null?-99:G.fmT)>6;G.fmT=G.time;G.load=G.N.load*(G.hurt.gunner?1.6:1);ev(G,'burst',{yaw,R,e:T});if(first)ev(G,'say',{t:'Cannon!',v:1});
  // sixty or seventy rounds without a pause and nobody in the turret can breathe
  if(G.fm>=5.5){G.fm=1;G.load=6;ev(G,'say',{t:'Gunner: I cannot see for smoke in here. Let the fan clear it',v:1})}if(G.rounds.SABOT===6)ev(G,'say',{t:'Gunner: sixty rounds left',v:1});if(G.rounds.SABOT<=0)ev(G,'say',{t:'Gunner: that was the last of the belt',v:1})}
 else if(G.N.ifv){G.load=wire?R/G.N.V.HEAT+.8:G.N.load*(G.hurt.gunner?1.6:1);if(wire)G.mload=G.N.slow;ev(G,wire?'mfire':'burst',{});ev(G,'say',{t:wire?'Missile away. Keep her still!':'Cannon!',v:1})}else{
 if(G.N.drum&&!G.L.range)return drumShot(G);G.load=(G.ready>0?G.N.load:G.N.slow)*(G.hurt.loader?1.8:1)*(G.sick?1.35:1);if(G.ready>0)G.ready--;G.nr=nextRound(G);G.loaded=G.rounds[G.nr]>0?G.nr:G.rounds.SABOT>0?'SABOT':'HEAT';
 ev(G,'fire',{});ev(G,'say',{t:'On the way!',v:1});if(G.ready===0&&G.rounds.SABOT+G.rounds.HEAT>0)ev(G,'say',{t:G.N.auto?'Gunner: autoloader is empty! Get us down, we load by hand':'Loader: ready rack empty! Back down and let me restock',v:1})}
 let spot=G.spots.find(q=>Math.hypot(q.x-G.x,q.z-G.z)<45);if(!spot){spot={x:G.x,z:G.z,n:0,known:false};G.spots.push(spot)}if(!G.move&&(!G.N.ac||G.fired%4===0)){spot.n++;if(spot.n===(inPit(G)?6:3))moment(G,'third')}
 // the muzzle flash is what gives you away
 let spotter=null;for(const e of alive(G))if(range(e,p)<3200&&los(G,topOf(e),p)){const k=(e.halt>0?.6:.3)*(G.N.ac?.4:1);const at9=awake(e,p);if(G.R()<(G.N.ac?.35:.7)*at9){if(!onMe(G,e)){if(e.lay>0||e.acq>.5)continue;turnTo(G,e,G.sat)}if(!here(G,e)){e.fix={x:G.x,z:G.z,n:0};e.acq=Math.min(e.acq,.2)}e.acq=Math.min(1,e.acq+k*at9*(e.shock>0||e.supp>0?.3:1));spotter=spotter||e}}
 if(spotter){if(G.L.memory&&!G.move)spot.known=true;
  if(G.L.share)for(const e of alive(G))if(onMe(G,e)&&(G.L.share===2||e.pl===spotter.pl)){if(!here(G,e)){e.fix={x:G.x,z:G.z,n:0};e.acq=Math.min(e.acq,.2)}e.acq=Math.min(1,e.acq+.2)}}
 if(G.L.arty&&spot.n===Math.max(1,G.L.arty-(G.atk&&!G.counter&&G.level>1?1:0))&&spotter&&!G.move){callArty(G,G.x,G.z,G.atk&&!G.counter?19:25);
  if(G.L.hunt){const old=G.spots.filter(q=>q!==spot);if(old.length){const q=old[old.length-1];callArty(G,q.x,q.z,32)}}}
 return true}
function callArty(G,x,z,delay){if(G.arty.some(a=>Math.hypot(a.x-x,a.z-z)<30))return;G.arty.push({x,z,t:delay,warned:false})}
function kill(G,e,mine,by){nerve(G,e,mine?G:by);if(e.sea&&!e.sea.air){e.sunk=!!e.sea.swim;if(!e.sea.swim){const c=e.sea;c.dead=true;for(const o of c.load||[])if(o!==e&&!o.dead&&o.sea===c){o.dead=true;G.dead++;o.sunk=true}if(!(G.seaSaid>G.time)){G.seaSaid=G.time+25;ev(G,'say',{t:'Gunner: the hovercraft is going down, and the tank is still on it',v:1})}}}if(!e.fk)G.dead++;e.dead=true;e.vx=e.vz=0;if(mine)G.kills++;else G.mates++;if(e.aa&&!G.rout)aloud(G,()=>radio(G,'that was the '+aaName(G)+'. The sky is open.'));mark(G,e,true,e.type);ev(G,'kill',{e})}
function shells(G,dt){for(const s of G.shells){
  // the wire: move, drop behind the crest, or lose sight of him, and it flies into the ground
  if(s.wire&&!s.cut){const e=s.e;if(!e||e.dead||G.move||G.h<1.6||!G.gun||G.hurt.gunner&&!s.own||!los(G,eye(G),topOf(e))){s.cut=true;s.yaw+=(G.R()<.5?-1:1)*(.02+.03*G.R());s.R*=.85;s.t=Math.min(s.t,.9);if(!e||!e.dead)ev(G,'say',{t:'Gunner: lost it! I could not hold him in the sight',v:1})}else{s.yaw=bearing(s,e);s.R=range(s,e)}}
  s.t-=dt;if(s.t>0)continue;s.done=true;if(s.wire&&!s.cut&&G.R()>(G.N.b1?.8:.92)){s.yaw+=.012}
  let hit=null;if(s.e&&s.e.type==='TEAM'&&(s.a==='HEAT'||s.burst||G.N.sh)&&!s.e.dead){const e=s.e,d=range(s,e),lat=Math.abs((bearing(s,e)-s.yaw)*d);if(lat<16){ev(G,'boom',{x:e.x,z:e.z,s:.9});e.supp=Math.max(e.supp,25);if(G.R()<clamp(1.05-lat*.045,.3,.92)){G.teams=(G.teams||0)+1;teamDown(G,e,'Gunner: right on them. Launcher is down')}else ev(G,'say',{t:'Gunner: close, their heads are down',v:1});continue}}
  for(const e of G.heli&&!G.heli.dead?G.en.concat(G.heli):G.en){const d=range(s,e);if(Math.abs((bearing(s,e)-s.yaw)*d)<2&&Math.abs(d-s.R)<(s.a==='SABOT'?160:G.N.heatWindow)){hit=e;break}}
  if(!hit){const n=third(G).find(n=>{const d=range(s,n);return Math.abs((bearing(s,n)-s.yaw)*d)<2.2&&Math.abs(d-s.R)<160});if(n){ev(G,'boom',{x:n.x,z:n.z,s:.8});betray(G,n);continue}}
  if(!hit){ev(G,'boom',{x:s.x-Math.sin(s.yaw)*s.R,z:s.z-Math.cos(s.yaw)*s.R,s:.6});const same=s.e&&G.adj&&G.adj.e===s.e;if(s.e)G.adj={e:s.e,n:same?G.adj.n+1:1};ev(G,'say',{t:s.e&&!s.e.dead&&!G.move?'Gunner: miss! Correcting':'Gunner: miss!'});continue}
  ev(G,'boom',{x:hit.x,z:hit.z,s:.5});if(hit.dead){ev(G,'say',{t:'That one was already burning'});continue}
 if(hit.type==='HELO'){if(G.R()<(s.burst?.4:.85)){G.airK=(G.airK||0)+1;heliDown(G,hit,'Got him! Helicopter down!')}else ev(G,'say',{t:'Gunner: clipped him',v:1});continue}
 // what he shows, what the round meets there, and what that does to him
 const foe=AS[G.nat]||FOE[G.nat],tank=hit.type==='T72'&&!hit.relic,A=ARM[foe]||ARM.hu,g=(GUN[G.nat]||GUN.hu)[s.a==='SABOT'?0:1],R0=range(s,hit),side=!G.L.range&&Math.abs(wrap(Math.atan2(s.x-hit.x,s.z-hit.z)-(hit.def&&!hit.vx?0:Math.atan2(hit.vx,hit.vz||1))))>.6,whole=G.L.range||hit.type!=='T72'&&!hit.def||wholeOf(G,{x:s.x,y:H(s.x,s.z)+2.6,z:s.z},hit,hit.def,Math.PI);
  if(!whole&&G.R()>smaller(G.N.fc,R0)){ev(G,'say',{t:'Gunner: into the bank in front of him',v:1});react(G,hit);continue}
  if(s.burst&&!G.N.ac&&hit.type==='T72'&&!hit.relic&&!G.L.range){burst(G,hit,side);continue}
  const turret=!whole||G.R()<.38,ce=g[0]==='K'||g[0]==='D'?0:2,arm=hit.relic?85:!tank?(hit.trk?2:LIGHT[G.N.carrier||'BMP']||30):side?A[turret?4:5]:A[(turret?0:1)+ce],pt=g[0]==='S'?(tank?(side?.3:.07):.94):through(g,arm,R0),in_=G.L.range||G.R()<pt,
   deadly=G.L.range?1:tank?A[6]*(g[0]==='S'?.7:1)+(side?.1:0):g[0]==='K'||g[0]==='D'?.62:.93;
  if(s.burst&&G.N.ac&&tank&&!G.L.range){cannon(G,hit,side,in_,arm);continue}
  if(in_&&G.R()<deadly){kill(G,hit,true);ev(G,'say',{t:side?'Into his side. Target destroyed!':'Target destroyed!',v:1});continue}
  // through but not finished, or not through: tracks, sights and guns are thinner than armour. A squash head is good at those
  const q=G.R(),pm=in_?.42:g[0]==='S'?.4:whole?.17:.03,pf=in_?.42:g[0]==='S'?.36:.16;
  if(q<pm&&disable(G,hit,'m'))ev(G,'say',{t:'Gunner: track hit! He is stopped, still fighting',v:1});
  else if(q>=pm&&q<pm+pf&&disable(G,hit,'f'))ev(G,'say',{t:'Gunner: his gun is out, he is pulling back',v:1});
  else{ev(G,'say',{t:in_&&!tank?'Clean through him and out of the other side, still alive':in_?'Hit, no kill':side||!tank?'Hit, no kill':turret?'Gunner: it stopped on his turret. Get me a side shot':'Gunner: his front held. Get me a side shot',v:1});react(G,hit)}}
 G.shells=G.shells.filter(s=>!s.done)}
function react(G,e){if(G.L.smoke&&e.smoked<1){e.smoked++;G.smoke.push({x:e.x,z:e.z+60,r:45,t:22});ev(G,'say',{t:'They are popping smoke'})}
 if(G.L.react&&!(e.ln&&e.ln.go&&!e.ln.end)){e.jink=8;e.halt=0;for(const o of alive(G))if(o.pl===e.pl&&Math.hypot(o.x-e.x,o.z-e.z)<250)o.jink=6}}
function gunner(G,dt){if(G.ovr&&G.N.fixed&&G.move)return;if(G.ovr){const ey=wrap(G.ovr.yaw-G.yaw),ep=G.ovr.pitch-G.pitch,off=Math.hypot(ey,ep),k=off>0?Math.min(1,G.N.slew*dt/off):0;G.yaw+=ey*k;G.pitch+=ep*k;
  if(G.ovr.t!=null){if(off<.01&&G.h>=.95){const p=eye(G);G.ovr.t=Math.min(G.ovr.t,G.en.some(e=>!e.dead&&gunCanSee(G,e)&&Math.hypot(wrap(bearing(p,e)-G.yaw),(elev(p,e)-G.pitch)*.4)<.07)?.8:9);if(G.ovr.srch==null)G.ovr.t=Math.min(G.ovr.t,G.ovr.srch=2.8)};G.ovr.t-=dt;if(G.ovr.t<=0)release(G)}return}const q=G.gs,e=q.e;if(!e)return;if(e.dead){ev(G,'say',{t:'Gunner: target destroyed'});return nextTarget(G)}
 if(q.phase==='obs'){q.t-=dt;if(q.t<=0&&!e.dead){q.phase='slew';G.lase=null;G.track=0;ev(G,'say',{t:'Gunner: re-engaging'})}return}
 if(G.h<.95){q.phase='slew';G.lase=null;G.track=0;return}
 if(!G.N.mv&&G.move){q.phase='slew';G.lase=null;G.track=0;return} // cannot aim while driving
 const p=eye(G),ty=bearing(p,e),tp=elev(p,e),ey=wrap(ty-G.yaw),ep=tp-G.pitch,off=Math.hypot(ey,ep),k=off>0?Math.min(1,Math.min(off*5+.02,G.N.slew)*dt/off):0;G.yaw+=ey*k;G.pitch+=ep*k;
 
 if(!gunCanSee(G,e)){q.blind+=dt;G.lase=null;G.track=0;if(q.phase!=='slew'&&q.phase!=='coax')q.phase='slew';
  if(q.blind>1.2&&G.hWant<2&&!G.move&&G.mob){G.hWant=2;ev(G,'say',{t:'Gunner can\'t see him. Driver, up!',v:1})}
  if(q.blind>6){ev(G,'say',{t:'Gunner: lost him',v:1});nextTarget(G)}return}q.blind=0;
 if(!onTarget(G,e))return;
 if(e.type==='TEAM'&&range(p,e)<=COAX&&!G.hold)return coax(G,e,dt);
 if(q.phase==='slew'){q.phase='id';q.t=(rnd(G,.8,1.8)+range(p,e)/2500)*(G.N.hk?.5:G.N.hedge?.4:1);if(G.N.twin&&e.type==='T72'&&range(p,e)>900){q.t+=2.4;ev(G,'say',{t:'Gunner: '+(G.N.tank||'Leopard')+'. Ours or theirs?',v:1})}const hard=(range(p,e)>1700?.15:0)+(forest(e.x,e.z)||forest(e.x+30,e.z)||forest(e.x-30,e.z)?.2:0);if(G.R()<hard){q.t+=rnd(G,2,3.5);ev(G,'say',{t:'Gunner: I don\'t see him... wait',v:1})}}
 else if(q.phase==='id'){q.t-=dt;if(q.t<=0){G.lase={e,r:range(p,e),t:G.time};G.track=0;q.phase='track';mark(G,e,true,e.type);ev(G,'say',{t:'Gunner: identified '+tankName(G,e),v:1})}}
 else{G.lase={e,r:range(p,e),t:G.time};if(q.phase==='track'&&G.track>=need(G,e)){q.phase='ready';if(!G.cleared)ev(G,'say',{t:'Gunner: ready, '+Math.round(G.lase.r/10)*10,v:1})}
  if(q.phase==='ready'&&G.cleared){if(G.load>0)return;if(G.N.ifv&&G.loaded==='HEAT'&&!rail(G))return;
   if(G.h<1.95){if(!G.popping){G.popping=1;G.hWant=2;ev(G,'say',{t:'Driver, up!'})}return}
   if(G.N.ac&&G.rounds.SABOT>0){fire(G);return}
   if(fire(G)){G.cleared=false;q.phase='obs';q.t=G.N.sh&&!flying(G)?G.lase.r/G.N.V.SABOT+1:G.N.ifv?(flying(G)?G.lase.r/G.N.V.HEAT+1.4:.5):G.lase.r/G.N.V.HEAT+1;if(G.popping){G.popping=2}}}}}
// ---------- fire support ----------
// a commander does not own the guns: he asks over the net, waits, and is sometimes told no
// the turret's own grenade launchers: instant, a screen a few dozen metres out on the threat side
function popSmoke(G){if(G.over||G.pop<=0||G.L.range)return false;const t=G.missiles[0]?G.missiles[0].e:G.en.filter(fighting).sort((a,b)=>Math.hypot(a.x-G.x,a.z-G.z)-Math.hypot(b.x-G.x,b.z-G.z))[0],a=t?bearing(G,t):0;
 G.pop--;G.smoke.push({x:G.x-Math.sin(a)*35,z:G.z-Math.cos(a)*35,r:28,t:30,own:true});ev(G,'say',{t:G.N.wind?'Smoke out! The wind is taking it, go now':'Smoke out!',v:1});return true}
// targets registered with the guns before the battle: low ground on the ways in for a defender, the held firing points for an attacker
function registered(atk){if(atk)return[[1,0],[1,2],[0,0],[0,2]].map(([b,i])=>({x:FPX[b][i],z:zAt(b,FPX[b][i])}));
 const out=[-520,0,520].map(o=>{let best=null,b=1e9;for(let z=POS[0]-1700;z<=POS[0]-700;z+=100)for(let x=CX[0]+o-150;x<=CX[0]+o+150;x+=50){const h=H(x,z)+(forest(x,z)?40:0);if(h<b){b=h;best={x,z}}}return best});out.push({x:CX[0],z:(POS[0]+POS[1])/2});return out}
// whoever attacks opens with his guns. Under it, only a closed hatch helps; on the other side, it pins them and breaks a few
const PREP=[0,15,22];
const ODD={fa:['r','the hovercraft are quickest on the water and helpless when the ramp is coming down.'],mc:['s','Loader: I have never been so glad to see sand'],er:['r','some of our tanks were theirs last month, so make sure of him before you fire. When the column comes, stop the first one.'],et:['r','they have captured tanks that look like ours. The trucks will follow when the way is clear.'],sg:['r','look down the rows, not across them. If they find you, move over a few rows and they will have to start again.'],no:['s','Loader: my grandfather drove a horse up this valley. It was better armoured'],my:['r','they will be sitting at the end of a row somewhere. Cross the roads quickly, one at a time.'],fr:['r','the tank on the next street is British. He is a long way from his own sector, and he is with us.'],bm:['r','they know every corner here and we do not. Look before you turn one.'],ma:['r','they cut a hole in the wall last night. Some of them will make for it. The others have to stop and dig.'],vd:['s','Driver: my ears have not come down yet'],ws:['r','the wall hides us as well as it hides them. Get up to it and use it.'],sn:['r','the Chieftains on the next hill are Iranian. They are not ours to command and they are not your target.'],sz:['r','there are Americans up there with the Iranians. The small tanks have guided missiles.'],bj:['r','the doors in the rock are joined up behind. Go in at one and they will not know which one you come out of.'],mg:['r','there is a gun in that rock face with two doors. When he goes in at one, watch the other.'],bg:['r','those old German turrets in front of us are manned. Let them draw the fire.'],tr:['r','the turrets on the slope are old German ones. Leave them. The T-55s are behind.'],
 yu:['r','this is bare rock. Every shell will throw splinters, so keep your head in.'],it:['r','this is bare rock. Every shell will throw splinters, so keep your head in.'],cl:['d','Loader: smoke is not going to last in this wind'],ar:['d','Gunner: six in each drum, and smoke is not going to last in this wind'],tk:['r','they have the same Leopards as we do. Be sure before you fire.'],gr:['r','they have the same Leopards as we do. Be sure before you fire.'],
 kw:['d','Gunner: eight missiles on board. I need her still until each one gets there'],jp:['d','Driver: suspension is down. Only the hatch is showing'],sj:['r','their tanks can kneel. Look for a gun and a hatch, not for a tank.'],ro:['r','the village men are in the vines with rocket launchers. Leave them the close ones.'],sm:['r','there are men with rocket launchers in those vines. Do not go near them.'],at:['d','Gunner: six in each drum. After that I have to fill them by hand, so find us somewhere to hide'],ly:['r','they are faster than your turret. Aim where they will stop.'],dk:['r','you will hear them before you see them. Listen, and fire first.'],pl:['r','look through before you push through.']};
// ---------- the drop. A vehicle under its parachutes can do nothing, and for some seconds after it is down it is still tied to its pallet
const FALL=8.2;
const JETV=92,runY=x=>GEO.strip?GEO.strip[1]+(x-GEO.strip[0])*(GEO.strip[3]-GEO.strip[1])/(GEO.strip[2]-GEO.strip[0]):-1000;
function stream(G,x0,nv,z0,dz){const L=[],D=G.atk||G.N.para?1:-1;for(let p=0;p<nv+2;p++)L.push({x:x0-D*(p*240+(p<nv?0:260)),dz:z0+(p%3-1)*dz+(p>2?45:0),men:p>=nv});const s={t:G.time,L,D};G.men=G.time+Math.abs((D>0?1900:100)-L[nv+1].x)/JETV+42;ev(G,'drop',{s});return s}
function parachutes(G,num,mass){const w=G.wave,nv=Math.ceil(num/3),s=stream(G,w<2?2650:4100,nv,0,190),P=[];for(let i=0;i<num;i++){const pl=Math.min(2,Math.floor(i/(num/3))),n3=Math.ceil(num/3),j=i-Math.ceil(pl*num/3);P.push({pl,x:clamp(CX[0]+[-420,0,430][pl]+(j-(n3-1)/2)*70+rnd(G,-60,60),BOUNDS.x0+40,BOUNDS.x1-40),type:(G.N.mix?i%2:i%4===3)?'BMP':'T72'})}
 P.sort((a,b)=>a.x-b.x).forEach((q,i)=>{const a=s.L[i%nv],z=clamp(runY(q.x)+a.dz+rnd(G,-45,45),-1420,-700);G.en.push(enemy(G,{type:q.type,pl:q.pl,x:q.x,z,lane:q.x,hd:-Math.PI/2+rnd(G,-.5,.5),sea:{air:true,alt:225,wait:Math.max(0,(a.x-q.x)/JETV),t:0,tie:rnd(G,6,13)}}))});
 radio(G,w<2?'transports, a long line of them, coming straight down the runway! Watch for the parachutes.':'another lift is coming down the runway. More parachutes!')}
function hang(G,e,dt){const c=e.sea;e.vx=0;e.vz=0;e.halt=1;if(c.wait>0){c.wait-=dt;return true}if(c.alt>0){e.hd+=.05*Math.sin(G.time*.5+e.id)*dt;c.alt=Math.max(0,c.alt-FALL*dt);e.x+=1.3*dt;e.lane=e.x;if(c.alt<=0){ev(G,'thud',{x:e.x,z:e.z});if(!G.downS){G.downS=true;radio(G,'they are on the ground. They have to cut themselves loose before they can move, and their men are still in the air. Now is the time.')}}}else{c.t+=dt;if(c.t>c.tie)e.sea=null}return true}
// the American way: the tank goes out on its platform and the crew jump after it, find it and cut it loose
function dropIn(G){const A=[G,...G.plt],z0=G.z+75,s=stream(G,G.x+35,A.length,z0+1000,60);G.prep=0;G.h=G.hWant=1;G.vz3=0;G.home={x:G.x,z:G.z};
 A.forEach((o,i)=>{const a=s.L[i],late=(o.x-a.x)/JETV;o.z=z0+(i?rnd(G,-25,45):0);o.aboard={air:true,wait:Math.max(0,late),alt:225+Math.min(0,late)*FALL,t:0,tie:i?rnd(G,11,18):11,me:!i,x:o.x,yaw:-Math.PI/2+rnd(G,-.35,.35)*(i?1:.4)}})}
function jump(G){if(G.N.para&&!G.L.range)return dropIn(G);if(!G.N.air)return;if(!G.atk&&!G.L.range){G.prep=[0,9,12][G.level];G.prepN=.5;radio(G,'bombers, low, from the east! They want this ridge quiet. Get down and stay down until they have gone.')}else G.prep=0;if(!G.atk||G.L.range)return;G.h=G.hWant=1;G.vz3=0;const A=[G,...G.plt],nv=Math.ceil(A.length/3),z0=G.z+30,s=stream(G,G.x+35,nv,z0-runY(G.x),90);
 A.forEach((o,i)=>{const a=s.L[Math.floor(i/3)],x=i?clamp(G.x+rnd(G,-430,430),BOUNDS.x0,BOUNDS.x1):G.x,late=(x-a.x)/JETV;o.x=x;o.z=i?runY(x)+a.dz+rnd(G,-40,40):z0;o.aboard={air:true,wait:Math.max(0,late),alt:225+Math.min(0,late)*FALL,t:0,tie:i?rnd(G,5,14):6,me:!i,x,yaw:-Math.PI/2+rnd(G,-.35,.35)*(i?1:.4)}})}
function descend(G,dt){const us=G.N.para;if(!us&&(!G.N.air||!G.atk)||G.L.range)return false;const cue=(k,t,fn)=>{if(G.time>t&&!(G.cues||(G.cues={}))[k]){G.cues[k]=1;fn()}};
 for(const o of[G,...G.plt]){const c=o.aboard;if(!c||o.dead)continue;if(c.wait>0){c.wait-=dt;continue}if(c.alt>0){c.yaw+=.05*Math.sin(G.time*.5+o.x)*dt;c.alt=Math.max(0,c.alt-FALL*dt);o.x+=(o===G?.4:1.2)*dt;if(c.alt<=0){ev(G,'thud',{x:o.x,z:o.z});if(o===G)ev(G,'say',{t:us?'Driver: she is down, and the right way up. Run!':'Driver: we are down. Everybody still has his teeth?',v:1})}}
  else{c.t+=dt;if(c.t>c.tie){o.aboard=null;if(o===G)G.hdg=0;else o.hd=c.yaw;if(o===G){G.landed=true;G.px=null;if(us){moveTo(G,G.home.x,G.home.z,false,true);G.prep=[0,9,12][G.level];G.prepN=5;radio(G,'they saw us come down. Those are rockets! Hatches shut and stay low until it lifts.')}else moveTo(G,FPX[2][1],zAt(2,FPX[2][1])-10,false,true);ev(G,'say',{t:'Driver: straps are off. We can move!',v:1})}placePlatoon(G)}}}
 if(!G.aboard)return false;if(us){cue('a',2,()=>radio(G,'the battalion is out of the aircraft. Find your vehicles, cut them loose, and get up to the crest.'));cue('b',10,()=>ev(G,'say',{t:'Gunner: ours is the one under eight parachutes. I only got the one',v:1}));return true}cue('a',2,()=>radio(G,'the whole battalion is in the air. Find your vehicles when you are down, and get off that runway.'));if(G.time<16&&(G.bmb=(G.bmb||0)-dt)<=0){G.bmb=rnd(G,.4,.9);const b=G.obj,x=CX[b]+rnd(G,-430,430),z=zAt(b,clamp(x,FPX[b][0],FPX[b][2]))+rnd(G,-220,60);ev(G,'boom',{x,z,s:1.8});for(const e of G.en)if(e.def&&!e.dead&&Math.hypot(e.x-x,e.z-z)<260)e.supp=Math.max(e.supp||0,5)}cue('c',19,()=>radio(G,'that is the bombers finished. The rifle companies are jumping behind us now.'));cue('b',12,()=>ev(G,'say',{t:'Gunner: they are shooting at us, and I am looking at my own boots',v:1}));
 G.opp=(G.opp==null?5:G.opp)-dt;if(G.opp<=0){G.opp=rnd(G,.12,.5);const A=G.en.filter(e=>e.def&&!e.dead),T=[G,...G.plt].filter(o=>o.aboard&&!o.dead&&!(o.aboard.wait>0));if(A.length&&T.length){const e=A[Math.floor(G.R()*A.length)],o=T[Math.floor(G.R()*T.length)];ev(G,'aa',{x:e.x,z:e.z,to:{x:o.x,z:o.z,alt:o.aboard.alt},j:rnd(G,8,30)});if(o!==G&&!o.man&&!G.boatL&&G.level>1&&G.R()<.012){G.boatL=1;o.dead=true;radio(G,o.id+' has come down badly. The crew are out, but it is not going anywhere.')}}}
 return true}
// the wood is standing until something lands in it. What is left hides nobody
function splinter(G,x,z){const D=GEO.D,i=Math.round((x-GEO.X0)/D),j=Math.round((z-GEO.Z0)/D);let n=0;for(let a=-1;a<2;a++)for(let b=-1;b<2;b++)if(Math.abs(a)+Math.abs(b)<2&&forest(GEO.X0+(i+a)*D,GEO.Z0+(j+b)*D)){(G.fell=G.fell||new Set()).add((j+b)*GEO.nx+i+a);n++}FELL=G.fell||null;if(n)ev(G,'fell',{x,z,r:28})}
// They talk over the radio with noise. For that long nobody can send you anything, and nobody can warn you
function jam(G,dt){if(G.jam>0){G.jam-=dt;if(G.jam<=0){G.jam=0;ev(G,'say',{t:'Loader: the other frequency is clear. We are back on the net.',v:1})}}
 if(G.jamAt&&G.time>G.jamAt){G.jamAt=0;G.jam=[0,28,42][G.level];ev(G,'say',{t:'Loader: they are jamming us. I am trying the other frequency.',v:1})}}
// a radar gun behind the tanks: while it lives, nothing of ours can fly there. Only where they had one in 1989 and you have aircraft to lose
const AAV={us:1,de:1,uk:1,il:1,se:1,tr:1,dd:1,ca:1},SPAG={sr:['ZSU','Shilka'],us:['M163','Vulcan'],de:['GEPARD','Gepard'],su:['ZSU','Shilka'],sb:['ZSU','Shilka'],dd:['ZSU','Shilka'],sy:['ZSU','Shilka']},aaName=G=>G.nat==='dd'?'Gepard':'Shilka',aaa=G=>G.en.find(e=>e.aa&&!e.dead&&!e.fk&&e.supp<=0);
// yours drives behind the platoon and shoots at whatever flies. Aircraft that come for you near it have a harder time, and they know what it is
function guard(G,dt){const K=SPAG[G.nat];if(!K||G.L.range)return;let a=G.aag;if(!a)a=G.aag={kind:K[0],name:K[1],x:G.x+120,z:G.z+(G.atk?190:140),hd:0,dead:false,t:0,n:0};if(a.dead)return;
 const tx=clamp(G.x+(G.x>1000?-115:115),BOUNDS.x0,BOUNDS.x1),tz=Math.min(2300,G.z+(G.solo&&isFwd(G)?420:140)),d=Math.hypot(tx-a.x,tz-a.z);if(d>45||a.go&&d>9){a.go=true;drive(a,...nextTo(a,tx,tz),Math.min(12,d),dt,tz>a.z&&d<260,1)}else{a.go=false;face(a,dt)}
 const h=G.heli&&!G.heli.dead&&G.heli.alt>3?G.heli:null,j=G.jet&&/^(run|guided|wing|look)$/.test(G.jet.phase)?G.jet:null,at=h&&Math.hypot(h.x-a.x,h.z-a.z)<3400?{x:h.x,z:h.z,alt:h.alt}:j&&j.phase!=='look'?{x:G.x+Math.sin(j.a||0)*-900,z:G.z-Math.cos(j.a||0)*900,alt:260}:null;a.at=at;
 if(at){a.t-=dt;if(a.t<=0){a.n=(a.n||0)+1;a.t=a.n%7?.12:1.3;ev(G,'aa',{x:a.x,z:a.z,to:at,j:26,aaa:a.n%7===1});if(!a.said||G.time-a.said>70){a.said=G.time;ev(G,'say',{t:'Loader: our '+a.name+' is firing!',v:1})}}}
 if(h&&h.phase==='guide'&&h.w&&G.R()<dt*.02){a.dead=true;ev(G,'boom',{x:a.x,z:a.z,s:1.6});ev(G,'say',{t:'Loader: he got our '+a.name+'!',v:1})}
 if(j&&!j.gd&&(j.phase==='run'&&j.t<6||j.phase==='guided'&&j.t<j.tof*.6)){j.gd=1;if(G.R()<.3){const down=G.R()<.35;if(down)ev(G,'boomair',{h:{x:at.x,z:at.z,alt:200}});radio(G,down?'the '+a.name+' got him! He is coming down.':'the '+a.name+' turned him away.');j.phase='out';j.t=5;j.sam=false}}}
function shilka(G,dt){guard(G,dt);if(G.atk&&AAV[G.nat]&&!G.aaDef&&!G.L.range&&G.time>2){G.aaDef=1;const e=G.en.filter(e=>e.def&&e.type==='BMP'&&!e.dead).pop()||G.en.filter(e=>e.def&&!e.dead).pop();if(e){e.type='BMP';e.aa=true;e.reload=1e9;G.aaSay=G.time+9}}const a=AAV[G.nat]&&aaa(G);if(!a)return;const h=G.lift&&!G.lift.dead&&G.lift.alt>3?G.lift:G.cas&&G.cas.t<6&&G.cas.phase==='in'?{x:G.cas.x-205*G.cas.t,z:G.cas.z,alt:120+G.cas.t*14}:null;
 G.aaT=(G.aaT==null?5:G.aaT)-dt;if(h&&Math.hypot(h.x-a.x,h.z-a.z)<2600){G.aaT=Math.min(G.aaT,0)}
 if(G.aaT<=0){if(!(G.aaN>0)){G.aaN=h?6:9;G.aaTo=h||{x:a.x+rnd(G,-900,900),z:a.z+rnd(G,300,1300),alt:rnd(G,320,620)}}G.aaN--;G.aaT=G.aaN>0?.13:h?.5:rnd(G,10,17);const q=h||G.aaTo;ev(G,'aa',{x:a.x,z:a.z,to:{x:q.x,z:q.z,alt:q.alt||60},j:h?22:9,aaa:G.aaN%3===2});a.flash=G.time;if(G.aaN===7&&los(G,topOf(a),eye(G)))mark(G,a,false,'BMP')}
 const l=G.lift;if(l&&!l.dead&&!l.aa&&l.phase==='fire'&&l.on>4&&Math.hypot(l.x-a.x,l.z-a.z)<3200&&los(G,topOf(l),topOf(a))){l.aa=1;if(G.R()<(G.level<2?.5:.8)){l.m=null;if(G.R()<.5){l.dead=true;l.phase='fall';ev(G,'boomair',{h:l})}else{l.phase='out';l.t=6}G.lostAir=(G.lostAir||0)+1;radio(G,'that '+aaName(G)+' has driven them off. Nothing can fly while it is there.')}}}
const opening=(G,own)=>OPEN[own?G.nat:{cu:'za',za:'cu'}[G.nat]||FOE[G.nat]]||['m'];
// the other half of the opening: when the first fire lifts, the other side answers in its own way. It is far off and hurts nobody you can see
function answer(G,dt){let A=G.ans;if(!A){if(G.prep!==0||CT||G.L.range||G.aboard||G.N.para&&!G.landed)return;const O=opening(G,!G.atk);A=G.ans={O,t:G.nat==='us'?9:3,n:O[0]==='j'?3:O[0]==='g'?5:0,q:[]};if(!A.n)return}
 for(const b of A.q)if(!b.done&&G.time>b.t){b.done=1;ev(G,'boom',{x:b.x,z:b.z,s:1.6})}
 if(A.n<=0||(A.t-=dt)>0)return;const own=!G.atk,O=A.O,x=clamp(G.x+rnd(G,-210,210),BOUNDS.x0,BOUNDS.x1);
 if(!A.said){A.said=1;radio(G,O[0]==='j'?own?'those are ours going over. They are after whatever is behind the first wave.':'their aircraft are over us! They are not looking at tanks, they are going for the guns behind us.':own?'that is our artillery answering. Every launcher in the corps, by the sound of it.':'their guns are firing back. It is falling behind us. Keep going forward and it cannot follow.')}
 A.n--;if(O[0]==='j'){A.t=2.6;ev(G,'flyby',{k:O[1],x,z:G.z-(own?120:260),a:(own?Math.PI:0)+rnd(G,-.16,.16),t:3.4,alt:rnd(G,62,95)});for(let i=0;i<5;i++)A.q.push({t:G.time+rnd(G,11,12.5),x:x+rnd(G,-260,260),z:own?G.z-rnd(G,2300,2900):G.z+rnd(G,520,900)})}
 else{A.t=2;if(!G.N.nbc)ev(G,'ripple',{x0:G.x+rnd(G,-500,500),z0:own?G.z+1500:G.z-3600,x1:x+rnd(G,-300,300),z1:own?G.z-rnd(G,2200,2900):G.z+rnd(G,330,760),n:10,boom:1})}}
function prepare(G,dt){answer(G,dt);if(G.nat==='us'&&!G.L.range&&!G.dawnDone){const c=G.dawn=G.dawn||0;if(G.time<9){if(G.time>2&&c<1){G.dawn=1;ev(G,'say',{t:'Blackhorse Six: all stations, nobody at the border is answering. Stay off the net and listen.',v:1})}else if(G.time>6.4&&c<2){G.dawn=2;ev(G,'say',{t:'Loader: I can hear birds.',v:1})}return}G.dawnDone=true;G.prep=[0,18,24][G.level];G.prepN=.1;G.close=[G.prep*.72,G.prep*.42,G.prep*.16];radio(G,'incoming! Hatches shut and stay low until it lifts.');return}
 if(G.close&&G.prep>0&&G.close.length&&G.prep<G.close[0]){G.close.shift();const a=G.R()*6.283,d=rnd(G,16,30),x=G.x+Math.sin(a)*d,z=G.z-Math.abs(Math.cos(a)*d);ev(G,'boom',{x,z,s:2.3});ev(G,'splash',{x,z,near:1});splinter(G,x,z)}
 if(G.close&&G.prep<=0){G.close=null;G.jamAt=G.time+[0,32,26][G.level];ev(G,'say',{t:'Loader: is everybody all right? I cannot hear a thing.',v:1});G.after=G.time+4}
 if(G.after&&G.time>G.after){G.after=0;if(G.fell&&G.fell.size>8)ev(G,'say',{t:'Driver: the woods are gone.',v:1})}if(!G.L.range&&!G.odd&&G.time>7){G.odd=true;const q=ODD[G.nat];if(q)q[0]==='r'?radio(G,q[1]):ev(G,'say',{t:q[1],v:1})}
 if(G.N.sea&&!G.atk&&G.prep===0&&G.wave>(G.prepW||1)){G.prepW=G.wave;G.prep=[0,9,13][G.level];G.prepN=.4;radio(G,'the ships are firing again. Get down in the pit until it lifts.')}
 if(G.L.range||G.prep===0)return;if(G.prep==null){G.prep=PREP[G.level];G.prepN=.6;{const k=opening(G,G.atk)[0];if(!G.N.sea&&!CT&&k!=='m')radio(G,G.atk?k==='j'?'our aircraft are on their ridge. Go forward when the last of them has gone.':'every gun we have is on their ridge. Go forward when it lifts.':k==='j'?'aircraft, a whole string of them, coming for this ridge! Hatches shut and get down until they have gone.':'that is every gun they have! Hatches shut and stay low until it lifts.');else if(G.atk)radio(G,'our guns are on their ridge. Go forward when it lifts.');else radio(G,G.N.sea?(G.N.red?'cruiser guns!':'battleship guns!')+' Get down in the pit and stay there until it lifts.':'incoming! Hatches shut and stay low until it lifts.')}}
 const O=G.nat==='us'||G.N.sea||G.N.air||CT?['m']:opening(G,G.atk),hv=O[0]==='g'?.36:1;G.prep-=dt;G.prepN-=dt;
 // aircraft come in pairs, and everything they carry lands at once
 if(O[0]==='j'){G.soT=(G.soT==null?.3:G.soT)-dt;if(G.soT<=0&&G.prep>2.8){G.soT=rnd(G,3.6,4.4);const b=G.atk?G.obj:0,x=CX[b]+rnd(G,-330,330),z=zAt(b,clamp(x,FPX[b][0],FPX[b][2]))+rnd(G,-70,50),a=G.atk?(G.R()<.5?-1:1)*rnd(G,1.15,1.5):rnd(G,-.5,.5);G.so={x,z,a,t:2.7};ev(G,'flyby',{k:O[1],x,z,a,t:2.7,alt:75})}
  if(G.so&&(G.so.t-=dt)<=0){const s=G.so;G.so=null;G.sr=s;G.burst=6;G.prepN=0;ev(G,'strip',{x:s.x,z:s.z,a:s.a,k:'c'})}if(!(G.burst>0))G.prepN=.2}
 else if(O[0]==='g'&&(G.soT=(G.soT==null?1:G.soT)-dt)<=0&&G.prep>5){G.soT=rnd(G,3.8,5);const b=G.atk?G.obj:0,x=CX[b]+rnd(G,-350,350),z=zAt(b,clamp(x,FPX[b][0],FPX[b][2]));if(!G.N.nbc)ev(G,'ripple',{x0:x+rnd(G,-500,500),z0:G.atk?G.z+1300:z-3400,x1:x,z1:z,n:12})}
 if(G.prepN<=0){G.prepN=G.nat==='us'?rnd(G,.16,.44):O[0]==='g'?rnd(G,.15,.39):O[0]==='j'?.11:rnd(G,.45,1.05);const b=G.atk?G.obj:0,near=G.aboard&&G.R()<.3;let x=near?G.x+rnd(G,-260,260):CX[b]+rnd(G,-430,430),z=near?Math.max(seaZ(x)-190,Math.min(G.z-60,seaZ(x)+240))-rnd(G,0,70):zAt(b,clamp(x,FPX[b][0],FPX[b][2]))+(G.N.sea&&G.atk?rnd(G,-20,520):rnd(G,-150,130));if(G.burst>0&&G.sr){G.burst--;const l=rnd(G,-95,95),o=rnd(G,-24,24),q=G.sr;x=q.x+Math.sin(q.a)*l+Math.cos(q.a)*o;z=q.z+Math.cos(q.a)*l-Math.sin(q.a)*o}ev(G,'boom',{x,z,s:near?1.2:G.N.sea&&G.R()<.4?2.6:1.9});if(near)return;if(G.nat==='us')splinter(G,x,z);
  if(G.atk){for(const e of G.en)if(e.def&&!e.dead){const d=Math.hypot(e.x-x,e.z-z);if(d<30&&!e.relic&&G.R()<(e.gal?0:.45*hv)){if(G.R()<.4)kill(G,e,false);else disable(G,e,'f')}else if(d<320){if(e.gal)tuck(G,e);else e.supp=Math.max(e.supp||0,7)}}}
  else each(G,()=>{const d=Math.hypot(G.x-x,G.z-z);if(d<75&&inHill(G)){if(!G.dusted){G.dusted=true;ev(G,'say',{t:'The hill takes it. Dust, and nothing else.',v:1})}}else if(d<75&&(hv===1||G.R()<hv)){ev(G,'splash',{x,z});if(!G.hurt.tc&&G.R()<[0,G.N.rock?.12:.05,G.N.rock?.55:.34][+G.hatch||0])crew(G,'tc','Fragments caught you in the open hatch.');else if(d<40)ev(G,'say',{t:G.hatch?'Close one. Hatch shut!':'Close one. We are all right.',v:1})}})}
 if(G.prep<=0){G.prep=0;radio(G,O[0]==='j'?G.atk?'that was the last of our aircraft. Pick your targets.':'they have dropped everything they had. The tanks will be next.':G.atk?(G.N.sea?'the guns are lifting. The hill is ours to take.':'it is lifting. Pick your targets.'):'it is lifting. That means they are coming.')}}
function callFire(G,kind,x,z,e,own){if(G.over||G.L.range)return false;const no=t=>{if(!own)ev(G,'say',{t,v:1});return false};if(G.jam>0)return no('Loader: nothing but noise. I cannot raise them.');
 if(G.mission)return no((G.N.fsnet||boss(G))+': wait out, your last mission is still working');
 if(G.fs[kind]<=0)return no((G.N.fsnet||boss(G))+': no more '+(kind==='he'?'HE':'smoke')+' for you');
 const p=eye(G);if(Math.hypot(x-G.x,z-G.z)<(kind==='he'?200:60)||pals(G).some(w=>Math.hypot(x-w.x,z-w.z)<(kind==='he'?200:60)))return no((G.N.fsnet||boss(G))+': danger close, negative');
 if(kind==='he'&&third(G).some(n=>Math.hypot(n.x-x,n.z-z)<230))return no(boss(G)+': the Iranians are in there. Negative');
 if(!G.trp)G.trp=registered(G.atk);const reg=G.trp.findIndex(q=>Math.hypot(q.x-x,q.z-z)<220);
 if(own)radio(G,(kind==='he'?'the guns will fire for you on ':'smoke is coming down in front of ')+(reg<0?e&&e.type!=='TEAM'?'those '+tankName(G,e)+'s':'that launcher':'target '+(reg+1))+(kind==='he'?'. Keep them in sight.':'.'));else ev(G,'say',{t:'Fire mission, '+(kind==='he'?'HE':'smoke')+', '+(reg<0?(e?tankName(G,e)+'s':'my point')+', '+Math.round(Math.hypot(x-p.x,z-p.z)/100)*100:'target '+(reg+1)+(e?', '+tankName(G,e)+'s':'')),v:1});
 if(!own&&G.R()<(G.N.guns?G.N.guns.no:[0,.12,.22])[G.level]){G.mission={kind,t:7,no:true};return true}
 const t=(kind==='he'?rnd(G,22,32):rnd(G,14,20))*(reg<0?1:.55)+(G.N.guns?G.N.guns.slow*(reg<0?1:.55):0);
 // the fire support team leads a moving target; smoke goes down short of it, between you
 if(e&&kind==='he'){x=e.x+e.vx*t*.8;z=e.z+e.vz*t*.8}else if(e){x=e.x+(p.x-e.x)*.2;z=e.z+(p.z-e.z)*.2}
 G.mission={kind,x,z,t,shot:false,e:kind==='he'?e:null};G.fs[kind]--;return true}
function seenNow(G){const p=eye(G),W=up(G).filter(w=>w.up),P=pals(G).filter(w=>w.h>.9);return G.en.filter(e=>fighting(e)&&!e.fk&&!aloft(e)&&(G.h>.9&&los(G,p,topOf(e))||W.some(w=>range(w,e)<2600&&los(G,wingTop(w),topOf(e)))||P.some(w=>los(G,palEye(w),topOf(e)))))}
function staff(G,dt){if(G.L.range||G.over||G.hold||G.prep>0||G.jam>0||(G.stT=(G.stT||0)-dt)>0)return;G.stT=1;const p=eye(G),vis=seenNow(G);
 if(G.bigN>0&&!(G.bigR>G.time)&&big(G)&&!G.cas&&!G.lift&&G.time>25){const crowd=e=>vis.filter(o=>Math.abs(o.x-e.x)<170&&Math.abs(o.z-e.z)<110).length,lim=G.N.hedge?240:470,late=G.massT&&G.time-G.massT>45||G.time>420,L=vis.filter(e=>range(p,e)>lim&&!up(G).concat(pals(G)).some(w=>range(w,e)<lim*.62)&&!third(G).some(n=>range(n,e)<330)).sort((a,b)=>crowd(b)-crowd(a)),e=L[0];
  if(e&&!((G.aaDue||aaa(G))&&G.time-G.massT<150)&&crowd(e)>=(late?2:G.N.hedge?3:G.atk&&!G.counter?5:4)&&callAir(G,e.x,e.z,e,true))return}
 if(G.mission||G.time<(G.stF||0)||G.fs.he<=0&&G.fs.sm<=0)return;if(!G.trp)G.trp=registered(G.atk);
 const back=G.move&&!G.atk&&G.move.z-G.z>60||(!G.mob||!G.gun)&&!G.smoked,near=vis.slice().sort((a,b)=>range(p,a)-range(p,b))[0];
 if(back&&near&&G.fs.sm>0&&range(p,near)<1500&&callFire(G,'sm',near.x,near.z,near,true)){if(!G.mob||!G.gun)G.smoked=true;G.stF=G.time+15;return}
 if(G.fs.he<=0)return;const tm=G.inf.find(t=>!t.dead&&t.found&&t.shots>0&&!(t.supp>0)&&range(p,t)>COAX),far=(e,d)=>range(p,e)>d&&!up(G).concat(pals(G)).some(w=>range(w,e)<230)&&!third(G).some(n=>range(n,e)<230);
 let best=null,bs=0;for(const e of vis){if(!far(e,400))continue;const n=vis.filter(o=>range(o,e)<130).length,t=G.trp.some(q=>Math.hypot(q.x-e.x,q.z-e.z)<220);if(n<(G.level>1&&!t?3:2)&&!(t&&G.level<2&&G.time>240))continue;const s=n+(t?1.5:0)+(e===G.gs.e?.5:0);if(s>bs){bs=s;best=e}}
 const e=best||tm&&far(tm,210)&&!vis.length&&tm;if(e&&callFire(G,'he',e.x,e.z,e,true))G.stF=G.time+(G.level>1?70:30)}
function support(G,dt){staff(G,dt);const m=G.mission;if(!m)return;m.t-=dt;
 if(m.no){if(m.t<=0){G.mission=null;radio(G,'guns are tied up, negative your mission.')}return}
 if(!m.shot&&m.t<=5){m.shot=true;if(m.e&&!m.e.dead&&(m.e.type==='TEAM'||m.e.vs>=1||seenNow(G).includes(m.e))){m.x=m.e.x+m.e.vx*4;m.z=m.e.z+m.e.vz*4}radio(G,'shot, over.')}
 if(m.t>0)return;G.mission=null;ev(G,'say',{t:'Splash!',v:1});
 if(m.kind==='sm'){G.smoke.push({x:m.x,z:m.z,r:90,t:45});ev(G,'splash',{x:m.x,z:m.z});return}
 for(let i=0;i<8;i++)ev(G,'boom',{x:m.x+rnd(G,-60,60),z:m.z+rnd(G,-60,60),s:1.7});ev(G,'splash',{x:m.x,z:m.z});
 let k=openIce(G,m.x,m.z,58),d=0;const sunk=k;for(const e of G.en){if(e.dead||aloft(e))continue;const r=Math.hypot(e.x-m.x,e.z-m.z);if(r>160)continue;e.acq=0;e.lay=0;e.fix=null;e.tw=null;e.supp=35;e.reload=Math.max(e.reload,0)+10;if(r>(G.N.guns?G.N.guns.r:90))continue;
  const q=G.R(),bmp=e.type==='BMP',ice=0;
  if(q<(bmp?.45:.13)){kill(G,e,false);k++}else if(q<(bmp?.68:.42)+ice){if(disable(G,e,'m'))d++}else if(q<(bmp?.85:.62)+ice){if(disable(G,e,'f'))d++}}
 for(const e of G.inf){if(e.dead)continue;const u=Math.hypot(e.x-m.x,e.z-m.z);if(u<(G.N.guns?G.N.guns.r:90)&&G.R()<.75){teamDown(G,e,boss(G)+': that finished the missile team');k++}else if(u<200)e.supp=Math.max(e.supp,50)}
 radio(G,sunk?'end of mission. The ice has gone, and '+sunk+(sunk>1?' of them':' of them')+' with it.':G.water&&G.water.length&&G.water[G.water.length-1].t===G.time?'end of mission. The ice is open there. Nobody is crossing that.':k||d?'end of mission, '+(k?k+' burning':'')+(k&&d?', ':'')+(d?d+' damaged':'')+'.':'end of mission, heads down but no kills.')}
// ---------- helicopters, and the infantry with shoulder-fired missiles who make them leave ----------
// One rule for both sides: he must hang in the air, in view, while his missile flies. The longer he hangs there, the likelier somebody on the ground gets him
const side=(G,q)=>{const a=wrap(bearing(eye(G),q)-G.hdg);return Math.abs(a)<.35?'to your front':a>0?'on your left':'on your right'};
function heliDown(G,h,t){h.dead=true;h.phase='fall';h.sam=null;each(G,()=>{for(const m of G.missiles)if(m.e===h)m.done=true;G.missiles=G.missiles.filter(m=>!m.done);if(G.gs.e===h)nextTarget(G)});ev(G,'say',{t,v:1});ev(G,'boomair',{h})}
// a missile team on the ground: chance per second once he has been hanging there a while
function sam(G,h,dt,rate,fx,fz){if(h.sam){h.sam.t+=dt;if(h.sam.t>=h.sam.tof){const miss=h.phase==='out'&&h.alt<9||G.R()>.55;h.sam=null;return miss?'miss':'hit'}return null}
 if(h.nsam<3&&G.R()<rate*dt){h.nsam++;const r=Math.hypot(h.x-fx,h.z-fz);h.sam={t:0,tof:1.2+r/550,x:fx,z:fz};return'launch'}return null}
// the lowest height at which he can see the place
function rise(from,to,max){for(const a of[10,16,24,34,46,max])if(los(null,{x:from.x,y:H(from.x,from.z)+a+2,z:from.z},to,true))return a;return 0}
// an aircraft that comes for one of you keeps to him
const prey=(G,o,n)=>{if(!G.seats)return 0;if(o&&o.foc!=null&&fit(G,o.foc))return o.foc;const L=G.seats.map((s,i)=>i).filter(i=>fit(G,i));return L.length?L[(o?0:n||0)%L.length]:G.sat};
function sky(G,dt){if(G.L.range)return;inSeat(G,prey(G,G.heli,G.heliN),()=>helis(G,dt),true);lifts(G,dt)}
function helis(G,dt){const p=eye(G);let h=G.heli;
 // theirs
 if(!h&&AIR[G.nat][0]&&G.heliN<(G.level?G.N.heliMax||1:0)&&G.time>G.heliT&&!G.jet&&!G.hold&&!G.move){const me={x:G.x,y:H(G.x,G.z)+2.6,z:G.z};let best=null,bs=-1e9;
  for(let i=0;i<50;i++){const x=clamp(G.x+(G.R()<.5?-1:1)*rnd(G,150,1000),-1150,3150),z=G.z-rnd(G,1800,2500),a=z>-4150?rise({x,z},me,60):0;if(!a)continue;const sc=-a+(forest(x,z)?14:0)+G.R()*12;if(sc>bs){bs=sc;best={x,z,a}}}
  if(best){G.heliN++;h=G.heli={type:'HELO',id:'air'+G.heliN,name:AIR[G.nat][0][0],v:AIR[G.nat][0][1],x:best.x,z:best.z,alt:2,top:best.a,phase:'in',t:rnd(G,9,13),on:0,shots:0,nsam:0,vx:0,vz:0,dead:false};if(G.seats)h.foc=G.sat;
   G.alert={x:h.x,z:h.z,r:Math.round(range(p,h)/100)*100,band:0,sec:0,t:G.time,heli:true};radio(G,'helicopter, '+side(G,h)+', low. He is looking for us!')}else G.heliT=G.time+20}
 if(h){h.t-=dt;
  if(h.phase==='fall'){h.alt-=dt*11;h.x+=dt*6;if(h.alt<=0){ev(G,'boom',{x:h.x,z:h.z,s:2.2});G.heli=null;G.heliT=G.time+rnd(G,110,170)/(G.level<2?Math.min(2,G.N.heliMax||1):G.N.heliMax||1)}}
  else if(h.phase==='in'){h.alt=h.t<3?h.top*(1-Math.max(0,h.t)/3)+2:2;if(h.t<=0){h.phase='aim';h.t=rnd(G,4,6)}}
  else if(h.phase==='out'){h.alt=Math.max(1,h.alt-dt*9);if(h.t<=0){G.heli=null;G.heliT=G.time+rnd(G,110,170)/(G.level<2?Math.min(2,G.N.heliMax||1):G.N.heliMax||1)}}
  else{h.on+=dt;if(G.alert&&G.alert.heli)G.alert.t=G.time;const leave=t=>{h.phase='out';h.t=6;if(G.gs.e===h)cancel(G);if(t)radio(G,t)};
   if(h.phase==='aim'&&h.t<=0){const seesMe=G.h>.6&&!ghost(G)&&los(G,topOf(h),p),ws=up(G).filter(w=>!ghostW(G,w)&&los(G,topOf(h),wingTop(w)));
    if(seesMe&&mslOk(G)&&(!ws.length||G.R()<.6)){h.phase='guide';h.t=range(p,h)/h.v+.6;h.shots++;G.missiles.push({e:h,t:0,tof:range(p,h)/h.v});ev(G,'flash',{e:h});tell(G,'missile from the helicopter! Smoke, or get down!')}
    else if(ws.length){h.phase='guide';h.w=ws[Math.floor(G.R()*ws.length)];h.t=range(h.w,h)/h.v;h.shots++;ev(G,'flash',{e:h});ev(G,'say',{t:'He is firing at '+h.w.id})}
    else{h.t=2;if(h.on>20)leave('helicopter has lost us. He is breaking off.')}}
   else if(h.phase==='guide'&&h.t<=0){if(h.w){if(!h.w.dead&&los(G,topOf(h),wingTop(h.w))&&G.R()<.5)hitWing(G,h.w);else ev(G,'say',{t:h.w.id+': missed us'});h.w=null}if(h.shots>=(G.level>1?3:2))leave('helicopter is breaking off.');else{h.phase='aim';h.t=rnd(G,3,5)}}
   if(!h.dead&&h.phase!=='out'||h.sam){const q=sam(G,h,dt,(h.on>5&&carried(G)?.055:0)+(G.aag&&!G.aag.dead&&G.aag.at&&h.on>2?.045:0),G.x+(h.x>G.x?90:-90),G.z+160);if(q==='launch')radio(G,'air defence team has launched!');else if(q==='hit')heliDown(G,h,boss(G)+': splash! The air defence team got him!');else if(q==='miss'&&h.phase!=='out'&&G.R()<.6)leave('that scared him off.')}}}}
 // yours
function lifts(G,dt){ if(G.aaSay&&G.time>G.aaSay){G.aaSay=0;if(G.en.some(e=>e.aa&&!e.dead&&!e.fk))radio(G,'there is a '+aaName(G)+' behind their tanks. Nothing of ours can fly here until it is gone.')}shilka(G,dt);const l=G.lift;if(!l)return;l.t-=dt;const net=l.name;
 if(l.phase==='fall'){l.alt-=dt*11;if(l.alt<=0){ev(G,'boom',{x:l.x,z:l.z,s:2.2});G.lift=null}return}
 if(l.phase==='in'){if(l.t<=0){if(l.e&&fighting(l.e)){l.tx=l.e.x;l.tz=l.e.z}{const q=bunch(G,l.tx,l.tz,600,220,220,0);if(q){l.tx=q.x;l.tz=q.z}}let best=null,bs=-1e9;const aim={x:l.tx,y:H(l.tx,l.tz)+2.4,z:l.tz};
   for(let i=0;i<110;i++){const w=i<50?480:820,x=clamp(G.x+(i%2?-1:1)*rnd(G,140,w),-1150,3150),z=Math.min(2350,G.z+rnd(G,i<50?20:-60,320)),a=rise({x,z},aim,i<50?60:110);if(!a)continue;const sc=-a+G.R()*8;if(sc>bs){bs=sc;best={x,z,a}}}
   if(!best){G.lift=null;G.bigN++;ev(G,'say',{t:net+': cannot get eyes on it. Give me a better one.',v:1});return}
   Object.assign(l,{x:best.x,z:best.z,alt:2,top:best.a,phase:'up',t:3});ev(G,'say',{t:net+': on station, popping up',v:1})}return}
 if(l.phase==='up'){l.alt=l.top*(1-Math.max(0,l.t)/3)+2;if(l.t<=0){l.phase='fire';l.t=1.5;l.n=0}return}
 if(l.phase==='out'){l.alt=Math.max(1,l.alt-dt*9);if(l.t<=0)G.lift=null}
 else{l.on+=dt;
  if(l.phase==='fire'){if(l.m){l.m.t-=dt;if(l.m.t<=0){const e=l.m.e;l.m=null;if(!e.dead){if(los(G,topOf(l),topOf(e))&&G.R()<.72){kill(G,e,false);l.k++;for(const o of alive(G))if(Math.hypot(o.x-e.x,o.z-e.z)<250)o.shock=Math.max(o.shock||0,10);ev(G,'say',{t:net+': hit! He is burning',v:1})}else ev(G,'say',{t:net+': miss'})}{const o=G.en.filter(o=>o!==e&&fighting(o)&&Math.hypot(o.x-e.x,o.z-e.z)<330&&los(G,topOf(l),topOf(o))).sort((a,b)=>range(a,e)-range(b,e))[0];if(o&&G.R()<.55){kill(G,o,false);l.k++;ev(G,'say',{t:net+': his partner has one too'})}}l.t=.8}}
   else if(l.t<=0){const e=l.n<6&&G.en.filter(e=>fighting(e)&&Math.hypot(e.x-l.tx,e.z-l.tz)<750&&los(G,topOf(l),topOf(e))).sort((a,b)=>Math.hypot(a.x-l.tx,a.z-l.tz)-Math.hypot(b.x-l.tx,b.z-l.tz))[0];
    if(e){l.n++;l.m={e,t:range(l,e)/l.v,tof:range(l,e)/l.v}}else if(l.n<6&&(l.hop=(l.hop||0)+1)<4){l.phase='in';l.t=4;l.alt=0;ev(G,'say',{t:net+': shifting for a better look'})}else{l.phase='out';l.t=6;ev(G,'say',{t:net+': breaking off. '+(l.k?l.k+' burning.':'No joy.'),v:1})}}}
  const front=lead(G),q=sam(G,l,dt,(l.on>45?.05:l.on>16?.012:0)*(rides(G)?1:0),l.tx+60,Math.min(front>-9000?front-60:l.tz,l.z-300));
  if(q==='launch')ev(G,'say',{t:net+': missile, missile! Breaking!',v:1});else if(q==='hit'){l.m=null;l.dead=true;l.phase='fall';ev(G,'boomair',{h:l});radio(G,'they got the helicopter. He is down.')}else if(q==='miss'&&l.phase!=='out'){l.m=null;l.phase='out';l.t=6;ev(G,'say',{t:net+': that was close. We are leaving',v:1})}}}
function callAir(G,x,z,e,own){const b=big(G),no=t=>{if(!own)ev(G,'say',{t,v:1});return false};if(G.over||G.L.range||!b)return false;if(G.cas||G.lift)return false;if(G.jam>0)return no('Loader: nothing but noise. I cannot raise them.');if(G.bigR>G.time)return no(boss(G)+': the ships are shifting fire. Ask me again in a minute');if(G.bigN<=0)return no(boss(G)+': you have had yours. There is nothing more to send');
 const p=eye(G),d=Math.hypot(x-p.x,z-p.z),lim=G.N.hedge?230:450;if(d<lim||up(G).concat(pals(G)).some(w=>Math.hypot(w.x-x,w.z-z)<lim*.62))return no(boss(G)+': too close to our own, negative');if(third(G).some(n=>Math.hypot(n.x-x,n.z-z)<330))return no(boss(G)+': the Iranians are in there. Negative');
 G.bigN--;G.bigNow=b;if(G.N.bigs){G.bigC=(G.bigC||0)+1;G.bigR=G.time+(G.N.sea?95:120)}const t=rnd(G,32,42);if(e&&!e.dead){x=e.x+e.vx*t*.6;z=e.z+e.vz*t*.6}G.bigAt=G.time;if(!own)ev(G,'say',{t:b[0]+', '+(e?tankName(G,e)+'s':'my point')+', '+Math.round(d/100)*100+'. Everything you have!',v:1});
 if(b[1]==='h'){G.lift={type:'LIFT',name:b[0],v:b[2],tx:x,tz:z,e:e&&!e.dead?e:null,x:G.x,z:G.z+300,alt:0,phase:'in',t,on:0,nsam:0,k:0,n:0,m:null,dead:false}}
 else G.cas={phase:'in',t,tof:t,x,z,name:b[3]||b[0],who:b[0],mode:b[1]==='s'?'s':b[2],pass:1,k:0};
 radio(G,b[0]+(b[1]==='s'?' will fire for you, forty seconds. Keep them in sight, and your heads down.':b[1]==='h'?' are coming up behind you, half a minute.':' are rolling in, half a minute.'));return true}
// the middle of the thickest bunch of vehicles near a place, seen from above or by the man correcting the guns
function bunch(G,x,z,far,rx,rz,lead){const L=G.en.filter(e=>!e.dead&&!e.fk&&!aloft(e)&&Math.hypot(e.x-x,e.z-z)<far);let best=null,bn=0;for(const a of L){const x0=a.x+a.vx*lead,z0=a.z+a.vz*lead,q=L.filter(e=>Math.abs(e.x+e.vx*lead-x0)<rx&&Math.abs(e.z+e.vz*lead-z0)<rz);if(q.length>bn){bn=q.length;best={x:q.reduce((s,e)=>s+e.x+e.vx*lead,0)/bn,z:q.reduce((s,e)=>s+e.z+e.vz*lead,0)/bn,n:bn}}}return best}
// ---------- jets ----------
// A pilot at 400 knots has a few seconds to find you, and a ridge does not hide you from above. He finds dust and muzzle smoke.
// So: first keep still. If he has picked you, what helps depends on what he does. Guided missile: he needs a clear view, give him smoke.
// Rockets or bombs: they fall along the line he is flying, and he leads a moving tank, so wait until he is committed and then get off that line
const under=(G,q)=>G.smoke.some(s=>Math.hypot(s.x-q.x,s.z-q.z)<s.r+12),canopy=q=>forest(q.x,q.z)||[[14,0],[-14,0],[0,14],[0,-14]].filter(([a,b])=>forest(q.x+a,q.z+b)).length>1;
const STRIP={r:16,c:20,b:20};
function offLine(j,q){const dx=q.x-j.x,dz=q.z-j.z;return{lat:dx*Math.cos(j.a)-dz*Math.sin(j.a),lon:dx*Math.sin(j.a)+dz*Math.cos(j.a)}}
function fromAbove(G,src){G.hits++;ev(G,'hit',{area:'roof'});const q=G.R();if(q<(G.level<2?.08:.2))return lose(G,src+' It came through the roof.');if(q<.48)return mkill(G);if(q<.8)return fkill(G,'the blast took the sights');crew(G,pick(G,[['tc',.3],['gunner',.3],['loader',.4]]),src)}
function jets(G,dt){if(G.L.range)return;if(!G.seats)return jetRun(G,dt);inSeat(G,prey(G,G.jet,G.jetN),()=>jetRun(G,dt),!(G.jet&&/^(run|guided)$/.test(G.jet.phase)))}
function jetRun(G,dt){const p={x:G.x,z:G.z},lv=G.level;let j=G.jet;const vx=(G.x-(G.px==null?G.x:G.px))/dt,vz=(G.z-(G.pz==null?G.z:G.pz))/dt;G.px=G.x;G.pz=G.z;
 if(!j){if(G.jetN>=(G.level<2?Math.min(2,G.N.jetMax||1):G.N.jetMax||1)||!lv||G.time<G.jetT||G.hold||G.heli||G.missiles.length||G.arty.some(a=>a.warned)||G.cas&&G.cas.phase==='in'||!JETS[G.nat][0])return;const J=JETS[G.nat][0];G.jetN++;
  j=G.jet={name:J[0],mode:J[1][Math.floor(G.R()*J[1].length)],side:G.R()<.5?-1:1,phase:'look',t:[8,8,7][lv],me:0,pass:1,w:null,x:0,z:0,a:0};if(G.seats)j.foc=G.sat;radio(G,'aircraft, '+(j.side<0?'from the left':'from the right')+', low and fast! Everybody freeze, nobody shoots!');return}
 j.t-=dt;
 if(j.phase==='look'){if(G.move)j.me+=dt*(G.move.dash?1.7:1);if(G.hot>j.seen0)j.me+=3;j.seen0=G.hot;if(under(G,p)||inHill(G))j.cov=true;if(j.t>0)return;
  const cov=canopy(p)?.3:j.cov?.35:1,list=[[{me:1},(.4+j.me)*cov*(ghost(G)?.25:1)],[null,[0,2.8,1.8][lv]]].concat(up(G).map(w=>[w,canopy(w)?.25:.6]));let r=G.R()*list.reduce((a,b)=>a+b[1],0),hit=null;for(const[k,v]of list){if(r<v){hit=k;break}r-=v}
  j.w=hit;j.phase='turn';j.t=3.5;return}
 if(j.phase==='turn'){if(j.t>0)return;
  if(!j.w){if(j.pass<lv){j.pass++;j.side=-j.side;j.phase='look';j.t=6;j.me=0;j.cov=false;radio(G,'he is coming round again. Stay still!')}else{j.phase='out';j.t=2;radio(G,'he is gone. He never saw us.')}return}
  const q=j.w.me?p:j.w;j.x=q.x;j.z=q.z;j.a=j.side*rnd(G,.12,.7);
  if(!j.w.me){j.phase='wing';j.t=6;radio(G,'he is going for '+j.w.id+'!');return}
  if(j.mode==='g'){j.phase='guided';j.t=j.tof=rnd(G,8,9.5);tell(G,'missile off the jet, and he is guiding it at you! Smoke!')}
  else{j.phase='run';j.t=8.5;j.lock=4.4;tell(G,'he is rolling in on you, '+(Math.abs(j.a)<.25?'straight ahead':j.a>0?'from the left front':'from the right front')+'. Wait until he commits!')}return}
 if(j.phase==='wing'){if(j.t>0)return;const w=j.w;ev(G,'strip',{x:w.x,z:w.z,a:j.a,k:j.mode});if(!w.dead){if(G.R()<(under(G,w)||canopy(w)?.1:.32))hitWing(G,w);else ev(G,'say',{t:w.id+': that was close! Still here',v:1})}return away(G,j)}
 if(j.phase==='run'){if(!j.on){j.x=G.x;j.z=G.z;if(j.t<=j.lock){j.on=true;const sd=(under(G,p)?30:canopy(p)?16:2.5)+Math.hypot(vx,vz)*1.6,g=()=>Math.sqrt(-2*Math.log(1-G.R()*.9999))*Math.cos(6.2832*G.R())*sd;j.x=G.x+vx*j.t+g();j.z=G.z+vz*j.t;ev(G,'say',{t:'He is committed. '+(G.move?'HALT, let it go past!':'BREAK!'),v:1})}}
  if(j.t>0)return;ev(G,'strip',{x:j.x,z:j.z,a:j.a,k:j.mode});const{lat,lon}=offLine(j,p),w=STRIP[j.mode],d=Math.abs(lat),src={r:'Rockets and cannon from a ',c:'Cluster bombs from a ',b:'Bombs from a '}[j.mode]+j.name+' found you.';G.jetR=(G.jetR||0)+1;
  if(d<w&&Math.abs(lon)<95){G.jetH=(G.jetH||0)+1;if(d<w*.5)fromAbove(G,src);else fragments(G,src);if(down(G))return away(G,j)}else ev(G,'say',{t:'It went past us!',v:1});
  for(const u of up(G)){const o=offLine(j,u);if(Math.abs(o.lat)<w*.7&&Math.abs(o.lon)<95&&G.R()<.4)hitWing(G,u)}if(pals(G).length)inSeat(G,1-G.sat,()=>{const o=offLine(j,G);if(Math.abs(o.lat)<w*.7&&Math.abs(o.lon)<95&&G.R()<.4)fragments(G,src)});return away(G,j)}
 if(j.phase==='guided'){j.x=G.x;j.z=G.z;if(j.t>0)return;G.jetR=(G.jetR||0)+1;const smoke=under(G,p),wreck=!G.move&&G.time-G.hot>9&&G.en.concat(G.plt).some(e=>e.dead&&Math.hypot(e.x-G.x,e.z-G.z)<170);
  const ph=.88*(smoke?.07:1)*(canopy(p)?.55:1)*(wreck?.5:1);if(G.R()<ph){G.jetH=(G.jetH||0)+1;ev(G,'boom',{x:G.x,z:G.z,s:1});fromAbove(G,'A guided missile from a '+j.name+' found you.');if(down(G))return away(G,j)}
  else{ev(G,'boom',{x:G.x+rnd(G,18,30)*(G.R()<.5?-1:1),z:G.z-rnd(G,10,30),s:1.2});ev(G,'say',{t:smoke?'It lost us in the smoke!':wreck?'It went for the burning one!':'It missed!',v:1})}return away(G,j)}
 if(j.phase==='out'&&j.t<=0){if(j.sam)ev(G,'say',{t:boss(G)+': air defence got him. He is down behind the hill',v:1});G.jet=null;G.jetT=G.time+rnd(G,120,200)/(G.level<2?Math.min(2,G.N.jetMax||1):G.N.jetMax||1)}}
function away(G,j){j.phase='out';j.t=5;j.sam=G.R()<(G.nat==='ws'?.65:.3)}
// yours: overhead for a minute, use them or lose them. They too see what moves in the open, and little of what is dug in, in trees or under smoke
// the big call, on its way and arriving
function caught(G,c,rx,rz,pt,pb,max){let k=0;for(const e of G.en.filter(e=>fighting(e)&&Math.abs(e.x-c.x)<rx&&Math.abs(e.z-c.z)<rz).sort((a,b)=>Math.hypot(a.x-c.x,a.z-c.z)-Math.hypot(b.x-c.x,b.z-c.z)).slice(0,max)){
  const p=(SOFT()||isHedge()?.6:e.col?.62:1)*(e.type==='BMP'?pb:pt)*(e.def?.55:1)*(under(G,e)?.4:1)*(nearWood(e.x,e.z)?.7:1),q=G.R();if(q<p){kill(G,e,false);k++}else if(q<p+.22)disable(G,e,G.R()<.6?'m':'f');if(!e.dead){e.supp=Math.max(e.supp||0,14);e.shock=Math.max(e.shock||0,9);e.acq=0;e.lay=0;e.fix=null}}
 for(const t of G.inf)if(!t.dead&&Math.abs(t.x-c.x)<rx&&Math.abs(t.z-c.z)<rz){if(G.R()<.6)teamDown(G,t,boss(G)+': the missile team was under that');else t.supp=30}
 c.k+=k;G.casK=(G.casK||0)+k;return k}
function strikes(G,dt){if(G.L.range)return;const c=G.cas;if(!c)return;c.t-=dt;
 if(c.phase==='out'){if(c.t<=0){G.cas=null;radio(G,(c.who||c.name)+': '+(c.k>2?'that is '+c.k+' burning.':c.k?c.k+' burning.':c.any?'on target, but nothing burning.':'there was nobody under it.'))}return}
 const near=()=>bunch(G,c.x,c.z,c.mode==='s'?500:480,c.mode==='s'?170:150,c.mode==='s'?100:60,c.mode==='s'?4:1);
 if(c.phase==='fall'){while(c.q.length&&c.q[0].t>=c.t){const b=c.q.shift();ev(G,'boom',{x:b.x,z:b.z,s:1.5});if(b.hit)c.k+=openIce(G,b.x,b.z,46);if(b.hit)caught(G,c,190,120,.34,.55,12)}if(c.t<=0){c.phase='out';c.t=1.5}return}
 if(!c.fix&&c.t<=(c.mode==='s'?7:c.mode==='g'?4.2:3)){c.fix=true;const q0=near(),q=q0&&seenNow(G).some(e=>Math.hypot(e.x-q0.x,e.z-q0.z)<320)?q0:null;if(q0&&!q&&c.pass<2)radio(G,'nobody can see them now. It will go in on the last place we had.');c.any=!!q;if(q){c.x=q.x;c.z=q.z}if(c.mode==='g'){c.two=G.en.filter(e=>fighting(e)&&!e.fk&&!aloft(e)&&Math.hypot(e.x-c.x,e.z-c.z)<260).sort((a,b)=>Math.hypot(a.x-c.x,a.z-c.z)-Math.hypot(b.x-c.x,b.z-c.z)).slice(0,2).map(e=>({id:e.id,x:e.x,z:e.z}));if(c.two.length)radio(G,'Mavericks away.')}if(c.mode==='s')radio(G,'rockets and shells on the way. Watch this.'.replace('rockets and shells',/guns|battery|regiment|fleet/i.test(c.who+c.name)?'shells':'rockets'))}
 if(c.t<=2&&c.mode!=='s'&&!c.aa){c.aa=1;const a=aaa(G);if(a&&Math.hypot(a.x-c.x,a.z-c.z)<1900&&G.R()<(G.level<2?.55:.85)){ev(G,'boomair',{h:{x:c.x-c.t*205*.8,z:c.z,alt:80}});G.lostAir=(G.lostAir||0)+1;radio(G,'the '+aaName(G)+' got one of them. The others are going home.');G.cas=null;return}}
 if(c.t<=2.2&&c.mode!=='s'&&(G.N.sea&&G.atk||G.N.foeAir)&&!c.ad){c.ad=1;const q=G.N.foeAir?[0,.15,.35][G.level]:[0,.12,.28][G.level]*(G.bp>1?1:.6);if(G.R()<q){const down=G.R()<.4;if(down)ev(G,'boomair',{h:{x:c.x+c.t*205*.8,z:c.z,alt:90}});radio(G,down?'one of the '+(c.who||c.name)+' is hit. He is out, I can see the parachute. The others are breaking off.':c.who+(G.N.foeAir?' are breaking off. There are fighters all over them.':' are breaking off. Too many missiles coming up from the hill.'));G.cas=null;return}}
 if(c.t>0)return;
 if(c.mode==='s'){c.phase='fall';c.t=5;c.q=[];for(let i=0;i<34;i++){const N1=c.name==='Naval guns';c.q.push({t:5-i*.145,x:c.x+rnd(G,-190,190)*(N1?1.6:1),z:c.z+rnd(G,-115,115)*(N1?1.7:1),hit:N1?i===17:i===8||i===17||i===27})};return}
 if(c.mode==='g'){for(const q of c.two||[]){const e=G.en.find(e=>e.id===q.id);if(!e||e.dead){ev(G,'boom',{x:q.x,z:q.z,s:1.1});continue}ev(G,'boom',{x:e.x,z:e.z,s:1.3});const t=G.R();if(t<(under(G,e)?.35:.78)){kill(G,e,false);c.k++;G.casK=(G.casK||0)+1}else if(t<.92)disable(G,e,'m')}for(const e of G.en)if(!e.dead&&Math.hypot(e.x-c.x,e.z-c.z)<200)e.supp=Math.max(e.supp||0,8)}
 else{ev(G,'strip',{x:c.x,z:c.z,a:Math.PI/2,k:c.mode});caught(G,c,190,70,c.mode==='b'?.52:.62,.8,8)}
 if(c.pass<2&&!(rides(G)&&G.R()<.25)){c.pass++;c.t=9.5;c.fix=false;c.mode=c.mode==='g'?'c':c.mode;radio(G,'one is through. The other is running in behind him.')}else{c.phase='out';c.t=5;if(c.pass<2)radio(G,'missiles coming up at us. We are leaving.')}}
// ---------- infantry with anti-tank missiles ----------
// Two or three men and a tripod in a wood edge or a fold. You do not see them until they fire, and then you see where from.
// They must keep the sight on you for the whole flight, so anything that makes them duck saves you: machine gun, high explosive, artillery, smoke, or a ridge
const nearWood=(x,z)=>[[0,0],[35,0],[-35,0],[0,35],[0,-35]].some(([a,b])=>forest(x+a,z+b));
const from=(G,e)=>(nearWood(e.x,e.z)?'from the trees, ':'from the ground, ')+side(G,e);
function footSpot(G,near){const A=FOOT[G.nat][0],p=eyeAt(G,G.x,G.z,1.9),front=G.atk&&!G.counter?POS[G.obj]+(G.N.hedge?60:140):lead(G)+(G.N.hedge?90:260);let best=null,bs=-1e9;if(front<-9000)return null;
 for(let i=0;i<110;i++){const a=rnd(G,-.9,.9),d=G.N.hedge?rnd(G,110,300):rnd(G,620,Math.min(1900,A[2]-60)),x=near?near.x+rnd(G,-190,190):G.x+Math.sin(a)*d,z=near?near.z+rnd(G,-190,120):G.z-Math.cos(a)*d,r=Math.hypot(x-G.x,z-G.z);if(r<(G.N.hedge?90:560)||r>A[2]||z>front||CT&&(solidAt(x,z)||!inCity(x,z))||x<-1150||x>3150||z<-4100||near&&Math.hypot(x-near.x,z-near.z)<70)continue;
  if(!los(G,p,{x,y:H(x,z)+1.1,z},true))continue;const sc=(nearWood(x,z)?6:0)+Math.abs(a)-Math.abs(r-900)/300+G.R()*3;if(sc>bs){bs=sc;best={x,z}}}return best}
// yours stand two behind the platoon. While one lives you have missile teams, fresh missiles and men watching the sky; in an attack their infantry deals with launchers. Theirs work the same way
const menDown=G=>!!G.N.air&&G.time>(G.men||1e9),mounted=G=>!!G.N.nbc,carried=G=>!G.cars||G.cars.some(c=>!c.dead),rides=G=>G.en.some(e=>e.type==='BMP'&&!e.trk&&!e.dead&&!e.fk);
const ESC={mc:'Drifter',er:'Nebri',et:'Nisir',sg:'Merlion',no:'Jerv',my:'Seladang',bm:'Dahme',ma:'Atlas',vd:'Lena',ws:'Smara',sn:'Gator',sz:'Neva',us:'Blue',uk:'Three-One',de:'Dachs',dd:'Falke',fr:'Vert',cz:'Sokol',at:'Falke',hu:'Bodza',sb:'Neva',su:'Neva',sr:'Neva',dk:'Ravn',pl:'Wisla',se:'Tore',sv:'Neva',bg:'Rila',tr:'Kartal',yu:'Soko',it:'Grifo',be:'Bever',il:'Barak',sy:'Saqr',kw:'Saqr',iq:'Nasr',ly:'Saqr',td:'Faucon',za:'Bravo',fa:'Jagua',cu:'Mambi',cl:'Condor',ar:'Halcon',vj:'Baaz',pt:'Shahin',bj:'Changcheng',mg:'Neva',cn:'Songhua',so:'Neva',jp:'Hayabusa',sj:'Neva',rok:'Maehwa',nk:'Songgol'};
function carHit(G,c){c.dead=true;ev(G,'boom',{x:c.x,z:c.z,s:1.4});ev(G,'say',{t:carried(G)?c.id+' is burning. The infantry got out':'Both carriers are gone. No more missiles, and nobody watching the sky',v:1})}
// a tracked vehicle goes where its hull points. It swings first, and gets up to speed only as it comes round. back: it reverses rather than turn its tail to the enemy. s: +1 for yours, whose nose is at -z, -1 for theirs
function drive(o,dx,dz,v,dt,back,s,rate){const k=back?-s:s,want=Math.atan2(-dx*k,-dz*k);o.hd=wrap((o.hd||0)+clamp(wrap(want-(o.hd||0)),-dt*(rate||.75),dt*(rate||.75)));const g=clamp(1-(Math.abs(wrap(want-o.hd))-.12)/.5,0,1),q=v*g*dt*k;o.x-=Math.sin(o.hd)*q;o.z-=Math.cos(o.hd)*q;return g}
const face=(o,dt)=>{o.hd=(o.hd||0)-clamp(o.hd||0,-.5*dt,.5*dt)};
// a machine gun does nothing to another carrier. Only these have a cannon
const CANNON={us:1,de:1,my:1,fa:1,su:1,sb:1,dd:1,sy:1,sz:1,mg:1,so:1,pl:1,sr:1,bg:1,bm:1,sv:1,ws:1,ly:1};
function carriers(G,dt){if(G.L.range)return;
 if(!G.cars&&G.atk&&G.N.sea){const L=(G.amt||[]).filter(a=>!a.dead);if(L.length&&(G.aboard||G.prep>0||G.time<150&&L.filter(a=>a.go<=0).length<Math.min(2,L.length)))return;const ok=L.filter(a=>!atSea(a.x,a.z)).sort((a,b)=>Math.abs(a.x-G.x)-Math.abs(b.x-G.x)).slice(0,2);if(ok.length){G.amt=G.amt.filter(a=>!ok.includes(a));ok.sort((a,b)=>a.x-b.x);G.cars=ok.map((a,i)=>({id:(ESC[G.nat]||'Bravo')+'-'+(i+1),car:true,x:a.x,z:a.z,o:ok.length<2||i?150:-150,dead:false,t:0,hdg:0,hd:0,up:false,p:4+i*5,f:3}))}}
 if(!G.cars){const xs=G.plt.map(w=>w.dx).concat(0);G.cars=(G.N.hedge?[-150,140]:[Math.max(-330,Math.min(...xs)-95),Math.min(330,Math.max(...xs)+95)]).map((o,i)=>({id:(ESC[G.nat]||'Bravo')+'-'+(i+1),car:true,x:G.x+o,z:G.z+(G.N.hedge||G.atk?95:30),o,dead:false,t:0,hdg:0,up:false,p:4+i*5,f:3}))}if(G.oursM==null)G.oursM=G.oursN;
 const sp=G.split&&G.split.filter(w=>!w.dead),hub=sp&&sp.length?{x:sp.reduce((a,w)=>a+w.x,0)/sp.length,z:sp.reduce((a,w)=>a+w.z,0)/sp.length}:null;
 for(const c of G.cars){if(c.dead)continue;const at=isFwd(G)&&G.pltAt?G.pltAt:hub&&c===G.cars[0]?hub:G,tx=clamp(at.x+c.o,-1100,3100),near=!G.N.hedge&&!(G.atk&&!G.counter)&&!forest(tx,at.z+25),tz=Math.min(2350,at.z+(near?25:G.atk&&!G.counter?120:95)),d=Math.hypot(tx-c.x,tz-c.z);if(d>30||c.go&&d>4){c.go=true;if(CT){const q=freeNear(tx,tz);if(!c.fit){c.fit=true;const o=freeNear(c.x,c.z);c.x=o.x;c.z=o.z}if(Math.hypot(q.x-c.x,q.z-c.z)<8)c.go=false;else along2(G,c,q.x,q.z,Math.min(10,d),dt,1,1)}else drive(c,...nextTo(c,tx,tz),Math.min(11,d),dt,tz>c.z&&d<260,1);c.hdg=c.hd}else{c.go=false;face(c,dt);c.hdg=c.hd}
  // up for a few seconds to look and shoot, then down behind the crest again
  if((c.p-=dt)<=0){c.up=!c.up&&!G.hold;c.p=c.up?rnd(G,5,8):rnd(G,10,16)}
  if(c.up&&!c.go&&!G.hold&&(c.f-=dt)<=0){c.f=1;const p={x:c.x,y:H(c.x,c.z)+2.4,z:c.z},e=(CANNON[G.nat]?alive(G).filter(e=>e.type==='BMP'&&fighting(e)&&range(e,p)<1500):[]).concat(G.inf.filter(t=>t.found&&!t.dead&&!(t.supp>3)&&range(t,p)<1200)).find(e=>los(G,p,topOf(e)));
   if(e){c.f=rnd(G,5,9);ev(G,'pfire',{w:c,e});if(e.type==='TEAM'){e.supp=14;if(G.R()<.25)teamDown(G,e,c.id+': launcher is down')}else if(G.R()<.16*Math.pow(G.K,-.35)){kill(G,e,false);ev(G,'say',{t:c.id+': got their carrier',v:1})}}}
  if((c.t-=dt)<=0){c.t=2;const p={x:c.x,y:H(c.x,c.z)+1.9,z:c.z};if((c.up||c.go||!near)&&G.R()<.05&&alive(G).some(e=>fighting(e)&&!(e.duck>0)&&range(e,p)<1500&&los(G,topOf(e),p)))carHit(G,c)}}
 if(!carried(G)){G.oursN=0;return}
 if(!G.atk&&G.oursN<G.oursM&&(G.stock=(G.stock||0)+dt)>110){G.stock=0;G.oursN++}
 if(G.atk&&!G.counter)for(const t of G.inf)if(t.found&&!t.dead&&!(t.supp>0)&&G.R()<dt*.045&&G.cars.some(c=>!c.dead&&Math.hypot(c.x-t.x,c.z-t.z)<1000)){t.supp=14;if(G.R()<.5)teamDown(G,t,boss(G)+': our infantry has that launcher');else ev(G,'say',{t:'Our infantry is out of the carriers and firing on that launcher'})}}
const mslOk=G=>{if(G.missiles.length)G.mslT=G.time;return G.level>1||G.L.range||G.mslT==null||G.time-G.mslT>38};
function infantry(G,dt){mslOk(G);if(G.L.range)return;if(G.N.nbc){G.inf=[];return} // nobody gets out in this
 const A=FOOT[G.nat],p=eye(G),lv=G.level;G.inf=G.inf.filter(t=>!t.gone);
 if(!mounted(G)&&!rides(G)&&!G.N.air&&G.footN&&!G.noRide&&(!G.atk||G.counter)&&G.wave>=G.L.waves){G.noRide=true;radio(G,'that was the last of their carriers. No more missile teams.')}
 if((rides(G)||menDown(G)&&!G.atk)&&!mounted(G)&&!G.hold&&!G.move&&G.footN<[0,2,5][lv]+(G.N.air&&!G.atk?1:0)+(G.N.militia||G.N.nomis?2:0)&&!G.inf.some(t=>!t.dead)&&(G.footT-=dt)<=0){const q=footSpot(G);G.footT=q?rnd(G,34,66):9;if(q){G.footN++;G.inf.push({type:'TEAM',id:'foot'+G.footN,x:q.x,z:q.z,vx:0,vz:0,found:false,seen:0,told:false,dead:false,supp:0,see:0,idle:0,age:0,shots:0,reload:rnd(G,7,13),m:null})}}
 const back9=G.sat;for(const t of G.inf){if(t.dead||down(G))continue;if(G.seats){sit(G,back9);if(t.foc!=null&&fit(G,t.foc))sit(G,t.foc);else continue}const p=eye(G);t.age+=dt;t.supp=Math.max(0,t.supp-dt);
  if(t.supp>0){t.m=null;t.see=0;for(const m of G.missiles)if(m.e===t&&!m.done){m.done=true;ev(G,'say',{t:'Missile gone wild. They ducked!',v:1})}if(t.found&&G.time-t.seen>40&&G.gs.e!==t)t.found=false;continue}
  // once they have shown themselves, the rest of your platoon has machine guns too
  if(t.found&&!G.hold&&G.time-t.seen>4&&G.R()<dt*.05){const w=up(G).find(w=>w.up&&w.gun&&range(w,t)<1100&&los(G,wingTop(w),topOf(t)));if(w){t.supp=16;if(G.R()<.4)teamDown(G,t,w.id+': launcher is down');else ev(G,'say',{t:w.id+': coax on that launcher, heads down'});continue}}
  t.reload-=dt;const r=range(p,t),sees=G.h>.9&&r<A[0][2]*1.05&&los(G,topOf(t),p);
  if(t.m){t.m.t+=dt;if(t.m.t>=t.m.tof){const w=t.m.w;t.m=null;if(!w.dead){if(w.up&&los(G,topOf(t),wingTop(w))&&G.R()<.55)hitWing(G,w);else ev(G,'boom',{x:w.x+rnd(G,-9,9),z:w.z-rnd(G,6,25),s:.6})}}}
  // a wingman may notice them settling in before they fire
  if(!t.found&&!t.told&&t.age>5&&up(G).length&&G.R()<dt*.028){t.told=true;t.found=true;t.seen=G.time;mark(G,t,true,'TEAM');G.alert={x:t.x,z:t.z,r:Math.round(r/100)*100,band:1,sec:0,t:G.time,team:true};radio(G,'men with a launcher '+(nearWood(t.x,t.z)?'in the trees, ':'on the ground, ')+side(G,t)+', '+Math.round(r/100)*100+'.')}
  if(t.found&&G.time-t.seen>45&&G.gs.e!==t)t.found=false;
  t.see=sees?t.see+dt*(G.h>1.6?1:.55):Math.max(0,t.see-dt*.4);
  if(t.shots>=2&&!t.shifted&&t.reload<14&&!t.m&&!G.missiles.some(m=>m.e===t)&&G.gs.e!==t){const q=footSpot(G,t);t.shifted=true;t.found=false;t.told=false;t.age=0;if(q){t.x=q.x;t.z=q.z}}
  if(t.reload>0||t.m||G.missiles.length||G.jet&&G.jet.phase!=='out'){t.idle=0;continue}
  if(t.shots>=3){t.gone=true;continue}
  const shot=()=>{t.shots++;t.reload=rnd(G,19,28);t.found=true;t.seen=G.time;t.idle=0;mark(G,t,true,'TEAM');ev(G,'flash',{e:t})};
  if(sees&&mslOk(G)&&!tooNear(G,t,r)&&t.see>[0,6,3][lv]&&!(G.move&&!G.move.dash&&G.R()<.5)){shot();G.footS=(G.footS||0)+1;G.missiles.push({e:t,t:0,tof:r/A[0][1]});tell(G,'missile '+from(G,t)+'! Smoke, or get down!');continue}
  const ws=G.R()<dt*.22?up(G).filter(w=>w.up&&range(w,t)<A[0][2]&&los(G,topOf(t),wingTop(w))):[];
  if(ws.length){const w=ws[Math.floor(G.R()*ws.length)];shot();t.m={w,t:0,tof:range(w,t)/A[0][1]};ev(G,'say',{t:w.id+': missile '+from(G,t)+'!',v:1});continue}
  t.idle=sees?0:t.idle+dt;if(t.idle>35&&G.gs.e!==t&&!t.found){t.gone=true;if(!t.shots)G.footN--;G.footT=Math.min(G.footT,14)}}
 sit(G,back9);friendsOnFoot(G,dt,A[1])}
// your own infantry, when you are the one defending: a team somewhere along the ridge, on its own judgement, with three missiles
function friendsOnFoot(G,dt,A){if(!A||G.N.nbc||G.atk&&!menDown(G)||mounted(G))return;if(G.atk&&!G.menS){G.menS=true;G.oursN+=2;radio(G,'the rifle companies are down, and they have brought their missile launchers. They will be on the flanks.')}let o=G.ours;if(o&&o.bp!==G.bp&&!o.m)o=G.ours=null;
 if(!o){if(G.move||G.hold||G.oursN<=0||G.R()>dt*.1)return;for(let i=0;i<40;i++){const x=G.x+(i%2?-1:1)*rnd(G,CT?60:170,CT?260:520),z=G.z-rnd(G,-20,A[2]<1500?420:170);if(CT&&(solidAt(x,z)||!inCity(x,z)))continue;const a={x,y:H(x,z)+1.1,z};let n=0;for(const e of alive(G))if(!e.fk&&los(G,a,topOf(e),true))n++;if(n){G.ours={type:'OURS',x,z,bp:G.bp,t:rnd(G,4,10),m:null,say:false};return}}return}
 o.t-=dt;const a={x:o.x,y:H(o.x,o.z)+1.1,z:o.z};
 if(o.m){o.m.t-=dt;if(o.m.t<=0){const e=o.m.e;o.m=null;o.t=rnd(G,24,34);if(!e.dead){if(los(G,a,topOf(e))&&G.R()<.5){G.oursK=(G.oursK||0)+1;kill(G,e,false);ev(G,'say',{t:boss(G)+': the infantry got one with a '+A[0],v:1})}else ev(G,'boom',{x:e.x+8,z:e.z+14,s:.5})}}return}
 if(o.t>0||G.oursN<=0)return;o.t=3;let best=null,bd=A[2];for(const e of G.en){if(!fighting(e)||e===G.gs.e)continue;const d=range(o,e);if(d<bd&&d>75&&los(G,a,topOf(e))){bd=d;best=e}}
 if(best){G.oursN--;o.m={e:best,t:bd/A[1],tof:bd/A[1]};ev(G,'flash',{e:o,far:true,own:true});if(!o.say){o.say=true;radio(G,'our infantry is firing a '+A[0]+', '+side(G,o)+'.')}}}
// ---------- the sand wall ----------
const steepAt=(x,z)=>Math.hypot(H(x+12,z)-H(x-12,z),H(x,z+12)-H(x,z-12))/24;
// a map is mountain when a good part of it cannot be climbed
const CRAG={};function craggy(){if(CRAG[GEOID]==null){let n=0,k=0;for(let x=BOUNDS.x0;x<BOUNDS.x1;x+=90)for(let z=-3900;z<2200;z+=90){n++;if(steepAt(x,z)>.5)k++}CRAG[GEOID]=!CT&&!isRubber()&&k/n>.05}return CRAG[GEOID]}
// where to steer for now on the way to a place: straight at it, or at the next corner of the easy way round
function nextTo(o,tx,tz){if(!craggy())return[tx-o.x,tz-o.z];const w=o.way;if(!w||Math.hypot(w.tx-tx,w.tz-tz)>40){const a={x:o.x,z:o.z},b={x:tx,z:tz};o.way={tx,tz,i:1,p:Math.hypot(tx-o.x,tz-o.z)>60&&cliffs([a,b])>.42?easyWay(a,b):[a,b]}}const q=o.way;while(q.i<q.p.length-1&&Math.hypot(q.p[q.i].x-o.x,q.p[q.i].z-o.z)<16)q.i++;const t=q.p[q.i]||{x:tx,z:tz};return q.i>=q.p.length-1&&Math.hypot(t.x-o.x,t.z-o.z)<20?[tx-o.x,tz-o.z]:[t.x-o.x,t.z-o.z]}
// an attack through mountains: each platoon has one road in, worked out once, and its vehicles keep a little apart on it
const WAYIN={};function roadIn(G,e){const k=GEOID+':'+e.pl;if(!WAYIN[k]){const x0=clamp(CX[0]+[-300,0,300][e.pl]*.6,BOUNDS.x0,BOUNDS.x1),P=[];const z0=Math.max(-4000,POS[0]-2050);let a=null,bs=1e9;for(let x=BOUNDS.x0;x<BOUNDS.x1;x+=40){const c=(GEO.axis?Math.abs(x-axisAt(z0)[0]-(e.pl-1)*axisAt(z0)[1]*.5):Math.abs(x-x0))+steepAt(x,z0)*2500;if(c<bs){bs=c;a={x,z:z0}}}for(const b of[0,1,2]){const t={x:FPX[b][[0,1,2][e.pl]],z:zAt(b,FPX[b][e.pl])-20},w=easyWay(a,t);P.push(...(P.length?w.slice(1):w));a=w[w.length-1]}P.push({x:a.x,z:2290});WAYIN[k]=P}return WAYIN[k]}
function keepRoad(G,e){const P=roadIn(G,e),off=((e.id%5)-2)*13;let i=e.rd||0;let bd=1e9,bi=i;for(let j=Math.max(0,i-2);j<Math.min(P.length-1,i+7);j++){const a=P[j],b=P[j+1],l=Math.hypot(b.x-a.x,b.z-a.z)||1,t=clamp(((e.x-a.x)*(b.x-a.x)+(e.z-a.z)*(b.z-a.z))/l/l,0,1),d=Math.hypot(a.x+(b.x-a.x)*t-e.x,a.z+(b.z-a.z)*t-e.z);if(d<bd){bd=d;bi=j+t}}e.rd=Math.floor(bi);let s=bi,look=55;for(let j=Math.floor(bi);j<P.length-1&&look>0;j++){const l=Math.hypot(P[j+1].x-P[j].x,P[j+1].z-P[j].z),f=j===Math.floor(bi)?bi-j:0,r=l*(1-f);if(r>=look){s=j+f+look/l;look=0}else{look-=r;s=j+1}}const j=Math.min(P.length-2,Math.floor(s)),t=s-j,a=P[j],b=P[j+1],l=Math.hypot(b.x-a.x,b.z-a.z)||1;let tx=a.x+(b.x-a.x)*t-(b.z-a.z)/l*off,tz=a.z+(b.z-a.z)*t+(b.x-a.x)/l*off;if(steepAt(tx,tz)>.45){tx=a.x+(b.x-a.x)*t;tz=a.z+(b.z-a.z)*t}if(bd>110){const q=nextTo(e,Math.round(tx/160)*160,Math.round(tz/160)*160);tx=e.x+q[0];tz=e.z+q[1]}const v=Math.hypot(e.vx,e.vz),m=Math.hypot(tx-e.x,tz-e.z)||1;e.vx=(tx-e.x)/m*v;e.vz=(tz-e.z)/m*v;const k=1-clamp((steepAt(e.x,e.z)-.2)*1.4,0,.45);e.vx*=k;e.vz*=k}
function goRound(e,dt,G){if(G&&!G.rout&&!e.col&&!e.def&&!(e.jink>0)&&e.vz>.1&&craggy()){if(!G.atk)return keepRoad(G,e);const v=Math.hypot(e.vx,e.vz),q=nextTo(e,Math.round((G.x+((e.id%7)-3)*38)/90)*90,Math.round(Math.min(G.z,2200)/90)*90),m=Math.hypot(q[0],q[1])||1;e.vx=q[0]/m*v;e.vz=q[1]/m*v;return}const v=Math.hypot(e.vx,e.vz);if(v<.2||CT)return;e.gr=(e.gr||0)-dt;if(e.gr<=0){e.gr=.7;const a=Math.atan2(e.vx,e.vz),cost=q=>{let c=0;for(const d of[22,50,85])c+=Math.max(0,steepAt(e.x+Math.sin(a+q)*d,e.z+Math.cos(a+q)*d)-.2)*(110-d);return c};let best=0,bs=cost(0);if(bs>2)for(const q of[.4,-.4,.8,-.8,1.2,-1.2]){const c=cost(q)+Math.abs(q)*3+Math.abs(q-(e.dv||0));if(c<bs){bs=c;best=q}}e.dv=best}
 if(e.dv){const c=Math.cos(e.dv),s=Math.sin(e.dv),x=e.vx;e.vx=x*c+e.vz*s;e.vz=e.vz*c-x*s}const k=1-clamp((steepAt(e.x,e.z)-.2)*1.6,0,.55);e.vx*=k;e.vz*=k}
const atWall=(x,z)=>!!GEO.wall&&Math.abs(z-wallZ(x)-24)<32;
// nobody drives over it. The first to arrive stops and digs, the others wait behind him, and then they all come through the same hole
function wallStop(G,e,dt){if(!GEO.wall||e.def)return;const w=wallZ(e.x);if(e.z>=w-7){if(e.lane0!=null&&e.z>w+30){e.lane=e.lane0;e.lane0=null}return}
 if(e.dig>0){e.dig-=dt;e.vx=e.vz=0;if(e.dig<=0){e.digs=false;G.gaps.push({x:e.x,w:10});ev(G,'gap',{x:e.x,z:w});radio(G,'they have cut the wall '+side(G,e)+'. That is where they will come through.')}return}
 if(e.z<w-430)return;let g=null,bd=620;for(const q of G.gaps){const d=Math.abs(q.x-e.x);if(d<bd){bd=d;g=q}}let wait=false;
 if(!g)for(const o of G.en)if(o!==e&&o.dig>0&&!o.dead&&!o.fk){const d=Math.abs(o.x-e.x);if(d<Math.min(bd,330)){bd=d;g=o;wait=true}}
 if(g){if(e.lane0==null)e.lane0=e.lane;e.lane=g.x;const m=Math.hypot(e.vx,e.vz)>.1;if(m){e.vx=clamp((g.x-e.x)*.25,-6,6);if(wait&&e.z>w-46||e.z>w-24&&bd>5){e.vz=0;if(wait)e.vx=0}}return}
 if(e.z>w-17&&e.vz>0){e.vx=e.vz=0;if(!e.mk){e.dig=rnd(G,G.level>1?10:14,G.level>1?16:22);e.digs=true;if(!(G.digT>G.time)){G.digT=G.time+20;radio(G,'they are at the wall and digging, '+side(G,e)+'!')}}}}
// ---------- somebody else's tanks ----------
// a platoon on a hill of its own, with its own orders and nobody on your net. It fights whoever comes down the road, draws his fire, and does not leave. You cannot command it, and you must not hit it
const third=G=>(G.neu||[]).filter(n=>!n.dead&&!n.gone);
function neutrals(G,dt){if(!G.N.neu||G.L.range)return;if(!G.neu){G.neu=[];const sd=G.R()<.5?-1:1;let c=null,cs=-1;const eyes=(x,z)=>{let v=0;const a={x,y:H(x,z)+2.4,z};for(const d of[600,900,1200,1500])for(const o of[-300,0,300]){const u=CX[0]+o,w=POS[0]-d;if(los(null,a,{x:u,y:H(u,w)+2.4,z:w},true))v++}return v};
  for(let i=0;i<140;i++){const x=clamp(CX[0]+(i%4?sd:-sd)*rnd(G,230,470),-850,2950),z=POS[0]+rnd(G,-330,120),q={x,y:H(x,z)+2.4,z};if(forest(x,z)||G.plt.some(w=>Math.hypot(w.x-x,w.z-z)<190))continue;const v=eyes(x,z)+(los(null,eyeAt(G,G.x,G.z,2),q,true)?6:0);if(v>cs){cs=v;c={x,z}}}
  for(let k=0;k<G.N.neu;k++){let b=null,bs=-1;for(let i=0;i<50;i++){const x=c.x+(k%3-1)*85+rnd(G,-30,30),z=c.z+(k>2?75:0)+rnd(G,-60,60);if(forest(x,z)||G.neu.some(o=>Math.hypot(o.x-x,o.z-z)<60))continue;const v=eyes(x,z);if(v>bs){bs=v;b={x,z}}}
   if(b)G.neu.push({neu:true,k:0,id:'Iran-'+(k+1),x:b.x,z:b.z,tx:b.x,tz:b.z,hd:0,dead:false,gun:true,mob:true,up:true,t:rnd(G,2,8)})}}
 captain(G);
 for(const n of G.neu){if(n.dead||n.gone)continue;if(n.off){n.up=false;n.off-=dt;drive(n,0,1,7,dt,true,1,.6);if(n.off<=0)n.gone=true;continue}
  if((n.t-=dt)>0)continue;n.t=1.5;const a=wingTop(n);let best=null,bd=1700;for(const e of G.en){if(!fighting(e))continue;const d=range(n,e);if(d<bd&&los(G,a,topOf(e))){bd=d;best=e}}if(!best)continue;n.t=rnd(G,20,30);const e=best;ev(G,'pfire',{w:n,e});
  if(!G.neuSaid){G.neuSaid=true;radio(G,'the Iranians have opened fire.')}if(G.R()<.8)e.tw=n;for(const o of alive(G))if(o!==e&&!o.tw&&G.R()<.3&&range(o,n)<2000)o.tw=n;
  if(G.R()<clamp(.48-bd/4200,.1,.38)){const q=G.R();if(q<.6){kill(G,e,false);G.mates--;G.neuK=(G.neuK||0)+1;n.k++}else disable(G,e,q<.8?'m':'f')}else ev(G,'boom',{x:e.x+rnd(G,-8,8),z:e.z+rnd(G,6,30),s:.5})}}
// Captain Rahimi of Fort Knox, class of 1978. He may talk on your net, but he does not take your orders
function captain(G){const A=third(G);if(!A.length||G.deaf>0||!(G.time>(G.capT||10)))return;const cap=(k,t)=>{if((G.capS||(G.capS={}))[k])return false;G.capS[k]=1;G.capT=G.time+16;ev(G,'say',{t:'Captain Rahimi: '+t,v:1});return true},c=A.reduce((s,n)=>s+n.x,0)/A.length,where=c<G.x?'left':'right';
 if(cap('hi','good morning, Razor. The '+(['','one','two','three','four','five','six'][A.length]||A.length)+' Chieftains on the hill to your '+where+' are mine, and so were the pits you are sitting in. Please remember what we look like.'))return;
 if(G.wrong)return;
 if(G.neu.some(n=>n.dead)&&!G.capL){G.capL=true;return cap('loss','that was my second tank. They are out of it, and they are walking. The rest of us are staying.')}
 if(G.neuK>=1&&cap('k1','there is one for us. You may have the next.'))return;
 if(G.kills>=2&&cap('shot','that was good shooting, Razor. Who taught you, a Kentucky man?'))return;
 if(G.neuK>=3&&cap('k3','three. My gunner would like it to be written down somewhere.'))return;
 if(G.push&&cap('push','here is all of them. We will take the ones on your '+where+'. The others are yours.'))return;
 if(G.bp>0&&cap('back','I see you are moving back. We will stay here a little longer, and then we will see.'))return;
 if(G.time>150&&cap('rent','tell your gunner that I have not forgotten Mrs Tackett and the forty dollars.'))return}
// one of your own rounds in among them
function betray(G,n){n.dead=true;ev(G,'wing',{w:n});ev(G,'say',{t:'Gunner: that was an Iranian!',v:1});G.wrong=(G.wrong||0)+1;for(const o of third(G))o.off=30;radio(G,'you have hit the Iranians. The rest of them are pulling out, and I do not blame them.')}
// ---------- hiding ----------
// Behind a hedge, or tucked in at the corner of a building, a vehicle that keeps still is hard to pick out until it fires, moves or lets somebody come close. It is the same for both sides. Everywhere else a tank that can be seen is seen
const CLOSEBY=()=>SOFT()?45:60;
function leafy(x,z,tx,tz){if(CT){for(const[a,b]of[[9,0],[-9,0],[0,9],[0,-9],[7,7],[-7,7],[7,-7],[-7,-7]])if(clsAt(x+a,z+b)===5)return .62;return 0}if(isRubber()){const k=rub(x,z);return k===1||k===2?.82:0}if(!isHedge())return nearWood(x,z)?.6:0;const d=Math.hypot(tx-x,tz-z)||1;return hedgeOn(x,z,x+(tx-x)/d*15,z+(tz-z)/d*15)>=0?.9:0}
const ghost=G=>!!G.N.ghost&&!G.move&&!(G.popping>0)&&G.time-(G.hot||-99)>11&&G.time-(G.stopT||-99)>4,ghostW=(G,w)=>!!G.N.ghost&&!w.rolling&&G.time-(w.fired3||-99)>11;
const settled=(G,o,me)=>me?!G.move&&G.time-(G.hot||-99)>7&&G.time-(G.stopT||-99)>2.5:!(Math.hypot(o.vx||0,o.vz||0)>.3)&&G.time-(o.flash||-99)>7;
// how much harder it is to find you just now, from where he sits
const DUSTY=()=>/^(sa|ou|zj|za|af|go|gos)/.test(GEOID);
function showing(G,e,r){if(ghost(G)&&r>380)return .04;if(!SOFT()&&!isHedge())return G.move?DUSTY()?1.6:1:settled(G,G,true)&&nearWood(G.x,G.z)?.45:1;if(r<CLOSEBY())return 1.6;const c=leafy(G.x,G.z,e.x,e.z);return G.move?1.35:settled(G,G,true)?1-c:1.2}
const inside=e=>!!e.sea&&(!!e.sea.lst||!!e.sea.air&&e.sea.alt>6);
const known=(G,e)=>inside(e)||G.veil&&!G.atk&&e.z!=null&&veiled(e.x,e.z)?false:e.relic?e.shown||(e.shown=e.dead||e.flash!=null||G.time-(e.hitT||-99)<99||[G,...up(G),...pals(G)].some(w=>range(w,e)<330)):!(SOFT()||isHedge()||e.wd)||e.type==='TEAM'||e.alt||e.vs>=1;
// what your side has made out. Eyes on the right place are worth more than eyes in general, so point your binoculars at the hedge you do not trust
function spot(G,dt){each(G,()=>{if(G.move)G.stopT=G.time});G.spT=(G.spT||0)-dt;if(G.spT>0)return;G.spT=.25;each(G,()=>{G.hid=ghost(G)||settled(G,G,true)&&leafy(G.x,G.z,G.x,G.z-100)>0});const mates=up(G);
 const soft=SOFT()||isHedge();for(const e of G.en){if(e.dead||e.relic)continue;if(!soft){e.wd=settled(G,e)&&(nearWood(e.x,e.z)||!!G.N.foeGhost&&e.def&&e.type==='T72');if(!e.wd){e.vs=1;e.vt=G.time;continue}}const t=topOf(e);let best9=0;each(G,()=>{const p=eyeAt(G,G.x,G.z,Math.max(1,G.h)),L=G.look==null?G.yaw:G.look,r=range(G,e);let rate=0;if(r<CLOSEBY()||mates.some(w=>range(w,e)<CLOSEBY()))rate=9;else{const a=G.h>=.95&&!(G.move&&G.move.tun)&&los(G,p,t),b=!a&&mates.find(w=>range(w,e)<(soft?900:2200)&&los(G,wingTop(w),t));if(a||b){const c=G.N.foeGhost&&e.def&&settled(G,e)?.9:settled(G,e)?leafy(e.x,e.z,a?G.x:b.x,a?G.z:b.z):0,off=a?Math.abs(wrap(bearing(p,e)-L)):1;rate=c?(1-c)*(soft?1.1*clamp(1.6-r/500,.35,1.5):.9*clamp(1.7-r/1700,.3,1.5))*(off<.09?6:off<.3?2.2:1):9}}best9=Math.max(best9,rate)});const rate=best9;
  if(rate){if(rate<9)e.vs=Math.min(1,(e.vs||0)+rate*.25*(G.level===1?1.4:1));else e.vs=1;e.vt=G.time}else if(G.time-(e.vt||0)>8)e.vs=0}}
// ---------- enemy ----------
const LAY=[9,3,2.2]; // seconds between his gun coming onto you and the round
// not looking at you: he fights whichever of your platoon he can see
function wingFire(G,e,r,dt){if(G.hold||e.shock>0||e.supp>0)return;e.think-=dt;
 if(e.think<=0){e.think=rnd(G,1.5,2.5);if(e.tw&&(e.tw.dead||!e.tw.up&&!e.tw.rolling&&range(e,e.tw)>500||!los(G,topOf(e),wingTop(e.tw))))e.tw=null;if(!e.tw){e.wt=0;const c=up(G).concat(third(G)).filter(w=>(w.up||w.rolling||range(e,w)<500)&&!(ghostW(G,w)&&range(e,w)>450)&&range(e,w)<(G.N.twin?1500:2000)&&los(G,topOf(e),wingTop(w)));if(c.length)e.tw=c[Math.floor(G.R()*c.length)]}}
 if(!e.tw)return;e.wt+=dt;if(e.wt<(G.N.hedge?2.5:6)/G.K||e.reload>0||G.nextWing>0||!e.tw.up&&!e.tw.rolling&&range(e,e.tw)>500)return;const w=e.tw,d=range(e,w);
 if(e.type==='BMP'&&d>2500)return;e.reload=(e.type==='BMP'?26:rnd(G,9,13))/G.KS;G.nextWing=[9,6,4][G.level]/G.KS*(G.N.mass||G.N.lead&&G.atk?.55:1);mark(G,e,false,e.type);(e.flash=G.time,e.vs=1,e.vt=G.time,ev(G,'flash',{e,far:true}));
 tuck(G,e);if(G.R()<clamp(.36*(1.25-d/1800),.05,.36)*G.KS*(G.N.wr||1)*(G.N.mass?1.5:1)*(e.type==='BMP'?1.3:1)*(e.relic?.4:1)*(w.rolling?.6:1)){hitWing(G,w);shy(G,w,e)}else{ev(G,'boom',{x:w.x+rnd(G,-12,12),z:w.z-rnd(G,6,40),s:.5});if(w.fate!=='stay'&&G.R()<.4){w.up=false;w.t=rnd(G,5,9)}}}
const tuck=(G,e)=>{if(shiftOff(G,e))return;if(e.gal){if(e.mk||e.fk||e.duck>0)return;e.duck=rnd(G,9,15);if(G.R()<.7)e.swap=1.6;return}if(e.def&&!e.relic&&G.R()<[0,.45,.85][G.level])e.duck=(1.2+rnd(G,5,8.5))};
// a bank, a hedge, a row of trees, a corner, or simply a fold in the ground between you and where they are coming from
function nothing(G){const k=G.x+':'+G.z;if(G.noK===k)return G.noC;G.noK=k;if(dug(G)||SOFT()||isHedge()||GEO.wall||mouthAt(G.x,G.z)||G.L.range)return G.noC=false;let see=0;const y=H(G.x,G.z+12)+1.5;for(const a of[-.35,0,.35])for(const d of[500,900,1400]){const q={x:G.x+Math.sin(a)*d,z:G.z-Math.cos(a)*d};q.y=H(q.x,q.z)+2.4;if(los(null,q,{x:G.x,y,z:G.z+12},true))see++}G.noC=see>4;if(G.noC&&!(G.noS>G.time)){G.noS=G.time+60;ev(G,'say',{t:'Driver: there is nothing here to get behind. They can still see some of us',v:1})}return G.noC}
function enemies(G,dt){spot(G,dt);drillStep(G,dt);const quiet9=sack(G);if(G.volley>G.time)G.nextWing=Math.min(G.nextWing,.8);G.nextWing-=dt;each(G,()=>theirs9(G,dt,quiet9))}
// those of them who are fighting this one tank
function theirs9(G,dt,quiet9){if(G.volley>G.time)G.nextEnemyShot=Math.min(G.nextEnemyShot,.9);const p=eye(G),L=G.L;G.nextEnemyShot-=dt;
 const covered=G.move&&!G.move.dash,bare_=G.h<.6&&!G.move&&nothing(G),exposure=(G.h<.6?bare_?.4:0:G.h<1.6?.22:1)*(covered?.25:1),bound=Math.floor(G.time/14)%2;
 for(const e of G.en){if(e.dead||!onMe(G,e))continue;if(G.seats)G.scoped=0;
  if(e.fk||G.rout&&!e.def&&!e.sea&&!e.col){e.vx=0;e.vz=0;if(G.rout&&!e.mk&&!e.smoked){e.smoked=1}if(!e.mk&&!CT&&!e.gal){const z=e.z,bk=craggy()?nextTo(e,Math.round((GEO.axis?axisAt(Math.max(-4000,e.z-900))[0]:e.x)/200)*200,-4000):[0,-1];drive(e,bk[0],bk[1],e.v,dt,true,-1,.4);if(G.water)shore(G,e);e.vz=(e.z-z)/dt}continue}const r=range(e,p);
  // movement
  let dm,moving=!e.mk&&!e.def;if(G.aaDue&&e.type==='BMP'&&G.time-G.massT<1&&e.wait>0){G.aaDue=false;e.aa=true;e.reload=1e9;e.v*=.85;e.wait+=5;G.aaSay=G.time+11}if(e.col&&!e.mk)moving=march(G,e,dt);if(e.gone)continue;if(e.sea)moving=wade(G,e,dt);else if(!e.col||e.mk){
  if(e.wait>0)e.wait-=dt;if(e.mv2&&!e.mk&&!(e.shock>0)){moving=shiftMove(G,e)}else if(e.mk||e.def||e.supp>0||e.wait>0){e.vx=e.vz=0;moving=false}
  else if(e.jink>0){e.jink-=dt;e.vx=(e.id%2?1:-1)*5;e.vz=3}
  else if(e.fl&&e.fl.W&&!e.fl.done){const w=e.fl.W[e.fl.i],dx=w.x-e.x,dz=w.z-e.z,d=Math.hypot(dx,dz);if(d<34){if(++e.fl.i>=e.fl.W.length){e.fl.done=true;e.fl.t=G.time;e.vx=0;e.vz=.01;moving=false}}if(!e.fl.done){moving=true;const v=e.v*1.5;e.vx=dx/(d||1)*v;e.vz=dz/(d||1)*v}}
  else if(e.fl&&e.fl.done&&G.time-e.fl.t<75){moving=false;e.vx=e.vz=0}
  else if(G.hold&&!G.atk||G.hold&&G.counter){moving=true;e.vx=clamp((e.lane+drift(G)*.75-e.x)*.05,-4,4);e.vz=e.v}
  else if((dm=drillMove(G,e,r))!==undefined)moving=dm;
  else{if(L.bound){moving=(G.push?G.time-G.push>(e.pl%2?40:0)&&(r>900||e.pl%2===bound):e.pl%2===bound)||r>2400}else{if(e.halt>0){e.halt-=dt;moving=false;if(e.halt<=0)e.go=rnd(G,12,22)}else{e.go-=dt;if(e.go<=0)e.halt=rnd(G,4,8)}}
   e.vx=moving?clamp((e.lane+drift(G)*.75-e.x)*.05,-4,4):0;e.vz=moving?e.v*(L.bound?1.45:1):0}
  if(GEO.axis&&!e.def&&!(e.jink>0)&&e.vz>.1){const[a,w]=axisAt(e.z+80),t=a+clamp((e.lane-CX[0])/650,-1,1)*Math.min(w*.8,430),l=Math.hypot(t-e.x,80),v=Math.hypot(e.vx,e.vz);e.vx=v*(t-e.x)/l;e.vz=v*80/l}
  if(!G.atk&&!(e.fl&&!e.fl.done)&&G.bp>0&&!(e.took>=G.bp)&&e.z>POS[G.bp-1]-(G.N.hedge?30:260)){e.took=G.bp;e.pause=G.N.hedge?rnd(G,7,14):GEO.wall?rnd(G,3,9):rnd(G,25,50)}if(e.pause>0&&!G.push){e.pause-=dt;moving=false;e.vx=e.vz=0}
  if(G.N.hedge&&!e.def&&!e.mk){if(e.peek>0){e.peek-=dt;moving=false;e.vx=e.vz=0}else if(!CT&&moving&&e.vz>0&&(e.hk=(e.hk||0)-dt)<=0){const t=hedgeOn(e.x,e.z,e.x+e.vx,e.z+11);if(t>=0){e.peek=rnd(G,2.5,6);e.hk=e.peek+4;if(r<650)ev(G,'rustle',{x:e.x,z:e.z+11*t})}}}
  wallStop(G,e,dt);if(!e.def&&!e.mk){if(isRubber()){if(Math.hypot(e.vx,e.vz)>.2)alley(G,e)}else goRound(e,dt,G)}
  e.halt=moving?0:Math.max(e.halt,.1);if(CT){if(!e.def)streets(G,e,dt,Math.hypot(e.vx,e.vz)>.1)}else{const v=Math.hypot(e.vx,e.vz);if(v>.1){const x=e.x,z=e.z;if(G.water&&e.vz>0)[e.vx,e.vz]=skirt(G,e,e.vx,e.vz);drive(e,e.vx,e.vz,v,dt,e.vz<0&&!G.water,-1,.8);if(G.water)shore(G,e);if(GEO.wall&&!e.def&&z<=wallZ(x)-7&&e.z>wallZ(e.x)-7&&!gapAt(e.x))e.z=Math.min(z,wallZ(e.x)-7.1);e.vx=(e.x-x)/dt;e.vz=(e.z-z)/dt}}
  }
  if(G.seats)G.scoped=1;if(e.fl&&e.fl.done&&G.time-e.fl.t<75&&!e.def)e.tyaw=wrap(e.tyaw+clamp(wrap(Math.atan2(p.x-e.x,p.z-e.z)-e.tyaw),-dt*.3,dt*.3));
  // spotting: halted vehicles look harder than moving ones. A fix belongs to a place: leave it and they must search again
  if(e.duck>0){e.duck-=dt;e.acq=Math.min(e.acq,.75);if(e.swap&&(e.swap-=dt)<=0){e.swap=0;e.gk=1-e.gk;const m=e.gal[e.gk],w=e.x;e.x=m[0];e.z=m[1];e.lane=e.x;e.fix=null;e.acq=0;if(G.gs.e===e)cancel(G);e.came=e.x>w?'right':'left'}}else if(e.came){if(los(G,topOf(e),p))ev(G,'say',{t:'Gunner: he has come out of the other door, on the '+e.came+'!',v:1});e.came=null}
  e.reload-=dt;e.shock=Math.max(0,e.shock-dt);e.supp=Math.max(0,e.supp-dt);const sees=exposure>0&&r<3200&&los(G,topOf(e),p),at=here(G,e),off9=Math.abs(wrap(Math.atan2(p.x-e.x,p.z-e.z)-e.tyaw)),gaze=Math.max(off9<.9?1:off9<1.9?.4:.16,G.time-G.hot<6?off9<1.9?.6:.35:0);
  if(G.N.ghost&&ghost(G)&&r>380&&(e.fix||e.acq>.3)){e.acq=Math.max(0,e.acq-dt*.12);if(e.acq<.3){e.fix=null;e.lay=0}}
  if(e.fix&&!at&&(sees||G.move)){e.fix=null;e.acq=Math.min(e.acq,.25);e.lay=0}
  if(sees){const known=L.memory&&!G.move&&G.spots.some(q=>q.known&&Math.hypot(q.x-G.x,q.z-G.z)<45);e.acq=Math.min(1,e.acq+dt*G.K*gaze*glance(e,r,G.time)*exposure*showing(G,e,r)*(moving?G.push?.008:.012:.034)*(G.N.hedge?2.5:1)*(known?2.5:1)*clamp(2-r/1600,.3,1.6)*(G.N.twin&&r>900?.6:1)*(G.hold?.3:1)*(e.shock>0||e.supp>0?.25:1)*(e.tw?.5:1));if(!e.fix&&e.acq>.5)e.fix={x:G.x,z:G.z,n:0}}
  else e.acq=Math.max(0,e.acq-dt*(at?.004:.05)); // his gun stays laid on the crest you went down behind
  if(e.trk||e.sea&&!e.sea.swim)continue; // a truck has nothing to shoot with, and a tank lashed to a deck cannot
  if(e.relic&&!e.shown&&r>1150&&!G.move)continue;
  const on=sees&&e.acq>=1&&r<(e.type==='BMP'?3000:G.N.twin?1650:2000)&&(off9<.25||e.type==='BMP'&&off9<.6||!!e.sea);
  // the turret comes round before the shot does
  const want=e.acq>.45&&e.fix?wrap(Math.atan2(e.fix.x-e.x,e.fix.z-e.z)):e.tw?Math.atan2(e.tw.x-e.x,e.tw.z-e.z):Math.atan2(e.vx,Math.max(e.vz,1));e.tyaw=wrap(e.tyaw+clamp(wrap(want-e.tyaw),-dt*(G.N.hedge?.55:.3),dt*(G.N.hedge?.55:.3)));
  if(quiet9&&e.def&&!e.relic){e.lay=0;continue}if(e.mv2)continue;
  if(on&&(e.type!=='BMP'||G.N.cgun)&&e.reload<LAY[G.level]/G.K){if(!e.lay){e.need=LAY[G.level]/G.K*(G.N.hedge?.8:1)*rnd(G,.6,1.25)*(e.fix&&e.fix.n>0?.4:1);
    // the crew can only warn you about what somebody is looking at: near the gun line, or spotted by a wingman
    const looked=Math.abs(wrap(bearing(p,e)-G.yaw))<.22||Math.abs(wrap(bearing(p,e)-(G.look==null?G.yaw:G.look)))<.3,mate=!looked&&G.R()<.25*up(G).length/G.N.plt.length;e.warned=looked||mate;
    if(e.warned){G.laid={e,t:G.time};if(G.time-G.laidT>4){G.laidT=G.time;moment(G,'laid');ev(G,'say',{t:looked?'Gunner: '+callout(G,e)+', his gun is on us!':boss(G)+': '+callout(G,e)+' has you, get down!',v:1})}}}e.lay+=dt}else e.lay=Math.max(0,e.lay-dt*2);
  if(e.type==='BMP'&&G.N.nomis)continue;
  if(!on){aloud(G,()=>wingFire(G,e,r,dt));continue}
  if(e.reload>0||G.nextEnemyShot>0||e.type==='BMP'&&G.N.cgun>1&&r>G.N.cgun)continue;
  if(e.type==='BMP'&&!G.N.cgun){if(tooNear(G,e,r)){e.reload=(G.N.msl<=120?8:3)/G.KS;if(G.N.msl<=120){mark(G,e,false,'BMP');(e.flash=G.time,e.vs=1,e.vt=G.time,ev(G,'flash',{e}));const all=!!G.move||wholeOf(G,topOf(e),p,dug(G),0);if(G.R()<G.KS*.34*(all?1:smaller(.5,r))*(G.h<1.6?.22:1)*(G.move?.55:1)){G.showed=all?'full':'hull';G.rocket=true;damage(G,'heat',r,Math.abs(bearing(p,e))>.6,'A 73 mm round from a BMP found you.');G.rocket=false;if(down(G))return}else{ev(G,'boom',{x:p.x+rnd(G,-14,14),z:p.z-rnd(G,10,40),s:.4});ev(G,'say',{t:'Gunner: too close for his missile, he is using the gun',v:1})}}}
   else if(!mslOk(G)&&!G.missiles.length){e.reload=4}else if(!G.missiles.length&&r<3000){e.reload=26/G.KS;G.missiles.push({e,t:0,tof:r/(G.N.msl||200)});G.nextEnemyShot=L.share===2?1:3;mark(G,e,false,'BMP');(e.flash=G.time,e.vs=1,e.vt=G.time,ev(G,'flash',{e}));radio(G,'missile, missile! Get down!')}}
  else if(e.lay>=(e.need||0)){e.reload=rnd(G,9,13)/G.KS;e.lay=0;tuck(G,e);if(e.fix)e.fix.n++;G.nextEnemyShot=L.share===2?1.3:2.5;mark(G,e,false);(e.flash=G.time,e.vs=1,e.vt=G.time,ev(G,'flash',{e}));
    const all=!!G.move||wholeOf(G,topOf(e),p,dug(G),0),foe=FOE[G.nat],fc=AIM0[G.nat]||NATIONS[foe].fc,ph=G.KS*clamp(.62*within(1.7,err(fc)*Math.pow(r/1500,1.3)*1.25),.06,.6)*(all?1:smaller(fc,r))*(G.N.ehit||1)*(e.def&&G.level>1?1.3:1)*(1+.55*Math.min(3,e.fix?e.fix.n-1:0))*(moving?ROLL[G.N.skin&&G.N.skin.T72||'T72']||.5:1)*(G.h<1.6?.22:1)*(G.move?(covered?.18:.55)*(G.N.quick?.6:1):1)*(e.relic?.45:1);
    if(G.R()<ph){G.showed=all?'full':'hull';damage((G.old=e.relic?e.old||75:0,G),'sabot',e.relic?9999:r,Math.abs(bearing(p,e))>.6,'A '+(e.relic?(e.old||75)+' mm':G.N.gun||'125 mm')+' round found you.');if(down(G))return}
    else{ev(G,'boom',{x:p.x+rnd(G,-14,14),z:p.z-rnd(G,12,60),s:.5});ev(G,'say',{t:'Near miss'});if(G.hatch&&G.R()<(G.hatch===2?.08:.015))return lose(G,'Fragments caught you in the open hatch.')}}}
 for(const m of G.missiles){m.t+=dt;if(m.wild){ev(G,'say',{t:'Missile gone wild!',v:1});continue}if(m.done)continue;if(m.e.dead){m.done=true;ev(G,'say',{t:'Missile gone wild — launcher destroyed',v:1})}
  else if(m.t>=m.tof){m.done=true;if(G.h<.8&&!nothing(G)||!los(G,topOf(m.e),p)||(G.move&&!G.move.dash&&G.R()<.6)){ev(G,'boom',{x:p.x+rnd(G,-3,3),z:p.z-(dug(G)?8:13),s:.8});ev(G,'say',{t:G.move?'Missile went behind us':dug(G)&&!SOFT()&&!isHedge()?'Missile hit the bank in front of us':'Missile hit the ground in front of us',v:1})}else if(G.R()<(G.h<1.6?.35:.85)*clamp(G.KS,.3,1.1)*(G.level<2?.7:1)){if(m.e.type==='TEAM')G.footH=(G.footH||0)+1;G.rocket=m.e.type==='TEAM'&&FOOT[G.nat][0][2]<=700;damage(G,'heat',range(p,m.e),Math.abs(bearing(p,m.e))>.6,(G.N.hedge?'A rocket hit you.':'A wire-guided missile hit you.'));if(down(G))return}else ev(G,'say',{t:'Missile went over',v:1})}}
 G.missiles=G.missiles.filter(m=>!m.done)}
const inPit=G=>dug(G)&&inNest(G.x,G.z,40);
// down in the hole long enough, the men who had you ranged lose the place
function forget(G,dt){if(!inPit(G)||G.h>.6){G.lowT=0;return}G.lowT=(G.lowT||0)+dt;if(G.lowT>7){G.lowT=0;for(const e of G.en)if(onMe(G,e)&&e.fix&&e.fix.n>0)e.fix.n--;const q=G.spots.find(q=>Math.hypot(q.x-G.x,q.z-G.z)<45);if(q&&q.n>2)q.n-=.5}}
function artillery(G,dt){each(G,()=>forget(G,dt));for(const a of G.arty){a.t-=dt;if(a.t<8&&!a.warned){a.warned=true;ev(G,'boom',{x:a.x+rnd(G,-30,30),z:a.z-60,s:1.5});each(G,()=>{if(Math.hypot(a.x-G.x,a.z-G.z)<60)radio(G,inPit(G)?'ranging rounds beside your pit. Hatches shut, get down and sit it out.':'ranging round on your position. Move!');else ev(G,'say',{t:'Artillery ranging on another position'})})}
  if(a.t<1.5&&!a.inc){a.inc=true;ev(G,'inc',{x:a.x,z:a.z})}if(a.t<=0){a.done=true;for(let i=0;i<6;i++)ev(G,'boom',{x:a.x+rnd(G,-45,45),z:a.z-rnd(G,5,90),s:1.7});ev(G,'arty',{x:a.x,z:a.z});for(const c of G.cars||[])if(!c.dead&&Math.hypot(c.x-a.x,c.z-a.z)<55&&G.R()<.4)carHit(G,c);
   each(G,()=>{const p=eye(G),near=Math.hypot(p.x-a.x,p.z-a.z)<(G.N.rock?80:60)&&!G.move;if(near){if(G.R()<(inPit(G)?G.h<.6?.05:.22:G.h<.6?.35:.65)+(G.N.rock?.15:0)+[0,.06,.2][+G.hatch||0]){fragments(G,'Artillery caught you in place.')}else ev(G,'say',{t:inPit(G)?'All round us. The ground took it':'Rounds all around us. MOVE',v:1})}});if(G.over)return}}
 G.arty=G.arty.filter(a=>!a.done)}
// ---------- damage: chance picks WHERE a hit lands, rules decide what it does ----------
// areas are rough shares of what the enemy can see of you
const AREAS={hull:[['turret',.66],['mantlet',.09],['sight',.09],['gun',.08],['roof',.08]],
 full:[['turret',.36],['mantlet',.05],['sight',.04],['gun',.04],['hull',.28],['driver',.05],['track',.18]],
 side:[['sideTurret',.3],['bustle',.18],['sideHull',.27],['track',.25]]};
function pick(G,list){let r=G.R();for(const[k,w]of list){if(r<w)return k;r-=w}return list[list.length-1][0]}
function crew(G,who,src){if(who==='tc'&&!G.hatch)who='loader';if((G.N.auto||G.N.tcl)&&who==='loader')who=G.hurt.gunner?'driver':'gunner';if(G.hurt[who]){const next=(G.N.auto||G.N.tcl?['gunner','driver']:['gunner','loader','driver']).find(k=>!G.hurt[k]);if(!next)return lose(G,src+' Too many of the crew are hurt to go on.');who=next}
 G.hurt[who]=true;if(who==='gunner')cancel(G);if(who==='tc')G.hatch=0;
 ev(G,'say',{t:{gunner:'Gunner is hit! Take the gun yourself',loader:'Loader is hit — loading slows',driver:G.N.fixed?'Rear driver is hit — moves slow':'Driver is hit — moves slow',tc:'You are hit — drop down and button up'}[who],v:1})}
function mkill(G){if(!G.mob)return;G.mob=false;G.move=null;G.hWant=G.h=Math.round(G.h);ev(G,'say',{t:'M-kill: track is gone. '+(G.N.fixed?'We cannot move':'We can shoot but not move'),v:1});if(G.N.fixed)fkill(G,'without tracks we cannot turn the gun')}
function fkill(G,why){if(!G.gun)return;G.gun=false;cancel(G);ev(G,'say',{t:'F-kill: '+why+'. Spot for the others or get out',v:1})}
// every firing point has a second hole beside it where the ground allows
const NEST={};function nests(){if(GEOID==='kalix')return[];if(NEST[GEOID])return NEST[GEOID];if(SOFT()||isHedge()||!FPX.length)return NEST[GEOID]=[];const L=[];FPX.forEach((row,b)=>{if(GEO.wall&&!b)return;const A=[];for(const x of row)A.push([x,zAt(b,x)]);for(const x of row)for(const s of[-1,1]){const u=x+s*85;if(H(u,zAt(b,u)-28)-H(u,zAt(b,u))>1.6)continue;if(u<BOUNDS.x0||u>BOUNDS.x1)continue;const z=zAt(b,u);if(Math.abs(z-zAt(b,x))>70||forest(u,z)||A.some(q=>Math.hypot(q[0]-u,q[1]-z)<62)||mouthAt(u,z)||GEO.ice&&onIce(u,z))continue;const a={x:u,y:H(u,z)+2.6,z};let see=0;for(const d of[500,900,1400])for(const o of[-260,0,260])if(los(null,a,{x:u+o,y:H(u+o,z-d)+2.4,z:z-d},true))see++;if(see>=2)A.push([u,z])}for(const q of A)L.push({x:q[0],z:q[1],b})});return NEST[GEOID]=L}
const inNest=(x,z,d)=>nests().some(n=>Math.hypot(n.x-x,n.z-z)<(d||14));
const dug=G=>!G.move&&!G.L.range&&(!G.atk||G.counter&&G.time-G.cntT>45)&&inNest(G.x,G.z)||SOFT()&&!G.move&&!G.L.range&&!!G.cv||!G.move&&!G.L.range&&atWall(G.x,G.z)&&!gapAt(G.x)||!G.move&&!G.L.range&&(!G.atk||G.counter&&G.time-G.cntT>45)&&FPX.some((row,b)=>row.some(x=>Math.hypot(x-G.x,zAt(b,x)-G.z)<40));
// guided missiles by who is firing them: a TOW or a Milan is another matter than a Malyutka
const MSL={close:330,su:700,sb:750,sr:750,dd:700,sy:700,sz:700,mg:460,so:460,sj:560,za:430,rok:430,tr:430,at:430,vd:420,ws:420,td:430,cl:480,bj:470,cn:470};
// how near is too near for a guided missile: a Malyutka cannot be gathered inside 500 metres, a TOW is not armed for the first 65. Rockets and recoilless guns have no such trouble
const NEARM=v=>v<=120?500:v>=230?25:v>=195?75:65,tooNear=(G,t,r)=>t.type==='TEAM'?FOOT[G.nat][0][2]>700&&r<(FOOT[G.nat][0][1]<=120?500:65):r<NEARM(G.N.msl||200);
function damage(G,weapon,r,side,src){ // weapon: 'sabot' (125 mm) or 'heat' (wire-guided missile)
 const exposed=G.move||(G.showed||(dug(G)||G.N.kneel?'hull':'full'))==='full'?'full':'hull',area=pick(G,side?AREAS.side:AREAS[exposed]);G.hits++;ev(G,'hit',{area});
 G.showed=null;const A=ARM[G.nat]||ARM.hu,foe=AS[G.nat]||FOE[G.nat],gn=weapon==='sabot'?(GUN[foe]||GUN.hu)[0]:'H'+(MSL[G.N.hedge||G.rocket?'close':G.nat]||470),ce=gn[0]==='K'||gn[0]==='D'?0:2,rr=r>9000?700:r,beat=(k)=>r>9000?G.R()<through(G.old===85?'K135':'K110',A[k],700):G.R()<through(gn,A[k+ce],rr),brew=h=>G.R()<Math.max(h&&G.N.hbrew||G.N.brew||0,(A[6]-.4)*.6)&&(lose(G,src+(h&&G.N.hbrew?' It found the ammunition in the hull, beside the driver.':(G.N.gl?' It found the ammunition.':(G.N.brew?' It found the autoloader under the turret.':' It came through the front and the tank is finished.')))),true),bounce=t=>{ev(G,'glance',{});ev(G,'say',{t:'CLANG — '+t,v:1})};
 switch(area){
  case'turret':return beat(0)?brew()||crew(G,pick(G,[['gunner',.5],['loader',.5]]),src):G.hits>1&&G.R()<.22?fkill(G,'that last one knocked the sights out of line'):bounce(G.N.fixed?'it skidded off the slope':'turret front held');
  case'hull':return beat(1)?G.N.engineFront?(ev(G,'say',{t:'It stopped in the engine block. Nobody hurt'}),mkill(G)):brew(1)||crew(G,'driver',src):bounce('front plate held');
  case'mantlet':if(weapon==='heat'&&G.R()<(G.N.era||0))return bounce('the reactive armour caught it');return weapon==='heat'||r<1500?crew(G,pick(G,[['gunner',.6],['loader',.4]]),src):bounce('the mantlet held');
  case'sight':return fkill(G,'the gunner sight is smashed');
  case'gun':return fkill(G,'the gun tube is hit');
  case'roof':return G.hatch?crew(G,'tc',src):bounce('it skipped off the roof');
  case'driver':return crew(G,'driver',src);
  case'track':return mkill(G);
  case'bustle':if(G.nat==='uk'||G.N.bustle)return G.R()<(G.N.bustle||.45)?lose(G,src+(G.nat==='uk'?' It found the charge bins and the tank brewed up.':' It found the ammunition and the tank brewed up.')):crew(G,'loader',src);G.ready=0;G.rounds.SABOT=Math.ceil(G.rounds.SABOT/2);G.rounds.HEAT=Math.ceil(G.rounds.HEAT/2);ev(G,'say',{t:'Ammo hit! Blowout panels saved us, ready rack is gone',v:1});return;
  default:return G.R()<(through(gn,A[4],rr)*.5+through(gn,A[5],rr)*.5)*clamp(A[6]-.12,.3,.75)?lose(G,src+' It came through the flank and the tank is destroyed.'):crew(G,pick(G,[['gunner',.35],['loader',.35],['driver',.3]]),src)}}
const inHill=G=>!!G.N.tunnel&&!G.L.range&&!!(G.move?G.move.tun:G.h<.6&&mouthAt(G.x,G.z));
function fragments(G,src){if(inHill(G))return ev(G,'say',{t:'The hill takes it. Dust, and nothing else.',v:1});G.hits++;ev(G,'hit',{area:'frag'});const r=G.R();if(G.hatch&&r<(G.hatch===2?.35:.08))return crew(G,'tc',src);if(r<.3)return mkill(G);if(r<.42)return fkill(G,'fragments wrecked the sights');ev(G,'say',{t:'Splinters on the armour. MOVE',v:1})}
function friends(G,dt){G.assist=Math.max(0,G.assist-dt);if(G.call){G.call.t-=dt;if(G.call.t<=0){const e=G.call.e,w=G.call.w;G.call=null;if(!e.dead){if(!w.dead&&G.R()<.5){kill(G,e,false);ev(G,'say',{t:w.id+': target destroyed',v:1})}else ev(G,'say',{t:w.id+': miss, I cannot get him'})}}}
 // the loader restocks the ready rack when nobody is shooting at anything
 if(G.N.drum){drumFill(G,dt)}else{G.stow=(G.h<.6||(!G.gs.e&&G.load<=0))&&!G.move&&!G.hurt.loader?G.stow+dt:0;if(G.stow>=5){G.stow=0;if(G.ready<Math.min(G.N.ready,G.rounds.SABOT+G.rounds.HEAT))G.ready++}}}
// the troop leader sees what you are too busy to, and says so on the net
function radio(G,t){if(G.deaf>0)return;ev(G,'say',{t:boss(G)+': '+(G.nat==='uk'?'':(G.seats&&G.scoped?callsign(G):G.N.me)+', ')+wd(G.N,t),v:1})}
// when to break off: early from the first line, so that you are set on the second before they come over the first
const BREAK=[1350,1250,0],BREAKH=[125,110,0],BREAKC=[150,130,0],BREAKW=[640,900,0],BREAKL=[800,900,0],BREAKA=[600,850,0],shoreOr=G=>!G.atk&&(G.N.red||G.N.air),brk=G=>shoreOr(G)?G.N.air?BREAKA:BREAKL:GEO.wall&&!G.atk?BREAKW:SOFT()?BREAKC:G.N.hedge?BREAKH:BREAK;
function advise(G){if(G.L.range)return;const p=eye(G);
 if(!G.move&&isFwd(G)&&!G.fwWarn&&alive(G).some(e=>fighting(e)&&range(p,e)<620&&los(G,p,topOf(e)))){G.fwWarn=true;radio(G,'they are nearly on top of you. Back to the ridge, now!')}
 if(!G.atk&&!G.move&&!isFwd(G)&&G.bp<2&&!(G.warned>G.bp)){let near=1e9;for(const m of G.marks.values())if(!m.dead&&!m.fk&&m.type!=='TEAM'&&m.type!=='HELO'&&G.time-m.t<10)near=Math.min(near,range(p,m));if(near<brk(G)[G.bp]){G.warned=G.bp+1;moment(G,'warn');radio(G,G.bp?G.N.hedge||SOFT()?'they are close. Back to the last line, now!':'they are at twelve hundred. Back to the last ridge, now!':shoreOr(G)?'they are close now. Fall back to the next ridge now, while you still can.':GEO.wall?'they are at six hundred. Back to the rises now, and catch them while they dig.':'they are at thirteen hundred. Fall back to the next ridge now, while you still can.')}}
 const spot=G.spots.find(q=>Math.hypot(q.x-G.x,q.z-G.z)<45);if(spot&&spot.n>=(inPit(G)?6:3)&&!spot.warned&&!G.move){spot.warned=true;radio(G,inPit(G)?'they have your pit marked by now. Drop down for a while, or come up out of the next one.':'you have fired three times from there. Shift before they range you.')}}

// ---------- the platoon: three real tanks with their own eyes, guns and luck ----------
const up=G=>G.plt.filter(w=>!w.dead);
const boss=G=>{const w=up(G)[0];return w?w.id:G.N.net};
const wingTop=w=>({x:w.x,y:H(w.x,w.z)+2,z:w.z});
// fixed on the ground, not on the tank: thirds of the approach, as a platoon leader would point them out
const inSector=(G,e)=>{const q=G.sector;if(!q)return false;const d=e.x-q.c;return q.s<0?d<-q.w:q.s>0?d>q.w:Math.abs(d)<=q.w};
// he gives you the part of the ground that you can see and the others cannot
function giveSector(G){if(G.N.lead)return;const c=G.atk&&!G.counter?CX[G.obj]:CX[0]+clamp(G.x-CX[0],-900,900)*.75,w=170;let best=0,bs=-1e9;
 for(const s of[0,-1,1]){let me=0,them=0;for(const o of[-80,80])for(const r of[600,950,1300,1650]){const x=c+s*340+o,z=G.z-r,q={x,y:H(x,z)+2.4,z};if(los(G,eyeAt(G,G.x,G.z,2),q,true))me++;for(const w of up(G))if(los(G,{x:w.tx,y:H(w.tx,w.tz)+2,z:w.tz},q,true))them+=1/up(G).length}
  const sc=me*1.5-them+(s===0?.5:0);if(sc>bs){bs=sc;best=s}}
 const old=G.sector;G.sector={s:best,c,w};if(up(G).length&&(!old||old.s!==best))radio(G,'you have the '+['left','centre','right'][best+1]+'. We take the rest.')}
// one step along the streets for a vehicle that is not yours. Nobody ends up inside a building, and nobody drives through the tank in front
function along2(G,o,gx,gz,v,dt,s,rate){o.at=(o.at||0)-dt;if(o.at<=0||!o.aim||o.gk!==gx+':'+gz){o.at=.45;o.gk=gx+':'+gz;o.aim=steer(fieldTo(gx,gz),o.x,o.z,gx,gz)}if(o.jam>0&&Math.hypot(o.aim[0]-o.x,o.aim[1]-o.z)<.7){o.at=.45;o.aim=steer(fieldTo(gx,gz),o.x,o.z,gx,gz)}const dx=o.aim[0]-o.x,dz=o.aim[1]-o.z,l=Math.hypot(dx,dz)||1,x=o.x,z=o.z;for(const q of s<0?G.en:others(G))if(q!==o&&!q.relic){const a=q.x-x,b=q.z-z,d=Math.hypot(a,b);if(d<13&&(a*dx+b*dz)/l>d*.6)v*=q.dead?.55:.12}
 // caught on a corner: turn on the spot until the street is straight ahead, then go
 if(o.jam>0){o.jam-=dt;if(Math.abs(wrap(Math.atan2(-dx*s,-dz*s)-(o.hd||0)))>.09)v=0}drive(o,dx/l,dz/l,Math.min(v,1.5+l*.7),dt,false,s,rate);
 if(solidAt(o.x,o.z)){o.x=x;o.z=z;o.jam=4;o.jn=(o.jn||0)+1;o.aim=midOf(cellOf(x,z));o.at=4;if(solidAt(x,z)||o.jn>40){const q=freeNear(x,z);o.x=q.x;o.z=q.z;o.jn=0}}return[dx/l,dz/l]}
function streets(G,e,dt,go){const sp=Math.min(8.5,Math.hypot(e.vx,e.vz));let g=null;if(!G.atk&&!e.via){if(!e.hole)e.hole=CT.holes[[1,3,2,0,4,3][(e.pl*2+(e.id>>1)%2)%6]];if(e.z>-560||Math.hypot(e.hole[0]-e.x,e.hole[1]-e.z)<24)e.via=true;else g=e.hole}for(let b=0;b<3&&!g;b++){const x=FPX[b][(e.pl+(e.id%4===3?1:0))%3],z=zAt(b,x);if(G.counter?!b:z>e.z+20)g=[x,z]}if(G.counter){if(!e.hunt||(e.hunt.t-=dt)<0){const q=[[G.x,G.z],...others(G).filter(w=>!w.dead).map(w=>[w.x,w.z])],n=e.pl%3?q.reduce((a,b)=>Math.hypot(a[0]-e.x,a[1]-e.z)<Math.hypot(b[0]-e.x,b[1]-e.z)?a:b):q[0];e.hunt={t:8,p:n}}g=e.hunt.p}g=g||[CX[2],POS[2]+190];const x=e.x,z=e.z,h=e.hd||0;if(!go){e.vx=e.vz=0;return}
 along2(G,e,g[0],g[1],sp,dt,-1,1.1);e.vx=(e.x-x)/dt;e.vz=(e.z-z)/dt;e.ck=(e.ck||0)-dt;const a=e.aim,turn=Math.abs(wrap(Math.atan2(a[0]-e.x,a[1]-e.z)-h));if(e.ck<=0&&turn>.75&&Math.hypot(a[0]-e.x,a[1]-e.z)>25){e.ck=9;e.peek=rnd(G,1,3.2)}}
function wing(G,w,dt){if(w.dead||w.aboard)return;if(w.swim&&G.N.red){w.tx=w.x;w.tz=w.z}w.load-=dt;w.t-=dt;const d=Math.hypot(w.tx-w.x,w.tz-w.z),v=w.tow||w.pulls?6.5:G.N.quick?21:G.move&&G.move.back?14:12;
 if(!(w.goAt>G.time&&!alive(G).some(e=>fighting(e)&&range(e,w)<650))&&d>(w.rolling?2:6)&&(w.mob||w.tow)){w.rolling=true;if(CT&&d>9)along2(G,w,w.tx,w.tz,Math.min(v,9),dt,1,1);else drive(w,...(craggy()?nextTo(w,w.tx,w.tz):skirt(G,w,w.tx-w.x,w.tz-w.z)),Math.min(v,1+d*.6),dt,w.tz>w.z+2&&d<330,1,G.N.quick?1.2:.75);w.up=false;w.t=2;return}
 if(w.rolling||w.hd){w.rolling=false;if(w.mob&&!w.dead)face(w,dt);if(Math.abs(w.hd||0)<.02)w.hd=0}
 if(G.hold){w.up=false;w.t=1;return}
 if(w.t<=0){w.up=!w.up&&w.gun;w.t=w.up?rnd(G,8,13):rnd(G,6,10)}
 if(G.jet&&G.jet.phase==='look')return;
 if(!w.up||!w.gun||w.load>0||(w.think-=dt)>0)return;w.think=.8;
 const taken9=G.seats?G.seats.map((s,i)=>i===G.sat||!s.gs?null:s.gs.e):NOBODY,a=wingTop(w);let best=null,bs=1e9;for(const e of G.en){if(!fighting(e)||e===G.gs.e||!known(G,e)||taken9.includes(e))continue;const r=range(a,e);if(e.trk&&r>700||e.col&&r>1300||r>(G.N.twin?1550:G.N.fc>=.86?2350:2100)||inSector(G,e)&&r>800&&e.tw!==w&&!G.sector.help)continue;const sc=r+(e.tw===w?-500:0);if(sc<bs&&los(G,a,topOf(e))){bs=sc;best=e}}
 if(!best)return;const e=best,r=range(a,e),first=G.openOk&&G.time-(G.openT||-99)<14;w.load=(w.quick-->0?rnd(G,6,8):rnd(G,11,17))*(G.nat==='uk'?1.2:G.N.lead?1.25:G.N.escort?1.9:1);w.shot++;w.here=(w.here||0)+1;w.fired3=G.time;ev(G,'pfire',{w,e});if(w.fate!=='stay'&&w.here>=3&&w.mob&&!CT){w.here=0;w.up=false;w.t=rnd(G,5,8);const x=clamp(w.x+(G.R()<.5?1:-1)*rnd(G,45,75),BOUNDS.x0,BOUNDS.x1);if(!forest(x,w.z)&&Math.abs(x-G.x)>60&&others(G).every(o=>o===w||o.dead||Math.hypot(o.x-x,o.z-w.z)>55)){w.tx=x;if(atWall(w.x,w.z))w.tz=wallZ(x)+24}}mark(G,e,false,e.type);
 if(G.R()<.6)e.tw=w; // the flash turns heads their way
 if(G.R()>clamp([.6,.6,.42][G.level]*(G.N.escort?1.35:1.25-r/2600),.08,.7)*(first?1.6:1)*(G.N.wq||(G.nat==='us'?1:1.25))*Math.pow(G.K,-.35)*(e.def?.75:1)*(w.swim?.35:1))return;
 if(G.N.ac&&!w.kind&&!useful(G,e)){e.supp=Math.max(e.supp||0,4);e.lay=0;return}
 const q=G.R();if(q<.55){kill(G,e,false,w);ev(G,'say',{t:w.id+': '+tankName(G,e)+' burning'+(e.x<G.x-200?', left':e.x>G.x+200?', right':', centre')})}else if(q<.72)disable(G,e,'m');else if(q<.85)disable(G,e,'f')}
function shy(G,w,e){if(w.neu||Math.abs(bearing(w,e))<1)return;let n=0;for(const o of up(G))if(o!==w&&Math.hypot(o.x-w.x,o.z-w.z)<330){o.up=false;o.t=rnd(G,7,13);n++}if(n&&!(G.shS>G.time)){G.shS=G.time+40;radio(G,'they are on our '+(e.x<w.x?'left':'right')+', they are shooting into our side! Everybody down!')}}
// ---------- the way round ----------
// On Hard one platoon does not come with the others. Its leader has read the same map as you: he works out which ground nobody on your ridge can see, takes the cheapest way through it to a place beside you, and is not in a hurry.
// It is worked out a little at a time so that a telephone does not stumble over it
const ROUND=G=>G.L.flank&&!G.atk&&!SOFT()&&!isHedge()&&!GEO.axis&&!GEO.wall&&!GEO.ice&&!GEO.sea&&!G.N.air&&!G.N.convoy&&!G.N.hedge,FD=64;
function wayRound(G,L){const obs=[G].concat(pals(G),up(G).slice(0,3)).map(o=>({x:o.x,y:H(o.x,o.z)+2.6,z:o.z})),z0=Math.min(BOUNDS.z0,...L.map(e=>e.z))-FD,nx=Math.floor((BOUNDS.x1-BOUNDS.x0)/FD)+1,nz=Math.floor((G.z+260-z0)/FD)+1;G.fj={L,obs,z0,nx,nz,k:0,see:new Uint8Array(nx*nz),me:new Uint8Array(nx*nz),px:G.x,pz:G.z,sk:[rnd(G,.75,1.35),rnd(G,.75,1.35)]};for(const e of L){e.fl={i:0,W:null};e.wait=9}}
function seekRound(G){const J=G.fj;if(!J)return;const X=i=>BOUNDS.x0+i*FD,Z=j=>J.z0+j*FD,N=J.nx*J.nz;for(let c=0;c<70&&J.k<N;c++,J.k++){const x=X(J.k%J.nx),z=Z(J.k/J.nx|0);if(forest(x,z)||tooSteep(x,z)||z<J.z0){J.see[J.k]=9;continue}const q={x,y:H(x,z)+2.4,z};let n=0;J.obs.forEach((o,i)=>{if(los(null,o,q,true)){n++;if(!i)J.me[J.k]=1}});J.see[J.k]=n}
 if(J.k<N)return;G.fj=null;const L=J.L.filter(e=>!e.dead&&!e.fk&&!e.mk),none=()=>{for(const e of J.L)e.fl=null};if(L.length<2)return none();const id=(x,z)=>clamp(Math.round((z-J.z0)/FD),0,J.nz-1)*J.nx+clamp(Math.round((x-BOUNDS.x0)/FD),0,J.nx-1),cost=new Float32Array(N).fill(1e9),fr=new Int32Array(N).fill(-1),done=new Uint8Array(N),s=id(L[0].x,L[0].z),Q=[[0,s]];cost[s]=0;
 while(Q.length){const t=Q[0],l=Q.pop();if(Q.length){Q[0]=l;let i=0;for(;;){let c=2*i+1;if(c>=Q.length)break;if(c+1<Q.length&&Q[c+1][0]<Q[c][0])c++;if(Q[c][0]>=Q[i][0])break;[Q[c],Q[i]]=[Q[i],Q[c]];i=c}}const k=t[1];if(done[k])continue;done[k]=1;const i=k%J.nx,j=k/J.nx|0;for(let u=-1;u<2;u++)for(let v=-1;v<2;v++){if(!u&&!v||i+u<0||j+v<0||i+u>=J.nx||j+v>=J.nz)continue;const q=(j+v)*J.nx+i+u;if(done[q]||J.see[q]>8)continue;const x=X(i+u),z=Z(j+v),near=Math.hypot(x-J.px,z-J.pz)<330?4:1,w=cost[k]+Math.hypot(u,v)*FD*(1+5*Math.min(3,J.see[q]))*near*J.sk[x<J.px?0:1];if(w<cost[q]){cost[q]=w;fr[q]=k;Q.push([w,q]);let m=Q.length-1;while(m){const p=m-1>>1;if(Q[p][0]<=Q[m][0])break;[Q[p],Q[m]]=[Q[m],Q[p]];m=p}}}}
 let best=-1,bs=1e9;for(let k=0;k<N;k++){if(!J.me[k]||cost[k]>1e8)continue;const x=X(k%J.nx),z=Z(k/J.nx|0),dx=Math.abs(x-J.px),dz=z-J.pz;if(dx<400||dx>950||dz<-dx*.75||dz>160||z>POS[2]-380)continue;const c=cost[k]+Math.abs(dx-600)*.6+J.see[k]*60;if(c<bs){bs=c;best=k}}
 if(best<0)return none();const W=[];for(let k=best;k>=0;k=fr[k])W.unshift({x:X(k%J.nx),z:Z(k/J.nx|0)});W.shift();if(W.length<6)return none();L.forEach((e,n)=>{e.fl={i:0,W:W.map((q,i)=>i>W.length-3?{x:q.x+(n-(L.length-1)/2)*44,z:q.z+n*6}:q),sd:W[W.length-1].x<J.px?-1:1};e.wait=n*5});G.fw9={L,sd:L[0].fl.sd,t:G.time,said:0}}
function roundSay(G){const F=G.fw9;if(!F)return;const L=F.L.filter(e=>fighting(e)&&!e.mk);if(!L.length){G.fw9=null;return}const sd=F.sd<0?'left':'right',e=L[0],seen=L.some(o=>los(G,eye(G),topOf(o))||up(G).some(w=>los(G,wingTop(w),topOf(o))));
 if(!F.said&&G.time-F.t>16&&G.time>35&&!(G.deaf>0)&&!(G.jam>0)&&!G.missiles.length&&!seen){F.said=1;G.alert={x:e.x,z:e.z,r:range(eye(G),e),band:0,sec:sd,t:G.time};radio(G,'some of them have dropped out. They went into the low ground on the '+sd+' and I have not seen them since.')}
 else if(F.said<2&&!seen&&range(eye(G),e)<900){F.said=2;G.alert={x:e.x,z:e.z,r:range(eye(G),e),band:1,sec:sd,t:G.time};ev(G,'say',{t:(G.N.auto?'Driver':'Loader')+': engines on the '+sd+', close. I cannot see them',v:1})}}
const DOC={us:'S',uk:'S',de:'S',ca:'S',se:'S',il:'S',sn:'S',cn:'S',bj:'S',jp:'S',dk:'S',fr:'S',rok:'S',mc:'S',tr:'S',td:'S',my:'',sg:'',su:'N',sb:'N',sr:'N',dd:'N',pl:'N',bm:'N',vd:'N',sj:'N',ws:'N',bg:'N',nk:'N',fa:'N'},plains=G=>!G.L.range&&!SOFT()&&!isHedge()&&!GEO.axis&&!GEO.wall&&!GEO.ice&&!G.N.convoy&&!G.N.hedge&&!(!G.atk&&(GEO.sea||G.N.air)),way=G=>plains(G)?DOC[G.nat]||'':'';
function drill(G,L){const w=way(G);if(!w||!L.length)return;L=L.filter(e=>!e.fl&&!e.aa);
 if(w==='N'){const C={};for(const e of L){const k=e.pl;C[k]=(C[k]||0);e.sec=(C[k]++>>1)%2;e.team=k+':'+(G.wave||0)+(G.counter?'c':'')}return}
 const T=L.filter(e=>e.type==='T72').sort((a,b)=>a.lane-b.lane),B=L.filter(e=>e.type!=='T72').sort((a,b)=>a.lane-b.lane);if(T.length<3)return;
 // where the last ones got to is where these go
 let c=CX[0];const F=G.en.filter(e=>!e.def&&!e.sea&&!L.includes(e)&&!e.fl).sort((a,b)=>b.z-a.z).slice(0,2);if(G.counter)c+=(G.R()<.5?-1:1)*430;else if(F.length>1)c=(F[0].x+F[1].x)/2;c=clamp(c,CX[0]-430,CX[0]+430);
 const rows=Math.ceil(T.length/10),per=Math.ceil(T.length/rows),sp=clamp(640/per,52,85),zs=T.map(e=>e.z).sort((a,b)=>a-b),z=Math.min(zs[zs.length>>1],(G.move||G).z-1250),K={z,go:0,t0:0,n:T.length,v:9,seen:false};K.L=L;
 T.forEach((e,i)=>{const row=i%rows,k=Math.floor(i/rows);e.ln=K;e.back=row*230;e.lane=c+(k-(per-1)/2)*sp+row*sp*.5;e.wait=Math.min(e.wait||0,14)});B.forEach((e,i)=>{e.ln=K;e.back=230+(rows-1)*230;e.lane=c+(i-(B.length-1)/2)*Math.min(150,560/B.length)+sp*.5;e.wait=Math.min(e.wait||0,18)});
 (G.lines||(G.lines=[])).push(K)}
function drillStep(G,dt){for(const K of G.lines||[]){if(K.end)continue;const A=K.L.filter(e=>!e.dead&&!e.fk&&!e.mk&&e.ln),T=A.filter(e=>e.type==='T72');if(!T.length){K.end=1;continue}
  if(!K.go){const up9=T.filter(e=>Math.abs(e.z-K.z+e.back)<26&&Math.abs(e.x-e.lane-drift(G)*.6)<45).length;if(up9>T.length*.5&&!K.t0){K.t0=G.time;if(T.some(e=>los(G,eye(G),topOf(e)))||up(G).some(w=>T.some(e=>los(G,wingTop(w),topOf(e)))))radio(G,'they are forming a line down there. When they come, they will all come together.')}
   if(up9>=T.length*.85||K.t0&&G.time-K.t0>22||G.time-(K.b0||(K.b0=G.time))>50){K.go=G.time;if(!(G.lnS>G.time)){G.lnS=G.time+90;radio(G,'here they come, the whole company at once!')}}}
  else{const T0=T.filter(e=>!(e.supp>0)),back=T0.length?T0.map(e=>K.z-e.back-e.z).sort((a,b)=>a-b)[T0.length>>1]:0,near=(G.move||G).z-K.z<1250;K.v=near?5.8:9;if(near&&!K.sm){K.sm=1;if(G.L.smoke)for(const o of[-150,0,150])G.smoke.push({x:T[T.length>>1].x+o,z:K.z+200,r:48,t:24});if(G.level>1&&!G.move)callArty(G,G.x,G.z,16)}if(T.filter(e=>e.pause>0).length*2<=T.length)K.z+=K.v*dt*(back>35?.45:1);if(G.push||T.every(e=>e.z>K.z+60))K.end=2}}}
// how one of them moves today. Returns undefined when the old rule should decide
function drillMove(G,e,r){if(G.push)return;if(GEO.axis&&!e.def&&!G.N.convoy&&!e.ln&&r>1150&&(!G.atk||G.counter)){e.vx=clamp((e.lane-e.x)*.05,-4,4);e.vz=e.v*1.3;return true}
 if(e.ln&&!e.ln.end){const K=e.ln,goal=K.z-e.back,sx=clamp((e.lane+drift(G)*.6-e.x)*.09,-4.5,4.5);if(!K.go){const dz=goal-e.z,X=(e.lane+drift(G)*.6)-e.x,l=Math.hypot(X,dz);if(l<14){e.vx=e.vz=0;return false}const v=Math.min(9.5,l*.3+2);e.vx=X/l*v;e.vz=dz/l*v;return true}
  if(e.lay>0&&(ROLL[G.N.skin&&G.N.skin.T72||'T72']||.5)<.5){e.vx=e.vz=0;return false}const d=goal-e.z;e.vx=sx;e.vz=K.v*(d>25?1.35:d<-25?.55:1);return true}
 if(e.sec!=null){if(e.type==='BMP'&&!G.N.cgun&&r<1750&&los(null,topOf(e),eye(G),true)){e.vx=e.vz=0;return false}if(r>2300)return;if(r<650)return;const P=G.pairs||(G.pairs={}),q=P[e.team]||(P[e.team]={turn:0,t:0});const M=G.en.filter(o=>o.team===e.team&&!o.dead&&!o.fk&&!o.mk);
  if(q.t!==G.time&&(G.time-(q.at||-99)>26||M.filter(o=>o.sec===q.turn).every(o=>o.bd&&o.bd.ok))){q.t=G.time;q.at=G.time;q.turn=1-q.turn;if(!M.some(o=>o.sec===q.turn))q.turn=1-q.turn;for(const o of M)o.bd=null}
  if(e.sec!==q.turn){e.vx=e.vz=0;return false}
  if(!e.bd){const p=eye(G);let best=null,bs=-9;for(let i=0;i<12;i++){const x=clamp(e.x+rnd(G,-70,70)+clamp((e.lane-e.x)*.3,-40,40),BOUNDS.x0,BOUNDS.x1),z=e.z+rnd(G,110,230);if(forest(x,z)||tooSteep(x,z))continue;const y=H(x,z),a=los(null,{x,y:y+2.4,z},p,true),b=los(null,{x,y:y+1.1,z},p,true),s=(a&&!b?3:!a?1.4:0)+(z-e.z)/200+G.R()*.5;if(s>bs){bs=s;best={x,z}}}e.bd=best||{x:e.x,z:e.z+150};if(!G.prS&&M.length>2&&los(G,p,topOf(e))){G.prS=1;radio(G,'half of them are sitting still and watching for us while the others drive. Then they change over.')}}
  const dx=e.bd.x-e.x,dz=e.bd.z-e.z,d=Math.hypot(dx,dz);if(d<13||dz<-6){e.bd.ok=true;e.vx=e.vz=0;return false}const v=e.v*1.6;e.vx=dx/d*v;e.vz=dz/d*v;return true}}
// a few shots and he is gone: back off the crest, along behind it, up again somewhere else
function shiftOff(G,e){if(!G.atk||e.mk||e.fk||e.mv2||e.gal||e.relic||way(G)!=='N'||G.counter&&!e.def)return false;e.sn=(e.sn||0)+1;if(e.sn<(G.level>1?2:3))return false;const p=eye(G);let best=null,bs=0;for(let i=0;i<22;i++){const x=e.x+(G.R()<.5?-1:1)*rnd(G,60,140),z=e.z+rnd(G,-45,35);if(x<BOUNDS.x0||x>BOUNDS.x1||forest(x,z)||tooSteep(x,z)||G.en.some(o=>o!==e&&!o.dead&&Math.hypot(o.x-x,o.z-z)<55||o.mv2&&Math.hypot(o.mv2[2].x-x,o.mv2[2].z-z)<55))continue;const y=H(x,z),a=los(null,{x,y:y+2.4,z},p,true),b=los(null,{x,y:y+1.1,z},p,true),s=(a?2:0)+(a&&!b?2:0)+G.R();if(a&&s>bs){bs=s;best={x,z}}}
 if(!best)return false;e.sn=0;e.mv2=[{x:e.x,z:e.z-30},{x:best.x,z:best.z-30},best];e.mvi=0;e.lay=0;if(!G.shiftS&&los(G,p,topOf(e))){G.shiftS=1;ev(G,'say',{t:'Gunner: he is backing off. He will come up again somewhere else',v:1})}return true}
function shiftMove(G,e){const w=e.mv2[e.mvi],dx=w.x-e.x,dz=w.z-e.z,d=Math.hypot(dx,dz);if(d<7){if(++e.mvi>=3){e.mv2=null;e.lane=e.x;e.fix=null;e.acq=0;e.hd=0;e.vx=e.vz=0;return false}}const v=e.type==='BMP'?6.5:5.2;e.vx=dx/(d||1)*v;e.vz=dz/(d||1)*v;return true}
const shots=G=>G.fired+(G.seats?G.seats.reduce((n,s,i)=>n+(i===G.sat?0:s.fired||0),0):0);
// the sack: nobody on that ridge fires until you do, or until you are nearly on top of them. Then all of them do
function sack(G){if(!G.atk||G.counter||way(G)!=='S'||G.clear||G.sackO===G.obj)return false;const D=G.en.filter(e=>e.def&&!e.relic&&!e.dead);if(!D.length)return false;if(G.sackK!==G.obj){G.sackK=G.obj;G.sackT=G.time;G.sackF=shots(G);G.sackN=D.length}
 const near=Math.min(...D.filter(e=>!e.fk).map(e=>Math.min(range(e,G),...up(G).concat(pals(G)).map(w=>range(e,w)))),9e9);if(shots(G)===G.sackF&&D.filter(e=>!e.fk).length>=G.sackN&&near>620&&!up(G).some(w=>w.fired3>G.sackT)&&G.time-G.sackT<80)return true;
 G.sackO=G.obj;G.volley=G.time+9;for(const e of D){if(e.fk)continue;e.reload=Math.min(e.reload,rnd(G,1,5));each(G,()=>{if(onMe(G,e)&&los(G,topOf(e),eye(G))){e.acq=Math.max(e.acq,.55);e.fix={x:G.x,z:G.z,n:0}}})}if(D.length>3&&G.time-G.sackT>5)radio(G,'that is what they were waiting for. All of them are firing!');return false}
function hitWing(G,w){aloud(G,()=>wingHit(G,w))}
function wingHit(G,w){if(w.neu){if(G.R()<.7){w.dead=true;w.up=false;ev(G,'wing',{w});const n=third(G).length;radio(G,n?'the Iranians have lost one. The others are staying where they are.':'the Iranians are gone. It is only us now.')}return}const q=G.R(),lead1=up(G)[0]===w;if(q<(w.kind==='M3F'?.7:G.N.frail||.38)){w.dead=true;w.up=false;ev(G,'wing',{w});ev(G,'say',{t:G.N.lead&&up(G).length?boss(G)+': '+w.id+' is burning!':lead1||!up(G).length?(up(G).length?boss(G)+': '+w.id+' is burning. I have the platoon!':G.N.net+': '+w.id+' is gone. You are on your own.'):boss(G)+': '+w.id+' is hit, he is burning!',v:1});if(up(G).length)giveSector(G)}
 else if(q<.55&&w.mob){w.mob=false;w.tx=w.x;w.tz=w.z;ev(G,'say',{t:w.id+': we lost a track, still shooting'})}
 else if(q<.68&&w.gun){w.gun=false;w.up=false;ev(G,'say',{t:w.id+': gun is out, I am eyes only'})}}
// ---------- ambush: nobody shoots until the leader says so ----------
function arm(G){if(G.L.range||!up(G).length)return;G.hold={t:G.time};for(const w of G.plt)w.up=false;if(G.N.lead)ev(G,'say',{t:'All '+G.N.me+', hold fire. Open on my shot.',v:1});else radio(G,G.atk&&!G.counter?'hold fire. Pick your target, we open together.':G.bp?'pick your targets. We open as soon as there are three of them.':'hold fire until my word.')}
function openFire(G,clean,why){aloud(G,()=>open9(G,clean,why))}
function open9(G,clean,why){G.hold=null;G.openT=G.time;G.openOk=clean;
 for(const w of up(G)){w.up=w.gun;w.t=rnd(G,12,16);w.load=clean?rnd(G,0,1.4):rnd(G,6,12);w.quick=clean?3:0;w.think=0}
 if(clean){if(G.N.lead&&!why)ev(G,'say',{t:'All '+G.N.me+', fire!',v:1});else radio(G,why||'all tanks, fire!');for(const e of alive(G))e.shock=28}
 else{if(up(G).length)radio(G,G.N.lead?'we are not set! Engaging!':'who fired? All tanks, engage!');if(!G.atk||G.counter)callArty(G,G.x,G.z,24);else if(G.level>1)callArty(G,G.x,G.z,30);for(const e of alive(G)){e.shock=0;if(!e.def)e.jink=6;if(G.L.smoke&&e.smoked<1&&e.id%2){e.smoked++;G.smoke.push({x:e.x,z:e.z+60,r:45,t:22})}}}}
function ambush(G,dt){const h=G.hold;if(!h||(h.k=(h.k||0)-dt)>0)return;h.k=.5;if(!up(G).length){G.hold=null;return}
 if(G.missiles.length||G.seats&&G.seats.some((s,i)=>i!==G.sat&&s.missiles&&s.missiles.length)||alive(G).some(e=>e.lay>0)){return openFire(G,true,'they have seen us. Fire!')}
 if(G.N.lead)return;if(G.move)return;if(G.N.air&&!G.atk&&!alive(G).some(e=>fighting(e)&&!inside(e)))return;if(G.atk&&!G.counter){if(G.time-h.t>14)openFire(G,true);return}
 const far9=G.N.fc>=.86?2150:G.N.fc>=.72?1900:1700;const p=eyeAt(G,G.x,G.z,2),ws=up(G).map(wingTop).concat(pals(G).map(palEye));let n=0,near=1e9;for(const e of G.en){if(!fighting(e)||inside(e))continue;const r=range(p,e)*(G.N.hedge?4.2:1);if(r<near)near=r;if(r<far9&&(los(G,p,topOf(e))||ws.some(w=>los(G,w,topOf(e)))))n++}
 if(n>=3||n&&near<far9-250||near<1200)openFire(G,true)}
// the loader does not wait to be told: he looks at what is out there and has the right round in his arms
function drumShot(G){const D=G.dr||(G.dr={SABOT:6,HEAT:6}),R=G.rounds,ok=k=>D[k]>0&&R[k]>0;ev(G,'fire',{});ev(G,'say',{t:'On the way!',v:1});let k=nextRound(G);const o=k==='SABOT'?'HEAT':'SABOT';if(!ok(k)&&ok(o)){ev(G,'say',{t:'Gunner: that drum is empty. Using the other one',v:1});k=o}G.nr=k;if(ok(k)){D[k]--;G.loaded=k;G.load=G.N.load}else{G.load=1000;if(R.SABOT+R.HEAT>0)ev(G,'say',{t:'Gunner: both drums are empty. Get us behind something and I will fill them',v:1})}G.ready=D.SABOT+D.HEAT}
function drumFill(G,dt){const D=G.dr;if(!D||G.L.range)return;const need=k=>Math.min(6,G.rounds[k]-(G.load<500&&G.loaded===k?1:0))-D[k];G.stow=G.h<.6&&!G.move?G.stow+dt*(G.hurt.gunner?.55:1):0;if(G.stow<2.8)return;G.stow=0;const k=need('SABOT')>0&&(D.SABOT<=D.HEAT||need('HEAT')<=0)?'SABOT':need('HEAT')>0?'HEAT':null;if(!k)return;D[k]++;const left=need('SABOT')+need('HEAT');if(G.load>500&&(D.SABOT>=3||D.HEAT>=3||left<=0)){const q=D.SABOT>0?'SABOT':'HEAT';D[q]--;G.loaded=q;G.load=G.N.load;ev(G,'say',{t:'Gunner: enough in the drums to fight with',v:1})}else if(left<=0)ev(G,'say',{t:'Gunner: both drums are full',v:1});G.ready=D.SABOT+D.HEAT}
function nextRound(G){let best=null,bd=1e9;for(const[id,m]of G.marks){if(m.dead||m.fk||!m.type||G.time-m.t>25||G.gs.e&&id===G.gs.e.id)continue;const d=range(G,m);if(d<bd){bd=d;best=m}}const t=best?best.type:G.gs.e?G.gs.e.type:'T72';return t==='BMP'||t==='TEAM'?'HEAT':'SABOT'}
// their picture of you: a place, not a radar track. Come up somewhere else and they start again
const here=(G,e)=>!!e.fix&&Math.hypot(e.fix.x-G.x,e.fix.z-G.z)<45;
// ---------- moments worth arguing about afterwards ----------
function freeze(G){const own=[...(G.craft||[]),G.aboard,...G.plt.map(w=>w.aboard)].filter(c=>c&&(c.who===G||c.load&&c.load.includes(G))).map(c=>[c,c.who,c.load]);for(const[c]of own){if(c.who===G)c.who=null;if(c.load)c.load=c.load.filter(o=>o!==G)}try{return structuredClone(Object.assign({},G,{pa:null,pb:null,legA:null,legB:null,legR:null,legOf:null,tk:null,R:null,L:null,N:null,events:[],mom:null}))}finally{for(const[c,w,l]of own.reverse()){c.who=w;if(l)c.load=l}}}
function moment(G,k){if(!G.mom||G.momEnd||G.mom.length>=14||G.mom.some(m=>m.k===k&&G.time-m.t<20))return;G.mom.push({k,t:G.time,g:freeze(G),x:G.x,z:G.z,did:k==='early'?'b':null})}
// what did you actually do? a = the drill, b = the other thing
function judge(G){if(G.mom)for(const m of G.mom)if(!m.did){const dt=G.time-m.t,moved=!!G.move||Math.hypot(G.x-m.x,G.z-m.z)>40;if(m.k==='laid'?G.h<.8||moved:m.k==='warn'?G.move&&G.move.len>150||G.bp>m.g.bp:moved)m.did='a';else if(dt>(m.k==='laid'?4:m.k==='warn'?15:14))m.did='b'}}
function thaw(m,seed){const g=structuredClone(m.g);g.R=mulberry(seed);g.L=LEVELS[g.level];g.N=NATIONS[g.nat];g.over=null;return g}
// play one branch on with the computer in command, and say whether the tank was still in the fight
function branch(m,way,seed,secs){const g=thaw(m,seed),B=newBot(),k0=g.kills+g.mates;g.hatch=Math.min(g.hatch||0,1);
 if(way==='a'){if(m.k==='laid'||m.k==='third')jockey(g,g.R()<.5?1:-1,false);else if(m.k==='warn')fallBack(g,false)}
 else{B.still=m.k==='laid'?10:25;if(m.k==='early'&&g.hold)openFire(g,false)}
 for(let i=0;i<secs*10&&!g.over;i++){step(g,.1);botStep(g,.1,B);g.events.length=0}
 return{ok:!(g.over&&!g.over.win)&&g.mob&&g.gun,k:g.kills+g.mates-k0,left:up(g).length}}
// your platoon: they hold the same ridge line as you, and Two-One calls what is coming
// wingmen take spots about a platoon interval off your flanks, where you can actually see them
function placePlatoon(G,at){const C=at||G,p=eyeAt(G,C.x,C.z,1),used=[{x:C.x,z:C.z}].concat(pals(G).map(w=>({x:w.tx,z:w.tz})));if(G.split&&(!G.atk||G.counter||G.clear))G.split=null;for(const w of G.plt){if(w.dead||!w.mob||G.split&&G.split.includes(w)){used.push({x:w.x,z:w.z});continue}const side=Math.sign(w.dx);let best=null,bs=1e9;
  for(const a of[70,100,130,160,200,250,310,380])for(const s of[side,-side])for(const dz of[0,30,-30,60]){let x=clamp(C.x+s*a,BOUNDS.x0,BOUNDS.x1),z=C.z+dz;if(!onFloor(x,z,170))continue;if(G.N.hedge&&!G.L.range){if(dz)continue;const q=behind(x,z,1);if(!q)continue;x=q.x;z=q.z}if(GEO.wall&&!G.L.range&&atWall(C.x,C.z)){if(dz)continue;z=wallZ(x)+24}if(forest(x,z)||used.some(q=>Math.hypot(q.x-x,q.z-z)<65))continue;
   const sc=Math.abs(a-Math.abs(w.dx))+(s===side?0:150)+Math.abs(dz)*.5+(los(G,p,{x,y:H(x,z)+2.4,z},true)?0:1000);if(GEO.sea&&atSea(x,z+inland()*6))continue;if(sc<bs){bs=sc;best={x,z}}}
  if(best){w.tx=best.x;w.tz=best.z;used.push(best)}}if((!G.atk||G.counter)&&!CT&&!G.N.hedge&&!isRubber()&&!GEO.wall){const free=nests().filter(n=>Math.hypot(n.x-C.x,n.z-C.z)>50);for(const w of up(G)){if(!w.mob)continue;let q=null,bd=110;for(const n of free){const d=Math.hypot(n.x-w.tx,n.z-w.tz);if(d<bd){bd=d;q=n}}if(q){w.tx=q.x;w.tz=q.z;free.splice(free.indexOf(q),1)}}}G.pltAt={x:C.x,z:C.z}}
function together(G,m){if(G.N.gaps)return;placePlatoon(G,m);const L=up(G).filter(w=>w.mob&&!w.aboard),contact=m.back&&alive(G).some(e=>fighting(e)&&range(e,G)<2200);let k=0;for(const w of L){w.goAt=contact&&k++%2?G.time+Math.min(11,m.dur*.3):0;if(w.goAt&&w.gun){w.up=true;w.t=12}}
 if(contact&&L.some(w=>w.goAt)&&!(G.togS>G.time)){G.togS=G.time+60;radio(G,'we are moving with you. '+L.filter(w=>w.goAt).map(w=>w.id).join(' and ')+' will cover, and then follow.')}}
// close in, nobody misses and nobody is ignored
function melee(G,dt){for(const w of G.plt){if(w.dead||w.aboard)continue;let e=null,bd=G.N.hedge?70:320;for(const o of G.en){if(!fighting(o)||o.sea||o.type==='TEAM'||o.alt)continue;const d=range(o,w);if(d<bd){bd=d;e=o}}if(!e)continue;if(!los(G,topOf(e),wingTop(w)))continue;
  if(w.gun&&!e.trk&&G.R()<dt*.055*Math.pow(G.K,-.3)){w.fired3=G.time;ev(G,'pfire',{w,e});kill(G,e,false);continue}
  if(!(e.supp>0)&&!e.trk&&G.R()<dt*.06*G.KS*(bd<150?2:1)){(e.flash=G.time,e.vs=1,e.vt=G.time,ev(G,'flash',{e,far:true}));hitWing(G,w)}
  if(!e.def&&!G.push&&!(e.stopAt>G.time)){e.stopAt=G.time+18;e.pause=Math.max(e.pause||0,6)}}}
// the end of a defence: somebody comes, from the flank and in plain sight, or the thing that you were buying time for is finished
const HELP={no:['LEO1','no',4,'the Leopards are here from Setermoen! On the SIDE.','The Leopards of Brigade North have come up the road from Setermoen, and the ridge above the airfield is still yours.'],us:['M1','us',4,'3rd Armored is here! M1s coming up on the SIDE. Hold on a minute longer.','The 3rd Armored Division has come up on your flank, and the gap is closed.'],de:['LEO2','de',4,'the 5th Panzer Division is here! Leopards on the SIDE.','The 5th Panzer Division has come up on your flank.'],uk:['CH','uk',4,'the Hussars are here! Chieftains coming in on the SIDE.','The next battle group has come in on their flank.'],
 fr:['M1','us',3,'the Americans have come up from Steglitz! M1s in the street on the SIDE. They are ours, do not shoot.','The American tank company has come up from its own sector to cover you, and the last bus has left the flats.'],
 dk:['OLI','dk',3,'the rest of the regiment is here, on the SIDE!','The rest of the regiment has come up through the hedges beside you.'],se:['S103','se',3,'the brigade is here! Tanks on the SIDE.','The brigade has come up beside you, and the road to Boden is shut.'],bg:['T59F','bg',4,'the 3rd Army is here! T-55s on the SIDE.','The 3rd Army has come up on their flank.'],
 ma:['M48F','ma',4,'the reserve is here! M48s coming along the wall on the SIDE.','The reserve has come along behind the wall and closed the holes.'],il:['MK2','il',4,'the reserve division is here! Merkavas on the SIDE.','The reserve division has come up the escarpment and into their flank.'],
 sn:['CH','ir',4,'there are more Chieftains on the SIDE, a whole company. The captain says that they are with him.','The rest of the Iranian battalion had been told to stay out of it. They came anyway, and the road is shut.'],ly:['T59F','ly',4,'the garrison has come out! T-55s on the SIDE.','The garrison has come out from the airstrip and into their flank.'],
 sg:['AMX13','sg',3,'the engineers have the water running, and the second company is here, on the SIDE.','The water is running, and the second company has come in through the rows beside you.'],bj:['T59F','bj',4,'the group army is here! Tanks on the SIDE.','The group army has come up the pass behind you.'],cn:['T59F','cn',4,'the group army is here! Tanks on the SIDE, along the bank.','The group army has come up along the river and into their flank.'],
 jp:['T74','jp',4,'the division is here! Type 74s on the SIDE.','The rest of the division has come up on their flank.'],nk:['T62F','nk',4,'the corps has caught up with us! Tanks on the SIDE.','The rest of the corps has come up on their flank.'],fa:['T59F','fa',4,'the Santiago brigade is here! T-55s coming down the mountain road on the SIDE.','The brigade from Santiago has come down out of the mountains and into their flank.']};
function relief(G){if(!G.push||G.rout||G.N.lead||G.atk||G.N.convoy)return;const s=G.time-G.push,C=G.move||G;
 if(G.nat==='ca'){if(s>25&&!G.reliefT){G.reliefT=G.time;radio(G,'the last of the ambulances are on the bridge now. Ninety seconds, and then the engineers will drop it.')}
  if(s>85&&!G.brS){G.brS=1;radio(G,'the ambulances are half way over. A little longer.')}
  if(s>115&&!G.over){for(let i=0;i<7;i++)ev(G,'boom',{x:CX[2]+rnd(G,-240,240),z:POS[2]+rnd(G,330,520),s:2.6});rout(G,'The last of the ambulances are over, and the engineers have dropped the bridge. There is nothing here for them to take any more. Boats will come for you after dark.')}return}
 const H4=HELP[G.nat];if(!H4||G.reliefT||s<(SOFT()?42:G.N.hedge?45:55))return;G.reliefT=G.time;const n=H4[2]-(G.level<2?1:0),sd=C.x>CX[Math.min(2,G.bp)]?-1:1;
 for(let i=0;i<n;i++){let a={x:clamp(C.x+sd*(G.N.hedge?230:540+i*50),BOUNDS.x0,BOUNDS.x1),z:Math.min(BOUNDS.z1,C.z+(G.N.hedge?150:210)+i*28)},b={x:clamp(C.x+sd*(G.N.hedge?95+i*48:190+i*72),BOUNDS.x0,BOUNDS.x1),z:C.z-(G.N.hedge?0:20)};if(CT){a=freeNear(a.x,a.z);b=freeNear(b.x,b.z)}else if(isRubber()||G.N.hedge)b=behind(b.x,b.z,1)||b;if(GEO.wall&&atWall(C.x,C.z))b.z=wallZ(b.x)+24;
  G.plt.push({id:'Relief-'+(i+1),kind:H4[0],who:H4[1],relief:true,dx:sd*(190+i*72),x:a.x,z:a.z,tx:b.x,tz:b.z,gun:true,mob:true,dead:false,up:false,t:1,load:0,think:0,shot:0,quick:4})}
 for(const e of G.en)if(fighting(e)&&!e.sea)e.supp=Math.max(e.supp||0,5);radio(G,H4[3].replace('SIDE',sd<0?'left':'right'));ev(G,'relief',{sd})}
// they have had enough: let them be seen turning round before anybody says that it is over
function rout(G,why){if(G.rout)return;G.rout={t:G.time,why};each(G,()=>G.missiles.forEach(m=>m.done=true));for(const c of G.craft||[])if(!c.dead&&(c.st==='run'||c.st==='ramp')){c.st='back';c.v=0}for(const e of G.en){e.fix=null;e.lay=0;e.acq=0;e.sea&&e.sea.swim&&(e.sea=null)}radio(G,G.en.some(e=>fighting(e)&&!e.def)?'look at them, they are turning round! They have had enough.':'that is the last of them.');ev(G,'rout',{})}
// one of yours has lost a track and the line is moving. Unseen, another tank puts a cable on him. In contact he covers you, then the crew spikes the gun and rides out with the infantry
function leftBehind(G,w,dt){if(w.aboard)return;if(w.mob||w.dead)return;const m=G.move;
 if(!w.fate&&m&&m.len>250){const v={x:w.x,y:H(w.x,w.z)+1.3,z:w.z};if(!m.back){w.fate='cover';if(w.gun)ev(G,'say',{t:w.id+': cannot follow. I will cover you from here'});return}
  const seen=alive(G).some(e=>range(e,w)<1900&&los(G,topOf(e),v)),h=G.plt.find(o=>o!==w&&!o.dead&&o.mob&&!o.pulls);
  if(!seen&&h){w.fate='tow';w.tow=h;h.pulls=w;ev(G,'say',{t:h.id+': nobody can see him. I have a cable on '+w.id+', coming slowly',v:1})}
  else{w.fate='stay';w.stayT=0;ev(G,'say',{t:w.id+(w.gun?': go! I will keep their heads down, then we walk':': go! We are getting out'),v:1})}}
 if(w.fate==='cover'&&m&&m.back)w.fate=null;
 if(w.tow){const h=w.tow;if(h.dead||!h.mob){h.pulls=null;w.tow=null;w.fate='stay';w.stayT=0;return}w.tx=h.tx+34;w.tz=h.tz+8;if(!m&&Math.hypot(w.tx-w.x,w.tz-w.z)<2){h.pulls=null;w.tow=null;w.fate=null}}
 if(w.fate==='stay'){w.stayT+=dt;if(w.gun&&w.t<1&&!w.up){w.up=true;w.t=20}const near=Math.min(9e9,...alive(G).map(e=>range(e,w)));
  if(!w.gun&&w.stayT>8||w.stayT>75||near<650){w.dead=true;w.up=false;w.out=true;ev(G,'boom',{x:w.x,z:w.z,s:.8});ev(G,'say',{t:w.id+(carried(G)?': gun is spiked, all of us are out. We are on the carrier':': gun is spiked, all of us are out, on foot'),v:1});if(up(G).length)giveSector(G)}}}
function turrets(G,dt){if(!G.N.bunk||G.atk)return;if(!G.bunk){G.bunk=[];for(const b of[0,1])for(const s of b?[-1,1]:[-1,0,1]){const a=eyeAt(G,CX[b],zAt(b,CX[b]),2);let best=null,bs=-1;for(let i=0;i<60;i++){const x=CX[b]+s*170+rnd(G,-80,80),z=zAt(b,clamp(x,FPX[b][0],FPX[b][2]))-rnd(G,70,250),q={x,y:H(x,z)+1.7,z};if(forest(x,z)||G.bunk.some(o=>Math.hypot(o.x-x,o.z-z)<70))continue;let v=los(G,a,q,true)?4:0;for(const f of[500,900,1300])for(const o of[-250,0,250]){const u=x+o,w=z-f;if(los(G,q,{x:u,y:H(u,w)+2.2,z:w},true))v++}if(v>bs){bs=v;best={x,z}}}
  if(best)G.bunk.push({x:best.x,z:best.z,b,t:rnd(G,3,9),dead:false,yaw:0})}}
 if(G.hold)return;for(const o of G.bunk){if(o.dead||(o.t-=dt)>0)continue;o.t=2;const a={x:o.x,y:H(o.x,o.z)+1.5,z:o.z};let best=null,bd=1250;for(const e of G.en){if(!fighting(e))continue;const d=range(o,e);if(d<bd&&los(G,a,topOf(e))){bd=d;best=e}}if(!best)continue;o.t=rnd(G,9,13);const e=best;o.yaw=bearing(o,e);ev(G,'pfire',{w:o,e});
  if(!G.oldSaid){G.oldSaid=true;radio(G,'the old German turrets are firing.')}for(const q of alive(G))if(range(o,q)<1600){q.acq*=.72;q.lay=Math.max(0,q.lay-1)}
  const hit=G.R()<.5;if(hit&&e.type==='BMP'){kill(G,e,false);ev(G,'say',{t:'The old turret got a carrier'})}else if(hit&&G.R()<.42)disable(G,e,'m');else ev(G,'boom',{x:e.x+rnd(G,-9,9),z:e.z+rnd(G,4,20),s:.4});
  if(G.R()<.16){o.dead=true;ev(G,'boom',{x:o.x,z:o.z,s:1.2});ev(G,'say',{t:'They have knocked out one of the old turrets'})}}}
// ---------- the other kind of war ----------
// what is on the ground, and what is in the sky. A flash far off blinds every sight on both sides and silences the radio: the one moment when nobody can see you move
const foul=(G,x,z)=>G.dirty&&G.dirty.some(q=>Math.hypot(q.x-x,q.z-z)<q.r)?1:0,clean=(G,b)=>{const c=[0,1,2].filter(f=>!foul(G,FPX[b][f],zAt(b,FPX[b][f])));return c.length?c[Math.floor(G.R()*c.length)]:Math.floor(G.R()*3)};
const COUNT=[['Fifty-two.',52],['Thirty-one.',31],['Seventeen.',17]];
function nbc(G,dt){if(!G.N.nbc||G.L.range)return;each(G,()=>{G.hatch=0});if(!G.dirty){G.dirty=(G.atk?[1,0]:[1,2]).map(b=>{const x=FPX[b][Math.floor(G.R()*3)];return{x,z:zAt(b,x),r:95}});G.fl={n:0,t:rnd(G,100,140)};each(G,()=>{G.dose=0})}
 each(G,()=>{if(foul(G,G.x,G.z)&&!(G.move&&G.move.len>150)){if(!G.foulT||G.time-G.foulT>18){G.foulT=G.time;ev(G,'say',{t:'Driver: the paper is changing colour. Not here',v:1})}G.dose=(G.dose||0)+dt;if(G.dose>28&&!G.sick){G.sick=true;ev(G,'say',{t:'Loader is being sick in his mask. He will be slower',v:1})}}});
 if(G.blind>0){G.blind-=dt;if(G.blind<=0)ev(G,'say',{t:'Gunner: sight is coming back',v:1})}if(G.deaf>0)G.deaf-=dt;
 if(G.far){G.far.t-=dt;if(G.far.t<=0){const q=G.far;G.far=null;ev(G,'blast',{i:q.i});ev(G,'say',{t:'Gunner: '+COUNT[q.i][0].toLowerCase(),v:1})}}
 const F=G.fl;if(F.n>=[0,1,2][G.level]||G.far||(F.t-=dt)>0||G.missiles.length||G.jet&&G.jet.phase!=='out'||G.shells.length)return;
 const i=F.n++;F.t=rnd(G,105,150);G.far={i,t:COUNT[i][1]};G.blind=9;G.deaf=24;each(G,()=>cancel(G));ev(G,'nuke',{i,a:rnd(G,-.75,.75)});ev(G,'say',{t:i?'Flash! Eyes down':'Flash! Eyes down. Sights are white, radio is gone',v:1});
 for(const e of G.en){e.acq=0;e.fix=null;e.lay=0;e.tw=null;e.reload=Math.max(e.reload,9);e.shock=Math.max(e.shock,9)}for(const w of G.plt)w.load=Math.max(w.load,9)}
function platoon(G,dt){if(G.L.range)return;nbc(G,dt);turrets(G,dt);neutrals(G,dt);for(const w of G.plt)leftBehind(G,w,dt);if(!G.move&&!(G.stayT>G.time)&&Math.hypot(G.x-G.pltAt.x,G.z-G.pltAt.z)>60&&!isFwd(G))placePlatoon(G);
 for(const w of G.plt)wing(G,w,dt);melee(G,dt);relief(G);ambush(G,dt);if(!G.alone&&!G.atk&&!G.N.lead&&G.plt.length&&G.time>5&&!up(G).length&&!pals(G).length){G.alone=true;G.hold=null;radio(G,'you are the only one still answering on that ridge. When to leave it is up to you.')}
 each(G,()=>contacts(G,dt))}
// what the others on the net call out to this one tank
function contacts(G,dt){G.callT-=dt;if(G.callT>0||G.deaf>0)return;G.callT=2;const p=eye(G),best={};
 if(G.N.hedge){let c=null,bd=560;for(const e of G.en){if(!fighting(e)||e.def||e.peek>1||Math.hypot(e.vx,e.vz)<.5||los(G,p,topOf(e))||G.time-(e.heard||-99)<16)continue;const d=range(e,p);if(d<bd){bd=d;c=e}}if(!c)return;G.callT=5;for(const e of G.en)if(Math.hypot(e.x-c.x,e.z-c.z)<130)e.heard=G.time;const m=Math.max(1,Math.round(bd/50))*50,a=wrap(bearing(p,c)),w=Math.abs(a)<.35?'ahead':a>0?'to the left':'to the right';G.alert={x:c.x+rnd(G,-20,20),z:c.z,r:m,band:bd<200?2:1,sec:'front',t:G.time,ear:true};ev(G,'say',{t:'Loader: engine '+w+', '+m+(bd<200?'. Very close!':''),v:1});return}
 for(const e of G.en){if(!fighting(e)||!known(G,e))continue;const r=range(e,p);if(r>2600)continue;const dx=e.x-G.x,sec=dx<-280?'left':dx>280?'right':'front',band=r<900?2:r<1700?1:0,key=sec+band;
  if(!G.called[key]&&(!best[key]||r<best[key].r))best[key]={e,r,sec,band,key}}
 const c=Object.values(best).sort((a,b)=>b.band-a.band||a.r-b.r)[0];if(!c)return;
 for(let b=0;b<=c.band;b++)G.called[c.sec+b]=true;G.callT=9;
 const n=G.en.filter(e=>fighting(e)&&Math.hypot(e.x-c.e.x,e.z-c.e.z)<250).length,what=(n>2?'platoon of ':'')+tankName(G,c.e)+(n>1?'s':''),m=Math.round(c.r/100)*100,where=c.sec==='front'?'to your front':'on your '+c.sec;
 G.alert={x:c.e.x,z:c.e.z,r:m,band:c.band,sec:c.sec,t:G.time,def:!!c.e.def};mark(G,c.e,false,c.e.type);
 ev(G,'say',{t:boss(G)+': '+(c.e.def?what+' dug in '+where+', '+m:c.band===2?what+' closing '+where+', '+m+'!':'contact, '+what+' '+where+', '+m),v:1})}
function scorecard(G){const r=G.rg,avg=r.times.length?r.times.reduce((a,b)=>a+b)/r.times.length:null;
  return[{ok:r.hits>=8,name:'Hit 8 of 10 targets',got:r.hits+' of '+r.shown},{ok:avg!=null&&avg<=G.N.std.avg,name:'Average '+G.N.std.avg+' s or less to a hit',got:avg==null?'no hits':Math.round(avg)+' s'},{ok:G.fired>0&&r.hits>=G.fired*Math.round(G.N.fc*7.4)/10,name:Math.round(G.N.fc*7.4)+' hits per 10 rounds',got:r.hits+' from '+G.fired}]}
// ---------- gunnery range: six tasks of targets that show for a while, then drop ----------
const TASKS=[{n:1,say:'one tank, stationary'},{n:1,say:'one BMP, stationary',bmp:1},{n:1,say:'one mover',move:1},{n:2,say:'two tanks'},{n:2,say:'a tank and a moving BMP',bmp:1,move:1},{n:3,say:'three targets',bmp:1,move:1}];
function popTarget(G,type,moving,slot,wide=.45,far=1900){let best=null;
 for(let i=0;i<300&&!best;i++){const from=eyeAt(G,G.x,G.z,i<150?1:2),a=rnd(G,-wide,wide)+(slot-1)*.12,r=rnd(G,far<1200?600:800,i<200?far:Math.min(far,1300)),x=G.x+Math.sin(a)*r,z=G.z-Math.cos(a)*r,q={x,y:H(x,z)+2.4,z};if(!forest(x,z)&&los(G,from,q)&&(!moving||los(G,from,{x:x+40,y:H(x+40,z)+2.4,z})))best={x,z}}
 if(!best)return;const dir=G.R()<.5?1:-1;G.en.push({id:++G.total,type,x:best.x,z:best.z,x0:best.x,vx:moving?5*dir:0,vz:0,dead:false,acq:0,reload:999,halt:1,pl:0,smoked:9,jink:0,target:true,t:0})}
// the lesson that comes before the six tasks: drive, hide, shoot, move after shooting, then find one that nobody marked.
// Nothing in it is timed or counted. It has its own dice and ends back at the firing point, so the tasks that follow are the ones the computer is measured on
const LESSON=['drive','hide','rise','shoot','scoot','find','back'];
function startLesson(G){G.les={k:0,t:0,x:G.x,z:G.z,R:G.R,flag:null,e:null,moved:false};G.R=mulberry(((G.seed||1)^0x5bd1e995)>>>0);G.les.flag=flagSpot(G)}
// somewhere easy to drive to, a little ahead, off to one side and in plain view
function flagSpot(G){let best=null,bs=1e9;for(const s of[1,-1])for(const dx of[45,60,80,100])for(const dz of[-40,-60,-85,-25]){const x=G.x+s*dx,z=G.z+dz;if(x<BOUNDS.x0+20||x>BOUNDS.x1-20||z<BOUNDS.z0+20||forest(x,z)||atSea(x,z)||tooSteep(x,z))continue;const m=plan(G,x,z,false),d=Math.hypot(dx,dz),v=(m.len/d-1)*200+steepAt(x,z)*120+(los(null,{x:G.x-s*4,y:H(G.x,G.z)+9,z:G.z+22},{x,y:H(x,z)+1,z},true)?0:300)+Math.abs(d-85)*.4+Math.hypot(m.x-x,m.z-z)*4;if(v<bs){bs=v;best={x,z}}}return best||{x:G.x+60,z:G.z-50}}
const lessonAt=G=>G.les?LESSON[G.les.k]:null;
function nextLesson(G,k){const S=G.les;S.k=k==null?S.k+1:k;S.t=0;S.e=null;S.tries=0;S.moved=false;const at=LESSON[S.k];if(at==='hide'&&G.hWant<.5)setHeight(G,1);if(at==='shoot'||at==='find'){G.rounds=Object.assign({},G.N.rounds);G.ready=G.N.ready}}
function skipLesson(G){if(!G.les||lessonAt(G)==='back')return;cancel(G);G.en=[];nextLesson(G,LESSON.length-1)}
function lesson(G,dt){const S=G.les,at=LESSON[S.k];S.t+=dt;if(G.move)S.moved=true;const there=S.moved&&!G.move;
 for(const e of G.en)if(e.dead)e.down=(e.down||0)+dt;
 if(at==='drive'){if(there){if(S.held||Math.hypot(G.x-S.flag.x,G.z-S.flag.z)<75)return nextLesson(G);S.moved=false}}
 else if(at==='hide'){if(!G.move&&G.hWant<.5&&G.h<.3&&S.t>1)nextLesson(G)}
 else if(at==='rise'){if(!G.move&&G.h>.95)nextLesson(G)}
 else if(at==='shoot'||at==='find'){if(S.e&&S.e.dead){if(S.e.down>1.4){G.en=[];nextLesson(G)}return}
  if(!S.e&&!G.move&&S.t>.6){popTarget(G,'T72',false,1,at==='find'?.4:.2,1100);S.e=G.en[G.en.length-1]||null;if(S.e){S.e.quiet=at==='find';S.t=0}else if(++S.tries>4)nextLesson(G)}
  if(S.e&&S.e.quiet&&(S.t>40||G.gs.e===S.e))S.e.quiet=false}
 else if(at==='scoot'){if(there)nextLesson(G)}
 else{if(G.move)return;if(Math.hypot(G.x-S.x,G.z-S.z)>=8&&S.tries++<1){G.free=true;const ok=moveTo(G,S.x,S.z,false,true);G.free=false;if(ok)return}
  G.x=S.x;G.z=S.z;G.hWant=1;G.fired=G.hits=G.kills=0;G.marks.clear();G.rounds=Object.assign({},G.N.rounds);G.ready=G.N.ready;G.R=S.R;G.les=null;G.taught=true;G.rg.wait=6;ev(G,'say',{t:'Tower: now for marks. Six tasks, and they drop if you are slow.',v:1})}}
function rangeStep(G,dt){if(G.les)return lesson(G,dt);const R=G.rg;
 for(const e of G.en){e.t+=dt;if(e.dead){e.down=(e.down||0)+dt;continue}if(e.vx){e.x+=e.vx*dt;if(Math.abs(e.x-e.x0)>70)e.vx=-e.vx}
  if(e.t>R.limit){e.gone=true;R.missed++;if(G.gs.e===e)cancel(G);ev(G,'say',{t:'Tower: target down. Missed it.',v:1})}}
 for(const e of G.en)if(e.dead&&!e.gone&&e.down>1.2){e.gone=true;R.hits++;R.times.push(e.t-e.down)}
 G.en=G.en.filter(e=>!e.gone);if(G.en.length)return;
 R.wait-=dt;if(R.wait>0)return;
 if(R.task>=TASKS.length){const s=scorecard(G),n=s.filter(c=>c.ok).length;return end(G,n===s.length,n+' of '+s.length+' standards met.')}
 const k=TASKS[R.task++];R.limit=25+k.n*12+G.N.std.extra;R.wait=5;R.shown+=k.n;ev(G,'say',{t:'Tower: task '+R.task+', '+k.say+'. Watch your lane.',v:1});
 for(let i=0;i<k.n;i++){const last=i===k.n-1;popTarget(G,k.bmp&&last?'BMP':'T72',k.move&&last,k.n>1?i*2/(k.n-1):1)}}
// ---------- the computer commander: watch it play, or be measured against it ----------
// it acts only on what a commander could know: vehicles in sight, radio marks, and warnings the crew calls out
// how long a person takes to pick a tank out by eye on a small screen: quick if it has just fired, is marked, or the
// radio has said where to look; slow if it is far off, still, or outside the way he is facing. Busy eyes are slower
// he shuts his hatch when things fall on him, a moment late as anybody would, and sees less with it shut. He looks at everything a little or at one place well
function mind(G,B,dt){const can=!G.hurt.tc&&!G.N.nbc,hot=G.prep>0&&!G.atk||G.arty.some(a=>a.warned&&Math.hypot(a.x-G.x,a.z-G.z)<130)||!!(G.laid&&G.time-G.laid.t<5)||!!(G.jet&&(G.jet.phase==='run'||G.jet.phase==='guided'));
 if(hot){B.hr=(B.hr==null?.4+G.R()*.9:B.hr)-dt;if(B.hr<=0)B.shut=G.time}else B.hr=null;const seen=G.gs.e||G.alert&&G.time-G.alert.t<25||G.time<30;if(seen)B.busy=G.time;
 G.hatch=!can||B.shut!=null&&G.time-B.shut<4?0:G.time-(B.busy||0)>20&&!G.move?2:1;
 const s=B.scan||(B.scan={a:0,wide:true,t:0});if((s.t-=dt)<=0){const a=G.alert,p=eye(G);if(G.gs.e){s.wide=G.R()<.3;s.a=bearing(p,G.gs.e);s.t=2}else if(a&&G.time-a.t<12&&G.R()<.8){s.wide=false;s.a=bearing(p,a);s.t=5}else{s.wide=!s.wide;s.a=s.wide?0:rnd(G,-.9,.9);s.t=s.wide?5:4}}}
const glimpse=(G,B,e,d,p)=>{const s=B.scan;if(!s)return 1;const o=Math.abs(wrap(bearing(p,e)-s.a));return(s.wide?(d<900?.8:1.25)*(o>1.7?1.7:1):o<.17?.42:o<.5?1.5:3.2)*[1.4,1,.8][+G.hatch||0]};
// an enemy commander has the same choice, and changes over every few seconds
const glance=(e,r,t)=>(t/9+(+e.id||0)*.37)%1<.4?r>900?1.7:.7:r>900?.55:1.18;
const noticed=(G,B,e,p,dt)=>{const M=B.eyes||(B.eyes=new Map());let n=M.get(e);if(!known(G,e))return false;if(n&&n.ok){n.t=G.time;return true}if(!n)M.set(e,n={v:0,t:G.time,ok:false});
 const d=range(p,e),a=G.alert,told=a&&G.time-a.t<14&&Math.hypot(a.x-e.x,a.z-e.z)<260||G.time-(e.flash||-99)<4,mv=Math.hypot(e.vx||0,e.vz||0)>.5;
 let T=G.L.markers?1.6:told?3:(d<500?2.5:d<900?5:d<1500?10:d<2000?18:30)*(mv?1:1.9)*glimpse(G,B,e,d,p);if(!B.scan&&Math.abs(wrap(bearing(p,e)-G.yaw))>.5)T*=G.L.markers?1.5:1.8;if(G.gs.e)T*=1.5;
 n.v+=dt*(.5+G.R())/T;n.ok=n.v>=1;n.t=G.time;return n.ok};
function botStep(G,dt,B){if(G.over)return;if(B.human)mind(G,B,dt);if(G.aboard)return; const p=eye(G),vis=G.en.filter(e=>fighting(e)&&range(e,p)<2600&&los(G,p,topOf(e)));
 // by threat: tanks before carriers, near before far, and anything working round a flank can rake the whole line.
 // Only ones the gunner can see from his sight, which sits lower than your head
 const lay=eyeAt(G,G.x,G.z,2),threat=e=>(G.N.ac?useful(G,e)?900:0:e.type==='T72'?900:0)-range(p,e)+(inSector(G,e)?500:0)+(e.lay>0?900:0)+600*Math.min(1,Math.abs(wrap(bearing(p,e)))/1.2);
 for(let i=vis.length-1;i>=0;i--)if(!los(G,lay,topOf(vis[i]))||B.human&&!noticed(G,B,vis[i],p,dt))vis.splice(i,1);vis.sort((a,b)=>threat(b)-threat(a));
 if(G.L.range){B.think-=dt;if(B.think>0)return;B.think=2;if(!G.gs.e){if(vis[0]){designate(G,vis[0])}}else if(G.gs.phase==='ready'&&!G.cleared){order(G)}return}
 const miss=G.missiles.length>0,art=G.arty.some(a=>a.warned&&Math.hypot(a.x-G.x,a.z-G.z)<60),spot=G.spots.find(q=>Math.hypot(q.x-G.x,q.z-G.z)<45);
 const pit=inPit(G),many=(pit?6:3)+(G.hurt.tc?2:0);const stay=miss&&G.gs.e===G.missiles[0].e&&(G.gs.e.type!=='TEAM'||range(p,G.gs.e)<=COAX&&Math.abs(wrap(bearing(p,G.gs.e)-G.yaw))<.5); // worth staying up for only if you can get him first
 const J=G.jet;if(J&&J.phase!=='out'){if(B.j!==J){B.j=J;B.jr=.6+G.R()*1.8;B.calm=G.R()<.8;B.jd=false}
  if(J.phase==='look'||J.phase==='turn'){if(B.calm&&!(G.laid&&G.laid.e.lay>0&&!(B.still>0))&&!miss){if(G.move&&J.t<6)halt(G);return}}
  else if(J.phase==='run'){if(!J.on)return;B.jr-=dt;if(B.jr<=0&&!B.jd){B.jd=true;if(G.move)halt(G);else jockey(G,G.R()<.5?1:-1,false)}return}
  else if(J.phase==='guided'){B.jr-=dt;if(B.jr<=0&&!B.jd){B.jd=true;if(!under(G,G))popSmoke(G)}return}}

 if(B.still>0)B.still-=dt; if(G.N.ifv&&flying(G)){const w=G.shells.find(q=>q.wire),m=G.missiles[0];if(!(m&&(m.tof-m.t<w.t)&&G.R()<dt*2)&&!(G.laid&&G.laid.e!==G.gs.e&&G.R()<dt*.12))return}else if(G.N.ifv&&G.mload>0&&G.hWant===2&&!G.move&&!G.shells.length)setHeight(G,1);
 if(G.laid&&B.saw!==G.laid){B.saw=G.laid;B.rx=(.7+G.R()*2+(B.human?.8+G.R()*1.2:0))*(G.hurt.tc?1.9:1)} // it takes a moment to react, as you would
 const laid=!(B.still>0)&&G.laid&&G.laid.e.lay>0&&G.time-G.laid.t>B.rx&&(G.h>1.4||G.laid.e.fix&&G.laid.e.fix.n>0),ready=G.gs.phase==='ready'&&G.load<=0&&!G.hold;
 let near=1e9;for(const m of G.marks.values())if(!m.dead&&!m.fk&&m.type!=='TEAM'&&m.type!=='HELO'&&G.time-m.t<20)near=Math.min(near,range(p,m));if(vis[0])near=Math.min(near,range(p,vis[0]));

 if(G.atk&&!G.move){B.idle=vis.length||G.gs.e?0:(B.idle||0)+dt;
  if(!G.clear&&G.N.rubber&&B.idle>7&&(B.hop=(B.hop||0)+1)%4){B.idle=0;const e=G.en.filter(fighting).sort((a,b)=>range(a,G)-range(b,G))[0];if(e){const q=inRow(midRow(e.x),range(e,G)>260?G.z-90:G.z);if(Math.abs(e.x-G.x)>16||!q||!moveTo(G,q.x,q.z,false))jockey(G,e.x>G.x?1:-1,false)}}
  else if(!G.clear&&B.idle>12){B.idle=0;const f=clean(G,G.bp),x=FPX[G.bp][f];if(!moveTo(G,x,zAt(G.bp,x),false))jockey(G,G.R()<.5?1:-1,false)}
  else if(G.clear){const f=clean(G,G.obj),x=FPX[G.obj][f];if(!moveTo(G,x,zAt(G.obj,x),false))jockey(G,G.R()<.5?1:-1,false)}else if(art||!(B.still>0)&&spot&&spot.n>=many&&!G.gs.e){jockey(G,G.R()<.5?1:-1,false);B.think=2}else if(laid&&!ready){jockey(G,G.R()<.5?1:-1,false)}else if(miss&&!stay){setHeight(G,0)}else if(G.hWant===0)setHeight(G,1)}
 else if(!G.move&&G.N.rubber&&!G.L.range&&!(B.still>0)&&(B.idle=vis.length||G.gs.e||miss?0:(B.idle||0)+dt)>9&&alive(G).some(e=>fighting(e)&&Math.abs(e.z-G.z)<560)){B.idle=0;const e=alive(G).filter(fighting).sort((a,b)=>range(a,G)-range(b,G))[0];jockey(G,e.x>G.x?1:-1,false)}
 else if(!G.move){

  if(near<brk(G)[G.bp]&&G.bp<2&&!(B.still>0)){const f=clean(G,G.bp+1),x=FPX[G.bp+1][f];moveTo(G,x,zAt(G.bp+1,x),false)}
  else if(art){if(pit)setHeight(G,0);else jockey(G,G.R()<.5?1:-1,false)}
  else if(laid&&!ready){jockey(G,G.R()<.5?1:-1,false)}
  else if(miss&&!(B.still>0)){if(!stay&&G.hWant>0){setHeight(G,0)}}
  else if(!(B.still>0)&&spot&&spot.n>=many&&!G.gs.e){jockey(G,G.R()<.5?1:-1,false);B.think=2}
  else if(G.hWant===0){setHeight(G,1)}}
 if(!G.mob&&(!G.gun||art)||!G.gun&&G.mob&&G.hurt.loader){bail(G)}if(G.over)return;
 B.think-=dt;if(B.had&&!G.gs.e)B.think=Math.max(B.think,4+G.R()*5);B.had=!!G.gs.e;if(B.think>0||G.move)return;
 if(G.hurt.gunner&&G.gun){B.think=.5;const t=vis.find(e=>gunCanSee(G,e));if(t){G.yaw=bearing(p,t);G.pitch=elev(p,t);if(G.lase&&G.lase.e===t&&G.track>=need(G,t)){if(G.h<2)G.hWant=2;else fire(G)}else if(!G.lase||G.lase.e!==t){lase(G)}}return}
 B.think=(1.5+G.R()*2+(B.human?.6+G.R()*(G.level===2?1.6:.8):0))*(G.hurt.tc?1.8:1);
 const tm=G.hold?null:G.inf.find(t=>t.found&&!t.dead&&t.supp<3&&gunCanSee(G,t)&&(range(p,t)<=COAX||!vis.length&&!G.missiles.length));

 if(tm&&G.gs.e!==tm&&(!G.gs.e||G.gs.phase==='slew'||G.gs.phase==='id')&&!(G.laid&&G.laid.e.lay>0)){cancel(G);designate(G,tm)}
 else if(!G.gs.e){if(vis.length){designate(G,vis[0])}else if(B.human&&!G.ovr&&!G.hold&&!G.missiles.length&&G.gun&&!G.hurt.gunner&&G.alert&&G.time-G.alert.t<16&&!(B.srch>G.time)){B.srch=G.time+7;look(G,bearing(p,G.alert)+(G.R()-.5)*.05,elev(p,{x:G.alert.x,z:G.alert.z}))}}
 else if(G.N.ac&&G.cleared&&vis[0]&&vis[0]!==G.gs.e&&useful(G,vis[0])&&!useful(G,G.gs.e)){cancel(G);designate(G,vis[0])}
 else if(G.gs.blind>2&&vis.length&&vis[0]!==G.gs.e){cancel(G);designate(G,vis[0])}
 else if(G.N.ifv&&G.gs.e.type==='T72'&&G.mload>0&&G.rounds.HEAT>0&&near>(G.N.b1?1000:700)&&!(G.laid&&G.laid.e===G.gs.e))B.think=.4
 else if(G.gs.phase==='ready'&&!G.cleared&&(!G.hold||G.N.lead&&G.time-G.hold.t>10))order(G)}
const newBot=()=>({think:6,had:false});
// the same battle, fought by the bot, with no drawing
// how good the enemy crews are, per side: [range, easy, hard]. 1 is the crew the game was first balanced with. It sets how fast they see, aim and reload and how well they shoot, never their armour or their guns
const SK={us: [1, 0.25, 0.825], su: [1, 0.461, 0.665], il: [1, 0.04, 0.34], sy: [1, 0.137, 0.422], uk: [1, 0.17, 0.347], sb: [1, 0.25, 0.474], nk: [1, 0.07, 0.246], rok: [1, 0.163, 0.56], cu: [1, 0.25, 0.25], za: [1, 0.25, 0.57], fr: [1, 0.163, 0.39], bm: [1, 1, 0.251], dk: [1, 0.35, 0.706], pl: [1, 0.014, 0.016], sg: [1, 0.7, 0.764], my: [1, 0.014, 0.465], bg: [1, 0.38, 0.481], tr: [1, 0.325, 0.371], cl: [1, 0.25, 0.42], ar: [1, 0.4, 1.25], de: [1, 0.19, 0.41], dd: [1, 0.25, 0.431], se: [1, 0.013, 0.028], sv: [1, 0.27, 0.62], cn: [1, 0.117, 1.155], so: [1, 0.8, 0.441], sn: [1, 0.35, 1.967], sz: [1, 0.351, 0.502], jp: [1, 0.45, 1.34], sj: [1, 0.4, 0.652], ly: [1, 0.55, 0.171], td: [1, 0.5, 0.527], ma: [1, 0.25, 0.185], ws: [1, 0.25, 0.382], er: [1, 0.6, 1.49], et: [1, 1, 0.283], at: [1, 0.35, 0.6], ca: [1, 0.5, 1.971], sr: [1, 0.34, 0.72], bj: [1, 0.28, 0.614], mg: [1, 0.75, 0.856], mc: [1, 0.3, 0.291], fa: [1, 0.35, 0.537], no: [1, 0.28, 0.247], vd: [1, 0.07, 0.225]};
function setSkill(G,k){G.K=k;G.KS=Math.sqrt(k)}
function benchmark(level,seed,nat,k){const G=newGame(level,seed,nat),B=newBot();if(k)setSkill(G,k);G.hatch=1;for(let i=0;i<15000&&!G.over;i++){step(G,.1);botStep(G,.1,B);G.events.length=0}return G}
const wd=(N,t)=>N.city?t.replace('the hedge beside you','to the next street').replace('the hedges','the streets').replace(/ridges/g,'blocks').replace(/ridge/g,'block').replace(/Ridge/g,'Block').replace(/at (nine|twelve) hundred/,'almost at the corner').replace('Broke through','Broke through'):N.rubber?t.replace('got through the hedge beside you','got past you between the rows').replace('the hedges','the estate').replace(/ridges/g,'blocks').replace(/ridge/g,'block').replace(/Ridge/g,'Block').replace(/at (nine|twelve) hundred/,'almost on top of you'):N.hedge?t.replace(/ridge/g,'hedge').replace(/Ridge/g,'Hedge').replace(/at (nine|twelve) hundred/,'inside a hundred metres').replace('inside twelve hundred metres','in close'):t;
function end(G,win,why){if(G.over)return;if(G.trucks&&win){const n=G.trucks.filter(t=>!t.dead).length;if(n<[0,4,5][G.level]){win=false;why='You opened the pass, but only '+(n||'none')+' of the ten trucks '+(n===1?'was':'were')+' left to use it.'}else why='The pass is open, and '+n+' of the ten trucks are through it.'}why=wd(G.N,why);G.over={win,why};ev(G,'end',{})}
// one tank: driving, raising it, holding the gun on
function roll(G,dt){G.load=Math.max(0,G.load-dt);if(G.N.ifv)twoGuns(G,dt);
 if(G.move){const m=G.move,p=along(m.path,m.t/m.dur),rev=p.dz>.2&&(m.len<=(CT?70:400)||G.N.fixed),want=Math.atan2(rev?p.dx:-p.dx,rev?p.dz:-p.dz);
  // the hull swings onto the track before the tank gets going, and slows for the corners; going rearward the driver reverses so the front armour stays forward
  const hr=G.N.quick?1.3:.95;G.hdg=wrap(G.hdg+clamp(wrap(want-G.hdg),-dt*hr,dt*hr));const err=Math.abs(wrap(want-G.hdg));m.v=m.tun?1:clamp((m.v||0)+dt*.7,0,Math.max(.03,1-Math.max(0,err-.15)/.5));m.t+=dt*m.v;const q=along(m.path,m.t/m.dur);G.x=q.x;G.z=q.z;if(G.N.fixed){G.yaw=G.hdg;G.pitch*=.95}
  if(m.t>=m.dur){G.x=m.x;G.z=m.z;G.move=null;if(m.tun){G.hdg=0;G.h=0;G.hWant=1;G.fresh=true;ev(G,'say',{t:'Set, at the other door',v:1})}else if(m.short){G.h=0;G.hWant=1;ev(G,'say',{t:'Set, coming up',v:1})}else{G.h=G.hWant=0;for(const e of G.en)if(onMe(G,e)){e.acq*=.3;e.fix=null;e.lay=0}ev(G,'say',{t:G.N.fixed?'Set, out of sight':G.N.rubber&&!G.L.range?'Set, two rows over':CT&&!G.L.range?'Set, behind the corner':'Set, turret down',v:1});G.fresh=true}}}
 else{if(G.N.fixed)G.hdg=G.yaw;else G.hdg-=clamp(G.hdg,-dt*.8,dt*.8);if(G.h!==G.hWant){const d=dt/G.N.up;G.h=Math.abs(G.hWant-G.h)<=d?G.hWant:G.h+Math.sign(G.hWant-G.h)*d}}
 G.bp=lineOf(G.z);
 if(G.popping===2&&G.gs.phase==='obs'&&G.gs.t<.5){G.hWant=1;G.popping=0;ev(G,'say',{t:'Driver, back!'})}
 if(G.popping===2&&!G.gs.e){G.hWant=1;G.popping=0}
 if(G.wantFire>0){G.wantFire-=dt;if(G.h>=1.95&&fire(G)){G.wantFire=0;G.popAt=G.time+(flying(G)?G.load+.6:.8)}}
 if(G.popAt&&G.time>G.popAt){G.popAt=0;if(!G.move&&G.mob){G.hWant=1;ev(G,'say',{t:'Driver, back!'})}}
 G.track=G.lase&&G.lase.e&&!G.lase.e.dead&&G.h>=.95&&onTarget(G,G.lase.e)&&gunCanSee(G,G.lase.e)?G.track+dt:0;}
function turn(G,dt){if(G.over)return;GAPS=G.gaps;FELL=G.fell||null;VEIL=G.veil||560;jam(G,dt);each(G,()=>{if(SOFT()&&!G.L.range){if(G.move){G.cv=null;G.cvAt=null}else if(G.cvAt!==G.x+G.z){G.cvAt=G.x+G.z;G.cv=CT?tuckIn(G.x,G.z,1):{x:(G.side0=G.side0||(G.R()<.5?-14:14)),z:3}}}});G.time+=dt;each(G,()=>roll(G,dt));if(G.over)return;
 if(G.fresh&&!G.move){G.fresh=false;if(isFwd(G)){if(!G.fwSaid){G.fwSaid=true;radio(G,'you are out in front. We stay on the ridge and hold their eyes. Hit them in the side, then get back.')}}else if(!G.atk&&!G.L.range){placePlatoon(G);giveSector(G);if(!G.hold&&up(G).length&&!alive(G).some(e=>fighting(e)&&range(e,G)<1500))arm(G)}}
 if(G.N.sea&&!G.L.range){firstWave(G,dt);if(G.atk?G.time>9:G.wave>1&&G.time>60)flight(G);airborne(G,dt);if(!G.atk)harbour(G,dt)}
 if(descend(G,dt)){strikes(G,dt);return}
 if(G.craft&&G.craft.length){craftStep(G,dt);if(G.atk&&!G.landed&&ashore(G,dt)){prepare(G,dt);support(G,dt);strikes(G,dt);return}else if(G.atk)ashore(G,dt)}
 prepare(G,dt);judge(G);platoon(G,dt);each(G,()=>advise(G));support(G,dt);iceFire(G,dt);trucks(G,dt);sky(G,dt);carriers(G,dt);infantry(G,dt);jets(G,dt);if(G.over)return;strikes(G,dt);each(G,()=>{gunner(G,dt);shells(G,dt)});if(G.L.range){friends(G,dt);return rangeStep(G,dt)}if(G.fj)seekRound(G);roundSay(G);enemies(G,dt);if(G.over)return;artillery(G,dt);if(G.over)return;each(G,()=>friends(G,dt));
 for(const s of G.smoke)s.t-=dt*(G.N.wind?2.2:1);G.smoke=G.smoke.filter(s=>s.t>0);
 for(const[id,m]of G.marks)if(G.time-m.t>50&&!m.dead)G.marks.delete(id);
 if(!G.atk&&G.wave<G.L.waves&&(G.time>[150,130,110][G.level]*G.wave*(G.N.hedge?.6:G.N.convoy?.5:1)||G.dead>=G.total*.5&&!(shoreOr(G)&&G.time<[0,95,80][G.level]*G.wave))){spawn(G);ev(G,'say',{t:'Next company coming up!',v:1});if(!G.hold&&up(G).length&&!alive(G).some(e=>fighting(e)&&range(e,G)<1700))arm(G)}
 if(G.rout){const s=G.time-G.rout.t,M=G.move||G;if(G.nat==='us'&&!G.atk&&s>3&&!G.passT){G.passT=G.time;for(let i=0;i<6;i++){const sd=i%2?1:-1,x=clamp(M.x+sd*(24+(i>>1)*20),BOUNDS.x0,BOUNDS.x1);G.plt.push({id:'Relief-'+(i+4),kind:'CH',relief:true,dx:0,x,z:M.z+110+i*32,tx:x+sd*30,tz:M.z-620,gun:true,mob:true,dead:false,up:false,t:1,load:0,think:0,shot:0,quick:4})}ev(G,'relief',{sd:1});ev(G,'say',{t:'Relief-1: we will take it from here, Blackhorse.',v:1})}if(s>(G.nat==='us'&&!G.atk?27:13))end(G,true,G.rout.why);return}
 if(G.atk)return assault(G,dt);
 const live=G.en.filter(fighting),front=lead(G);
 if(!G.col&&G.wave>=G.L.waves&&G.dead>=Math.ceil(G.total*[.65,.7,.8][G.level])){const many=live.filter(e=>!e.def).length>2*tanks(G),h=G.nat!=='ca'&&!G.N.convoy&&HELP[G.nat];if(many&&h&&!G.reliefT){if(!G.push){G.pushN=live.length;G.pushD=G.dead}G.push=Math.min(G.push||1e9,G.time-60);relief(G)}else if(!G.reliefT||!h||G.time-G.reliefT>15)return rout(G,G.reliefT&&h?h[4]:'They have lost too much, and they have gone back the way they came.')}
 if(G.col){if(G.through>=PASSED[G.level])return end(G,false,G.through+' of the column got past you and down the road to Afabet.');const left=G.col.filter(e=>!e.dead&&!e.fk&&!e.mk).length;if(left<=Math.ceil(G.colN*[0,.42,.34][G.level]))return end(G,true,'The road is blocked from one end to the other, and they are leaving their vehicles and walking away. '+(G.through?G.through+' got through.':'Not one of them got through.'))}
 if(front>POS[2]-(G.N.hedge?20:300))return end(G,false,'They rolled through to '+G.N.village+'. Delay them further forward next time.');
 if(every(G,()=>isFwd(G)&&!G.N.hedge&&!G.N.air&&!G.N.convoy&&live.filter(e=>!e.sea&&!(e.fl&&!e.fl.done)&&e.z>G.pltAt.z-120&&Math.abs(e.x-G.pltAt.x)<700).length>up(G).length))return end(G,false,'They went over the ridge while you were out in front of it.');
 if(G.N.hedge){if(every(G,()=>live.some(e=>e.z>G.z-10&&Math.abs(e.x-G.x)<(CT?120:isRubber()?70:190))))return end(G,false,'They got through the hedge beside you. Fall back earlier.')}else if(every(G,()=>live.filter(e=>!e.col&&!e.sea&&!(e.fl&&range(e,G)>230)&&e.z>G.z-(G.push?90:G.level<2?110:200)&&Math.abs(e.x-G.x)<(isFwd(G)?220:G.level<2?650:900)&&(!isFwd(G)||Math.abs(e.z-G.z)<220)).length>=(shoreOr(G)?up(G).length>1?3:2:1)))return end(G,false,'They overran your position. Fall back earlier.');
 if(G.col&&G.time>760){const n=G.col.filter(e=>e.dead&&!e.gone||e.fk||e.mk).length;return end(G,n>=G.colN*[0,.3,.45][G.level],n>=G.colN*[0,.3,.45][G.level]?'It is dark, and what is left of the column is turning back. The road is still yours.':'It is dark, and most of the column is still in one piece and still coming.')}
 if(!G.N.convoy){lastPush(G,live);if(G.push&&G.dead-G.pushD>=Math.max(3,Math.ceil(G.pushN*(G.N.hedge?[0,.3,.34]:[0,.38,.42])[G.level])))return rout(G,G.reliefT&&HELP[G.nat]?HELP[G.nat][4]:('Their last attack broke in front of you. '+G.N.corps[0].toUpperCase()+G.N.corps.slice(1)+' is moving up behind you.'))}
 if(!G.N.convoy&&!G.push&&live.some(e=>!e.def)&&G.time>(SOFT()?450:G.N.hedge?380:690)){G.push=G.time;G.pushN=live.length;G.pushD=G.dead;ev(G,'push',{})}
 if(!G.N.convoy&&G.push&&G.time>Math.max(SOFT()?540:G.N.hedge?460:780,G.push+(G.reliefT?120:170)))return live.filter(e=>!e.def&&range(e,G)<1500).length>2.5*tanks(G)?end(G,false,'Help was close, but there were too many of them and too few of you left to wait for it.'):G.dead>=G.total*(G.level===2?G.N.hurt:.2)?rout(G,(G.N.hedge?'You held the hedges. ':'You held until they gave it up. ')+G.N.corps[0].toUpperCase()+G.N.corps.slice(1)+' is moving up behind you.'):end(G,false,'You stayed out of the fight and they were barely hurt.')}
const API={startLesson,skipLesson,lessonAt,join,leave,inSeat,sit,pals,lose,tanks,craggy,WAYIN,roadIn,get GEO(){return GEO},get GEOID(){return GEOID},AAV,SPAG,aaName,cliffs,easyWay,steepAt2:steepAt,driveTo,coverAt,veiled,ghost,inside,rout,seaZ,atSea,big,RUNIN,nests,inNest,inPit,onRoad,roadAt,COLN,openIce,onIce,wet,round,BIG,MASS,damage,GUN,ARM,FOE,LIGHT,through,smaller,within,err,nothing,rub,rubPath,midRow,askBack,known,leafy,settled,spot,steepAt,mouthAt,get CT(){return CT},corners,corner,cityPath,seeCity,solidAt,canStand,freeNear,tuckIn,wallZ,third,rail,flying,drive,inHill,SK,setSkill,wd,hedgeOn,behind,isHedge,dug,registered,botStep,newBot,benchmark,NATIONS,setGeo,H,forest,zAt,CX,POS,FPX,PLACES,LEVELS,newGame,step,popSmoke,callFire,disable,designate,order,cancel,setHeight,moveTo,bail,lase,fire,los,eye,topOf,plan,need,halt,jockey,look,wrap,fireAuto,fallBack,override,release,lead,BOUNDS,eyeAt,bearing,elev,range,alive,gunCanSee,scorecard,inSector,up,boss,branch,moment,openFire,isFwd,forward,callAir,AIR,foes,FOOT,COAX,JETS,under,offLine};
if(typeof module!=='undefined')module.exports=API;

Object.assign(NATIONS.se,{few:[0,8,9]});NATIONS.vd.defs=[0,6,7];NATIONS.vd.cnt=[0,6,8];
