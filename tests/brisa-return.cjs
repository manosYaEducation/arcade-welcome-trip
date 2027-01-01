// Integración local. Intercepta por completo Firebase, Privy y el RPC antes de abrir la página.
const {lab,errors}=require('./support.cjs');
const fs=require('node:fs');
const assert=require('node:assert/strict');
const code='BRISA2',uid='mobile-00000000000022',owner='owner-00000000000033';
lab(async({base,browser})=>{
 const {makeStand}=await import('./stand-brisa.mjs');
 const test=await makeStand(base);
 let live=true,order=null;
 const logs=[];
 const buyer=await browser.newContext({viewport:{width:390,height:824},reducedMotion:'reduce'});
 const station=await browser.newContext({viewport:{width:1220,height:922}});
 for(const [actor,ctx] of [['admin',station],['player',buyer]]){
   await test.hook(ctx,actor);
   const who=actor==='admin'?owner:uid;
   await ctx.exposeBinding('testStore',(_src,p,value)=>{
     assert.equal(live,true);
     const route=p.replace('rooms/'+code+'/','');
     if(value){
       assert.equal(route,'brisa/'+uid);assert.equal(who,uid);assert.equal(order,null);
       assert.deepEqual(Object.keys(value).sort(),['expires','holder','signature']);
       order=value;return true;
     }
     if(route==='meta'){assert.equal(who,owner);return {owner,born:Date.now()-60000}}
     if(route==='brisa/'+uid)return order;
     if(route==='duoPasses/'+uid)return {beams:2,plays:1,best:120};
     if(route==='scores/'+uid)return null;
     assert.equal(who,owner);
     if(route==='scores')return null;
     if(route==='duoPasses')return {[uid]:{beams:2,plays:1,best:120}};
     if(route==='brisa')return order?{[uid]:order}:null;
     throw Error('Otra ruta');
   });
   await ctx.route('https://www.gstatic.com/firebasejs/**',route=>{
     const mod=route.request().url().split('/').pop();
     const js={
       'firebase-app.js':'export function initializeApp(){return {}}',
       'firebase-auth.js':'export function getAuth(){return {authStateReady:async()=>{},currentUser:{uid:"'+who+'"}}}',
       'firebase-database.js':'export function getDatabase(){return {}};export const ref=(db,p)=>p;export const set=(p,v)=>window.testStore(p,v);export const get=async path=>{const value=await window.testStore(path);return {val:()=>value}}'
     };
     assert.ok(js[mod]);
     return route.fulfill({headers:{'access-control-allow-origin':base},contentType:'text/javascript',body:js[mod]});
   });
 }
 const admin=await station.newPage(),player=await buyer.newPage();
 for(const p of [admin,player]){errors(p,logs);p.setDefaultTimeout(18000)}
 try{
   await test.deploy(admin);
   await admin.goto('about:blank');
   await player.addInitScript(r=>sessionStorage.setItem('wt:brisa:visit',JSON.stringify(r)),{code,qr:true});
   await player.goto(base+'/brisa.html#canje');
   await test.request(player);
   await admin.goto(base+'/entregas.html#'+code+'/qr');
   await test.deliver(admin);
   await player.click('#refresh');
   await player.waitForFunction(()=>document.querySelector('#play').textContent.includes('Brisa'));
   await station.close();await buyer.close();order=null;live=false;
   await test.returning(browser);
   assert.deepEqual(logs,[]);
   fs.writeFileSync('artifacts/brisa-return.json',JSON.stringify({...test.outcome,firebase:'isolated module adapter'},null,2)+'\n');
   console.log('Firma, emisión, retiro de la sala, retorno, otra persona, desconexión, salida y reintento comprobados');
 }catch(error){
   console.log('Alertas',logs.slice(0,3));
   await player.screenshot({path:'artifacts/brisa-return-fallo.png'}).catch(()=>{});
   for(const p of [admin,player])if(!p.isClosed())console.log('Vista',await p.locator('#feedback').innerText({timeout:1200}).catch(()=>''),await p.locator('#privy').innerText({timeout:1200}).catch(()=>''));
   throw error;
 }
}).catch(e=>{console.error(e.message.slice(0,330),e.stack.split('\n').filter(l=>l.includes('brisa')).slice(-3));process.exitCode=1});
