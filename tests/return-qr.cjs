// QR público de regreso. Nunca lleva un código de sala, una cuenta o una invitación.
const fs=require('node:fs');
const assert=require('node:assert/strict');
const {PNG}=require('pngjs');
const jsQR=require('jsqr');
const {lab}=require('./support.cjs');
const target='https://welcome-trip-brisa-7p1fyx.vercel.app/brisa.html';
lab(async({browser,base})=>{
  const page=await browser.newPage();
  await page.route('**/*',r=>new URL(r.request().url()).origin===base?r.continue():r.abort());
  await page.addScriptTag({url:base+'/qr.js'});
  const data=await page.evaluate(link=>window.drawQR(document.createElement('canvas'),link).toDataURL(),target);
  const raw=Buffer.from(data.split(',')[1],'base64');
  const im=PNG.sync.read(raw);
  assert.equal(jsQR(new Uint8ClampedArray(im.data),im.width,im.height)?.data,target);
  fs.mkdirSync('artifacts',{recursive:true});
  fs.writeFileSync('artifacts/qr-brisa.png',raw);
  console.log('QR de regreso verificado',im.width,im.height,target);
}).catch(()=>{console.error('No se pudo validar el QR de regreso');process.exitCode=1});
