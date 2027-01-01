const {lab,errors}=require('./support.cjs');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {gzipSync}=require('node:zlib');
const {pathToFileURL}=require('node:url');
const path=require('node:path');
const mockDetector=[
  'function hand(x,y){return Array.from({length:21},(_,i)=>({x:x+(i-8)*.006,y}))}',
  'export class GestureRecognizer { static async createFromOptions(){',
  '  return { recognizeForVideo(){const signal=window.poses;return {landmarks:signal.map((v,k)=>v==null?null:hand(k?.24:.76,.68-v*.28)).filter(Boolean)}} ,close(){window.detectorOff=true} };',
  '}}'
].join('\n');
async function install(page,kind){
  await page.addInitScript(({kind})=>{
    window.poses=[0,0];window.cameraRequests=0;window.videoStopped=false;
    const stub=async opts=>{
      window.cameraRequests++;
      if(opts.audio!==false)throw Error('Se solicitó audio.');
      if(kind==='denied')throw new DOMException('rechazo de prueba','NotAllowedError');
      if(kind==='late')await new Promise(r=>setTimeout(r,1100));
      const cv=document.createElement('canvas');cv.width=360;cv.height=234;
      const ctx=cv.getContext('2d');
      const timer=setInterval(()=>{ctx.fillStyle='#13203f';ctx.fillRect(0,0,360,234);ctx.fillStyle='#eee';ctx.fillRect(performance.now()*.04%320,100,8,8)},45);
      const st=window.fakeStream=cv.captureStream(23);
      for(const t of st.getTracks()){
        const stop=t.stop.bind(t);
        t.stop=()=>{stop();clearInterval(timer);window.videoStopped=true};
      }
      return st;
    };
    Object.defineProperty(navigator.mediaDevices,'getUserMedia',{value:stub,configurable:true});
  },{kind});
}
lab(async({base,browser})=>{
  const summary=[],logs=[];
  for(const kind of ['denied','late','synthetic','model','offline']){
    const p=await browser.newPage({viewport:{width:1250,height:810}});
    errors(p,logs);await install(p,kind);
    const sent=[];
    p.on('request',r=>{
      if((r.method()!=='GET'||r.url().startsWith('http')&&!r.url().startsWith(base))&&!r.url().startsWith('blob:'))sent.push(r.method());
    });
    p.on('console',m=>{if(m.type()==='error'&&!m.text().includes('GL version'))console.log('Aviso',m.text().slice(0,120))});
    if(kind==='synthetic')await p.route('**/vision/vision.bin',r=>r.fulfill({status:200,contentType:'application/octet-stream',body:gzipSync(mockDetector)}));
    if(kind==='offline')await p.context().setOffline(true);
    const link=kind==='offline'?pathToFileURL(path.resolve('artifacts/Welcome-Trip-1.4.html')).href:base+'/arcade.html';
    await p.goto(link);
    assert.equal(await p.evaluate(()=>window.cameraRequests),0);
    await p.click('#wt-camera');
    assert.equal(await p.evaluate(()=>window.cameraRequests),1);
    if(kind==='denied'){
      await p.waitForSelector('#wt-pads:visible');assert.match(await p.textContent('#wt-alert'),/permiso/);
    }else if(kind==='late'){
      await p.click('#wt-exit');await p.waitForFunction(()=>window.videoStopped===true);
    }else if(kind==='synthetic'){
      const status=match=>p.waitForFunction(regex=>new RegExp(regex,'i').test(document.querySelector('#wt-status')?.textContent),match,{timeout:14000});
      await status('Izquierda arriba');await p.evaluate(()=>window.poses=[1,0]);await status('Derecha arriba');
      await p.evaluate(()=>window.poses=[0,1]);await status('los dos arriba');
      await p.evaluate(()=>window.poses=[1,1]);await status('Faro encendido');
      await p.evaluate(()=>window.poses=[0,null]);await status('pausa');
      await p.screenshot({path:'artifacts/pausa-camara.png'});
      await p.evaluate(()=>window.poses=[0,0]);await status('arriba');
      await p.click('#wt-manual');await p.waitForFunction(()=>window.videoStopped===true&&window.detectorOff===true);
      assert(await p.locator('#wt-pads').isVisible());
      assert.equal(await p.locator('#wtDock').getAttribute('data-phase'),'game');
    }else{
      await p.waitForFunction(()=>document.querySelector('#wt-status')?.textContent.includes('Un jugador por lado')||
        !document.querySelector('#wt-alert').hidden,undefined,{timeout:33000});
      const msg=await p.textContent('#wt-status');
      assert.match(msg,/Un jugador por lado/,'El modelo no se inicializó. '+(await p.textContent('#wt-alert')));
      await p.waitForTimeout(750);
      assert.match(await p.textContent('#wt-status'),/Un jugador por lado/,'El video vacío no debe iniciar la ronda');
      if(kind==='model'){
        await p.evaluate(()=>{Object.defineProperty(document,'hidden',{configurable:true,value:true});document.dispatchEvent(new Event('visibilitychange'))});
      }else await p.click('#wt-exit');
      assert(await p.evaluate(()=>window.videoStopped));
      assert(await p.evaluate(()=>window.fakeStream.getTracks().every(t=>t.readyState==='ended')));
    }
    await p.waitForTimeout(250);
    assert.deepEqual(sent,[]);assert.deepEqual(logs,[]);
    summary.push(kind);await p.close();console.log('Cámara',kind,'OK');
  }
  fs.writeFileSync('artifacts/camera.json',JSON.stringify({cases:summary,hardwareUsed:false,media:'Video generado en un lienzo, gestos con coordenadas sintéticas. Carga del modelo real comprobada sin manos.',errors:logs},null,2));
}).catch(err=>{console.log(err.message.slice(0,500));process.exitCode=1});
