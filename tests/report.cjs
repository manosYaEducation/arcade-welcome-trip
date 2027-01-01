const {lab,errors}=require('./support.cjs');
const assert=require('node:assert/strict');
const fs=require('node:fs');
lab(async({browser,base})=>{
 const page=await browser.newPage({acceptDownloads:true});
 const log=errors(page);page.setDefaultTimeout(19000);
 await page.goto(base+'/?prueba=1#pruebas');
 const click=id=>page.click('#'+id);
 if(!await page.locator('#admin').isVisible())await click('config');
 await click('tabTest');await click('testSeed');
 for(let i=0;i<3;i++){
   await page.selectOption('#simVisitor',{index:i});
   await page.selectOption('#simStall','CER242');await click('testStamp');
   if(i<2){await page.selectOption('#simStall','MIE345');await click('testStamp')}
 }
 await click('testScore');
 await click('testLeave');await click('tabHome');
 const t=await page.textContent('#opsRoute');
 assert.match(t,/3 con sello/);assert.match(t,/2 con dos puestos distintos/);assert.match(t,/33 %/);
 const task=page.waitForEvent('download');await click('opsExport');const download=await task;
 const text=fs.readFileSync(await download.path(),'utf8');
 const metrics=new Map(text.trim().split(/\r?\n/).slice(1).map(r=>r.split(';')));
 for(const [name,val] of [['Pases',6],['Activos',5],['Sellos',5],['Pases con al menos un sello',3],['Pases con dos o más puestos distintos',2],['Porcentaje del total con dos puestos distintos',33],['Sellos puesto CER242',3],['Sellos puesto MIE345',2]]){
   assert.equal(metrics.get(name),String(val),name);
 }
 assert.doesNotMatch(text,/@|Rayén|Luna|Cóndor|Lautaro|Instagram|correo/);
 const history=async()=>{
  const ready=page.waitForEvent('download');await click('storySave');
  const json=fs.readFileSync(await (await ready).path(),'utf8');
  assert.doesNotMatch(json,/@|Rayén|Luna|Cóndor|Lautaro|Instagram|correo|uid|name|room|code/i);
  return JSON.parse(json);
 };
 const snapshot=await history();
 assert.equal(snapshot.version,2);assert.equal(snapshot.modo,'ensayo');
 assert.deepEqual(snapshot.totales,{pases:6,jugadoresCaza:6,partidasCaza:7,duplas:0,sellos:5,rutas:2,recuperaciones:0,
   jugadoresDupla:0,duplasMoviles:0,primerPase15s:0,completos:6,habilitadosBrisa:3});
 for(const [key,sum] of Object.entries(snapshot.totales))assert.equal(snapshot.minutos.reduce((n,r)=>n+r[key],0),sum);
 await page.evaluate(()=>{WTstory.seal();WTstory.seal();WTstory.render()});
 assert.equal(await page.locator('#storyArchive option').count(),2);
 await page.selectOption('#storyArchive','0');
 assert.ok((await history()).fin);
 await click('tabTest');page.once('dialog',d=>d.accept());await click('testReset');await click('tabHome');
 const afterReset=await history();
 assert.equal(afterReset.fin,null);assert.equal(afterReset.minutos.length,0);
 assert.ok(Object.values(afterReset.totales).every(n=>n===0));
 assert.deepEqual(log,[]);
 fs.writeFileSync('artifacts/admin-report.json',JSON.stringify({passes:6,active:5,totalStamps:5,first:3,route:2,routePercent:33,personalMarkers:false},null,2));
 console.log('Reporte de feria comprobado, sin apodos ni perfiles sociales.');
}).catch(e=>{console.error(e.message.slice(0,340));process.exitCode=1});
