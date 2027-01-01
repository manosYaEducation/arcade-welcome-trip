const {lab,errors}=require('./support.cjs');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const origin=process.env.WT_DEMO_URL;
if(origin&&!/^https:\/\/arcade-welcome-trip-[a-z0-9]+-alphadocere-gmailcoms-projects\.vercel\.app$/.test(origin))throw Error('Solo laboratorio');
const tag=origin?'preview':'local';
lab(async({base,browser})=>{
 const target=origin||base,errorsSeen=[],screens=[];
 fs.mkdirSync('artifacts',{recursive:true});
 for(const [width,height] of [[390,844],[1366,830],[320,700]]){
   const p=await browser.newPage({viewport:{width,height},locale:'es-CL',reducedMotion:'reduce'});
   errors(p,errorsSeen);p.setDefaultTimeout(18000);
   const requests=[];
   p.on('request',r=>requests.push(new URL(r.url())));
   const started=Date.now();
   const [res]=await Promise.all([
     p.waitForResponse(r=>r.url()===target+'/api/brisa'),
     p.goto(target+'/brisa.html')
   ]);
   assert.equal(res.status(),200);
   const config=await res.json();
   assert.deepEqual(Object.keys(config).sort(),['appId','chain','clientId','contract','version']);
   assert.equal(config.chain,43113);
   assert.match(res.headers()['cache-control'],/no-store/);
   await p.waitForFunction(()=>document.querySelector('#enter').hidden||!document.querySelector('#enter').disabled);
   const usableMs=Date.now()-started,apiMs=Math.round(res.request().timing().responseEnd);
   console.log('Ancho',width,'· navegación y configuración',usableMs,'ms · API',apiMs,'ms');
   if(!config.appId){assert.equal(await p.isVisible('#enter'),false);assert.match(await p.textContent('#setup'),/pendiente/)}
   assert.equal(await p.textContent('#play'),'Jugar con Rotor');
   const shape=await p.evaluate(()=>({page:document.documentElement.scrollWidth,width:innerWidth}));
   assert.equal(shape.page,shape.width);
   if(width!==320)await p.screenshot({path:'artifacts/brisa-'+tag+'-'+width+'.png',fullPage:true});
   await p.click('#play');await p.waitForSelector('#pads');await p.click('#up');await p.click('#stop');
   assert.equal(await p.isVisible('#play'),true);
   assert.equal(requests.filter(url=>url.pathname.startsWith('/js/privy/')||/firebaseio|firebasejs|privy\.io|avax-test/.test(url.href)).length,0);
   if(width===1366){
     await p.goto(target+'/entregas.html');await p.waitForSelector('#connect:enabled');
     if(!config.appId)assert.match(await p.textContent('#state'),/Falta el App ID/);
     await p.screenshot({path:'artifacts/entregas-'+tag+'.png',fullPage:true});
     await p.click('#connect');await p.waitForFunction(()=>document.querySelector('#feedback').textContent.includes('billetera compatible'));
     assert.equal(await p.isVisible('#deploy'),false);
     await p.goto(target+'/arcade.html');await p.click('#wt-pass');
     await p.click('#wt-myBrisa');await p.waitForURL(target+'/brisa.html');
   }
   screens.push({width,height,usableMs,apiMs,overflow:false,rotorFlight:true,emailConfigured:!!config.appId,contractConfigured:!!config.contract});
   await p.close();
 }
 const post=await browser.newPage();
 const error=await post.request.post(target+'/api/brisa');
 assert.ok([401,503].includes(error.status()));
 assert.equal((await post.request.get(target+'/api/brisa?holder=untrusted')).status(),400);
 await post.close();
 assert.deepEqual(errorsSeen,[]);
 const evidence={tag,screens,guestAuthRequests:0,guestFirebaseRequests:0,noWalletBlocked:true,unknownSessionRejected:true,errors:errorsSeen};
 fs.writeFileSync('artifacts/brisa-web-'+tag+'.json',JSON.stringify(evidence,null,2)+'\n');
 console.log(JSON.stringify(evidence));
}).catch(e=>{console.error(e.message.slice(0,380),e.stack.split('\n').find(line=>line.includes('brisa-web.cjs')));process.exitCode=1});
