const {lab,errors}=require('./support.cjs');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const service=process.env.WT_DEMO_URL;
if(service&&!/^https:\/\/arcade-welcome-trip-[a-z0-9-]+\.vercel\.app$/.test(service))throw Error('Se requiere una URL del laboratorio.');
const stopEarly=process.env.WT_EXIT==='1';
const suffix=(service?'preview':'local')+(stopEarly?'-salida':'');
lab(async({base,browser})=>{
  const log=[],pages=[],received=[],unknown=[],failures=[];
  for(const w of [1280,390,833]) {
    const p=await browser.newPage({viewport:{width:w,height:w===390?844:810},hasTouch:w===390});
    errors(p,log);p.setDefaultTimeout(28000);
    p.on('requestfailed',r=>{if(!r.failure()?.errorText?.includes('ABORTED'))failures.push([new URL(r.url()).hostname,r.failure()?.errorText])});
    p.on('websocket',s=>s.on('framesent',f=>{
      const str=String(f.payload);if(str.includes('"players/')||str.includes('/players/')||str.includes('/state'))received.push(str.length);
      if(str.includes('data:image/')||str.includes('video/webm')||str.includes('contacto@')||str.includes('PruebaNombre'))unknown.push('privado');
    }));
    pages.push(p);
  }
  const [a,b,third]=pages;
  const click=(p,k)=>p.locator('#wt-'+k).click();
  const txt=(p,k)=>p.locator('#wt-'+k).textContent({timeout:1200}).catch(()=>'');
  const snap=async(p,k)=>p.screenshot({path:'artifacts/'+suffix+'-'+k+'.png',fullPage:true});
  const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
  try{
    await a.goto((service||base)+'/arcade.html');
    await click(a,'seatA');await a.fill('#nickname','PruebaNombre');await a.click('#wtSave');
    await click(a,'invite');await a.waitForSelector('#wt-url');
    const url=await a.inputValue('#wt-url');
    assert.match(url,/#dupla=[a-f0-9]{32}$/);await snap(a,'invite');
    await b.goto(url);await click(b,'seatB');await click(b,'join');
    await b.waitForSelector('#wt-lobby');await a.waitForSelector('#wt-keys:enabled');
    await snap(b,'listo');
    console.log('J1 y J2 conectados');
    await third.goto(url);await click(third,'join');
    await third.waitForSelector('#wt-alert:not([hidden])');assert.match(await txt(third,'alert'),/dos personas/);
    console.log('Tercer cupo bloqueado');
    await click(b,'keys');await click(a,'keys');
    await a.waitForSelector('#wt-pads:not([hidden])');
    const started=Date.now();
    let handA=false,handB=false,steps=0,done=false,peerLeft=false;
    let finger=await b.context().newCDPSession(b);
    let button=await b.locator('#wt-left').boundingBox();
    const touch=(down)=>finger.send('Input.dispatchTouchEvent',{type:down?'touchStart':'touchEnd',touchPoints:down?[{x:button.x+button.width/2,y:button.y+button.height/2}]:[]});
    while(Date.now()-started<82000){
      const state=await a.locator('#wtDock').getAttribute('data-phase');
      if(state==='result'){done=true;break}
      if(state!=='game')throw Error('Salida anticipada de J1');
      const target=async p=>p.locator('#wt-left').evaluate(e=>e.classList.contains('suggest'));
      const wantA=await target(a),wantB=!peerLeft&&await target(b);
      if(wantA!==handA){await a.keyboard[wantA?'down':'up']('w');handA=wantA;steps++}
      if(!peerLeft&&wantB!==handB){await touch(wantB);handB=wantB;steps++}
      if(!peerLeft&&steps>=4&&steps<7){
        if(!received.snapped){await snap(b,'en-juego');received.snapped=true}
        if(stopEarly){await click(b,'exit');peerLeft=true;console.log('J2 salió desde su equipo')}
      }
      await wait(120);
    }
    assert.ok(done);if(handA)await a.keyboard.up('w');
    await snap(a,'cierre');
    const resultA=await txt(a,'panel');
    let resultB='',withPet=false;
    if(stopEarly){
      assert(peerLeft);assert.match(resultA,/PRÁCTICA/);
    }else{
      await b.waitForSelector('#wt-claimGo');resultB=await txt(b,'panel');await snap(b,'cierre-celular');
      assert.match(resultA,/DUPLA EN LÍNEA/);
      assert.equal(resultA.split('puntos')[0],resultB.split('puntos')[0]);
      assert.equal(resultA.match(/Encendidos(\d+)/)[1],resultB.match(/Encendidos(\d+)/)[1]);
      assert(Number(resultA.match(/Encendidos(\d+)/)[1])>=2);
      for(const p of [a,b]){
        await click(p,'claimGo');await p.waitForSelector('#wt-claim:enabled');await click(p,'claim');
        await p.waitForSelector('#wt-closeFair');
        await click(p,'closeFair');await click(p,'fly');
        await p.waitForFunction(()=>document.querySelector('#wt-kind')?.textContent.includes('Brisa'));
        assert.match(await txt(p,'check'),/balanceOf = 1/);
      }
      withPet=true;
      await snap(b,'brisa');
      await click(a,'seatB');await a.waitForFunction(()=>document.querySelector('#wt-kind')?.textContent.includes('Rotor'));
      assert.match(await txt(a,'check'),/balanceOf = 0/);
    }
    assert.deepEqual(log,[]);assert.deepEqual(unknown,[]);
    const record={target:service?'preview':'local',connected:2,thirdDenied:true,oneLeft:peerLeft,elapsed:Math.round((Date.now()-started)/1000),moves:steps,
      score:resultA.match(/(\d+) puntos/)[1],beams:Number(resultA.match(/Encendidos(\d+)/)[1]),pairedResult:!peerLeft&&!!resultB,claimedBoth:withPet,
      framesWithGameData:received.length,observedBytes:received.reduce((v,n)=>v+n,0),privateMarkersFound:unknown.length};
    fs.writeFileSync('artifacts/online-'+suffix+'.json',JSON.stringify(record,null,2));
    console.log(record);
  }catch(e){
    console.error(e.message.replace(/#dupla=\w+/g,'#dupla').slice(0,410));
    console.log('Fallos',failures.slice(0,4));
    for(const [i,p] of pages.entries()){
      if(p.url().startsWith('http')){console.log(i,(await txt(p,'alert')).slice(0,130),(await txt(p,'panel')).slice(0,220));await snap(p,'error'+i)}
    }
    throw Error('Falló la prueba en línea');
  }finally{
    for(const p of pages.reverse()){
      if(p.url().startsWith('http'))await p.evaluate(()=>window.dispatchEvent(new Event('pagehide'))).catch(()=>{});
    }
    await wait(2300);
  }
}).catch(e=>{console.error(e.message.slice(0,340));process.exitCode=1});
