import fs from 'node:fs';
const read=(name,encoding='utf8')=>fs.readFileSync('public/'+name,encoding);
const packed={evm:read('evm.js','base64')};
for(const k of ['vision','loader','hands','wasm'])packed[k]=read('vision/'+k+'.bin','base64');
const style=src=>'<style>'+read(src).replace(/url\((fonts\/[a-z]+\.woff2)\)/g,(_,file)=>'url(data:font/woff2;base64,'+read(file,'base64')+')')+'</style>';
const script=src=>'<script>'+src.replace(/<\/script/gi,'<\\/script')+'</script>';
const licenses=['vision/LICENSE.txt','fonts/OFL.txt'].map(name=>read(name)).join('\n');
const output=read('arcade.html')
  .replace(/<link rel="stylesheet" href="([^"]+)">/g,(_,src)=>style(src))
  .replace(/<script src="([^"]+)"><\/script>/g,(_,src)=>{
    if(src==='config.js'||src==='qr.js')return '';
    if(src==='js/arcade.js')return script('window.__WT_PACK__='+JSON.stringify(packed)+';')+script(read(src));
    return script(read(src));
  }).replace('</body>',()=>'<template id="licencias">'+licenses.replaceAll('&','&amp;').replaceAll('<','&lt;')+'</template></body>');
fs.mkdirSync('artifacts',{recursive:true});
fs.writeFileSync('artifacts/Welcome-Trip-1.3.html',output);
console.log('HTML portátil · '+(Buffer.byteLength(output)/1048576).toFixed(2)+' MiB');
