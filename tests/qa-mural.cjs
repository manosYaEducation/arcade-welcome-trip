'use strict';
// Ejecutar con node tests/qa-mural.cjs. Solo archivos locales y datos sintéticos.
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const {createHash} = require('node:crypto');
const input = fs.readFileSync(path.join(__dirname,'../database.rules.json'),'utf8');
const Rules = JSON.parse(input).rules;
const sandbox = vm.createContext(Object.create(null), {codeGeneration:{strings:false,wasm:false}});
vm.runInContext('String.prototype.matches=function(r){return r.test(this)}; String.prototype.contains=String.prototype.includes',sandbox);
const compiled = new Map();
function rule(source, ctx) {
  if (typeof source!=='string') return source===true;
  if (!compiled.has(source)) {
    // Solo expresiones de las reglas locales del proyecto. Sin imports ni red.
    const code = '"use strict";(function({root,data,newData,auth,now,$code,$uid,$sid}){return ('+source+')})';
    compiled.set(source,new vm.Script(code).runInContext(sandbox));
  }
  return compiled.get(source)(ctx)===true;
}
function snapshot(tree,parts=[]) {
  const value=parts.reduce((a,k)=>a?.[k],tree);
  return {
    child: key=>snapshot(tree,parts.concat(key.split('/'))),
    parent:()=>snapshot(tree,parts.slice(0,-1)),
    exists:()=>value!==null && value!==undefined,
    val:()=>value??null,
    hasChildren:keys=>keys.every(k=>value?.[k]!=null),
    isString:()=>typeof value==='string',
    isNumber:()=>typeof value==='number' && Number.isFinite(value),
    isBoolean:()=>typeof value==='boolean'
  };
}
// Modelo limitado a los accesos concretos indicados abajo. Comprueba concesiones
// de rutas superiores, validaciones de ancestros y campos de escrituras enteras.
function evaluate(caseData,verb,key,actor,after,whole=false) {
  const {uid:$uid,code:$code,sid:$sid,now,before}=caseData;
  const ctx={auth:actor===null?null:{uid:actor},root:snapshot(before),now,$uid,$code,$sid};
  let granted=false;
  function walk(node,parts,requested) {
    const current={...ctx,data:snapshot(before,parts),newData:snapshot(after,parts)};
    if (requested && rule(node[verb],current)) granted=true;
    if (verb==='.write' && current.newData.exists() && '.validate' in node && !rule(node['.validate'],current))return false;
    return true;
  }
  let node=Rules,parts=[];
  if(!walk(node,parts,true))return false;
  for(const part of ['rooms',$code,...(key?key.split('/'):[])]) {
    parts.push(part);
    node=node[part] || node[Object.keys(node).find(k=>k.startsWith('$'))] || {};
    if(!walk(node,parts,true))return false;
  }
  if(!granted)return false;
  if(whole && verb==='.write'){
    const value=snapshot(after,parts).val();
    if(value && typeof value==='object')for(const k of Object.keys(value)){
      if(!walk(node[k]||node.$other||{},parts.concat(k),false))return false;
    }
  }
  return true;
}
const totals={seed:'serie-120-v1',archivo:'../database.rules.json',
  sha256:createHash('sha256').update(input).digest('hex'),escenarios:120,
  metodo:'Evaluación local de las expresiones actuales sobre instantáneas sintéticas. Sin red ni usuarios reales.',
  alcance:'No ejecuta el motor de Firebase, ni mide concurrencia, rendimiento, disponibilidad, navegador o despliegue. Las expresiones regulares usan JavaScript.',
  casos:0,correctos:0,fallos:0,permitidosEsperados:0,denegadosEsperados:0,porGrupo:{},diferencias:[]};
