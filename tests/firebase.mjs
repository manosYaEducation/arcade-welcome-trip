/** Prueba de aceptación de la política del proyecto de ensayo. Nunca recorre salas existentes. */
import fs from 'node:fs';
import assert from 'node:assert/strict';
import {makeKey,pack} from '../src/online/protocol.js';
import {freshDuo} from '../src/duo/game.js';
const cfg=JSON.parse(fs.readFileSync('public/config.js','utf8').split('=')[1].trim().replace(/;$/,''));
if(process.env.WT_FIREBASE_TEST!=='arcade-welcome-trip-v2'||cfg.projectId!==process.env.WT_FIREBASE_TEST||
  cfg.databaseURL!=='https://arcade-welcome-trip-v2-default-rtdb.firebaseio.com')throw Error('Se requiere seleccionar el Firebase de ensayo de Welcome Trip.');
const key=makeKey(),users=[],t={'.sv':'timestamp'},rows=[];
async function sign(op,token){
  const req=await fetch('https://identitytoolkit.googleapis.com/v1/accounts:'+op+'?key='+cfg.apiKey,
    {method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(token?{idToken:token}:{returnSecureToken:true}),signal:AbortSignal.timeout(14000)});
  assert(req.ok,'Firebase Auth · '+op+' · '+req.status);return req.json();
}
async function check(name,who,path,method,data,permitted) {
  const auth=who===null?'':'?auth='+encodeURIComponent(users[who].idToken);
  const resp=await fetch(cfg.databaseURL+'/duos/'+key+(path?'/'+path:'')+'.json'+auth,{
    method,headers:{'Content-Type':'application/json'},body:data===undefined?undefined:JSON.stringify(data),signal:AbortSignal.timeout(11000)
  });
  const value=await resp.json();
  assert(permitted?resp.ok:[401,403].includes(resp.status),name+' · HTTP '+resp.status);
  rows.push({name,permitted,status:resp.status});return value;
}
let created=false;
try{
  for(let i=0;i<3;i++)users.push(await sign('signUp'));
  const [a,b,c]=users.map(u=>u.localId),seat={k:1,l:10240,o:2,t,up:false,ready:0,seen:true};
  await check('Creación requiere sesión',null,'meta','PUT',{host:a,born:t},false);
  await check('Crear invitación',0,'meta','PUT',{host:a,born:t},true);created=true;
  await check('Origen inmutable',1,'meta','PUT',{host:b,born:t},false);
  await check('Registrar anfitrión',0,'players/A','PUT',seat,true);
  await check('Privacidad de participantes',2,'players','GET',undefined,false);
  await check('Un rol por persona',0,'guest','PUT',a,false);
  await check('Reservar segundo lugar',1,'guest','PUT',b,true);
  await check('Tercer cupo bloqueado',2,'guest','PUT',c,false);
  await check('Participación del invitado',1,'players/B','PUT',{...seat,k:2},true);
  await check('Ambos jugadores visibles',0,'players','GET',undefined,true);
  await check('Invitado ve ambos controles',1,'players','GET',undefined,true);
  await check('Control propio',1,'players/B','PUT',{...seat,up:true,ready:1},true);
  await check('Control ajeno',0,'players/B','PUT',seat,false);
  await check('Campos fuera de contrato',1,'players/B','PUT',{...seat,contacto:'prueba'},false);
  await check('Rango de personaje',1,'players/B','PUT',{...seat,k:25},false);
  const frame={r:1,p:'go',at:t,d:pack(freshDuo())};
  await check('Estado de ronda',0,'state','PUT',frame,true);
  await check('Lectura del invitado',1,'state','GET',undefined,true);
  await check('El invitado no fija el resultado',1,'state','PUT',frame,false);
  await check('Estado privado',2,'state','GET',undefined,false);
  await check('Fase desconocida',0,'state','PUT',{...frame,p:'otro'},false);
  await check('Límite de tamaño',0,'state','PUT',{...frame,d:'1'.repeat(193)},false);
  await check('Invitado no elimina sala',1,'','DELETE',undefined,false);
  await check('Salida del invitado',1,'players/B','DELETE',undefined,true);
  await check('Enlace ocupado tras salir',2,'guest','PUT',c,false);
  await check('Cierre de sala',0,'','DELETE',undefined,true);created=false;
  await check('El enlace cerrado no admite uso',1,'guest','PUT',b,false);
}finally{
  if(created)await check('Limpieza de ensayo',0,'','DELETE',undefined,true);
  await Promise.all(users.map(u=>sign('delete',u.idToken)));
  console.log('Perfiles de prueba retirados',users.length);
}
fs.mkdirSync('artifacts',{recursive:true});
fs.writeFileSync('artifacts/firebase.json',JSON.stringify({passed:rows.length,rows},null,2));
console.log('Firebase · comprobaciones correctas',rows.length);
