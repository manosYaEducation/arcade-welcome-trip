import fs from 'node:fs';
import {build} from 'esbuild';
import {keccak256} from 'ethers';
import {compile} from './compile.mjs';
const {evm,abi}=compile('BrisaFuji');
const bytecode='0x'+evm.bytecode.object;
const initHash=keccak256(bytecode),runtimeHash=keccak256('0x'+evm.deployedBytecode.object);
const dest='public/js/';
fs.mkdirSync(dest,{recursive:true});fs.mkdirSync('artifacts',{recursive:true});
fs.writeFileSync(dest+'BrisaFuji.json',JSON.stringify({abi,bytecode,runtimeHash,initHash}));
fs.copyFileSync('contracts/BrisaFuji.sol',dest+'BrisaFuji.sol.txt');
const common={bundle:true,platform:'browser',target:'es2022',format:'esm',minify:true,legalComments:'inline',charset:'utf8',
  define:{'process.env.NODE_ENV':'"production"',__BRISA_INIT_HASH__:JSON.stringify(initHash),__BRISA_RUNTIME_HASH__:JSON.stringify(runtimeHash)}};
const example=JSON.parse(fs.readFileSync('evidence/1.4/cierre-preview.json','utf8'));
if(example.modo!=='ensayo')throw Error('Solo se puede incluir una prueba de laboratorio');
const app=await build({...common,entryPoints:{brisa:'src/fuji/return.js',entregas:'src/fuji/issue.js',piloto:'src/pilot/panel.js'},
  define:{...common.define,__PILOT_EXAMPLE__:JSON.stringify(example)},external:['/js/privy/privy.js'],outdir:dest,metafile:true});
if(Object.keys(app.metafile.inputs).some(p=>p.includes('@privy-io/')||p.includes('node_modules/react/')))throw Error('El inicio debe mantenerse separado del proveedor');
