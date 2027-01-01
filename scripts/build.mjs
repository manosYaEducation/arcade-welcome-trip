import {spawnSync} from 'node:child_process';
// No mantener el compilador de Solidity junto al empaquetador del proveedor de identidad.
for(const task of ['build-game','build-privy']){
  const result=spawnSync(process.execPath,['scripts/'+task+'.mjs'],{
    stdio:'inherit',windowsHide:true,env:{...process.env,GOMAXPROCS:process.env.GOMAXPROCS||'2'}});
  if(result.status!==0)process.exit(result.status||1);
}
