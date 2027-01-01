// Prueba pública sin acceso a la billetera del visitante. Solo admite tres consultas de lectura.
import {AbiCoder,SigningKey,TypedDataEncoder,computeAddress,getCreateAddress,keccak256,randomBytes,sha256} from 'ethers';
import {CHAIN,RPC,permit,requireState} from '../fuji/chain.js';

const coder=AbiCoder.defaultAbiCoder();
const hex32=v=>typeof v==='string'&&/^0x[a-f0-9]{64}$/i.test(v);
const quantity=v=>{
  requireState(typeof v==='string'&&/^0x[0-9a-f]{1,13}$/i.test(v),'quantity');
  return Number(BigInt(v));
};
export function unpackPilot(raw,{block,time,initHash,runtimeHash}){
  requireState(typeof raw==='string'&&/^0x[0-9a-f]{768}$/i.test(raw),'size');
  const values=raw.slice(2).match(/.{64}/g).map(v=>'0x'+v.toLowerCase());
  const expected=[CHAIN,block,time,runtimeHash,initHash,0,1,0,1,1,1,1];
  requireState(values.every((v,i)=>typeof expected[i]==='string'?v===expected[i]:BigInt(v)===BigInt(expected[i])),'mismatch');
  return Object.freeze({chainId:CHAIN,block,blockUTC:new Date(time*1000).toISOString(),initHash,runtimeHash,
    initialBalance:0,balanceA:1,balanceB:0,duplicateRejected:true,otherIssuerRejected:true,
    mismatchedPassRejected:true,permitConsumed:true,reader:'LectorDeVuelo.leer -> balanceOf',edition:'BrisaFuji'});
}
export async function provePilot(data,build,{transport=fetch,signal}={}){
  requireState(typeof data==='string'&&/^0x(?:[0-9a-f]{2}){100,24000}$/.test(data)&&
    hex32(build?.initHash)&&hex32(build?.runtimeHash)&&sha256(data).slice(2)===build.digest,'asset');
  let seq=0;
  async function read(method,params=[]){
    signal?.throwIfAborted();
    const id=++seq;
    const res=await transport(RPC,{method:'POST',redirect:'error',cache:'no-store',credentials:'omit',
      referrerPolicy:'no-referrer',headers:{'Content-Type':'application/json'},signal,
      body:JSON.stringify({jsonrpc:'2.0',id,method,params})});
    requireState(res.ok,'http');
    const answer=await res.json();
    signal?.throwIfAborted();
    requireState(answer?.jsonrpc==='2.0'&&id===answer.id&&'result' in answer&&!answer.error,'rpc'+(Number(answer?.error?.code)||0));
    return answer.result;
  }
  requireState(quantity(await read('eth_chainId'))===CHAIN,'network');
  const header=await read('eth_getBlockByNumber',['latest',false]);
  const block=quantity(header?.number),time=quantity(header?.timestamp);
  requireState(block>0&&time>=1600000000&&time<4102444800&&hex32(header.hash),'block');

  // Identidad sintética sin fondos. No se conecta a un proveedor de billeteras, no se guarda.
  const oneUse=new SigningKey(randomBytes(32)),holder=computeAddress(oneUse.publicKey);
  const harness=getCreateAddress({from:holder,nonce:0});
  const collection=getCreateAddress({from:harness,nonce:1});
  const expiry=time+60;
  const auth=permit(collection,'DEMOAZ','ensayo_sin_usuario',holder,expiry);
  const signature=oneUse.sign(TypedDataEncoder.hash(auth.domain,auth.types,auth.message)).serialized;
  const args=coder.encode(['bytes32','uint64','bytes'],[auth.message.pase,expiry,signature]);
  const tx={from:holder,data:data+args.slice(2),gas:'0x4c4b40'};
  const result=await read('eth_call',[tx,header.number]);
  const facts=unpackPilot(result,{block,time,initHash:build.initHash,runtimeHash:build.runtimeHash});
  return Object.freeze({kind:'eth_call',endpoint:RPC,environment:'Fuji C-Chain',persistent:false,transactions:0,
    synthetic:true,liveClaims:0,blockHash:header.hash,testBytecodeSHA256:build.digest,...facts});
}
