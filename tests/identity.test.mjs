import test from 'node:test';
import assert from 'node:assert/strict';
import {generateKeyPair,SignJWT} from 'jose';
import {createAPI,settings} from '../src/fuji/identity.js';
const id='cm00000000000000000000112';
const address='0x1111111111111111111111111111111111111111';
const account={type:'wallet',chain_type:'ethereum',address,wallet_client_type:'privy'};
const email={type:'email',address:'visitor@example.invalid',lv:100};
const url='https://welcome-trip.test/api/brisa';
test('El diagnóstico usa una lista explícita de datos públicos y no acepta direcciones inválidas',async()=>{
  const safe=settings({WT_PRIVY_APP_ID:'sk_esto_es_secreto',WT_BRISA_FUJI_ADDRESS:'0x0',WT_PRIVY_APP_SECRET:'never'});
  assert.deepEqual(safe,{appId:'',clientId:'',contract:'',version:1,chain:43113});
  const run=createAPI(safe);
  const result=await run(new Request(url));
  assert.deepEqual(await result.json(),safe);
  assert.match(result.headers.get('cache-control'),/no-store/);
  assert.equal((await run(new Request(url,{method:'POST'}))).status,503);
  assert.equal((await run(new Request(url+'?holder='+address))).status,400);
});
test('Privy · solamente la billetera integrada de la cuenta con correo verificado',async()=>{
  const {publicKey,privateKey}=await generateKeyPair('ES256');
  const cfg=settings({WT_PRIVY_APP_ID:id});
  const run=createAPI(cfg,publicKey);
  const now=Math.floor(Date.now()/1000);
  const issue=(claims={},key=privateKey)=>new SignJWT({sub:'did:privy:guest14',iss:'privy.io',aud:id,
    iat:now,exp:now+3600,sid:'session',...claims}).setProtectedHeader({typ:'JWT',alg:'ES256'}).sign(key);
  const access=await issue();
  const identity=(accounts=[email,account],changes={})=>issue({guest:'f',linked_accounts:JSON.stringify(accounts),...changes});
  const request=(auth,token,options={})=>run(new Request(url,{method:'POST',headers:{origin:new URL(url).origin,
    authorization:'Bearer '+auth,'privy-id-token':token,...options.headers},body:options.body}));
  const good=await identity();
  const r=await request(access,good);
  assert.equal(r.status,200);assert.deepEqual(await r.json(),{holder:address});
  for(const invalid of [
    await identity([account]),await identity([{...email,lv:0},account]),await identity([email]),
    await identity([email,{...account,wallet_client_type:'external'}]),await identity([email,account,account]),
    await identity([email,{...account,chain_type:'solana'}]),await identity(undefined,{guest:'t'}),
    await identity(undefined,{sub:'did:privy:wrong'}),await identity(undefined,{sid:'other-session'}),
    await identity(undefined,{aud:'another'}),await identity(undefined,{iss:'third-party.invalid'}),
    await identity(undefined,{exp:now-2}),await identity(undefined,{exp:undefined}),await identity(undefined,{iat:now+100}),
    await issue({linked_accounts:JSON.stringify([email,account])},(await generateKeyPair('ES256')).privateKey),access,'malformed'
  ]){
    const denied=await request(access,invalid);
    assert.equal(denied.ok,false);
    assert.doesNotMatch(await denied.text(),/visitor@|did:privy|eyJ|0x1111/);
  }
  assert.equal((await request(good,good)).status,401);
  assert.equal((await request(access,good,{body:JSON.stringify({holder:address})})).status,400);
  assert.equal((await request(access,good,{headers:{origin:'https://unrelated.example'}})).status,403);
});
