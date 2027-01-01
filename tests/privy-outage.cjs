// El SDK real se inicia en localhost. Se bloquean todas las salidas externas y no se envían datos.
const {lab,errors}=require('./support.cjs');
const fs=require('node:fs');
const assert=require('node:assert/strict');
lab(async({base,browser})=>{
  const context=await browser.newContext({viewport:{width:390,height:844},reducedMotion:'reduce',serviceWorkers:'block'});
  const p=await context.newPage();
  const logs=errors(p);p.setDefaultTimeout(34000);
  const hosts=new Set();let posted=false;
  await context.routeWebSocket('**/*',socket=>socket.close());
  await context.route('**/*',route=>{
    const request=route.request(),u=new URL(request.url());
    if(u.origin!==base){
      hosts.add(u.hostname);
      return route.abort('internetdisconnected');
    }
    if(u.pathname==='/api/brisa'){
      if(request.method()!=='GET'){posted=true;return route.abort()}
      return route.fulfill({json:{chain:43113,version:1,appId:'cm00000000000000000000112',clientId:'',contract:''}});
    }
    return route.continue();
  });
  await p.goto(base+'/brisa.html');await p.waitForSelector('#enter:enabled');
  assert.equal(hosts.size,0);
  await p.click('#enter');
  await p.waitForFunction(()=>document.getElementById('privy').textContent.match(/demorando|No se pudo iniciar|Recibir código/));
  const state=await p.textContent('#privy');
  assert.equal(await p.isVisible('#profile'),false);
  assert.equal(await p.textContent('#play'),'Jugar con Rotor');
  await p.click('#play');await p.waitForSelector('#pads');await p.click('#stop');
  assert.ok([...hosts].some(h=>h.endsWith('.privy.io')));
  assert.equal(posted,false);
  const report={scope:'local, real SDK, artificial app identifier, all external requests intercepted',
    loginAttempted:false,mounted:true,otpSent:false,contactedPrivy:false,guestStillPlayable:true,externalHostsBlocked:hosts.size,
    notice:/demorando/.test(state)?'slow':/No se pudo iniciar/.test(state)?'unavailable':'form',
    uncaughtErrors:logs.length};
  console.log(JSON.stringify(report));
  assert.equal(logs.length,0);
  fs.writeFileSync('artifacts/privy-outage.json',JSON.stringify(report,null,2)+'\n');
}).catch(e=>{console.error(e.name,e.message.slice(0,300),e.stack.split('\n').filter(l=>l.includes('privy-outage')).at(-1));process.exitCode=1});
