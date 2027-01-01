'use strict';
// Solo contra el laboratorio. Usa una sala propia de ensayo y la cierra al terminar.
const assert = require('node:assert/strict');

const fs = require('node:fs/promises');
const path = require('node:path');
const {chromium}=require('playwright');
const url=new URL(process.env.WT_DEMO_URL);
const local=url.hostname==='127.0.0.1'&&url.protocol==='http:'&&process.env.WT_FIREBASE_TEST==='arcade-welcome-trip-v2';
if(!local&&(!/^arcade-welcome-trip-(lab|[a-z0-9]+-alphadocere-gmailcoms-projects)\.vercel\.app$/.test(url.hostname)||url.protocol!=='https:'))throw Error('Solo laboratorio');
(async()=>{
 const browser=await chromium.launch({headless:true,channel:'chrome'}).catch(()=>chromium.launch()),err=[];
 const desk=await browser.newPage({viewport:{width:1366,height:768},locale:'es-CL'});
 const cell=await browser.newPage({viewport:{width:390,height:844},locale:'es-CL'});
 for(const p of [desk,cell]){
   p.setDefaultTimeout(32000);p.on('pageerror',e=>err.push(e.message.slice(0,95)));
   p.on('console',m=>{if(m.type()==='warning')console.log(m.text().replace(/https?:[^ ]+/g,'url').slice(0,145))});
 }
 let created=false;
 try{
   await desk.goto(url.origin+'/?prueba=qr');
   await desk.waitForFunction(()=>typeof room!=='undefined'&&!!room&&!!trial.qr);created=true;
   const link=await desk.locator('#link').getAttribute('href');assert.ok(link.includes('prueba=qr'));
   console.log('Sala de ensayo disponible');
   await cell.goto(link);
   await cell.waitForSelector('#nickname');await cell.fill('#nickname','Rayito');await cell.selectOption('#pet','5');
   for(let i=0;i<5;i++){await cell.locator('.ed-tabs button').nth(i).click();await cell.locator('.ed-parts button').nth(i%4+1).click()}
   await cell.click('#send');
   await desk.waitForFunction(()=>known.size===1&&[...known.values()][0].lookCode===14321);
   console.log('Personaje personalizado sincronizado');
   await cell.waitForSelector('#collectBox');await cell.waitForFunction(()=>document.querySelectorAll('#shops article').length>0);
   await cell.fill('#shopCode','CER242');await cell.click('#collect');
   await desk.waitForFunction(()=>[...known.values()][0]?.items?.includes('CER242'));
   console.log('Sello confirmado por la plaza');
   await cell.waitForFunction(()=>document.getElementById('coastRoute').textContent.includes('1/2'));
   await cell.fill('#shopCode','CER242');await cell.click('#collect');
   assert.match(await cell.textContent('#offer'),/Ya tienes/);
   await cell.fill('#shopCode','MIE345');await cell.click('#collect');
   await cell.waitForFunction(()=>document.getElementById('coastRoute').textContent.includes('2/2'));
   await desk.waitForFunction(()=>[...known.values()][0]?.items?.length===2);
   console.log('Dos puestos diferentes, sin duplicar sellos');
   await cell.click('#postToggle');await cell.fill('#postBody','¿Nos juntamos frente al faro?');await cell.selectOption('#postStall','CER242');
   await cell.fill('#postIG','demo_feria_ejemplo');
   assert.equal(await cell.locator('#postAllowIG').isChecked(),false);
   await cell.check('#postAllowIG');await cell.click('#postSend');
   await desk.waitForFunction(()=>document.getElementById('postBadge').textContent==='1');
   assert.ok(!(await desk.locator('#wall').innerText()).includes('demo_feria_ejemplo'));console.log('Mensaje en revisión, no visible en el mural');
   await desk.click('#config');
   await desk.waitForFunction(()=>document.getElementById('opsRoute')?.textContent.includes('100 % del total'));
   await desk.click('#tabBoard');await desk.locator('#boardQueue button.secondary').click();
   await desk.waitForFunction(()=>document.querySelector('#wall span').textContent.includes('demo_feria_ejemplo'));
   await desk.click('#adminClose');await cell.waitForFunction(()=>document.querySelector('#postState').textContent.includes('aprobado'));
   await desk.screenshot({path:path.join(__dirname,'../artifacts/mural-vivo.png')});
   console.log('Aprobación, mural y aviso al visitante confirmados');
   await cell.click('#postWithdraw');await desk.waitForFunction(()=>!document.querySelector('#wall span').textContent.includes('demo_feria_ejemplo'));
   console.log('Retiro desde celular confirmado');
   await cell.click('#leave');await desk.waitForFunction(()=>known.size===1&&[...known.values()][0].away);
   await cell.click('#send');await desk.waitForFunction(()=>known.size===1&&![...known.values()][0].away);
   await desk.click('#wtLaunch');
   assert.match(await desk.textContent('#wt-seatA'),/Rayito/);
   await desk.click('#wt-keys');await desk.waitForSelector('#wt-exit');
   await desk.keyboard.down('w');await desk.waitForTimeout(1600);await desk.keyboard.up('w');
   await desk.click('#wt-exit');await desk.click('#wt-close');
   await desk.evaluate(()=>{const agent=[...known.values()][0];recordRound(agent,12)});
   await cell.waitForFunction(()=>document.querySelector('#mark').textContent.includes('12'));
   await desk.reload();
   await desk.waitForFunction(()=>room?.recovered&&known.size===1&&[...known.values()][0].best===12);
   assert.equal(await desk.locator('#link').getAttribute('href'),link);
   assert.equal(await desk.evaluate(()=>[...known.values()][0].plays),1);
   assert.equal(await desk.evaluate(()=>[...known.values()][0].items.length),2);
   console.log('Recarga con mismo QR, sellos y puntaje verificados');
   await cell.click('#wtLaunch');await cell.waitForSelector('#wt-claim:enabled');
   await cell.click('#wt-claim');await cell.waitForSelector('#wt-closeFair');
   await cell.click('#wt-closeFair');await cell.click('#wt-fly');
   await cell.waitForFunction(()=>document.querySelector('#wt-kind')?.textContent.includes('Brisa'));
   assert.match(await cell.textContent('#wt-check'),/Estela de mar activa/);
   await cell.click('#wt-close');
   await desk.evaluate(()=>WTstory.sample());
   const totals=await desk.evaluate(()=>load('storyNow',{}).totales);
   assert.deepEqual(totals,{pases:1,jugadoresCaza:1,partidasCaza:1,duplas:0,sellos:2,rutas:1,recuperaciones:1,
      jugadoresDupla:0,duplasMoviles:0,primerPase15s:0,completos:1,habilitadosBrisa:1});
   await desk.evaluate(()=>WTlive.closeRoom());created=false;
   const closed=await desk.evaluate(()=>({count:load('storyClosed',[]).length,pointer:load('stationPointer',null),total:load('storyClosed',[])[0].totales}));
   assert.equal(closed.pointer,null);assert.equal(closed.count,1);assert.deepEqual(closed.total,totals);
   console.log('Cierre confirmado sin duplicar visitas, sellos ni partidas.');
   console.log('Personaje móvil en la dupla y canje tras puntaje sintético de Cazaluces correctos');
   assert.deepEqual(err,[]);console.log('OK · Regreso con un solo pase y sin errores de navegador');
 }catch(e){
   console.log('Estado de prueba:',await desk.title(),await desk.locator('#status').textContent({timeout:900}).catch(()=>'-'),await cell.locator('#message').textContent({timeout:800}).catch(()=>'-'),await cell.locator('#postState').textContent({timeout:800}).catch(()=>'-'),err);
   throw e
 }finally{
  if(created)await desk.evaluate(async()=>{if(trial.qr&&room)await WTlive.closeRoom()}).then(()=>console.log('Sala de ensayo eliminada')).catch(()=>console.log('No se pudo confirmar el cierre'));
  await browser.close()
 }
})().catch(e=>{console.log(e.message.slice(0,280),e.stack.split('\n').filter(l=>l.includes('.cjs:')).slice(-2));process.exitCode=1})
