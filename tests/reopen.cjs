const {open,errors}=require('./support.cjs');
const assert=require('node:assert/strict');
const origin=new URL(process.env.WT_DEMO_URL).origin;
if(!/^https:\/\/arcade-welcome-trip-[a-z0-9]+-alphadocere-gmailcoms-projects\.vercel\.app$/.test(origin))throw Error('Solo Preview');
(async()=>{
 const b=await open(),logs=[];
 const ctx=await b.newContext();
 let desk;
 async function station(){
   desk=await ctx.newPage(); errors(desk,logs);desk.setDefaultTimeout(28000);
   await desk.goto(origin);
   await desk.waitForFunction(()=>window.WTlive&&room?.code);
   return desk.locator('#link').getAttribute('href');
 }
 try{
   const first=await station();
   const visitor=await b.newPage();errors(visitor,logs);visitor.setDefaultTimeout(28000);
   await visitor.goto(first);await visitor.fill('#nickname','Prueba');await visitor.click('#send');
   await desk.waitForFunction(()=>known.size===1);
   await desk.close();
   assert.equal(await station(),first);
   await desk.waitForFunction(()=>known.size===1&&room.recovered);
   await desk.click('#config');await desk.click('#tabHome');
   assert.ok(await desk.isVisible('#storySave'));
   console.log('Mismo QR y un pase al reabrir en pestaña nueva.');
   desk.once('dialog',d=>d.accept());
   await desk.click('#opsClose');
   await desk.waitForFunction(href=>document.querySelector('#link')?.href?.includes('phone.html')&&document.querySelector('#link').href!==href,first);
   await desk.click('#config');await desk.click('#tabHome');
   await desk.selectOption('#storyArchive','0');
   const task=desk.waitForEvent('download');await desk.click('#storySave');
   const raw=require('node:fs').readFileSync(await (await task).path(),'utf8');
   const x=JSON.parse(raw);assert.equal(x.totales.pases,1);assert.equal(x.totales.recuperaciones,1);assert.ok(x.fin);
   assert.doesNotMatch(raw,/Prueba|@|uid|phone\.html/i);
   assert.deepEqual(logs,[]);console.log('Nueva sala con otro QR y descarga del cierre anterior correcta.');
 }finally{
   try{if(desk&&!desk.isClosed())await desk.evaluate(async()=>{if(room)await WTlive.closeRoom()})}finally{await b.close()}
 }
})().catch(e=>{console.error(e.name,e.stack.split('\n').filter(x=>x.includes('reopen.cjs')).at(-1));process.exitCode=1})
