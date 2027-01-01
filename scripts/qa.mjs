import {spawnSync} from 'node:child_process';
import fs from 'node:fs';
const steps=[
  ['scripts/build.mjs'],['scripts/offline.mjs'],
  ['--test','--test-reporter=spec','--test-isolation=none','tests/*.test.mjs'],
  ...['stress.mjs','replay-stress.mjs','qa-mural.cjs','qa-evm.cjs','qa-editor.cjs','simulator.cjs','camera.cjs',
    'web.cjs','prueba-proyector.cjs','report.cjs','fuji.cjs','load-station.cjs','lazy.cjs','brisa-web.cjs',
    'brisa-return.cjs','privy-sdk.cjs','privy-outage.cjs','beacon-stress.mjs','study-browser.cjs','review.cjs'].map(name=>['tests/'+name])
];
const report=[];
for(const args of steps){
  const label=args.at(-1),begin=Date.now();
  console.log('Ejecutando',label);
  const result=spawnSync(process.execPath,args,{encoding:'utf8',maxBuffer:2097152,windowsHide:true,
    env:{...process.env,WT_DEMO_URL:'',WT_LIVE_FUJI:'',WT_PRIVY_APP_ID:'',WT_PRIVY_CLIENT_ID:'',WT_BRISA_FUJI_ADDRESS:'',
      WT_STUDY_TEST:label==='tests/brisa-return.cjs'?'1':''},timeout:320000});
  fs.mkdirSync('artifacts',{recursive:true});
  if(result.status!==0){
    console.error((result.stderr||'').slice(-620),(result.stdout||'').slice(-390),result.error?.message||'');process.exit(1);
  }
  if(args[0]==='--test')fs.writeFileSync('artifacts/unit-15.txt',result.stdout);
  report.push({label,passed:true,ms:Date.now()-begin});
  fs.writeFileSync('artifacts/qa-local.json',JSON.stringify(report,null,2));
}
console.log('Verificación terminada. Bloques correctos',report.length);
