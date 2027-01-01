// Red de pruebas completamente en memoria. Solo vive en tests/. Nunca publica claves ni llama a Fuji.
import {createRequire} from 'node:module';
import {VM} from '@ethereumjs/vm';
import {Address,hexToBytes,bytesToHex} from '@ethereumjs/util';
import {Interface,keccak256,toQuantity,randomBytes,Wallet} from 'ethers';
import {compile} from '../scripts/compile.mjs';
import {CHAIN} from '../src/fuji/chain.js';
const requireVm=createRequire(createRequire(import.meta.url).resolve('@ethereumjs/vm'));
const {Common,Hardfork}=requireVm('@ethereumjs/common'),{Block}=requireVm('@ethereumjs/block');
let binary;
export async function sandbox({chainId=CHAIN,createdAt=Math.floor(Date.now()/1000)}={}){
  const common=Common.custom({chainId},{hardfork:Hardfork.Shanghai});
  const vm=await VM.create({common});
  const artifact=binary??=compile('BrisaFuji');
  const abi=new Interface(artifact.abi),code='0x'+artifact.evm.bytecode.object,
    runtimeHash=keccak256('0x'+artifact.evm.deployedBytecode.object);
  const address=v=>Address.fromString(v);
  let height=1,now=createdAt;
  const headers=new Map();
  function header(){
    if(!headers.has(height))headers.set(height,{number:toQuantity(height),timestamp:toQuantity(now),hash:keccak256(randomBytes(32))});
    return headers.get(height);
  }
  const signer=Wallet.createRandom(),receipts=new Map();
  async function transact({to,from=signer.address,data},read=false){
    const caller=address(from);
    const block=Block.fromBlockData({header:{timestamp:BigInt(now),number:BigInt(height)}},{common});
    const result=await vm.evm.runCall({caller,origin:caller,to:to?address(to):undefined,block,gasLimit:7500000n,
      data:hexToBytes(data),isStatic:read});
    const answer=bytesToHex(result.execResult.returnValue);
    if(result.execResult.exceptionError){
      let why;
      try{why=abi.parseError(answer)?.name}catch{}
      throw Error(why||result.execResult.exceptionError.error);
    }
    if(read)return answer;
    const tx=keccak256(randomBytes(32));
    const mined=header();
    const receipt={status:'0x1',from,to:to||null,blockNumber:toQuantity(height++),blockHash:mined.hash,transactionHash:tx,
      gasUsed:toQuantity(result.execResult.executionGasUsed),contractAddress:result.createdAddress?.toString()||null,
      logs:(result.execResult.logs||[]).map(([addr,topics,b])=>({address:bytesToHex(addr),blockHash:mined.hash,blockNumber:mined.number,
        transactionHash:tx,removed:false,topics:topics.map(x=>bytesToHex(x)),data:bytesToHex(b)}))};
    receipts.set(tx,receipt);return tx;
  }
  async function rpc(method,params=[]){
    switch(method){
      case 'eth_chainId':return toQuantity(chainId);
      case 'eth_getCode':return bytesToHex(await vm.stateManager.getContractCode(address(params[0])));
      case 'eth_call':return transact(params[0],true);
      case 'eth_blockNumber':return toQuantity(height);
      case 'eth_getBlockByNumber':return BigInt(params[0])===BigInt(height)?header():headers.get(Number(BigInt(params[0])))??null;
      case 'eth_getBalance':return toQuantity(100000000000000000n);
      case 'eth_gasPrice':return '0x3b9aca00';
      case 'eth_estimateGas':return params[0].to?'0x30d40':'0x1e8480';
      case 'eth_getTransactionReceipt':return receipts.get(params[0])??null;
      default:throw Error('RPC de prueba inesperada');
    }
  }
  function as(wallet){
    return {request:async({method,params})=>{
      if(['eth_requestAccounts','eth_accounts'].includes(method))return [wallet.address];
      if(method==='eth_signTypedData_v4'){
        if(params[0]!==wallet.address)throw Error('Dirección inesperada');
        const {domain,types,message}=JSON.parse(params[1]);
        const {EIP712Domain,...claims}=types;
        return wallet.signTypedData(domain,claims,message);
      }
      if(method==='eth_sendTransaction'){
        if(params[0].from!==wallet.address||params[0].value!=='0x0')throw Error('Transacción inesperada');
        return transact(params[0]);
      }
      return rpc(method,params);
    }};
  }
  return {rpc,abi,code,runtimeHash,as,signer,receipts,transact,at:n=>{now=n},
    mine:n=>{header();height++;now+=n;return header()}};
}
