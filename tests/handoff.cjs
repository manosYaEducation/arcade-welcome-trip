// Integración del préstamo de una ronda en dos contextos sin compartir almacenamiento.
const {lab,errors}=require('./support.cjs');
const {strict:assert}=require('node:assert');
const fs=require('node:fs');
const scope=process.env.WT_DEMO_URL;
if(scope&&!/^https:\/\/arcade-welcome-trip-[a-z0-9]+-alphadocere-gmailcoms-projects\.vercel\.app$/.test(scope))throw Error('Solo laboratorio');
if(process.env.WT_FIREBASE_TEST!=='arcade-welcome-trip-v2')throw Error('Selecciona el proyecto de ensayo');
const click=(p,s)=>p.click('#wt-'+s);
const wait=(p,s)=>p.waitForSelector('#wt-'+s);
const get=(p,s)=>p.textContent('#wt-'+s);
const shot=(p,s)=>p.screenshot({path:'artifacts/'+s+'.png',fullPage:true});
const text=(p,s,value)=>p.waitForFunction(([s,v])=>document.getElementById('wt-'+s)?.textContent.includes(v),[s,value],{polling:120});
const clock=fs.readFileSync('tests/web.cjs','utf8').split('function installClock()')[1].split('const txt=')[0];
lab(async({base,browser})=>{
 const logs=[],go=scope||base;
 const host=await browser.newPage({viewport:{width:1366,height:830},locale:'es-CL'});
 const guest=await browser.newPage({viewport:{width:390,height:844},locale:'es-CL'});
 const other=await browser.newPage({viewport:{width:360,height:740},locale:'es-CL'});
 for(const p of [host,guest,other]){errors(p,logs);p.setDefaultTimeout(33000)}
 try{
   await host.addInitScript({content:'(function installClock()'+clock+')()'});
   await host.goto(go+'/arcade.html');
   await host.evaluate(()=>tick(750));
   await click(host,'pass');await click(host,'route');
   await click(host,'stop0');assert(await host.isDisabled('#wt-stop0'));
   await click(host,'stop1');await click(host,'tryTrail');
   await text(host,'check','Estela de mar activa');
   await click(host,'game-duo');await click(host,'keys');
   await host.evaluate(()=>autoplay());await wait(host,'claimGo');
   await click(host,'claimGo');await wait(host,'claim:enabled');await click(host,'claim');
   await wait(host,'closeFair');await click(host,'closeFair');
   await host.evaluate(()=>tick(300));await shot(host,'1-2-origen');
   await click(host,'sendFlight');await wait(host,'flightUrl');
   const link=await host.inputValue('#wt-flightUrl');
   assert.match(link,/\/arcade\.html#vuelo=[0-9a-f]{32}$/);
   assert.equal(new URL(link).search,'');
   console.log('Ruta, dupla, entrega local y enlace sin datos personales');
   await guest.goto(link);await wait(guest,'request');
   assert.equal(await guest.evaluate(()=>load('wt1-passport',null)),null);
   await click(guest,'request');await wait(guest,'flightCode');await wait(host,'confirmFlight');
   assert.equal(await get(host,'flightCode'),await get(guest,'flightCode'));
   assert(!new URL(guest.url()).hash);
   await other.goto(link);await click(other,'request');
   await text(other,'panel','Vuelo no disponible');
   assert.equal(await guest.locator('#wt-borrowed').count(),0);
   await host.evaluate(()=>tick(130));await shot(host,'1-2-confirmar');await shot(guest,'1-2-pedir');
   console.log('Código coincidente y tercero excluido antes de autorizar');
   await click(host,'confirmFlight');await wait(guest,'borrowed');await wait(host,'sent');
   await shot(guest,'1-2-recibido');
   await click(host,'sent');await text(host,'proof','balanceOf = 1');
   await click(guest,'borrowed');await wait(guest,'exit');
   await guest.keyboard.down('ArrowUp');await guest.waitForTimeout(420);await guest.keyboard.up('ArrowUp');
   await shot(guest,'1-2-jugar');
   await other.goto('about:blank');await other.goto(link);await click(other,'request');await text(other,'panel','Vuelo no disponible');
   for(let i=0;i<6&&await guest.locator('#wt-exit').count();i++){
     const k=i%2?'ArrowUp':'ArrowDown';await guest.keyboard.down(k);await guest.waitForTimeout(640);await guest.keyboard.up(k);await guest.waitForTimeout(4900);
   }
   await wait(guest,'mine');
   assert.equal(await guest.locator('#wt-again').count(),0);
   assert.equal(await guest.evaluate(()=>load('wt1-passport',null)),null);
   await click(guest,'mine');await guest.click('#wt-panel details summary');await text(guest,'proof','balanceOf = 0');
   assert.deepEqual(logs,[]);
   const r={contexts:3,trail:true,codeMatched:true,extraBlocked:true,reuseBlocked:true,sourceBalance:1,guestBalance:0,guestSaved:false,rounds:1,errors:0};
   fs.writeFileSync('artifacts/handoff.json',JSON.stringify(r,null,2));console.log('Vuelo completo',r);
 } catch(e){
   for(const p of [host,guest,other])console.log((await p.locator('#wt-panel h1').textContent({timeout:600}).catch(()=>'-')).replace(/\d{4}/g,'****'));
   throw e;
 } finally{
   for(const p of [host,guest,other])await p.goto('about:blank').catch(()=>{});
 }
}).catch(err=>{console.error(err.message.replace(/#vuelo=\S+/g,'#vuelo=…').slice(0,225),err.stack.split('\n').filter(l=>l.includes('.cjs:')).slice(-2));process.exitCode=1});
