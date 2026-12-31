const path=require('node:path');
const {chromium}=require(require.resolve('playwright',{paths:[__dirname,path.join(path.dirname(process.execPath),'..')]}));
const quiet={headless:true,args:['--disable-background-timer-throttling','--disable-renderer-backgrounding','--disable-backgrounding-occluded-windows']};
async function open(extra={}){
  const settings={...quiet,...extra};
  try{return await chromium.launch({...settings,channel:'chrome'})}catch{ return chromium.launch(settings) }
}
async function lab(test,options={}) {
  const {serve}=await import('../scripts/serve.mjs');
  const {base,server}=await serve();
  let browser;
  try{
    browser=await open(options);await test({base,browser});
  }finally{await browser?.close();server.closeAllConnections();server.close()}
}
function errors(page,logs=[]) {
  page.on('pageerror',e=>{logs.push(e.message);console.log('Error en la página',e.message.slice(0,180))});
  page.setDefaultTimeout(9000);
  return logs;
}
module.exports={open,lab,errors};
