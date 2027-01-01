const {lab,errors}=require('./support.cjs');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const target=process.env.WT_DEMO_URL;
if(target&&!/^https:\/\/arcade-welcome-trip-[a-z0-9]+-alphadocere-gmailcoms-projects\.vercel\.app$/.test(target))throw Error('Solo laboratorio');
const file=(value,index=0)=>({name:'registro'+index+'.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(value))});
lab(async({base,browser})=>{
  const url=target||base,tag=target?'preview':'local';
  const {studySample}=await import('./study-sample.mjs');
  const {RPC}=await import('../src/fuji/chain.js');
  const stage=await studySample(),calls=[];
  const context=await browser.newContext({acceptDownloads:true,viewport:{width:1320,height:920},reducedMotion:'reduce',locale:'es-CL'});
  const p=await context.newPage(),logs=errors(p);
  p.setDefaultTimeout(25000);
  let config=false;
  await context.route('**/*',async route=>{
    const request=route.request(),u=new URL(request.url());
    if(request.url()===RPC){
      const {method,params,id}=request.postDataJSON();calls.push(method);
      assert.ok(['eth_chainId','eth_call','eth_getBlockByNumber','eth_getCode','eth_blockNumber','eth_getTransactionReceipt'].includes(method));
      assert.ok(!request.postData().includes(stage.dayOne.signature));
      return route.fulfill({headers:{'access-control-allow-origin':url},json:{jsonrpc:'2.0',id,result:await stage.vm.rpc(method,params)}});
    }
    if(u.origin===url&&u.pathname==='/api/brisa'){
      return route.fulfill({json:{version:1,chain:43113,contract:config?stage.contextAudit.contract:'',appId:'',clientId:''}});
    }
    if(u.origin!==url)return route.abort();
    assert.equal(request.method(),'GET');return route.continue();
  });
  await p.goto(url+'/piloto.html');
  await p.waitForSelector('#example');
  const layout=async w=>{
    await p.setViewportSize({width:w,height:910});
    await p.evaluate(()=>document.fonts.ready);
    assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'Desborde en '+w);
  };
  await layout(1320);
  await p.screenshot({path:'artifacts/piloto-'+tag+'-inicio.png',fullPage:true});
  await p.click('#example');await p.waitForFunction(()=>document.querySelector('#mode').textContent==='Ensayo excluido');
  assert.equal(await p.textContent('#completedPasses'),'2');
  assert.equal(await p.isDisabled('#audit'),true);assert.equal(calls.length,0);
  for(const w of [1320,875,390,320])await layout(w);
  await layout(390);await p.screenshot({path:'artifacts/piloto-'+tag+'-celular.png',fullPage:true});
  await p.fill('#asked','1');assert.equal(await p.isDisabled('#save'),true);
  await p.fill('#met','2');await p.fill('#unaided','1');assert.equal(await p.isDisabled('#save'),true);
  await p.fill('#met','1');assert.equal(await p.isDisabled('#save'),true);
  await p.fill('#observed','1');assert.equal(await p.isDisabled('#save'),false);
  assert.match(await p.textContent('#social'),/100 %/);
  await p.fill('#observed','');await p.fill('#unaided','');assert.equal(await p.isDisabled('#save'),false);
  async function summary(){
    const dl=p.waitForEvent('download');await p.click('#save');
    const raw=fs.readFileSync(await (await dl).path(),'utf8');
    assert.doesNotMatch(raw,/0x[0-9a-f]|@|transaction|signature|wallet|holder|uid|email|apodo|privateKey/i);
    return JSON.parse(raw);
  }
  const trial=await summary();
  assert.equal(trial.voluntaryObservations.newConnectionRate,100);
  assert.equal(trial.voluntaryObservations.observedPairs,null);
  assert.equal(trial.type,'ensayo');assert.equal(trial.eligibleForPilot,false);assert.equal(trial.followUp,null);
  await p.setInputFiles('#closure',file({...stage.doc,name:'dato-extra'}));
  await p.waitForSelector('#notice[data-error=yes]');
  assert.equal(await p.isVisible('#save'),false);
  await p.setInputFiles('#closure',file(stage.doc));
  await p.waitForFunction(()=>document.querySelector('#mode').textContent==='Cierre de feria');
  assert.equal(await p.inputValue('#asked'),'');
  assert.equal(await p.textContent('#returningSigners'),'—');
  await p.setInputFiles('#cards',file(stage.claim));await p.click('#audit');
  await p.waitForFunction(()=>document.querySelector('#feedback').textContent.includes('Falta configurar'));
  assert.equal(calls.length,0);
  config=true;
  await p.setInputFiles('#cards',[stage.claim,stage.claim,stage.dayOne,stage.daySeven,stage.sameDay,stage.dayEight,stage.short,stage.other].map(file));
  await p.click('#audit');
  await p.waitForFunction(()=>document.querySelector('#feedback').textContent.includes('Revisión terminada'));
  const group=await summary();
  assert.equal(group.followUp.verifiedClaims,1);assert.equal(group.followUp.returningSigners,1);
  assert.equal(group.followUp.excludedFlights,4);assert.equal(group.followUp.duplicateReceipts,2);
  await p.setInputFiles('#cards',file({...stage.claim,trial:true}));await p.click('#audit');
  await p.waitForFunction(()=>document.querySelector('#feedback').textContent.includes('lote completo'));
  assert.equal((await summary()).followUp,null);
  await p.click('#clear');assert.equal(await p.isVisible('#save'),false);
  assert.equal(await p.evaluate(()=>localStorage.length+sessionStorage.length),0);
  assert.deepEqual(logs,[]);
  const outcome={scope:tag,mode:'automated test only, simulated closure, RPC and wallets',
    publicClaims:0,participants:0,testDataSeparated:true,syntheticCohort:group.followUp,readMethods:[...new Set(calls)],
    testedWidths:[320,390,875,1320],guestExternalCalls:0,browserStorage:0,personalFieldsExported:0,errors:0};
  fs.writeFileSync('artifacts/piloto-'+tag+'.json',JSON.stringify(outcome,null,2)+'\n');
  console.log(JSON.stringify(outcome));
}).catch(e=>{console.error(e.message.slice(0,300),e.stack.split('\n').filter(l=>l.includes('study-browser')).at(-1));process.exitCode=1});
