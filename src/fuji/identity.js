// Servidor. El App ID es público. Nunca se requiere el App Secret ni una clave para firmar.
import {createRemoteJWKSet,decodeJwt} from 'jose';
import {verifyIdentityToken,verifyAccessToken} from '@privy-io/node';
import {getAddress,ZeroAddress} from 'ethers';
const publicID=value=>typeof value==='string'&&/^[a-zA-Z0-9]{18,40}$/.test(value)?value:'';
function verifiedAddress(value){
  if(typeof value!=='string'||!/^0x[0-9a-fA-F]{40}$/.test(value))return '';
  try{const a=getAddress(value);return a===ZeroAddress?'':a}catch{return ''}
}
export function settings(env){
  const id=publicID(env.WT_PRIVY_APP_ID),client=publicID(env.WT_PRIVY_CLIENT_ID);
  return {chain:43113,appId:env.WT_PRIVY_CLIENT_ID&&!client?'':id,clientId:client,
    contract:verifiedAddress(env.WT_BRISA_FUJI_ADDRESS),version:1};
}
let jwks;
function publicKeys(id){
  if(jwks?.id!==id){
    const url=new URL('https://api.privy.io/v1/apps/'+id+'/jwks.json');
    jwks={id,value:createRemoteJWKSet(url,{cacheMaxAge:3600000,cooldownDuration:60000,timeoutDuration:5500})};
  }
  return jwks.value;
}
export async function identify({appId,access,identity,key}){
  if(!publicID(appId)||access===identity||![access,identity].every(v=>typeof v==='string'&&v.length>=64&&v.length<=8192))throw Error('session');
  const common={app_id:appId,verification_key:key??publicKeys(appId)};
  let signedID,signedAccess;
  try{
    signedAccess=await verifyAccessToken({...common,access_token:access});
    signedID=await verifyIdentityToken({...common,identity_token:identity});
  }catch{throw Error('session')}
  // Solo se usa el contenido adicional de los dos JWT después de verificar sus firmas.
  const a=decodeJwt(access),i=decodeJwt(identity),seconds=Math.floor(Date.now()/1000);
  if(signedID.is_guest||!/^did:privy:[a-zA-Z0-9_-]{2,128}$/.test(signedID.id)||
    signedAccess.user_id!==signedID.id||a.linked_accounts!==undefined||
    i.sid!==undefined&&i.sid!==signedAccess.session_id||
    ![a,i].every(v=>Number.isSafeInteger(v.iat)&&Number.isSafeInteger(v.exp)&&v.iat<=seconds+60&&v.exp>seconds))
    throw Error('session');
  if(!signedID.linked_accounts.some(item=>item.type==='email'&&typeof item.address==='string'&&
    item.address.includes('@')&&Number(item.verified_at)>0))throw Error('email');
  const wallets=signedID.linked_accounts.filter(w=>w.type==='wallet'&&w.wallet_client_type==='privy'&&w.chain_type==='ethereum');
  if(!wallets.length)throw Error('waiting');
  if(wallets.length!==1)throw Error('multiple');
  const holder=verifiedAddress(wallets[0].address);
  if(!holder)throw Error('wallet');
  return {holder};
}
function reply(data,status=200){
  return Response.json(data,{status,headers:{'cache-control':'private, no-store, max-age=0','x-content-type-options':'nosniff',
    'referrer-policy':'no-referrer','vary':'Origin'}});
}
export function createAPI(config,key){
  return async req=>{
    const url=new URL(req.url);
    if(url.search)return reply({error:'request'},400);
    if(req.method==='GET')return reply(config);
    if(req.method!=='POST')return reply({error:'method'},405);
    if(!config.appId)return reply({error:'setup'},503);
    const origin=req.headers.get('origin');
    if((origin&&origin!==url.origin)||['cross-site','same-site'].includes(req.headers.get('sec-fetch-site')))return reply({error:'origin'},403);
    // No hay cuerpo de solicitud. El nombre, el puntaje y la dirección del navegador no son autoridad.
    if(req.body!==null&&req.headers.get('content-length')!=='0')return reply({error:'request'},400);
    const access=req.headers.get('authorization')?.match(/^Bearer ([a-zA-Z0-9._-]+)$/)?.[1];
    const identity=req.headers.get('privy-id-token');
    if(!identity)return reply({error:'identity'},401);
    try{return reply(await identify({appId:config.appId,access,identity,key}))}
    catch(e){
      const code=['email','waiting','multiple','wallet'].includes(e.message)?e.message:'session';
      return reply({error:code},code==='session'?401:409);
    }
  };
}
