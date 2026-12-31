import {DURATION,freshDuo} from '../duo/game.js';
export const KEY=/^[0-9a-f]{32}$/;
export const TTL=300000, SESSION=900000, STEP=1050, COUNTDOWN=2600;
export const SIDES=['A','B'];
export const makeKey=()=>Array.from(crypto.getRandomValues(new Uint8Array(16)),b=>b.toString(16).padStart(2,'0')).join('');
export function invitation(location,key) {
  if(!KEY.test(key))throw Error('Invitación inválida');
  const url=new URL('arcade.html',location.href);
  url.hash='dupla='+key;
  return url.href;
}
export function parseInvite(hash){
  const key=new URLSearchParams(hash.replace(/^#/,'')).get('dupla');
  return key&&KEY.test(key)?key:'';
}
export function publicLook(p) {
  const bounded=(n,max)=>Number.isInteger(n)&&n>=0&&n<=max?n:0;
  return {k:bounded(p.kind,5),o:bounded(p.outfit,3),l:/^[0-4]{1,5}$/.test(String(p.lookCode))?Number(p.lookCode):0};
}
export function asPlayer(wire,side) {
  return {...{name:side?'J2':'J1',pet:-1,hat:false},kind:wire?.k??(side+1),outfit:wire?.o||0,lookCode:wire?.l||0};
}
const phases=['relay','lift','fly'];
// Valores acotados en milésimas. No se admiten atributos libres, nombres, fotos ni URLs.
export function pack(s){
  return [phases.indexOf(s.phase),s.elapsed,s.x,s.speed,...s.heights,s.from,s.passes,s.beams,
    s.score,s.combo,s.record,s.lock,s.charge,s.launch,s.since,s.burst].map(n=>Math.round(1000*n)).join(',');
}
export function unpack(str) {
  if(typeof str!=='string'||str.length>192||!/^[-\d,]+$/.test(str))return null;
  const tokens=str.split(',');
  if(tokens.length!==17||tokens.some(t=>!/^(-?\d{1,8})$/.test(t)))return null;
  const [index,elapsed,x,speed,a,b,from,passes,beams,score,combo,record,lock,charge,launch,since,burst]=tokens.map(n=>Number(n)/1000);
  if(!phases[index]||![0,1].includes(from)||elapsed<0||elapsed>DURATION||Math.abs(speed)>1.61
    ||[a,b,x,charge,launch,lock].some(v=>v<0||v>1)||since<0||since>46||burst<0||burst>1.26
    ||[passes,beams,score,combo,record].some(n=>!Number.isInteger(n)||n<0||n>3000)
    ||passes>60||beams*2>passes||combo>passes||record>passes)return null;
  return {...freshDuo(),phase:phases[index],elapsed,remaining:DURATION-elapsed,
    x,speed,heights:[a,b],from,passes,beams,score,combo,record,lock,charge,launch,since,burst,finished:elapsed>=DURATION};
}
export function safePacket(p){
  if(!p||!Number.isInteger(p.r)||p.r<1||p.r>20||!Number.isSafeInteger(p.at)||!['go','play','pause','end','solo'].includes(p.p))return null;
  const s=unpack(p.d);
  if(!s||p.p==='end'&&!s.finished)return null;
  return {...p,s};
}
