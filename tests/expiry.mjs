// Comprueba la fecha límite contra las reglas publicadas, sin depender del reloj del navegador.
import fs from 'node:fs';
import {setTimeout as delay} from 'node:timers/promises';
import {strict as assert} from 'node:assert';
import {makeKey} from '../src/online/protocol.js';
const cfg=JSON.parse(fs.readFileSync('public/config.js','utf8').split('=')[1].trim().replace(/;$/,''));
if(process.env.WT_FIREBASE_TEST!=='arcade-welcome-trip-v2'||cfg.projectId!==process.env.WT_FIREBASE_TEST||
  cfg.databaseURL!=='https://arcade-welcome-trip-v2-default-rtdb.firebaseio.com')throw Error('Selecciona el entorno aislado');
const users=[],key=makeKey();
async function auth(action,body){
 const s=await fetch('https://identitytoolkit.googleapis.com/v1/accounts:'+action+'?key='+cfg.apiKey,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body),signal:AbortSignal.timeout(14000)});
 assert.ok(s.ok,'Auth '+s.status);return s.json();
}
async function write(user,sub,body){
 const s=await fetch(cfg.databaseURL+'/flights/'+key+sub+'.json?auth='+encodeURIComponent(user.idToken),{method:body?'PUT':'DELETE',headers:{'Content-Type':'application/json'},body:body?JSON.stringify(body):undefined,signal:AbortSignal.timeout(14000)});
 await s.text();return s.status;
}
let created=false;
try{
 for(let k=0;k<2;k++)users.push(await auth('signUp',{returnSecureToken:true}));
 const [a,b]=users;
 assert.equal(await write(a,'/meta',{host:a.localId,born:{'.sv':'timestamp'}}),200);
 created=true;
 const started=Date.now();
 await delay(121500);
 const status=await write(b,'/guest',{uid:b.localId,code:2201});
 assert.ok([401,403].includes(status),'El enlace vencido no debe admitir a otra persona');
 const result={seconds:Math.floor((Date.now()-started)/1000),rejected:true,status};
 fs.mkdirSync('artifacts',{recursive:true});
 fs.writeFileSync('artifacts/expiry.json',JSON.stringify(result,null,2));console.log('Vencimiento en servidor comprobado',result);
}finally{
 try{if(created)assert.equal(await write(users[0],''),200)}
 finally{await Promise.all(users.map(u=>auth('delete',{idToken:u.idToken})));console.log('Cuentas de prueba retiradas',users.length)}
}
