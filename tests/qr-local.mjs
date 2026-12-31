import {serve} from '../scripts/serve.mjs';
import {spawn} from 'node:child_process';
if(process.env.WT_FIREBASE_TEST!=='arcade-welcome-trip-v2')throw Error('Solo Firebase de ensayo');
const {server,base}=await serve();
try{
 const child=spawn(process.execPath,['tests/qr.cjs'],{stdio:'inherit',windowsHide:true,env:{...process.env,WT_DEMO_URL:base}});
 process.exitCode=await new Promise(r=>child.on('exit',code=>r(code??1)));
}finally{server.closeAllConnections();server.close()}
