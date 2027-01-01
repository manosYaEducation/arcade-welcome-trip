// Decodificación independiente de los píxeles visibles, sin guardar el QR de la sesión.
const {open,errors}=require('./support.cjs');
const {PNG}=require('pngjs');
const jsQR=require('jsqr');
const fs=require('node:fs');
const assert=require('node:assert/strict');
const origin=process.env.WT_DEMO_URL;
if(!/^https:\/\/arcade-welcome-trip-[a-z0-9]+-alphadocere-gmailcoms-projects\.vercel\.app$/.test(origin)||
 process.env.WT_FIREBASE_TEST!=='arcade-welcome-trip-v2')throw Error('Solo Preview de ensayo');
(async()=>{
 const b=await open(),logs=[],rows=[];
 const s=await b.newPage({viewport:{width:1366,height:768}}),cell=await b.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
 let active=false;
 for(const p of [s,cell]){errors(p,logs);p.setDefaultTimeout(30000)}
 try{
  await s.goto(origin+'/?prueba=qr');
  await s.waitForFunction(()=>window.WTlive&&room?.code&&trial.qr);
  active=true;
  const link=await s.getAttribute('#link','href');
  async function check(p,where,width,height){
    await p.setViewportSize({width,height});
    await p.waitForFunction(()=>{const c=document.getElementById('qr');return c.width>300&&c.getContext('2d').getImageData(12,12,1,1).data[3]>0});
    await p.evaluate(()=>document.fonts.ready);
    const qr=p.locator('#qr'),box=await qr.boundingBox();
    assert.ok(box.x>=0&&box.y>=0&&box.x+box.width<=width+1&&box.y+box.height<=height+1,'QR fuera del área visible');
    const img=await qr.screenshot();
    const pixels=PNG.sync.read(img);
    const value=jsQR(new Uint8ClampedArray(pixels.data),pixels.width,pixels.height)?.data;
    assert.ok(value,'Lectura fallida en '+where+' a '+width+' px, lado '+Math.floor(box.width)+' px.');
    assert.ok(value===link&&value.startsWith(origin+'/phone.html?room=')&&value.endsWith('&prueba=qr'),'El QR no coincide con el destino autorizado');
    rows.push({view:where,width,height,displayed:Math.floor(box.width),correct:true});
    return value;
  }
  const scanned=await check(s,'station',1366,768);
  await check(s,'station',1920,1080);
  await check(s,'station',1280,720);
  await cell.goto(scanned);
  await cell.fill('#nickname','Prueba QR');await cell.click('#send');
  await s.waitForFunction(()=>known.size===1);
  await s.click('#config');await s.click('#tabHome');
  const popup=s.waitForEvent('popup');await s.click('#openProjector');
  const view=await popup;errors(view,logs);
  await check(view,'projector',1280,720);await check(view,'projector',1920,1080);
  await view.close();
  assert.deepEqual(logs,[]);
  const report={decoder:'jsQR 1.4.0',synthetic:true,hardwareUsed:false,joinedFromPixels:true,rows};
  fs.writeFileSync('artifacts/scan-qr.json',JSON.stringify(report,null,2)+'\n');
  console.log(JSON.stringify(report));
 }finally{
   if(active)await s.evaluate(async()=>{if(room&&trial.qr)await WTlive.closeRoom()});
   await Promise.allSettled([s,cell].map(p=>p.evaluate(async()=>{
    if(!trial.qr||window.FIREBASE_CONFIG?.projectId!=='arcade-welcome-trip-v2')return;
    const sdk='https://www.gstatic.com/firebasejs/12.6.0/firebase-';
    const {getApp}=await import(sdk+'app.js'),{getAuth,deleteUser}=await import(sdk+'auth.js');
    const user=getAuth(getApp('welcome-trip-ensayo')).currentUser;
    if(user?.isAnonymous)await deleteUser(user);
   })));
   await b.close();
 }
})().catch(e=>{console.error(e.message.replace(/https?:[^ ]+/g,'[link]').slice(0,330),e.stack.split('\n').filter(l=>l.includes('scan-qr.cjs')).at(-1));process.exitCode=1});
