import fs from 'node:fs';
import path from 'node:path';
import {build} from 'esbuild';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
// Una carpeta nueva en cada ejecución. Sin tokens, copia del repositorio ni datos de pruebas.
const root=fs.mkdtempSync(path.resolve('artifacts','preview-14-'));
const copy=name=>{
  assert(!/(^|\/)(?:\.|node_modules)|\.(?:key|pem|log|map)$/.test(name),'Ruta no pública');
  assert(fs.statSync(name).isFile()&&!fs.lstatSync(name).isSymbolicLink());
  const dest=path.join(root,name);
  fs.mkdirSync(path.dirname(dest),{recursive:true});
  fs.copyFileSync(name,dest);
};
const sdk=new Set(JSON.parse(fs.readFileSync('artifacts/brisa-sdk-files.json','utf8')));
for(const v of sdk)assert(/^public\/js\/privy\/[a-zA-Z0-9_.-]+\.(?:js|css)$/.test(v));
for(const file of fs.readdirSync('public',{recursive:true,withFileTypes:true})){
  if(!file.isFile())continue;
  const relative=path.relative(process.cwd(),path.join(file.parentPath,file.name)).replaceAll('\\','/');
  if(relative.startsWith('public/js/privy/')&&!sdk.has(relative))continue;
  copy(relative);
}
copy('vercel.json');
fs.writeFileSync(path.join(root,'package.json'),JSON.stringify({name:'welcome-trip-lab',private:true,type:'module'}));
for(const api of ['brisa','replay']){
  await build({entryPoints:['api/'+api+'.mjs'],bundle:true,platform:'node',format:'esm',target:'node22',treeShaking:true,
    banner:{js:"import {createRequire as _wtLoader} from 'node:module'; const require=_wtLoader(import.meta.url);"},
    outfile:path.join(root,'api',api+'.mjs')});
}
const hashes=[];
for(const file of fs.readdirSync(root,{recursive:true,withFileTypes:true})){
  if(!file.isFile())continue;
  const f=path.join(file.parentPath,file.name),bytes=fs.readFileSync(f);
  assert(!/-----BEGIN (?:EC |RSA |OPENSSH )?PRIVATE KEY-----|gh[pousr]_[a-zA-Z0-9]{32,}|#(?:dupla|vuelo)=[0-9a-f]{32}|visitor@example\.invalid|window\.testSession\s*\(/.test(bytes.toString('latin1')),file.name);
  hashes.push([path.relative(root,f).replaceAll('\\','/'),createHash('sha256').update(bytes).digest('hex')]);
}
fs.writeFileSync('artifacts/preview14-manifest.json',JSON.stringify(hashes.sort(),null,2)+'\n');
fs.writeFileSync('artifacts/preview14-path.txt',path.relative(process.cwd(),root));
console.log('Preview',path.basename(root),'·',hashes.length,'archivos revisados');
