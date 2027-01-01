import {spawnSync} from 'node:child_process';
import fs from 'node:fs';
const steps=[
  ['scripts/build.mjs'],['scripts/offline.mjs'],
  ['--test','--test-reporter=spec','--test-isolation=none','tests/*.test.mjs'],
  ...['stress.mjs','replay-stress.mjs','qa-mural.cjs','qa-evm.cjs','qa-editor.cjs','simulator.cjs','camera.cjs',
    'web.cjs','prueba-proyector.cjs','report.cjs','fuji.cjs','load-station.cjs','lazy.cjs'].map(name=>['tests/'+name])
];
const report=[];
for(const args of steps){
  const label=args.at(-1),begin=Date.now();
  console.log('Ejecutando',label);
  const result=spawnSync(process.execPath,args,{encoding:'utf8',maxBuffer:2097152,windowsHide:true,
    env:{...process.env,WT_DEMO_URL:'',WT_LIVE_FUJI:''},timeout:240000});
  fs.mkdirSync('artifacts',{recursive:true});
  if(result.status!==0){
    console.error((result.stderr||'').slice(-620),(result.stdout||'').slice(-390),result.error?.message||'');process.exit(1);
  }
  report.push({label,passed:true,ms:Date.now()-begin});
  fs.writeFileSync('artifacts/qa-local.json',JSON.stringify(report,null,2));
}
console.log('Verificación terminada. Bloques correctos',report.length);
