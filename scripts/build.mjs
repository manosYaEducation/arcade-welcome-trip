import fs from 'node:fs';
import {build} from 'esbuild';
import {compile} from './compile.mjs';
const common={bundle:true, minify:true, platform:'browser', charset:'utf8', target:'es2021',format:'iife',legalComments:'inline',logLevel:'info'};
const vmBundle=await build({...common,entryPoints:['src/brisa/worker.js'],outfile:'public/evm.js',metafile:true,
  inject:['./src/brisa/boot.js'],define:{__BRISA_BUILD__:JSON.stringify(compile()),'process.env.NODE_ENV':'"production"'},
  alias:{stream:'stream-browserify'}});
fs.mkdirSync('artifacts',{recursive:true});
fs.writeFileSync('artifacts/vm-map.json',JSON.stringify(Object.keys(vmBundle.metafile.inputs),null,2));
if(fs.existsSync('src/app/main.js'))await build({...common,entryPoints:['src/app/main.js'],outfile:'public/js/arcade.js'});
