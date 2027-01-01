import {build} from 'esbuild';
import {Wallet} from 'ethers';
import {SignJWT,generateKeyPair} from 'jose';
import assert from 'node:assert/strict';
import path from 'node:path';
import fs from 'node:fs';
import {parseCard} from '../src/pilot/cards.js';
import {RPC} from '../src/fuji/chain.js';
import {createAPI,settings} from '../src/fuji/identity.js';
import {sandbox} from './fixture-chain.mjs';
const join=path.resolve('tests/privy-double.jsx');
export async function makeStand(origin){
  const chain=await sandbox();
  const {privateKey,publicKey}=await generateKeyPair('ES256');
  const tokenId='cm00000000000000000000112',user=Wallet.createRandom(),other=Wallet.createRandom();
  const outcome={isolated:true,otp:'test adapter',credentials:'synthetic signed ES256',provider:'local EthereumJS VM',
     realEmails:0,publicTransactions:0,loginCount:0,created:0,signatureCount:0,issueCount:0,claims:0,
     returningFirebase:0,returningRequests:0,realIssuance:false};
  const sdk=await build({entryPoints:['src/fuji/privy.jsx'],format:'esm',platform:'browser',target:'es2022',minify:true,
    bundle:true,write:false,alias:{'@privy-io/react-auth':join},define:{'process.env.NODE_ENV':'"production"'}});
  let contract='',first=true,api,denyRpc=false;
  const configure=()=>{api=createAPI(settings({WT_PRIVY_APP_ID:tokenId,WT_BRISA_FUJI_ADDRESS:contract}),publicKey)};
  configure();
  const full=new Set();
  async function hook(context,as,fresh=false){
    assert.ok(['admin','player','other'].includes(as));
    const wallet=as==='admin'?chain.signer:as==='player'?user:other;
    const id='did:privy:example'+as;
    if(as==='other')full.add(id);
    await context.exposeBinding('testSession',async(_source,create)=>{
      if(create){assert(!full.has(id));full.add(id);outcome.created++}else outcome.loginCount++;
      const now=Math.floor(Date.now()/1000);
      const sign=body=>new SignJWT({iss:'privy.io',sub:id,aud:tokenId,iat:now,exp:now+900,sid:'fixture',...body})
        .setProtectedHeader({alg:'ES256',typ:'JWT'}).sign(privateKey);
      const linked=[{type:'email',address:'visitor@example.invalid',lv:now}];
      if(full.has(id))linked.push({type:'wallet',wallet_client_type:'privy',address:wallet.address,chain_type:'ethereum',lv:now});
      return {id,holder:wallet.address,wallet:full.has(id),access:await sign({}),identity:await sign({linked_accounts:JSON.stringify(linked)})};
    });
    await context.exposeBinding('testProvider',async(_source,req)=>{
      if(req.method==='eth_signTypedData_v4')outcome.signatureCount++;
      const ret=await chain.as(wallet).request(req);
      if(req.method==='eth_sendTransaction'){
        const receipt=chain.receipts.get(ret);
        if(receipt.contractAddress){
          assert.equal(as,'admin');contract=receipt.contractAddress;configure();
        }else{
          assert.equal(as,'admin');outcome.issueCount++;
        }
      }
      return ret;
    });
    await context.addInitScript(()=>{
      Object.defineProperty(window,'ethereum',{value:{request:req=>window.testProvider(req)}});
    });
    await context.route('**/*',async route=>{
      const req=route.request(),u=new URL(req.url()),h=req.headers();
      if(u.origin===origin){
        if(u.pathname==='/js/privy/privy.js')return route.fulfill({contentType:'text/javascript',body:sdk.outputFiles[0].text});
        if(u.pathname==='/api/brisa'){
          const v=await api(new Request(u,{method:req.method(),headers:h}));
          if(req.method()==='POST')assert.equal(v.status,200);
          return route.fulfill({status:v.status,body:await v.text(),headers:Object.fromEntries(v.headers)});
        }
        return route.continue();
      }
      if(u.href===RPC){
        const {method,params,id}=req.postDataJSON();
        const headers={'access-control-allow-origin':origin};
        if(fresh)outcome.returningRequests++;
        if(denyRpc)return route.fulfill({status:503,headers,body:'pending'});
        return route.fulfill({headers,json:{jsonrpc:'2.0',id,result:await chain.rpc(method,params)}});
      }
      if(/privy\.io/.test(u.hostname))throw Error('El ensayo nunca debe contactar a Privy.');
      if(fresh&&/firebase|googleapis|gstatic/.test(u.hostname)){
        outcome.returningFirebase++;
        return route.abort();
      }
      if(u.hostname==='vercel.live')return route.abort();
      return route.continue();
    });
  }
  async function signIn(page,newAccount=false){
    page.on('pageerror',e=>console.log('Acceso de ensayo',e.message.slice(0,130)));
    page.on('requestfailed',r=>{if(r.url().startsWith(origin))console.log('Recurso de ensayo',new URL(r.url()).pathname,r.failure()?.errorText)});
    await page.click('#enter');
    await page.fill('input[type=email]','visitor@example.invalid',{timeout:15000});
    await page.getByText('Recibir código',{exact:true}).click();
    if(first){
      await page.fill('input[autocomplete=one-time-code]','000000');
      await page.getByText('Confirmar código',{exact:true}).click();
      await page.getByText(/no aceptó el código/).waitFor();first=false;
    }
    await page.fill('input[autocomplete=one-time-code]','123456');
    await page.getByText('Confirmar código',{exact:true}).click();
    if(newAccount)await page.getByText('Crear mi billetera de juego',{exact:true}).click();
    await page.waitForSelector('#profile:not([hidden])');
    await page.waitForFunction(()=>document.querySelector('#refresh').disabled===false);
  }
  async function deploy(page){
    await page.goto(origin+'/entregas.html');
    await page.click('#connect');await page.click('#deploy');
    await page.waitForSelector('#review:not([hidden])');
    assert.equal(await page.isDisabled('#sign'),true);
    await page.check('#agree');await page.click('#sign');
    await page.waitForFunction(()=>document.querySelector('#proof')?.textContent.includes('WT_BRISA_FUJI_ADDRESS'));
    assert.ok(contract);assert.equal(chain.receipts.size,1);
  }
  async function deliver(page){
    await page.click('#connect');await page.waitForSelector('#list button');
    await page.click('#list button');await page.waitForSelector('#review:not([hidden])');
    assert.equal(await page.isDisabled('#sign'),true);
    await page.check('#agree');await page.click('#sign');
    await page.waitForFunction(()=>document.querySelector('#feedback').textContent.includes('Entrega confirmada'));
    assert.equal(chain.receipts.size,2);
    assert.equal(await page.isDisabled('#claimCard'),true);
    await page.check('#studyConsent');
    const copy=page.waitForEvent('download');await page.click('#claimCard');
    const issued=JSON.parse(fs.readFileSync(await (await copy).path(),'utf8'));
    assert.equal(issued.trial,true);assert.equal(parseCard(issued,contract).kind,'claim');
    assert.ok(chain.receipts.has(issued.transaction));outcome.trialReceiptLabelled=true;
    await page.click('#refresh');await page.click('#list button');
    await page.waitForFunction(()=>document.querySelector('#feedback').textContent.includes('ya recibió'));
    assert.equal(chain.receipts.size,2);
    outcome.duplicateRejected=true;
  }
  async function request(page){
    await signIn(page,true);assert.equal(await page.isDisabled('#claim'),true);
    await page.check('#consent');await page.click('#claim');
    await page.waitForFunction(()=>document.querySelector('#feedback').textContent.includes('Solicitud enviada'));
    outcome.claims++;
  }
  async function returning(browser){
    for(const who of ['player','other']){
      const ctx=await browser.newContext({viewport:{width:392,height:846},locale:'es-CL',reducedMotion:'reduce'});
      try{
        await hook(ctx,who,true);
        const p=await ctx.newPage();p.setDefaultTimeout(20000);
        await p.goto(origin+'/brisa.html');
        assert.equal(await p.evaluate(()=>localStorage.length+sessionStorage.length),0);
        await signIn(p);
        if(who==='player'){
          assert.match(await p.textContent('#feedback'),/Saldo confirmado/);
          assert.match(await p.textContent('#play'),/Jugar con Brisa/);
          await p.evaluate(()=>{
            const label=document.createElement('div');
            label.textContent='ENSAYO LOCAL · CORREO Y RED SIMULADOS';
            label.style.cssText='background:#ffdd61;color:#171124;font:bold 13px system-ui;text-align:center;padding:8px 4px;border-radius:8px';
            document.querySelector('header').after(label);
          });
          await p.screenshot({path:'artifacts/brisa-ensayo-retorno.png',fullPage:true});
          await p.click('#play');await p.waitForSelector('#pads');await p.click('#up');await p.click('#stop');
          assert.equal(await p.isVisible('#flightProof'),false);
          if(process.env.WT_STUDY_TEST==='1'){
            chain.mine(86400);
            await p.locator('#study summary').click();
            await p.check('#optIn');
            await p.click('#play');await p.waitForSelector('#pads');await p.click('#stop');
            assert.equal(await p.isVisible('#flightProof'),false);
            assert.equal(await p.isChecked('#optIn'),false);
            await p.check('#optIn');await p.click('#play');await p.waitForSelector('#pads');
            const begin=Date.now();
            await p.evaluate(()=>{
              const timer=setInterval(()=>{
                if(document.getElementById('pads').hidden){clearInterval(timer);return}
                window.dispatchEvent(new KeyboardEvent('keydown',{code:'ArrowDown'}));
                window.dispatchEvent(new KeyboardEvent('keyup',{code:'ArrowDown'}));
              },1750);
            });
            chain.mine(31);
            await p.waitForSelector('#share:enabled',{timeout:62000});
            outcome.flightSeconds=(Date.now()-begin)/1000;
            assert.ok(outcome.flightSeconds>=29);
            assert.equal(outcome.signatureCount,1);
            const download=p.waitForEvent('download');await p.click('#share');
            const data=JSON.parse(fs.readFileSync(await (await download).path(),'utf8'));
            assert.equal(data.kind,'flight');assert.equal(parseCard(data,contract).holder,user.address);
            assert.equal(await p.isVisible('#flightProof'),false);
            assert.doesNotMatch(JSON.stringify(data),/email|visitor|did:|score|uid|room/i);
            outcome.voluntaryFlightVerified=true;
          }
          outcome.recoveredAfterClose=true;
          denyRpc=true;await p.click('#refresh');
          await p.waitForFunction(()=>document.querySelector('#feedback').dataset.state==='error');
          assert.match(await p.textContent('#play'),/Rotor/);
          denyRpc=false;await p.click('#refresh');
          await p.waitForFunction(()=>document.querySelector('#play').textContent.includes('Brisa'));
          outcome.failedClosed=true;
          await p.getByText('Cerrar sesión',{exact:true}).click();
          await p.waitForSelector('#profile',{state:'hidden'});
          assert.match(await p.textContent('#play'),/Rotor/);outcome.logoutCleared=true;
        }else{
          assert.match(await p.textContent('#play'),/Rotor/);assert.match(await p.textContent('#feedback'),/0 Brisas/);
          outcome.secondPersonEmpty=true;
        }
      }finally{await ctx.close()}
    }
    assert.equal(outcome.returningFirebase,0);assert.ok(outcome.returningRequests>0);
    assert.equal(outcome.created,1);assert.equal(outcome.issueCount,1);
    assert.equal(outcome.signatureCount,outcome.voluntaryFlightVerified?2:1);
  }
  return {hook,deploy,deliver,request,returning,outcome};
}
