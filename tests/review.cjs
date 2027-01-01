const {lab,errors}=require('./support.cjs');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const target=process.env.WT_DEMO_URL;
if(target&&!/^https:\/\/arcade-welcome-trip-[a-z0-9]+-alphadocere-gmailcoms-projects\.vercel\.app$/.test(target))throw Error('Solo laboratorio');
lab(async({base,browser})=>{
  const url=target||base,tag=target?'preview':'local';
  const p=await browser.newPage({viewport:{width:1366,height:930},reducedMotion:'reduce',locale:'en'});
  const logs=errors(p),traffic=[];
  p.setDefaultTimeout(25000);
  p.on('request',r=>{if(r.method()==='POST'||!r.url().startsWith(url+'/'))traffic.push(r.url())});
  const shot=async id=>{await p.evaluate(()=>document.fonts.ready);await p.screenshot({path:'artifacts/review-'+tag+'-'+id+'.png',fullPage:true})};
  await p.goto(url+'/demo.html?lang=en');
  await p.waitForSelector('#proof');assert.equal(await p.textContent('h1'),'Light the beacon together');
  assert.equal(await p.getAttribute('#proof','href'),'fuji.html?lang=en');
  assert.equal(await p.textContent('#motion'),'Resume');
  assert.deepEqual(traffic,[]);
  await p.click('#motion');await p.waitForTimeout(530);await p.click('#motion');
  assert.equal(await p.textContent('#motion'),'Resume');
  const pending=p.waitForResponse(r=>r.url()===url+'/api/replay'&&r.request().method()==='POST');
  await p.click('#verify');
  const response=await pending;
  const sent=response.request().postDataJSON(),headers=response.request().headers();
  assert.deepEqual(Object.keys(sent),['version','buttons']);assert.equal(sent.version,1);
  assert.match(sent.buttons,/^[0123]{2700}$/);
  assert.ok(!headers.referer&&!headers.cookie&&!headers.authorization);
  assert.ok(response.ok(),'HTTP '+response.status());
  const replay=await response.json();
  assert.equal(replay.goal,true);assert.ok(replay.beams>=2);assert.ok(replay.passes>=2);
  await p.waitForSelector('#result[data-state=ok]');assert.match(await p.textContent('#result'),/Round matched/);
  await shot('en');
  await p.click('#es');assert.equal(await p.getAttribute('#proof','href'),'fuji.html?lang=es');
  assert.match(await p.textContent('#result'),/coincidente/);
  await p.click('summary');await shot('es');
  const widths=[320,390,768,900,1366];
  for(const width of widths){
    await p.setViewportSize({width,height:850});
    for(const lang of ['en','es']){
      await p.click('#'+lang);
      assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'ancho '+width+' '+lang);
    }
    if(width===390)await shot('phone');
  }
  assert.deepEqual(traffic,[url+'/api/replay']);
  await p.route('**/api/replay',r=>r.fulfill({json:{...replay,score:replay.score+1}}));
  await p.click('#verify');await p.waitForSelector('#result[data-state=error]');
  assert.doesNotMatch(await p.textContent('#result'),/coincidente/);
  assert.equal(await p.evaluate(()=>localStorage.length+sessionStorage.length),0);
  assert.deepEqual(logs,[]);
  const report={scope:'synthetic buttons against the '+tag+' replay API',liveVisitors:0,round:replay,
    mismatchedScoreRejected:true,unrequestedCalls:0,localStorageItems:0,widths,languages:['es-CL','en'],errors:logs.length};
  fs.writeFileSync('artifacts/review-'+tag+'.json',JSON.stringify(report,null,2)+'\n');
  console.log(JSON.stringify(report));
}).catch(e=>{console.error(e.stack.slice(0,640));process.exitCode=1});
