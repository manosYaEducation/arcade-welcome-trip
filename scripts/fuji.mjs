import {checkFuji,FUJI_RPC} from '../src/sdk/fuji-check.js';
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import {compile} from './compile.mjs';

const bytecode=compile('EnsayoFuji').evm.bytecode.object;
const digest=createHash('sha256').update(Buffer.from(bytecode,'hex')).digest('hex');
const result=await checkFuji('0x'+bytecode,{signal:AbortSignal.timeout(24000)});
const report={kind:'eth_call',endpoint:FUJI_RPC,environment:'Fuji C-Chain',persistent:false,transactions:0,
  testBytecodeSHA256:digest, ...result};
fs.mkdirSync('artifacts',{recursive:true});
fs.writeFileSync('artifacts/fuji-readonly.json',JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify(report));
