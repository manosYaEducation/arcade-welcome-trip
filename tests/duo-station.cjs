const {lab,errors}=require('./support.cjs');
const fs=require('node:fs');
const assert=require('node:assert/strict');
const target=process.env.WT_DEMO_URL;
if(process.env.WT_FIREBASE_TEST!=='arcade-welcome-trip-v2'||
 (target&&!/^https:\/\/arcade-welcome-trip-[a-z0-9]+-alphadocere-gmailcoms-projects\.vercel\.app$/.test(target)))throw Error('Solo laboratorio de Welcome Trip');
const tag=target?'preview':'local';
lab(async({browser,base})=>{
 const logs=[],stationContext=await browser.newContext({viewport:{width:1440,height:960},locale:'es-CL'});
 const station=await stationContext.newPage();
 const phones=await Promise.all([390,360].map(async width=>{
   const ctx=await browser.newContext({viewport:{width,height:844},hasTouch:true,isMobile:true,locale:'es-CL'});
   return ctx.newPage();
 }));
 for(const page of [station,...phones]){errors(page,logs);page.setDefaultTimeout(37000)}
 let roomOpen=false;
 let stand;
 let verifiedTrip;
 try{
  if(process.env.WT_BRISA_E2E==='fixture'){
    const {makeStand}=await import('./stand-brisa.mjs');
    stand=await makeStand(target||base);
    await stand.hook(station.context(),'admin');
    await stand.hook(phones[0].context(),'player');
    const deployment=await station.context().newPage();
    deployment.setDefaultTimeout(28000);
    try{await stand.deploy(deployment)}finally{await deployment.close()}
  }
  await station.goto((target||base)+'/?prueba=qr');
  await station.waitForFunction(()=>room&&trial.qr&&WTlive.connected());
  roomOpen=true;
  const link=await station.getAttribute('#link','href');
  assert.ok(link.includes('prueba=qr'));
  for(const [i,p] of phones.entries()){
    await p.goto(link);
    await p.fill('#nickname',i?'Canelo':'Nalca');
    await p.click('#send');await p.waitForSelector('#collectBox');
  }
  await station.waitForFunction(()=>known.size===2&&waiting.length===2);
  await station.click('#wtLaunch');
  const roster=await station.textContent('#wt-panel');
  assert.match(roster,/Canelo/);assert.match(roster,/Nalca/);
  console.log('Dos navegadores independientes con pase móvil llegan a la misma estación.');
  await station.click('#wt-keys');
  await station.waitForSelector('#wt-left');
  const start=Date.now();
  await station.evaluate(()=>{
    const pressed=new Set();
    const timer=setInterval(()=>{
      if(document.getElementById('wtDock').dataset.phase!=='game'){clearInterval(timer);return}
      for(const [side,code] of [['left','KeyW'],['right','ArrowUp']]){
        const high=document.getElementById('wt-'+side).classList.contains('suggest');
        if(pressed.has(code)===high)continue;
        if(high)pressed.add(code);else pressed.delete(code);
        dispatchEvent(new KeyboardEvent(high?'keydown':'keyup',{code}));
      }
    },80);
  });
  await station.waitForSelector('#wt-sync',{timeout:90000});
  const duration=(Date.now()-start)/1000;
  assert.ok(duration>=44);
  await station.waitForFunction(()=>document.getElementById('wt-sync').textContent.includes('Ambos pases'));
  await station.screenshot({path:'artifacts/dupla-'+tag+'-resultado.png'});
  await station.click('#wt-close');
  console.log('Ronda sin alterar el reloj ni escribir el puntaje desde la prueba.',duration,'s');
  for(const [i,p] of phones.entries()){
    await p.waitForFunction(()=>document.getElementById('pairMark').textContent.includes('Brisa disponible'));
    assert.equal(await p.textContent('#mark'),'Sin partidas');
    assert.equal(await p.evaluate(()=>duoRecord.plays),1);
    await p.click('#wtLaunch');await p.waitForSelector('#wt-claim:enabled');
    assert.match(await p.textContent('#wt-panel'),/Desbloqueada en Pásame la luz/);
    if(i===0)await p.screenshot({path:'artifacts/dupla-'+tag+'-pase.png'});
    await p.click('#wt-claim');await p.waitForSelector('#wt-closeFair');
    await p.click('#wt-closeFair');await p.click('#wt-fly');
    await p.waitForFunction(()=>document.getElementById('wt-kind')?.textContent.includes('Brisa'));
    await p.click('#wt-keys');await p.waitForSelector('#wt-pads');await p.tap('#wt-left');
    await p.click('#wt-exit');await p.click('#wt-close');
  }
  console.log('Ambos pases reclamaron en su EVM local y jugaron con Brisa por separado.');
  await station.reload();
  await station.waitForFunction(()=>room?.recovered&&known.size===2&&[...known.values()].every(p=>p.duoPlays===1&&p.duoLights>=2));
  assert.equal(await station.getAttribute('#link','href'),link);
  await station.click('#config');await station.click('#tabHome');
  await station.waitForFunction(()=>document.getElementById('storyPilot').textContent.includes('2 pases terminaron'));
  const download=station.waitForEvent('download');await station.click('#storySave');
  const text=fs.readFileSync(await (await download).path(),'utf8');
  assert.doesNotMatch(text,/Nalca|Canelo|@|uid|https:|idToken|phone\.html/);
  const report=JSON.parse(text);
  assert.equal(report.modo,'ensayo');
  assert.deepEqual(report.totales,{pases:2,jugadoresCaza:0,partidasCaza:0,duplas:1,sellos:0,rutas:0,recuperaciones:1,
   jugadoresDupla:2,duplasMoviles:1,primerPase15s:1,completos:2,habilitadosBrisa:2});
  for(const [key,count] of Object.entries(report.totales))assert.equal(report.minutos.reduce((sum,row)=>sum+row[key],0),count);
  if(stand){
    const applicant=phones[0];
    await applicant.click('#wtLaunch');await applicant.click('#wt-myBrisa');
    await applicant.waitForURL((target||base)+'/brisa.html#canje');
    await stand.request(applicant);
    const opened=station.context().waitForEvent('page');
    await station.click('#opsBrisa');
    const portal=await opened;
    portal.setDefaultTimeout(30000);
    try{await stand.deliver(portal)}finally{await portal.close()}
    await applicant.click('#refresh');
    await applicant.waitForFunction(()=>document.querySelector('#play').textContent.includes('Brisa'));
    await applicant.goto(link);await applicant.waitForSelector('#collectBox');
    console.log('Solicitud y revisión de la estación con Firebase real y credenciales sintéticas.');
  }
  await station.evaluate(()=>WTlive.closeRoom());roomOpen=false;
  await station.evaluate(()=>WTstory.render());
  await station.selectOption('#storyArchive','0');
  const closed=station.waitForEvent('download');await station.click('#storySave');
  const archive=fs.readFileSync(await (await closed).path());
  const {checkHistory}=await import('../scripts/check-history.mjs');
  const audit=checkHistory(archive);
  assert.equal(audit.closed,true);assert.equal(audit.mode,'ensayo');assert.equal(audit.completed,2);
  assert.deepEqual(JSON.parse(archive).totales,report.totales);
  fs.writeFileSync('artifacts/cierre-'+tag+'.json',archive);
  for(const p of phones){
    await p.waitForFunction(()=>document.getElementById('message').textContent.includes('Sala cerrada'));
    assert.equal(await p.isVisible('#collectBox'),false);
  }
  const mobile=phones[0];await mobile.reload();
  await mobile.waitForSelector('#wtLaunch');await mobile.click('#wtLaunch');await mobile.waitForSelector('#wt-fly');
  await mobile.click('#wt-fly');
  await mobile.waitForFunction(()=>document.getElementById('wt-kind')?.textContent.includes('Brisa'));
  assert.equal(await mobile.evaluate(()=>duoRecord.plays),1);
  console.log('Mismo QR al recargar, informe sin duplicaciones y Brisa local después del cierre.');
  if(stand){
    await stand.returning(browser);
    verifiedTrip={...stand.outcome,tag,roundSeconds:duration};
    console.log('Dos contextos nuevos después del cierre, sin acceso a Firebase.');
  }
  assert.deepEqual(logs,[]);
  fs.writeFileSync('artifacts/dupla-'+tag+'.json',JSON.stringify({synthetic:true,source:'keyboard',origin:tag,elapsedSeconds:duration,
    station:1,mobileContexts:2,localClaims:2,secondGameStarts:2,sameBrowserAfterClosure:true,persistentFujiClaims:0,errors:0,
    summary:report},null,2)+'\n');
 }finally{
   if(roomOpen)await station.evaluate(async()=>{if(room&&trial.qr)await WTlive.closeRoom()}).catch(()=>console.error('Revisar el cierre de la sala de ensayo'));
   const cleanup=await Promise.allSettled([station,...phones].map(p=>p.evaluate(async()=>{
     if(window.FIREBASE_CONFIG?.projectId!=='arcade-welcome-trip-v2')return;
     const sdk='https://www.gstatic.com/firebasejs/12.6.0/firebase-';
     const {getApp}=await import(sdk+'app.js'),{getAuth,deleteUser}=await import(sdk+'auth.js');
     const auth=getAuth(getApp('welcome-trip-ensayo'));
     await auth.authStateReady();
     if(!auth.currentUser?.isAnonymous)return false;
     await deleteUser(auth.currentUser);
     return auth.currentUser===null;
   })));
   if(verifiedTrip){
     const removed=cleanup.filter(x=>x.status==='fulfilled'&&x.value===true).length;
     assert.equal(removed,3,'Revisar limpieza de cuentas temporales');
     fs.writeFileSync('artifacts/brisa-trip-'+tag+'.json',JSON.stringify({...verifiedTrip,
       firebase:'arcade-welcome-trip-v2',roomClosed:true,temporaryAuthUsersRemoved:removed},null,2)+'\n');
     console.log('Sala cerrada y tres cuentas de ensayo eliminadas.');
   }
 }
}).catch(e=>{console.error(e.name,e.message.replace(/https?:[^ ]+/g,'[enlace]').slice(0,330),e.stack.split('\n').filter(l=>l.includes('duo-station.cjs')).at(-1));process.exitCode=1});
