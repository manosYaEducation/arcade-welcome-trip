// El llamador solo puede escoger el transporte de prueba, no un destino de red ni una firma.
export const FUJI_RPC='https://api.avax-test.network/ext/bc/C/rpc';
export const GAS='0x3d0900';
export const EXPECTED_CHAIN=43113;
const quantity=value=>{
  if(typeof value!=='string'||!/^0x[0-9a-f]{1,13}$/i.test(value))throw Error('quantity');
  return Number(BigInt(value));
};
export function decodeCheck(value,block) {
  if(typeof value!=='string'||!/^0x[0-9a-f]{512}$/i.test(value))throw Error('response');
  const words=value.slice(2).match(/.{64}/g).map(w=>BigInt('0x'+w));
  const [chain,height,ts,before,a,b,duplicate,issuer]=words;
  if(chain!==43113n||height!==BigInt(block)||ts<1600000000n||ts>4102444800n)throw Error('context');
  if(before!==0n||a!==1n||b!==0n||duplicate!==1n||issuer!==1n)throw Error('policy');
  return Object.freeze({chainId:EXPECTED_CHAIN,block,blockUTC:new Date(Number(ts)*1000).toISOString(),
    initialBalance:0,balanceA:1,balanceB:0,duplicateRejected:true,otherIssuerRejected:true});
}
export async function checkFuji(data,{transport=fetch,signal}={}){
  if(typeof data!=='string'||!/^0x(?:[0-9a-f]{2}){100,24000}$/i.test(data))throw Error('data');
  let seq=0;
  const rpc=async(method,params)=>{
    signal?.throwIfAborted();
    const id=++seq;
    const response=await transport(FUJI_RPC,{method:'POST',redirect:'error',cache:'no-store',
      credentials:'omit',referrerPolicy:'no-referrer',headers:{'Content-Type':'application/json'},signal,
      body:JSON.stringify({jsonrpc:'2.0',id,method,params})});
    if(!response.ok)throw Error('http-'+response.status);
    const message=await response.json();
    signal?.throwIfAborted();
    if(!message||message.jsonrpc!=='2.0'||message.id!==id||message.error)throw Error('rpc-'+(Number(message?.error?.code)||0));
    return message.result;
  };
  if(quantity(await rpc('eth_chainId',[]))!==EXPECTED_CHAIN)throw Error('network');
  const height=await rpc('eth_blockNumber',[]);
  const block=quantity(height);
  if(block<1)throw Error('height');
  const result=await rpc('eth_call',[{data,gas:GAS},height]);
  return decodeCheck(result,block);
}
