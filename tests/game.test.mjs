import test from 'node:test';
import assert from 'node:assert/strict';
import {freshDuo,stepDuo,targets,coach,GOAL} from '../src/duo/game.js';
import {freshFlight,stepFlight} from '../src/flight/game.js';
import {Hands,center} from '../src/duo/hands.js';
import {newPass,award,closeFair,canClaim,readPass,companion} from '../src/app/pass.js';
import {parseInvite,makeKey,invitation,pack,unpack,safePacket,publicLook} from '../src/online/protocol.js';

function play(input,dt=1/30){
  const s=freshDuo(),events=[];
  for(let i=0;i<6000&&!s.finished;i++)stepDuo(s,input(s),dt,e=>events.push(e));
  return {s,events};
}
test('Los dos lados deben cooperar, mantener cualquier posición fija no gana',()=>{
  for(const input of [[0,0],[1,0],[0,1],[1,1],[NaN,Infinity]]) {
    const {s,events}=play(()=>input);assert.equal(s.beams,0);assert(s.passes<=1);
    assert.equal(s.finished,true);assert.equal(events.at(-1),'end');assert.equal(events.filter(e=>e==='end').length,1);
  }
});
test('Ida, vuelta y ambas manos arriba. La segunda ronda empieza en el otro lado',()=>{
  const s=freshDuo(),events=[];
  while(s.beams===0&&!s.finished)stepDuo(s,targets(s),.05,e=>events.push(e));
  assert.deepEqual(events,['pass','pass','light']);
  for(let n=0;n<24;n++)stepDuo(s,[0,0],.05);
  assert.equal(s.from,1);assert.deepEqual(targets(s),[0,1]);
});
test('La guía suelta su altura para permitir el siguiente ciclo',()=>{
  const {s}=play(v=>[targets(v)[0],coach(v,1)]);
  assert(s.beams>=GOAL);assert(s.passes>=2*s.beams);assert(s.record>=2);
});
test('La llegada de una mano no permite lanzar si la otra no sube',()=>{
  const {s}=play(v=>v.phase==='lift'?[1,0]:targets(v));assert.equal(s.passes,2);assert.equal(s.beams,0);
});
test('Un final es inmutable al recibir más cuadros',()=>{
  const {s}=play(targets);const before=structuredClone(s);stepDuo(s,[0,0],.1);assert.deepEqual(s,before);
});
test('La nube nunca lleva el puntaje a negativo y un premio se contabiliza una sola vez',()=>{
  const s=freshFlight();
  for(const [type,expected] of [['cloud',0],['shell',3],['star',4],['cloud',2]]) {
    s.objects.push({x:185,y:s.y,type});stepFlight(s,{dir:0},.04);assert.equal(s.score,expected);
    stepFlight(s,{dir:0},.04);assert.equal(s.score,expected);
  }
});
test('Las dos versiones de Vuelo siguen exactamente las mismas reglas',()=>{
  const a=freshFlight(()=>.67),b=freshFlight(()=>.67);
  for(let i=0;i<1100;i++)for(const s of [a,b])stepFlight(s,{dir:Math.sin(i/5)},.03);
  assert(a.finished);assert.equal(a.score,b.score);assert(a.y<=455&&a.y>=88);
});
const palm=(x,y)=>Array.from({length:21},(_,j)=>({x:x+(j-9)*.006,y}));
test('La cámara usa reflejo y descarta palmas pequeñas, centro ambiguo y coordenadas inválidas',()=>{
  assert.equal(center(palm(.75,.6)).side,0);assert.equal(center(palm(.25,.6)).side,1);
  assert.equal(center(palm(.5,.5)),null);assert.ok(center(palm(.5,.5),true));
  assert.equal(center([]),null);assert.equal(center(palm(NaN,.6)),null);
  assert.equal(center(Array(21).fill({x:.2,y:.5})),null);
});
test('Calibración por lado, altura relativa, tolerancia a pérdida menor y pausa',()=>{
  const h=new Hands();
  for(let i=0;i<23;i++)h.sample([palm(.2,.54),palm(.8,.7)],i*.05);
  assert(h.ready);
  for(let i=23;i<31;i++)h.sample([palm(.8,.42),palm(.2,.55)],i*.05);
  assert(h.values[0]>.9&&h.values[1]<.1);
  assert.deepEqual(h.visible(1.66),[true,true]);
  h.sample([palm(.8,.52)],2);assert.deepEqual(h.visible(2.01),[true,false]);
  h.reset();assert.deepEqual(h.visible(2.01),[false,false]);assert(!h.ready);
});
test('En línea basta una mano centrada, sin requerir presencia de dos manos locales',()=>{
  const h=new Hands(true);for(let i=0;i<20;i++)h.sample([palm(.5,.62)],i*.05);
  assert(h.ready);assert(h.visible(1).every(Boolean));
});
test('Salir antes de tiempo y no alcanzar la meta no habilitan un canje',()=>{
  const p=newPass();
  for(const [g,r] of [['caza',{score:50}],['duo',{score:49,beams:1,finished:true}],['vuelo',{score:99,finished:true}],['caza',{score:9,finished:true}]]){
    assert.equal(award(p,g,r),false);assert.equal(canClaim(p),false);
  }
  assert.equal(closeFair(p),false);
});
test('Un pase puede ganar por ambos caminos, con prácticas separadas del ranking',()=>{
  for(const [g,r] of [['duo',{beams:2,score:95}],['caza',{score:10}]]){
    let p=newPass();
    assert(award(p,g,{...r,finished:true,practice:true}));assert.equal(p.best[g],0);assert.equal(p.rounds,0);
    assert(award(p,g,{...r,finished:true}));assert.equal(p.source,g);assert.equal(p.best[g],r.score);
    p.issued=true;assert(!canClaim(p));assert(closeFair(p));assert.equal(p.source,'');
    p=readPass(JSON.parse(JSON.stringify(p)));assert(p.closed&&p.issued&&!p.source);
  }
});
test('La selección del compañero pide un saldo de la edición esperada para el pase activo',()=>{
  const receipt={id:'A',edition:1,method:'balanceOf',balance:1};
  assert.equal(companion(receipt,'A'),5);
  for(const change of [{balance:2},{edition:2},{method:'entregar'},{id:'B'}])assert.equal(companion({...receipt,...change},'A'),2);
  assert.equal(companion(null,'A'),2);assert.equal(companion(receipt,'B'),2);
});
test('Normaliza entradas locales con valores dañados',()=>{
  const record=readPass({source:'inventada',best:{duo:-10,caza:1.5},rounds:1e22,issued:'ok',closed:true});
  assert.deepEqual(record,newPass());
});
test('Un enlace omite la URL de origen de la feria, los argumentos y los identificadores',()=>{
  const key=makeKey(),url=new URL(invitation({href:'https://feria.example/phone.html?room=SECRET&prueba=qr#post'},key));
  assert.equal(url.search,'');assert.equal(url.pathname,'/arcade.html');assert.equal(parseInvite(url.hash),key);
  assert.throws(()=>invitation(url,'abc'));assert.equal(parseInvite('#dupla=xyz'),'');
  assert.deepEqual(publicLook({id:'anon',name:'Mar',kind:4,lookCode:10423,outfit:3,extra:'ig'}),{k:4,l:10423,o:3});
});
test('Rechaza tramas incompletas, con rango erróneo o final prematuro',()=>{
  const s=freshDuo(),d=pack(s);
  assert.deepEqual(unpack(d),s);
  for(const invalid of [null,{},'','-',d+',',d.replace(/^0/,'3100'),d.replace(/^0,0,/,'0,99999,'),'0,'.repeat(104)])assert.equal(unpack(invalid),null);
  assert.equal(safePacket({r:1,p:'end',d,at:1000}),null);
  assert.ok(safePacket({r:1,p:'play',d,at:1000}));
});
