const { open,errors }=require('./support.cjs');
const { pathToFileURL }=require('node:url');
const assert=require('node:assert/strict');
const path=require('node:path');
(async()=>{
 const browser=await open();
 try{
  const p=await browser.newPage();
  const outside=[],logs=errors(p);
  p.on('request',req=>{if(/^https?:/.test(req.url()))outside.push(req.url())});
  await p.goto(pathToFileURL(path.resolve('artifacts/Welcome-Trip-1.2-Calculadora.html')).href);
  await p.evaluate(()=>document.fonts.ready);
  const read=id=>p.textContent('#'+id);
  assert.equal(await p.evaluate(()=>document.images[0].naturalWidth),960);
  for(const [k,v] of Object.entries({net:'$130.000',break:'2 jornadas',peak:'88 / 100',capacity:'480',avg:'17',stored:'2 MB',routes:'150',perRoute:'$2.333',perVisit:'$700'}))assert.equal(await read(k),v,k);
  for(const width of [1440,950,700,390,320]){
    await p.setViewportSize({width,height:920});
    const check=()=>p.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth);
    assert.ok(await check(),'desborde a '+width);
    if(width===1440||width===390)await p.screenshot({path:'artifacts/calculadora-'+width+'.png',fullPage:true});
    await p.click('[data-key=peak]');assert.equal(await read('peak'),'121 / 100');assert.ok(await check());
    await p.click('[data-key=pilot]');assert.equal(await read('net'),'-$130.000');assert.equal(await read('peak'),'10 / 100');
    await p.click('[data-key=fair]');assert.equal(await read('peak'),'88 / 100');
  }
  await p.fill('#price','280000');assert.equal(await read('net'),'-$80.000');assert.equal(await read('break'),'5 jornadas');
  await p.fill('#price','220000');assert.equal(await read('break'),'Inviable');
  await p.fill('#price','215000');assert.equal(await read('break'),'Inviable');
  await p.fill('#route','0');assert.equal(await read('perRoute'),'Sin rutas');
  await p.fill('#visits','0');assert.equal(await read('net'),'—');assert.equal(await p.isVisible('#alert'),true);
  await p.click('[data-key=fair]');await p.fill('#days','5');assert.equal(await read('net'),'$390.000');
  await p.fill('#minutes','301');assert.equal(await p.isVisible('#alert'),true);
  await p.click('[data-key=peak]');await p.fill('#stations','2');assert.equal(await read('capacity'),'960');
  assert.deepEqual(outside,[]);assert.deepEqual(logs,[]);
  console.log('OK · 5 anchos, tres escenarios, costos, afluencia, saturación, validación y funcionamiento sin red');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
