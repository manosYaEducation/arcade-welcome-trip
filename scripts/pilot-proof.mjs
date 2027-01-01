import fs from 'node:fs';
import {keccak256,sha256} from 'ethers';
import {compile} from './compile.mjs';
import {provePilot} from '../src/sdk/pilot-proof.js';
const {evm}=compile('BrisaFuji');
const data='0x'+compile('EnsayoPiloto').evm.bytecode.object;
const build={initHash:keccak256('0x'+evm.bytecode.object),runtimeHash:keccak256('0x'+evm.deployedBytecode.object),
  digest:sha256(data).slice(2)};
const report=await provePilot(data,build,{signal:AbortSignal.timeout(30000)});
fs.mkdirSync('artifacts',{recursive:true});
fs.writeFileSync('artifacts/pilot-proof.json',JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify(report));
