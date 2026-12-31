const {lab,errors}=require('./support.cjs');
const assert=require('node:assert/strict');
const scope=process.env.WT_DEMO_URL;
if(scope&&!/^https:\/\/arcade-welcome-trip-[a-z0-9-]+\.vercel\.app$/.test(scope))throw Error('Solo se acepta el laboratorio');
lab(async({base,browser})=>{
  const page=await browser.newPage();
  const log=errors(page);
  page.setDefaultTimeout(35000);
  page.on('console',m=>{if(m.type()==='error'||m.type()==='warning')console.log(m.type(),m.text().slice(0,225))});
  page.on('response',r=>{if(r.url().endsWith('/evm.js'))console.log('EVM',r.status(),r.headers()['content-security-policy'])});
  await page.goto((scope||base)+'/arcade.html');
  const results=await page.evaluate(async()=>{
    const worker=new Worker('evm.js');
    return new Promise(resolve=>{
      const out=[];
      const finish=x=>{worker.terminate();resolve([...out,x])};
      const id=setTimeout(()=>finish('Tiempo excedido'),8000);
      worker.onerror=e=>{clearTimeout(id);finish([e.message,e.lineno,e.colno,String(e.error).slice(0,140)])};
      worker.onmessage=({data})=>{
        out.push(data.error||data.value?.ready||data.value?.balance);
        const step=out.length;
        if(step===1)worker.postMessage({action:'read',id:'A',n:2});
        if(step===2)worker.postMessage({action:'claim',id:'A',n:3});
        if(step===3)worker.postMessage({action:'claim',id:'A',n:4});
        if(step===4)worker.postMessage({action:'read',id:'B',n:5});
        if(step===5){clearTimeout(id);finish('fin')}
      };
      worker.postMessage({action:'init',saved:[],n:1});
    })
  });
  console.log('VM',results);assert.deepEqual(results,[true,0,1,'YaEntregada',0,'fin']);assert.deepEqual(log,[]);
}).catch(e=>{console.error(e.message.slice(0,280));process.exitCode=1});
