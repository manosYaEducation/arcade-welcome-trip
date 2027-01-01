// Adaptador de solo lectura para el backend de un juego de Alpha Arcade.
// Configurar la dirección aprobada en el servidor. Nunca aceptarla del enlace del jugador.
import {getAddress,Interface,ZeroAddress} from 'ethers';
export const FUJI=43113n, BRISA=1n;
const erc1155=new Interface(['function balanceOf(address account,uint256 id) view returns (uint256)']);
const answer=(reason,active=false)=>Object.freeze({companion:active?'brisa':'rotor',active,reason});
function address(value){
  const result=getAddress(value);
  if(result===ZeroAddress)throw Error('Dirección nula');
  return result;
}
export function makeBrisaReader({request,contract,timeoutMs=4000}){
  const target=address(contract);
  if(typeof request!=='function'||!Number.isSafeInteger(timeoutMs)||timeoutMs<1||timeoutMs>30000)throw Error('Configuración inválida');
  return async function readBrisa(verifiedAccount){
    if(!verifiedAccount)return answer('guest');
    let owner;
    try{owner=address(verifiedAccount)}catch{return answer('invalid-account')}
    let timer;
    const controller=new AbortController();
    const read=async()=>{
      const chain=await request({method:'eth_chainId',params:[]},{signal:controller.signal});
      if(controller.signal.aborted)return answer('timeout');
      if(typeof chain!=='string'||!/^0x[0-9a-f]+$/i.test(chain)||BigInt(chain)!==FUJI)return answer('wrong-network');
      const data=erc1155.encodeFunctionData('balanceOf',[owner,BRISA]);
      const encoded=await request({method:'eth_call',params:[{to:target,data},'latest']},{signal:controller.signal});
      if(controller.signal.aborted)return answer('timeout');
      if(typeof encoded!=='string'||!/^0x[0-9a-f]{64}$/i.test(encoded))return answer('invalid-response');
      const [count]=erc1155.decodeFunctionResult('balanceOf',encoded);
      if(count===0n)return answer('no-pass');
      if(count!==1n)return answer('unexpected-balance');
      return answer('balance-of',true);
    };
    try{
      const expires=new Promise(resolve=>{timer=setTimeout(()=>{resolve(answer('timeout'));controller.abort()},timeoutMs)});
      return await Promise.race([read(),expires]);
    }catch{return answer('unavailable')}
    finally{clearTimeout(timer)}
  };
}
