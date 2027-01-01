import fs from 'node:fs';
import {createHash} from 'node:crypto';
import {build} from 'esbuild';
import {keccak256} from 'ethers';
import {compile} from './compile.mjs';
const common={bundle:true, minify:true, platform:'browser', charset:'utf8', target:'es2021',format:'iife',legalComments:'inline',logLevel:'info'};
const vmBundle=await build({...common,entryPoints:['src/brisa/worker.js'],outfile:'public/evm.js',metafile:true,
  inject:['./src/brisa/boot.js'],define:{__BRISA_BUILD__:JSON.stringify(compile()),'process.env.NODE_ENV':'"production"'},
  alias:{stream:'stream-browserify'}});
fs.mkdirSync('artifacts',{recursive:true});
fs.writeFileSync('artifacts/vm-map.json',JSON.stringify(Object.keys(vmBundle.metafile.inputs),null,2));
if(fs.existsSync('src/app/main.js'))await build({...common,entryPoints:['src/app/main.js'],outfile:'public/js/arcade.js'});
await build({...common,entryPoints:['src/app/review.js'],outfile:'public/js/demo.js'});
const code=compile('EnsayoPiloto').evm.bytecode.object;
const pilot=compile('BrisaFuji').evm;
const initHash=keccak256('0x'+pilot.bytecode.object),runtimeHash=keccak256('0x'+pilot.deployedBytecode.object);
const digest=createHash('sha256').update(Buffer.from(code,'hex')).digest('hex');
fs.writeFileSync('public/js/ensayo.json',JSON.stringify({data:'0x'+code}));
fs.writeFileSync('public/js/contratos.txt',['BrisaFuji','EnsayoPiloto'].map(name=>
  '=== '+name+'.sol ===\n'+fs.readFileSync('contracts/'+name+'.sol','utf8')).join('\n\n'));
await build({...common,entryPoints:['src/app/fuji.js'],outfile:'public/js/fuji.js',
  define:{__PILOT_BUILD__:JSON.stringify({digest,initHash,runtimeHash})}});
await import('./build-brisa.mjs');
