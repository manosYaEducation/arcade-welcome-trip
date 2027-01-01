// Datos sintéticos y módulos Firebase de prueba. No abre ninguna sala, cuenta ni conexión remota.
const {lab,errors}=require('./support.cjs');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const modules={
 app:'export function initializeApp(){return {}}',
 auth:'export function getAuth(){return {currentUser:{uid:"station"},authStateReady:async()=>{}}}',
 database:""+
 'export const getDatabase=()=>({}),ref=(_,path)=>path,serverTimestamp=()=>Date.now();'+
 'const fixture=window.__load, snap=(key,value)=>({key,val:()=>value});'+
 'export async function get(path){const key=path.split("/").pop();fixture.reads.push(key);return snap(key,structuredClone(fixture[key]))}'+
 'export function onValue(path,cb){if(path===".info/connected")cb(snap("connected",true));return ()=>{}}'+
 'export function onChildAdded(path,cb){const key=path.split("/").pop();for(const [id,value] of Object.entries(fixture[key]||{}))cb(snap(id,value));return ()=>{}}'+
 'export function onChildChanged(path,cb){if(path.endsWith("/joins"))fixture.rejoin=()=>cb(snap("pass0",{...fixture.joins.pass0,sent:Date.now()+1}));return ()=>{}}'+
 'export const onChildRemoved=()=>()=>{};export const set=async()=>{},remove=async()=>fixture.removed++;'+
 'export function update(){return new Promise(resolve=>fixture.resolve=resolve)}'
};
lab(async({base,browser})=>{
 const page=await browser.newPage({viewport:{width:1280,height:850}});
 const issues=errors(page),forbidden=[];
 page.setDefaultTimeout(25000);
 await page.route('**/*',route=>{
   const url=new URL(route.request().url());
   if(url.origin===base)return route.continue();
   const file=/^\/firebasejs\/12\.6\.0\/firebase-(app|auth|database)\.js$/.exec(url.pathname);
   if(url.hostname==='www.gstatic.com'&&file)return route.fulfill({contentType:'text/javascript',headers:{'access-control-allow-origin':'*'},body:modules[file[1]]});
   forbidden.push(url.hostname);return route.abort();
 });
 await page.addInitScript(()=>{
  const born=Date.now()-60000,code='ABCDE2';
  sessionStorage.setItem('awt-ensayo::stationPointer',JSON.stringify({code,born}));
  const fixture=window.__load={meta:{owner:'station',born},reads:[],joins:{},activity:{},scores:{},duoPasses:{},removed:0};
  for(let i=0;i<500;i++){
   const id='pass'+i;
   fixture.joins[id]={name:'Visita '+i,kind:i%6,outfit:0,hat:false,pet:0,sent:born+i};
   fixture.activity[id]={last:born+2000,left:i>=400,items:i<100?{CER242:true,MIE345:true}:{}};
   if(i<200)fixture.scores[id]={best:20,plays:2};
   if(i>=100&&i<300)fixture.duoPasses[id]={plays:1,best:200,beams:2,quick:1};
  }
 });
 await page.goto(base+'/?prueba=qr');
 const read=()=>page.evaluate(()=>{
   WTstory.sample();
   return {total:known.size,active:[...known.values()].filter(x=>!x.away).length,visual:crowd.length,
     reads:__load.reads,waiting:waiting.length,hats:[...known.values()].filter(x=>x.hat).length,
     durationMs:Math.round(performance.now()),...load('storyNow',{}).totales};
 });
 await page.waitForFunction(()=>typeof known!=='undefined'&&known.size===500&&room?.recovered);
 const r=await read();
 assert.deepEqual(r.reads,['meta','scores','duoPasses']);
 assert.equal(r.total,500);assert.equal(r.active,400);assert.equal(r.waiting,400);assert.equal(r.visual,18);
 assert.equal(await page.evaluate(()=>new Set(crowd.filter(a=>!a.p.away&&a.p.remote).map(a=>a.p.id)).size),18);
 assert.equal(await page.evaluate(()=>['pass0','pass1','pass2'].every(id=>crowd.some(a=>a.p.id===id))),true);
 assert.equal(await page.evaluate(()=>rosterPoints(known.get('pass110'))),30);
 assert.equal(await page.evaluate(()=>rosterPoints(known.get('pass310'))),0);
 assert.equal(r.hats,200);
 assert.equal(r.jugadoresCaza,200);assert.equal(r.partidasCaza,400);assert.equal(r.jugadoresDupla,200);
 assert.equal(r.duplasMoviles,100);assert.equal(r.primerPase15s,100);assert.equal(r.completos,300);
 assert.equal(r.habilitadosBrisa,300);assert.equal(r.sellos,200);assert.equal(r.rutas,100);
 await page.evaluate(()=>__load.rejoin());
 await page.waitForFunction(()=>known.get('pass0')?.replay===false);
 const next=await read();assert.deepEqual({...next,durationMs:0},{...r,durationMs:0});
 const pending=await page.evaluate(async()=>{
   const duo=[known.get('pass0'),known.get('pass1')];
   const save=WTlive.savePair(duo,{finished:true,score:200,beams:2,firstPassSeconds:3});
   let denied=false;
   try{await WTlive.closeRoom()}catch(e){denied=e.message.startsWith('Espera')}
   __load.resolve();await save;
   return {denied,removed:__load.removed,plays:duo.map(p=>p.duoPlays)};
 });
 assert.deepEqual(pending,{denied:true,removed:0,plays:[1,1]});
 assert.deepEqual(issues,[]);assert.deepEqual(forbidden,[]);
 const data={synthetic:true,realConnections:0,previousScoreReads:500,scoreGroupReads:2,preventedEarlyClose:pending.denied,restored:r};
 fs.writeFileSync('artifacts/load-station.json',JSON.stringify(data,null,2)+'\n');
 console.log(JSON.stringify(data));
}).catch(e=>{console.error(e.stack.slice(0,800));process.exitCode=1});
