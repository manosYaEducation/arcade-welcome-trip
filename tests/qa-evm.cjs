'use strict';
// Ejecutar desde la raíz del repositorio con las dependencias ya instaladas.
// node tests/qa-evm.cjs. Sin RPC, cuentas externas, claves, firmas ni fondos.
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const solc = require('solc');
const {VM} = require('@ethereumjs/vm');
const {Address, hexToBytes, bytesToHex} = require('@ethereumjs/util');
const {Interface} = require('ethers');

const file = 'BrisaPrueba.sol';
const source = fs.readFileSync(path.join(__dirname,'../contracts',file),'utf8');
function imports(id){
  if(!id.startsWith('@openzeppelin/contracts/')||id.includes('..'))return {error:'Dependencia no disponible'};
  return {contents:fs.readFileSync(path.join(__dirname,'../node_modules',id),'utf8')};
}
const input = {
  language:'Solidity',sources:{[file]:{content:source}},
  settings:{optimizer:{enabled:true,runs:200},evmVersion:'paris',
    outputSelection:{'*':{'*':['abi','evm.bytecode.object']}}}
};
const build=JSON.parse(solc.compile(JSON.stringify(input),{import:imports}));
for(const e of build.errors||[])if(e.severity==='error')throw Error(e.formattedMessage);
const artifact=build.contracts[file].BrisaPrueba;
const abi=new Interface(artifact.abi);
const synthetic=n=>Address.fromString('0x'+BigInt(0x100000+n).toString(16).padStart(40,'0'));
const issuer=synthetic(1),reader=synthetic(2);
const summary={
  alcance:'Brisa, edición 1. Cazaluces acredita una ronda en memoria y Vuelo de Brisa consulta el saldo mediante ERC-1155.',
  entorno:'EthereumJS VM en memoria. Construcción del contrato local y llamadas directas, sin transacciones firmadas ni conexión a red.',
  compilador:solc.version(),dependencias:require('../package.json').dependencies,
  openzeppelin:require('../package.json').dependencies['@openzeppelin/contracts'],
  limites:[
    'No se ejecutó en Fuji ni en una red pública. No usa Privy ni comprueba control de billetera.',
    'Direcciones y partidas sintéticas. El contrato confía en el emisor para validar la partida fuera de la cadena.',
    'No se ejecutaron los juegos gráficos. El segundo lector consulta el contrato sin acceso a los resultados del primer juego.',
    'Sin auditoría, metadatos, gestión de claves, medición de costos reales ni autorización firmada por un jugador.'
  ],
  escenarios:128,operacionesEVM:0,exitosEVM:0,reversionesEsperadas:0,
  casosPorTipo:{},rechazosLocalesSinLlamada:0
};
async function run(){
  const vm=await VM.create();
  // Se ejecuta el bytecode de creación una vez y se descarta todo al salir.
  const created=await vm.evm.runCall({caller:issuer,origin:issuer,gasLimit:6000000n,
    data:hexToBytes('0x'+artifact.evm.bytecode.object)});
  assert(!created.execResult.exceptionError,created.execResult.exceptionError?.error);
  assert(created.createdAddress);
  const to=created.createdAddress;
  async function call(label,caller,method,args=[],error,read=false){
    const data=hexToBytes(abi.encodeFunctionData(method,args));
    const {execResult}=await vm.evm.runCall({caller,origin:caller,to,data,gasLimit:1500000n,isStatic:read});
    const result=bytesToHex(execResult.returnValue);
    if(error){
      assert.equal(execResult.exceptionError?.error,'revert',label);
      assert.equal(abi.parseError(result)?.name,error,label);
      summary.reversionesEsperadas++;
    }else{
      assert(!execResult.exceptionError,label+' '+execResult.exceptionError?.error);
      summary.exitosEVM++;
    }
    summary.operacionesEVM++;
    summary.casosPorTipo[label]=(summary.casosPorTipo[label]||0)+1;
    return error?null:abi.decodeFunctionResult(method,result);
  }
  // El lector de Vuelo de Brisa solo recibe una dirección y el ID. No recibe el registro de partidas.
  const vuelo=async (player,label)=>Number((await call(label,reader,'balanceOf',[player.toString(),1],null,true))[0]);
  // Emisor de prueba de Cazaluces. Este registro nunca se pasa al contrato.
  const finished=new Set();
  async function award(player){
    const addr=player.toString();
    if(!finished.has(addr)){summary.rechazosLocalesSinLlamada++;return false}
    await call('entregaTrasRonda',issuer,'entregar',[addr]);
    finished.delete(addr);
    return true;
  }
  assert.equal((await call('interfazERC1155',reader,'supportsInterface',['0xd9b67a26'],null,true))[0],true);
  assert.equal((await call('idBrisa',reader,'BRISA',[],null,true))[0],1n);
  await call('destinoNulo',issuer,'entregar',['0x'+'0'.repeat(40)],'ERC1155InvalidReceiver');
  for(let i=0;i<summary.escenarios;i++){
    const player=synthetic(100+i*2),guest=synthetic(101+i*2);
    const a=player.toString(),b=guest.toString();
    assert.equal(await award(player),false);
    assert.equal(await vuelo(player,'sinPartida'),0);
    await call('sinRol',guest,'entregar',[a],'SinPermiso');
    assert.equal(await vuelo(player,'sinEntregaTrasRechazo'),0);
    finished.add(a);
    assert.equal(await award(player),true);
    assert.equal(await vuelo(player,'vueloConBrisa'),1);
    assert.equal(await award(player),false);
    await call('duplicado',issuer,'entregar',[a],'YaEntregada');
    await call('transferenciaIndividual',player,'safeTransferFrom',[a,b,1,1,'0x'],'Intransferible');
    await call('transferenciaEnLote',player,'safeBatchTransferFrom',[a,b,[1],[1],'0x'],'Intransferible');
    await call('aprobacionDeOperador',player,'setApprovalForAll',[b,true],'Intransferible');
    assert.equal(await vuelo(guest,'vueloSinBrisa'),0);
    assert.equal(await vuelo(player,'conservaBrisa'),1);
    assert.equal((await call('otraEdicion',reader,'balanceOf',[a,i+2],null,true))[0],0n);
  }
  assert.equal(summary.exitosEVM+summary.reversionesEsperadas,summary.operacionesEVM);
  summary.resultado='Todos los casos se comportaron como se esperaba. El conteo EVM excluye la creación del contrato y los rechazos locales.';
  fs.writeFileSync(path.join(__dirname,'../artifacts/qa-evm.json'),JSON.stringify(summary,null,2)+'\n');
  console.log(JSON.stringify(summary,null,2));
}
run().catch(error=>{console.error(error);process.exitCode=1});