function check(group,label,i,expected,actual) {
  const g=totals.porGrupo[group]??={casos:0,correctos:0,fallos:0};
  totals.casos++;g.casos++;
  if(expected)totals.permitidosEsperados++;else totals.denegadosEsperados++;
  if(expected===actual){totals.correctos++;g.correctos++}
  else {
    totals.fallos++;g.fallos++;
    if(totals.diferencias.length<20)totals.diferencias.push({grupo:group,caso:label,escenario:i,esperado:expected,obtenido:actual});
  }
}
for(let i=0;i<totals.escenarios;i++){
  const n=String(i).padStart(3,'0'),uid='pase'+n,owner='estacion'+n,other='otro'+n;
  const suffix=Array.from({length:3},(_,k)=>'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[Math.floor(i/32**k)%32]).join('');
  const code='SLA'+suffix,sid='PTO'+suffix,now=1893456000000+i*9137,ttl=43200000;
  const player={name:'Pase '+n,kind:i%6,pet:i%7-1,hat:i%2===0,outfit:i%4,lookCode:i*827%100000,sent:now};
  const old={...player,sent:now-30000};
  const stamp={last:now-20000,left:false,items:{[sid]:true}};
  const post={body:'A'.repeat(i+1),ig:'',allowIG:false,stall:sid,sent:now};
  const published={...post,sent:now-10000};
  const priorScore={plays:i+1,best:i};
  const base={meta:{owner,born:now-100000-i},joins:{[uid]:old,[other]:{...old,name:'Otro pase'}},
    activity:{[uid]:stamp},stalls:{[sid]:{name:'Puesto '+n,id:sid}},posts:{[uid]:published},
    postTimes:{[uid]:published.sent},scores:{[uid]:priorScore},decisions:{[uid]:{sent:published.sent,approved:true}}};
  const expired={meta:{owner,born:now-ttl}};
  const lastMoment={meta:{owner,born:now-ttl+1}};
  const wrap=room=>({rooms:{[code]:room}});
  const context=room=>({uid,code,sid,now,before:wrap(room)});
  function read(group,label,ok,key,actor,change={}) {
    const room={...base,...change};
    check(group,label,i,ok,evaluate(context(room),'.read',key,actor,wrap(room)));
  }
  function write(group,label,ok,actor,section,value,change={}) {
    const room={...base,...change};
    const after=wrap({...room,[section]:{...room[section],[uid]:value}});
    check(group,label,i,ok,evaluate(context(room),'.write',section+'/'+uid,actor,after,true));
  }
  const join=(label,ok,delta={},actor=uid,change={})=>write('identidad',label,ok,actor,'joins',{...player,...delta},change);
  join('apariencia válida',true);
  join('nuevo',true,{},uid,{joins:{}});
  join('suplantación',false,{},other);
  join('sin sesión',false,{},null);
  join('sin nombre',false,{name:''});
  join('nombre largo',false,{name:'x'.repeat(19+i)});
  join('nombre con usuario social',false,{name:'@pase'+n});
  join('especie inválida',false,{kind:6+i});
  join('mascota inválida',false,{pet:-2-i});
  join('ropa inválida',false,{outfit:4+i});
  join('código mínimo',true,{lookCode:0});
  join('código máximo',true,{lookCode:99999});
  join('código decimal',false,{lookCode:i+.5});
  join('código fuera de rango',false,{lookCode:100000+i});
  join('pin sin tipo booleano',false,{hat:1});
  join('IG en identidad',false,{ig:'prueba'});
  join('último milisegundo',true,{},uid,lastMoment);
  join('sala vencida',false,{},uid,expired);
  for (const s of ['activity','posts','scores','decisions']) {
    read('privacidad',s+' propio',true,s+'/'+uid,uid);
    read('privacidad',s+' moderador',true,s+'/'+uid,owner);
    read('privacidad',s+' otro pase',false,s+'/'+uid,other);
    read('privacidad',s+' sin sesión',false,s+'/'+uid,null);
    read('privacidad',s+' sala expirada',false,s+'/'+uid,uid,expired);
  }
  read('privacidad','bandeja completa',true,'posts',owner);
  read('privacidad','bandeja completa visitante',false,'posts',uid);
  read('privacidad','pases desde celular',false,'joins',uid);
  read('privacidad','dueño desde celular',false,'meta',uid);
  read('privacidad','pase lee fichas',true,'stalls',uid);
  read('privacidad','sin pase lee fichas',false,'stalls','sinPase');
  function send(group,label,ok,delta={},actor=uid,change={},full=true){
    const room={...base,...change};
    const after=wrap({...room,posts:{[uid]:{...post,...delta}},...(full?{postTimes:{[uid]:now}}:{})});
    const success=['posts',...(full?['postTimes']:[])].every(s=>evaluate(context(room),'.write',s+'/'+uid,actor,after,true));
    check(group,label,i,ok,success);
  }
  send('mural','mensaje con sello',true);
  send('mural','sin puesto',true,{stall:''});
  send('mural','sin sello',false,{},uid,{activity:{[uid]:{...stamp,items:{}}}});
  send('mural','sello de puesto eliminado',false,{},uid,{stalls:{}});
  send('mural','otro puesto',false,{stall:'OTR'+suffix});
  send('mural','sin pase',false,{},uid,{joins:{}});
  send('mural','pase retirado',false,{},uid,{activity:{[uid]:{...stamp,left:true}}});
  send('mural','otro autor',false,{},other);
  send('mural','vacío',false,{body:''});
  send('mural','espacios',false,{body:' '.repeat(i+1)});
  send('mural','salto de línea',false,{body:'a\nb'});
  send('mural','contacto en texto',false,{body:'hola @pase'+n});
  send('mural','excede extensión',false,{body:'a'.repeat(121+i)});
  send('mural','campo imprevisto',false,{extra:true});
  send('mural','sala vencida',false,{},uid,expired);
  const ig='Q'.repeat(i%30+1);
  send('consentimiento','IG autorizado',true,{ig,allowIG:true});
  send('consentimiento','IG sin permiso',false,{ig});
  send('consentimiento','permiso sin IG',false,{allowIG:true});
  send('consentimiento','permiso textual',false,{allowIG:'true',ig});
  send('consentimiento','IG demasiado largo',false,{ig:'a'.repeat(31+i),allowIG:true});
  send('consentimiento','IG con arroba',false,{ig:'@'+ig,allowIG:true});
  send('consentimiento','IG con enlace',false,{ig:'a/b',allowIG:true});
  send('tiempos','primera vez',true,{},uid,{posts:{},postTimes:{}});
  send('tiempos','sin registro atómico',false,{},uid,{},false);
  send('tiempos','antes de 10 s',false,{},uid,{postTimes:{[uid]:now-9999+i}});
  send('tiempos','tras retirar antes de 10 s',false,{},uid,{posts:{},postTimes:{[uid]:now-9999+i}});
  send('tiempos','a los 10 s',true);
  send('tiempos','más de 10 s',true,{},uid,{postTimes:{[uid]:now-10001-i}});
  send('tiempos','fecha adulterada',false,{sent:now+1+i});
  const decision={sent:published.sent,approved:true};
  const mod=(label,ok,actor,delta={},change={})=>write('moderación',label,ok,actor,'decisions',{...decision,...delta},change);
  mod('aprobar',true,owner);
  mod('autoaprobación',false,uid);
  mod('moderador ajeno',false,other);
  mod('versión reemplazada',false,owner,{}, {posts:{[uid]:post}});
  mod('retirado',false,owner,{}, {posts:{}});
  mod('sin pase',false,owner,{}, {joins:{}});
  mod('vencido',false,owner,{},expired);
  mod('decisión incompleta',false,owner,{approved:false});
  write('moderación','retirar inmediatamente',true,uid,'posts',null,{postTimes:{[uid]:now}});
  write('moderación','rechazar publicación',true,owner,'posts',null);
  write('moderación','borrado ajeno',false,other,'posts',null);
  function collect(label,ok,actor,change={},value=true) {
    const room={...base,activity:{[uid]:{...stamp,items:{}}},...change};
    const after=wrap({...room,activity:{[uid]:{left:false,last:now,items:{[sid]:value}}}});
    const allowed=['last','left','items/'+sid].every(k=>evaluate(context(room),'.write','activity/'+uid+'/'+k,actor,after));
    check('sellos',label,i,ok,allowed);
  }
  collect('primer sello',true,uid);
  collect('duplicado',false,uid,{activity:base.activity});
  collect('puesto inexistente',false,uid,{stalls:{}});
  collect('otro autor',false,other);
  collect('sala expirada',false,uid,expired);
  collect('valor inválido',false,uid,{},false);
  const result={best:i+2,plays:i+2};
  write('puntajes','partida',true,owner,'scores',result);
  write('puntajes','autoasignado',false,uid,'scores',result);
  write('puntajes','salto de partidas',false,owner,'scores',{...result,plays:i+3});
  write('puntajes','marca menor',false,owner,'scores',{...result,best:i-1});
  write('puntajes','fuera de plazo',false,owner,'scores',result,expired);
}
fs.writeFileSync(path.join(__dirname,'../artifacts/qa-mural.json'),JSON.stringify(totals,null,2)+'\n');
console.log(JSON.stringify(totals,null,2));
if (totals.fallos || totals.casos<6000) process.exitCode=1;
