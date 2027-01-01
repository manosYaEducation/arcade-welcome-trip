import fs from 'node:fs';
import {build,version} from 'esbuild';
import {createHash} from 'node:crypto';
import {gzipSync} from 'node:zlib';
const digest=f=>createHash('sha256').update(fs.readFileSync(f)).digest('hex');
const sources=['scripts/build-privy.mjs','src/fuji/privy.jsx','src/fuji/chain.js','pnpm-lock.yaml','package.json'];
const fingerprint=version+':'+sources.map(digest).join('.');
const dest='public/js/',info='artifacts/privy-build-info.json';
fs.mkdirSync('artifacts',{recursive:true});
const common={bundle:true,platform:'browser',target:'es2022',format:'esm',minify:true,legalComments:'inline',charset:'utf8',
  define:{'process.env.NODE_ENV':'"production"'}};
function valid(){
  if(process.argv.includes('--force'))return false;
  try{
    const record=JSON.parse(fs.readFileSync(info));
    const paths=Object.keys(record.graph);
    return record.fingerprint===fingerprint&&paths.includes(dest+'privy/privy.js')&&
      paths.every(p=>/^public\/js\/privy\/[\w.-]+\.(?:js|css)$/.test(p)&&digest(p)===record.hashes[p]);
  }catch{return false}
}
function writeSdk(graph){
  const hashes=Object.fromEntries(Object.keys(graph).map(p=>[p,digest(p)]));
  fs.writeFileSync(info,JSON.stringify({fingerprint,graph,hashes}));
}
if(valid())console.log('SDK de Privy verificado en caché');
else{
const sdk=await build({...common,entryPoints:['src/fuji/privy.jsx'],outdir:dest+'privy',splitting:true,metafile:true,
  chunkNames:'m-[hash]',assetNames:'a-[hash]'});
writeSdk(sdk.metafile.outputs);
}
const out=JSON.parse(fs.readFileSync(info)).graph,files=new Set();
function visit(path){
  if(files.has(path))return;files.add(path);
  for(const child of out[path].imports)if(child.kind==='import-statement'&&!child.external)visit(child.path);
}
visit(dest+'privy/privy.js');
const count=names=>[...names].reduce((total,p)=>total+gzipSync(fs.readFileSync(p)).byteLength,0);
const report={scope:'Build graph, gzip estimate without HTTP headers or data from Privy',beforeEmailFiles:0,
  returnPageGzip:count([dest+'brisa.js']),operatorGzip:count([dest+'entregas.js']),
  authStaticFiles:files.size,authStaticGzip:count(files),authAllFiles:Object.keys(out).length};
console.log(JSON.stringify(report));
fs.writeFileSync('artifacts/brisa-build.json',JSON.stringify(report,null,2)+'\n');
fs.writeFileSync('artifacts/brisa-sdk-files.json',JSON.stringify(Object.keys(out)));
