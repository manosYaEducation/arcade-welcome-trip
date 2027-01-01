const {lab,errors}=require('./support.cjs');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const origin=process.env.WT_DEMO_URL;
if(origin&&!/^https:\/\/arcade-welcome-trip-[a-z0-9]+-alphadocere-gmailcoms-projects\.vercel\.app$/.test(origin))throw Error('Solo Preview de laboratorio');
lab(async({base,browser})=>{
  const site=origin||base,page=await browser.newPage({viewport:{width:390,height:850}});
  const logs=errors(page),assets=new Set(),thirdParties=new Set();
  page.setDefaultTimeout(28000);
  await page.route('**/*',route=>{
    const u=new URL(route.request().url());
    if(u.origin!==site){if(u.hostname!=='vercel.live')thirdParties.add(u.hostname);return route.abort()}
    if(u.pathname.startsWith('/js/privy/'))assets.add(u.pathname);
    return route.continue();
  });
  await page.goto(site+'/brisa.html');
  await page.waitForFunction(()=>document.getElementById('enter').hidden||!document.getElementById('enter').disabled);
  assert.equal(assets.size,0);
  // No se monta el proveedor ni se consulta una app ajena. Importa el SDK real sin red externa.
  const result=await page.evaluate(async()=>{
    const sdk=await import('/js/privy/privy.js');
    return typeof sdk.mount;
  });
  assert.equal(result,'function');assert.ok(assets.size>0);
  assert.deepEqual(logs,[]);
  const record={scope:origin?'preview':'local',sdk:'@privy-io/react-auth',moduleLoaded:true,
    guestSdkRequests:0,importedSdkFiles:assets.size,mounted:false,otpSent:false,realAccounts:0,externalRequestsBlocked:thirdParties.size};
  fs.mkdirSync('artifacts',{recursive:true});
  fs.writeFileSync('artifacts/privy-import-'+record.scope+'.json',JSON.stringify(record,null,2)+'\n');
  console.log(JSON.stringify(record));
}).catch(e=>{console.error(e.message.slice(0,370),e.stack.split('\n').filter(line=>line.includes('privy-sdk')).slice(-1));process.exitCode=1});
