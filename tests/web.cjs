const {lab,errors}=require('./support.cjs');
const assert=require('node:assert/strict');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const fs=require('node:fs');

// Reloj de ensayo solo en el navegador de prueba. Cada paso llama al fotograma de producción.
function installClock(){
  let time=0,id=0,queue=new Map();
  Object.defineProperty(performance,'now',{value:()=>time});
  window.requestAnimationFrame=fn=>{queue.set(++id,fn);return id};
  window.cancelAnimationFrame=n=>queue.delete(n);
  window.tick=ms=>{
    let left=ms;
    while(left>0){
      const dt=Math.min(left,80);time+=dt;left-=dt;
      const frames=queue;queue=new Map();
      frames.forEach(cb=>cb(time));
    }
  };
  window.key=(code,down)=>window.dispatchEvent(new KeyboardEvent(down?'keydown':'keyup',{code,key:code,bubbles:true,cancelable:true}));
  window.autoplay=()=>{
    let a=false,b=false;
    for(let i=0;i<640&&document.getElementById('wtDock').dataset.phase==='game';i++){
      const w=document.getElementById('wt-left').classList.contains('suggest');
      const j=document.getElementById('wt-right').classList.contains('suggest');
      if(w!==a){key('KeyW',w);a=w}
      if(j!==b){key('ArrowUp',j);b=j}
      tick(80);
    }
  };
}
const txt=(p,id)=>p.locator('#wt-'+id).textContent();
const click=(p,id)=>p.click('#wt-'+id);
const tick=(p,ms=80)=>p.evaluate(ms=>window.tick(ms),ms);
const snap=async(p,name)=>{await tick(p);await p.screenshot({path:'artifacts/'+name+'.png',fullPage:true})};
const waitText=(p,id,value)=>p.waitForFunction(([id,val])=>document.getElementById('wt-'+id)?.textContent.includes(val),[id,value],{polling:60});
const scope=process.env.WT_DEMO_URL;
if(scope&&!/^https:\/\/arcade-welcome-trip-[a-z0-9-]+\.vercel\.app$/.test(scope))throw Error('Solo se acepta el laboratorio');
lab(async({base,browser})=>{
  const summary=[],logs=[],external=[];
  const target=scope||base;
  const configurations=scope?['preview']:['http','file'];
  for(const format of configurations) {
    const page=await browser.newPage({viewport:{width:1366,height:830},hasTouch:true});
    errors(page,logs);page.setDefaultTimeout(18500);
    await page.addInitScript(installClock);
    const offline=format==='file';
    if(offline)await page.context().setOffline(true);
    page.on('request',req=>{
      if(!req.url().startsWith(target)&&/^https?:/.test(req.url()))external.push(new URL(req.url()).hostname);
    });
    const where=offline?pathToFileURL(path.resolve('artifacts/Welcome-Trip-1.4.html')).href:target+'/arcade.html';
    await page.goto(where);
    await tick(page,740);
    assert.equal(await page.locator('#wt-invite').count(),offline?0:1);
    if(!offline){
      for(const [width,height] of [[320,640],[360,800],[390,844],[667,375],[768,1024],[920,690],[1240,730],[1440,850]]){
        await page.setViewportSize({width,height});
        assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'Ancho de portada '+width);
        const photo=width===390||width===1440;
        if(photo)await snap(page,'portada-'+width);
      }
      await click(page,'seatA');await page.fill('#nickname','Pudú Azul');
      await page.locator('.ed-parts button').nth(1).click();await page.click('#wtSave');
      assert.match(await txt(page,'seatA'),/Pudú Azul/);
    }
    await click(page,'game-vuelo');await waitText(page,'kind','Rotor');
    await click(page,'game-duo');await click(page,'keys');
    await tick(page,350);await page.keyboard.down('w');await tick(page,900);
    await page.keyboard.up('w');await page.keyboard.down('ArrowUp');await tick(page,800);await page.keyboard.up('ArrowUp');
    await snap(page,format+'-game');
    await page.evaluate(()=>window.autoplay());
    await page.waitForSelector('#wt-claimGo');
    assert.match(await txt(page,'panel'),/reclamar a Brisa/);
    if(!offline){
      await page.click('#wt-compare summary');
      const post=page.waitForRequest(req=>req.url().endsWith('/api/replay'));
      await click(page,'replay');
      const request=await post;
      assert.match(request.postData(),/^\{"version":1,"buttons":"[0-3]{2700}"\}$/);
      assert.equal(request.headers().referer??'','');
      assert.equal(request.headers().cookie??'','');
      await waitText(page,'compareNote','Coinciden');
      await snap(page,format+'-recalculada');
    }else assert.equal(await page.locator('#wt-replay').count(),0);
    await click(page,'claimGo');
    await page.waitForSelector('#wt-claim:enabled');await snap(page,format+'-earned');
    await page.evaluate(()=>{const b=document.querySelector('#wt-claim');b.click();b.click()});
    await page.waitForSelector('#wt-closeFair');await waitText(page,'proof','TransferSingle');
    await page.click('#wt-panel details summary');await snap(page,format+'-claimed');
    await click(page,'closeFair');await click(page,'fly');
    await waitText(page,'kind','Brisa');assert.match(await txt(page,'check'),/balanceOf = 1.*Feria cerrada/);
    await click(page,'seatB');await waitText(page,'kind','Rotor');assert.match(await txt(page,'check'),/balanceOf = 0/);
    await click(page,'seatA');await waitText(page,'kind','Brisa');
    await snap(page,format+'-second-game');
    await click(page,'keys');await page.evaluate(()=>{
      for(let i=0;i<64;i++){
        const code=i%2?'ArrowDown':'ArrowUp';key(code,true);tick(500);key(code,false);
      }
    });
    assert.match(await txt(page,'cover'),/Volaste con Brisa/);
    await page.reload();await tick(page,160);await click(page,'game-vuelo');await waitText(page,'kind','Brisa');
    await click(page,'pass');assert.match(await txt(page,'panel'),/Vuelos con Brisa1/);
    page.once('dialog',d=>d.accept());await click(page,'reset');
    await page.click('#wt-panel details summary');
    await waitText(page,'proof','balanceOf = 0');
    await click(page,'game-duo');await click(page,'practice');
    await page.evaluate(()=>{
      for(let i=0;i<590&&document.getElementById('wtDock').dataset.phase==='game';i++){
        key('KeyW',document.getElementById('wt-left').classList.contains('suggest'));tick(80);
      }
    });
    assert.match(await txt(page,'panel'),/PRÁCTICA/);
    await click(page,'claimGo');assert.match(await txt(page,'panel'),/Práctica con guía/);
    await click(page,'seatB');assert.equal(await page.locator('#wt-claim').count(),0);
    await click(page,'game-caza');await click(page,'keys');
    await page.evaluate(()=>{
      for(let i=0;i<48;i++){
        const code=i%2?'ArrowLeft':'ArrowRight';key(code,true);tick(1000);key(code,false);
      }
    });
    assert.match(await txt(page,'cover'),/Luces reunidas/);
    await click(page,'game-duo');await click(page,'keys');await tick(page,20100);
    await page.waitForSelector('#wt-alert:not([hidden])');
    assert.match(await txt(page,'alert'),/inactividad/);
    assert.deepEqual(external,[]);assert.deepEqual(logs,[]);
    summary.push({format,duo:true,flight:true,caza:true,practice:true,issuedOnce:true,secondPassEmpty:true,closed:true,restored:true,reset:true,idle:true,serverCompared:!offline});
    console.log(format,'· partidas, canje, cierre, consulta, práctica, persistencia y salida OK');
    await page.close();
  }
  fs.writeFileSync('artifacts/'+(scope?'preview-':'')+'web.json',JSON.stringify({summary,logs,external},null,2));
}).catch(e=>{console.error(e.stack.slice(0,690));process.exitCode=1});
