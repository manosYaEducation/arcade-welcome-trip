import {VM} from '@ethereumjs/vm';
import {Address, hexToBytes, bytesToHex} from '@ethereumjs/util';
import {Interface} from 'ethers/abi';

export const edition = 1;
const address = n => Address.fromString('0x' + n.toString(16).padStart(40, '0'));
const issuer = address(0x110001), reader = address(0x110002);
const accounts = Object.freeze({A:address(0x11000a), B:address(0x11000b)});
function player(id) {
  if (id!=='A' && id!=='B') throw new Error('Pase desconocido');
  return accounts[id];
}

// Entorno aislado de prueba. No se firma, no se envían transacciones ni se usa RPC.
export async function createLedger(artifact) {
  const abi = new Interface(artifact.abi);
  const vm = await VM.create();
  const deploy = await vm.evm.runCall({
    caller:issuer, origin:issuer, gasLimit:6000000n, data:hexToBytes('0x'+artifact.evm.bytecode.object)
  });
  if (deploy.execResult.exceptionError || !deploy.createdAddress) throw Error('No se pudo iniciar el contrato de prueba');
  const to = deploy.createdAddress;
  async function invoke(caller, method, args, isStatic) {
    const data = hexToBytes(abi.encodeFunctionData(method,args));
    const {execResult:r}=await vm.evm.runCall({caller, origin:caller, to, data, gasLimit:1600000n, isStatic});
    const bytes=bytesToHex(r.returnValue);
    if (r.exceptionError) throw Error(abi.parseError(bytes)?.name||'Error de ejecución');
    return {data:abi.decodeFunctionResult(method,bytes),logs:r.logs||[]};
  }
  // El lector ignora el estado de la feria. Solo tiene acceso al contrato y al pase seleccionado.
  async function balance(id) {
    const owner=player(id).toString();
    const {data}=await invoke(reader,'balanceOf',[owner,edition],true);
    return {id,owner,contract:to.toString(),edition,balance:Number(data[0]),method:'balanceOf'};
  }
  async function issue(id) {
    const owner=player(id).toString();
    const result=await invoke(issuer,'entregar',[owner],false);
    const evt=result.logs.map(([,topics,data])=>abi.parseLog({topics:topics.map(t=>bytesToHex(t)), data:bytesToHex(data)})).find(e=>e?.name==='TransferSingle');
    if(!evt || evt.args.to.toLowerCase()!==owner.toLowerCase() || evt.args.id!==1n || evt.args.value!==1n)
      throw Error('No se pudo confirmar la entrega');
    const proof=await balance(id);
    if(proof.balance!==1) throw Error('Saldo inesperado');
    return {...proof, event:evt.name};
  }
  return {balance,issue};
}
