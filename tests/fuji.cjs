const {lab,errors}=require('./support.cjs');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const live=process.env.WT_LIVE_FUJI==='1';
const target=process.env.WT_DEMO_URL;
if(target&&!/^https:\/\/arcade-welcome-trip-[a-z0-9]+-alphadocere-gmailcoms-projects\.vercel\.app$/.test(target))throw Error('Solo se acepta el laboratorio');
const rpc='https://api.avax-test.network/ext/bc/C/rpc';
const tag=target?'preview':live?'local':'sim';
const mock='0x'+[43113,60001000,1767225600,0,1,0,1,1].map(n=>n.toString(16).padStart(64,'0')).join('');
lab(async({base,browser})=>{
 const p=await browser.newPage({viewport:{width:1366,height:850},acceptDownloads:true,hasTouch:true});
 const logs=errors(p),external=[],methods=[],headers=[];
 p.setDefaultTimeout(26000);
 let failure=false;
 p.on('request',r=>{
   if(!r.url().startsWith((target||base)+'/')&&/^https?:/.test(r.url()))external.push(r.url());
   if(r.url()===rpc&&r.method()==='POST'){methods.push(r.postDataJSON().method);headers.push(r.headers())}
 });
 if(!live)await p.route(rpc,async route=>{
   const {id,method}=route.request().postDataJSON();
   const result=method==='eth_chainId'?(failure?'0x1':'0xa869'):method==='eth_blockNumber'?'0x'+(60001000).toString(16):mock;
   await route.fulfill({json:{jsonrpc:'2.0',id,result},headers:{'access-control-allow-origin':'*'}});
 });
 const shot=async label=>{await p.evaluate(()=>document.fonts.ready);await p.screenshot({path:'artifacts/fuji-'+tag+'-'+label+'.png',fullPage:true})};
 const layout=async(width,height)=>{
   await p.setViewportSize({width,height});
   assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true,'ancho '+width);
 };
 await p.goto((target||base)+'/fuji.html');
 await p.waitForSelector('#play');await shot('inicio');
 assert.equal(await p.textContent('#play'),'Jugar con Rotor');
 assert.deepEqual(external,[]);
 await p.click('#check');
 await p.waitForSelector('#feedback:not([data-state=wait])');
 assert.equal(await p.getAttribute('#feedback','data-state'),'ok','No se pudo consultar Fuji. Métodos '+methods.join(','));
 assert.deepEqual(methods,['eth_chainId','eth_blockNumber','eth_call']);
 assert.equal(external.every(v=>v===rpc),true);
 assert.equal(headers.every(v=>!v.referer&&!v.cookie&&!v.authorization),true);
 assert.equal(await p.textContent('#play'),'Jugar con Brisa');
 const down=p.waitForEvent('download');await p.click('#download');
 const json=JSON.parse(fs.readFileSync(await (await down).path(),'utf8'));
 assert.equal(json.chainId,43113);assert.equal(json.transactions,0);assert.equal(json.persistent,false);
 assert.equal(json.balanceA,1);assert.equal(json.balanceB,0);
 assert.equal(json.duplicateRejected&&json.otherIssuerRejected,true);
 assert.equal(json.testBytecodeSHA256,require('node:crypto').createHash('sha256').update(Buffer.from(
   JSON.parse(fs.readFileSync('public/js/ensayo.json')).data.slice(2),'hex')).digest('hex'));
 if(live)fs.writeFileSync('artifacts/fuji-browser-'+tag+'.json',JSON.stringify(json,null,2)+'\n');
 await shot('es');
 await p.click('#en');assert.equal(await p.textContent('#play'),'Fly with Brisa');
 await shot('en');
 for(const [w,h] of [[320,710],[390,844],[768,1024],[900,760],[1280,720],[390,844]])await layout(w,h);
 await shot('phone');
 for(const [seat,bird] of [['A','Brisa'],['B','Rotor']]){
   await p.click('#'+seat);
   assert.equal(await p.textContent('#play'),'Fly with '+bird);
   await p.click('#play');await p.keyboard.down('ArrowUp');
   await p.waitForSelector('#up.held');await p.keyboard.up('ArrowUp');
   await p.tap('#down');await p.waitForSelector('#pads');
   assert.equal(await p.isDisabled('#check'),true);
   assert.match(await p.textContent('#name'),new RegExp(bird));
   await layout(844,390);await p.click('#stop');await layout(390,844);
 }
 await p.click('#es');assert.equal(await p.textContent('#play'),'Jugar con Rotor');
 if(!live){
   failure=true;await p.click('#check');await p.waitForSelector('#feedback[data-state=error]');
   assert.equal(await p.isVisible('#picks'),false);assert.equal(await p.isVisible('#report'),false);
   assert.equal(await p.textContent('#play'),'Jugar con Rotor');assert.equal(methods.length,4);
   failure=false;await p.click('#check');await p.waitForSelector('#feedback[data-state=ok]');
   await p.route('**/js/ensayo.json',route=>route.fulfill({json:{data:'0x'+'01'.repeat(250)}}));
   await p.click('#check');await p.waitForSelector('#feedback[data-state=error]');
   assert.equal(methods.length,7);
 }
 assert.equal(await p.evaluate(()=>localStorage.length+sessionStorage.length),0);
 await p.reload();assert.equal(await p.isVisible('#report'),false);
 assert.equal(await p.textContent('#play'),'Jugar con Rotor');
 assert.deepEqual(logs,[]);
 console.log(JSON.stringify({live,tag,block:json.block,methods,playable:['Brisa','Rotor'],storage:0,errors:logs.length}));
}).catch(e=>{console.error(e.stack.slice(0,600));process.exitCode=1});
