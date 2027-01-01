'use strict';
const ctx=$('world').getContext('2d'),ad=$('ad').getContext('2d'),titles=['Caleta al atardecer','Bosque de montaña','Puerto de noche'];
const defaults={name:'Feria de El Tabo',goal:100,rotation:30,demo:false};
let settings=load('fair',defaults),lights=load('lights',0),crowd=[],poses=[],scene=0,changed=performance.now(),last=0,playing=false,auto=0,busy=0,message,arrival=0,room,link,selected,active,edit,served=0;
const waiting=[],recent=[],known=new Map(),hosts=names.map((n,i)=>({...hero(i),id:'host'+i,host:true,...load('host'+i,{})}));
function badge(p){return p.remote?'PASE MÓVIL':p.host?'ANFITRIÓN':p.bot?'INVITADO DEMO':'PASE LOCAL'}
function notify(s,delay=2600){text('notice',s);$('notice').style.opacity=1;clearTimeout(message);message=setTimeout(()=>$('notice').style.opacity=0,delay)}
function apply(){text('titlePlace',settings.name);text('goalTitle',lights>=settings.goal?'¡Faro encendido!':'Encendamos el faro');text('goal',lights+' / '+settings.goal);$('fill').style.width=Math.min(100,lights/settings.goal*100)+'%';text('visits','Pases '+known.size+' · Activos '+[...known.values()].filter(p=>!p.away).length)}
function pick(p){selected=p;avatar($('portrait'),p);text('alias',p.name);text('pick',badge(p));text('record','Récord '+(p.best||0)+' · '+rounds(p.plays))}
function spawn(p,slot){
const col=slot%6,row=Math.floor(slot/6),shift=(col%2)*25;
return {p,slot,x:76+col*147+(row===1?70:row===2?56:0),y:[448+shift,366,526][row]+rnd(8)-4,ph:Math.random()*6.28,z:[1.05,.77,.87][row],birth:performance.now(),from:Math.random()<.5?-110:1060}
}
function enter(p,manual=true,batch=false){
p.last=Date.now();p.away=false;let old=known.get(p.id);
if(old){Object.assign(old,p);p=old;if(p.best>=20)p.hat=true}
else if(!p.host){if(!p.bot){known.set(p.id,p);served++}else {if(p.demo)served++}}
let slot=crowd.findIndex(a=>a.p.id===p.id);
if(slot<0){slot=crowd.length<18?crowd.length:arrival++%18;if(crowd[slot]?.p===selected)slot=arrival++%18}
crowd[slot]=spawn(p,slot);
if(!p.host){
if(!p.bot){let ix=recent.indexOf(p);if(ix>=0)recent.splice(ix,1);recent.unshift(p);recent.length=Math.min(200,recent.length)}
if(p.remote&&!waiting.includes(p)&&p!==active)waiting.push(p);
if(manual&&!playing&&!document.querySelector('dialog[open]'))pick(p.remote?waiting[0]:p);
if(!playing&&p.remote&&$('stHero')&&!$('stHero').hidden)$('stClose').click();if(manual&&!playing)notify('¡Llegó '+p.name+'!  ✦');
}
if(!batch)apply();
}
function drawn(t){
scenery(ctx,scene,t);
const now=performance.now();
poses=crowd.map(a=>{
let age=(now-a.birth)/1000,ease=1-Math.pow(1-Math.min(1,age/1.6),3);
return {...a,px:Math.round(a.from+(a.x+Math.sin(t*.42+a.ph)*17-a.from)*ease),py:Math.round(a.y+Math.sin(t*.8+a.ph)*6-(age<1.6?Math.abs(Math.sin(age*13))*8:0))};
}).sort((a,b)=>a.py-b.py);
let label;
for(const o of poses){
const{px:x,py:y,p,z}=o;
if(selected===p){ctx.fillStyle='#ffdd6180';ctx.beginPath();ctx.ellipse(x,y,54*z,11*z,0,0,Math.PI*2);ctx.fill();label=o}
drawHero(ctx,p,x,y,z,t+o.ph)}
if(label){
const {px:x,py:y,z,p}=label;
ctx.font='bold 17px Segoe UI, sans-serif';const w=ctx.measureText(p.name).width+25,xx=Math.max(10,Math.min(950-w,x-w/2)),yy=y-z*108-40;
ctx.fillStyle='#ffdd66';ctx.beginPath();ctx.roundRect(xx,yy,w,29,7);ctx.fill();
ctx.beginPath();ctx.moveTo(x-7,yy+28);ctx.lineTo(x+7,yy+28);ctx.lineTo(x,yy+36);ctx.fill();
ctx.fillStyle='#201532';ctx.textAlign='center';ctx.fillText(p.name,xx+w/2,yy+20);ctx.textAlign='left'}
if(lights>=settings.goal){for(let i=0;i<45;i++){ctx.fillStyle=['#ffe16e','#fe94c8','#71ffdf'][i%3];ctx.fillRect((i*127+Math.sin(i+t)*42+960)%960,(i*53+t*46)%540,5,6)}}
}
function nextScene(){scene=(scene+1+rnd(2))%3;changed=performance.now();text('sceneName',titles[scene])}
function bot(){const p=hero();p.name=['Mar','Sol','Río','Luz','Ariel','Rayo','Kai','Kira','Paz','Vale','Luna','Copo'][rnd(12)]+' '+(rnd(90)+10);p.outfit=rnd(4);p.pet=rnd(6);p.bot=true;p.demo=true;enter(p,false)}
function tick(now){
requestAnimationFrame(tick);
if(now-last<33)return;last=now;
if(!playing&&!window.wtPlayers?.length){
if(settings.rotation&&now-changed>=settings.rotation*1000)nextScene();
if(settings.demo&&now-auto>13500&&!document.querySelector('dialog[open]')){bot();auto=now}
drawn(now/1000)}
if(!$('ad').hidden&&now-busy>100){poster(now/1000);busy=now}
}
$('world').onclick=e=>{const r=e.target.getBoundingClientRect(),x=(e.clientX-r.left)/r.width*960,y=(e.clientY-r.top)/r.height*540;
const hit=[...poses].reverse().find(o=>Math.abs(x-o.px)<52*o.z&&y>o.py-117*o.z&&y<o.py+10);if(hit)pick(hit.p)};
$('next').onclick=nextScene;
$('resetLight').onclick=()=>{if(confirm('¿Reiniciar las luces de la feria? Los récords se conservan.')){lights=0;save('lights',0);apply();$('settings').close()}};
$('full').onclick=async()=>{try{if(!document.fullscreenElement)await document.documentElement.requestFullscreen();else await document.exitFullscreen()}catch{notify('Presiona F11 para ver la pantalla completa')}};
$('quick').onclick=()=>{const p=hero();p.outfit=rnd(4);p.pet=rnd(6);enter(p)};
$('config').onclick=()=>{$('eventName').value=settings.name;$('limit').value=settings.goal;$('rotation').value=settings.rotation;$('demoGuests').checked=settings.demo;$('settings').showModal()};
$('apply').onclick=()=>{if(!$('limit').reportValidity())return;settings={name:$('eventName').value.trim()||defaults.name,goal:+$('limit').value||100,rotation:+$('rotation').value,demo:$('demoGuests').checked};save('fair',settings);apply();changed=performance.now();$('settings').close()};
document.querySelectorAll('[data-close]').forEach(b=>b.onclick=()=>b.closest('dialog').close());
$('join').onclick=()=>{edit=creator(hero());$('custom').showModal()};
$('add').onclick=()=>{let p=edit();if(!p)return;$('custom').close();save('visitor',p);enter(p)};
$('choose').onclick=()=>{const box=$('guests');box.replaceChildren();
const options=new Set([...waiting,...recent.filter(p=>!p.away),...hosts,...crowd.map(a=>a.p)]);
for(let p of options){if(p.away)continue;let b=document.createElement('button'),c=document.createElement('canvas');c.width=c.height=88;avatar(c,p);b.append(c,document.createTextNode(p.name+' · '+(waiting.includes(p)?'en fila':badge(p).toLowerCase())+' · '+(p.best||0)));b.onclick=()=>{if(p.away)return;if(!crowd.some(a=>a.p===p))crowd[0]=spawn(p,0);pick(p);$('list').close()};box.append(b)}
$('list').showModal()};
$('play').onclick=()=>{text('intro',selected.name+' tiene 40 segundos para reunir 20 luces. Estrella +3, luz +1, nubarrón −1. Al lograrlo se equipa el pin de estrella.');$('mode').showModal()};
function start(cam){
$('mode').close();playing=true;active=selected;
$('game').hidden=false;$('world').hidden=true;$('leaders').hidden=true;$('headsup').hidden=true;$('exit').hidden=false;$('notice').hidden=true;
for(const id of ['play','choose','quick','config','join','next'])$(id).disabled=true;
text('advice','En juego · Muévete para juntar luces · Esc para salir');
Caza.start($('game'),{...active},finish,cam)
}
function stop(){
Caza.stop();playing=false;active=null;$('game').hidden=true;$('world').hidden=false;$('leaders').hidden=false;$('headsup').hidden=false;$('exit').hidden=true;$('notice').hidden=false;
for(const id of ['play','choose','quick','config','join','next'])$(id).disabled=false;
auto=changed=performance.now();text('advice','Toca un personaje para elegirlo · Flechas, control, cámara o mouse');if(waiting.length)pick(waiting[0]);drawn(auto/1000)
}
function recordRound(p,score){
p.last=Date.now();
p.best=Math.max(p.best||0,score);p.plays=(p.plays||0)+1;p.hat=p.hat||score>=20;
let ix=waiting.indexOf(p);if(ix>=0)waiting.splice(ix,1);
if(p.remote&&room)api('result',{...room,id:p.id,score}).catch(()=>notify('El puntaje se guardó solo en la estación',5500));
if(p.host)save(p.id,p);else if(!p.bot&&!p.remote)save('visitor',p);
const crossed=lights<settings.goal&&lights+score>=settings.goal;
lights+=score;save('lights',lights);apply();window.WTstory?.sample();return crossed
}
function finish(score){
const p=active;if(!p)return;
const crossed=recordRound(p,score);pick(p);stop();
window.dispatchEvent(new CustomEvent('wt:caza',{detail:{player:p,score}}));
text('result',p.name+' · '+glow(score));text('reward',(crossed?'¡Encendimos el faro! ':'')+(score>=20?'Pin de estrella conseguido. ':'')+'Récord '+p.best+' · '+rounds(p.plays)+'. '+(waiting.length?'Siguiente turno para '+waiting[0].name+'.':'Tu aporte ya está en la plaza.'));
$('summary').showModal();clearTimeout(window.backTimer);window.backTimer=setTimeout(()=>$('summary').close(),9500);
$('again').onclick=()=>{clearTimeout(window.backTimer);$('summary').close();pick(p);$('play').click()}}
$('back').onclick=()=>$('summary').close();
$('exit').onclick=()=>{if(playing)stop()};
window.addEventListener('keydown',e=>{if(e.key==='Escape'&&playing)stop()});
$('standard').onclick=()=>start(false);$('camera').onclick=()=>start(true);
const promos=[['Ruta de artesanos','TALLER ABIERTO','Cerámica junto al mar',0,1],['Sabores del bosque','HECHO EN LA ZONA','Miel y conservas',1,4],['Escenario del puerto','MÚSICA EN VIVO','Encuentro al atardecer',2,5]];
let ads=[],adIndex=0,adTimer;
function poster(t){
const [label,tag,name,s,k]=promos[adIndex%3];
ad.save();ad.scale(.5,.5);scenery(ad,s,t);ad.restore();
ad.fillStyle='#120a25a8';ad.fillRect(0,0,480,270);
drawHero(ad,{kind:k,pet:-1,outfit:0},386,236,1.65,t);
ad.fillStyle='#ffdb56';ad.font='bold 18px monospace';ad.fillText(tag,23,56);
ad.fillStyle='#fff7d9';ad.font='bold 33px Segoe UI, sans-serif';
const words=name.split(' ');ad.fillText(words.shift(),23,128);ad.fillText(words.join(' '),23,168);
ad.fillStyle='#68e8de';ad.font='bold 16px monospace';ad.fillText('FERIA  /  '+String(s+1).padStart(2,'0'),24,230)}
function updateAd(){
clearTimeout(adTimer);const v=$('movie');v.onerror=null;v.pause();v.removeAttribute('src');v.load();
const live=ads.length>0;
$('ad').hidden=live;v.hidden=!live;text('adNum',(adIndex+1)+' / '+(ads.length||3));
if(!live){text('adLabel',promos[adIndex][0]);poster(performance.now()/1000);adTimer=setTimeout(rotateAd,9500);return}
const clip=ads[adIndex];text('adLabel',clip.name);v.muted=true;v.src=clip.url;
v.onended=rotateAd;v.onerror=()=>{if(ads[adIndex]!==clip)return;URL.revokeObjectURL(clip.url);ads.splice(adIndex,1);adIndex%=ads.length||1;text('fileInfo','Video incompatible. Prueba con otro archivo MP4 o WebM.');updateAd()};
v.play().catch(()=>{if(v.src===clip.url&&v.paused)text('adLabel','Toca para reproducir')})}
function rotateAd(){adIndex=(adIndex+1)%(ads.length||3);updateAd()}
$('movie').onclick=()=>$('movie').play().catch(()=>{});
$('adNext').onclick=rotateAd;
function loadAds(files){for(const clip of ads)URL.revokeObjectURL(clip.url);ads=Array.from(files).map(f=>({url:URL.createObjectURL(f),name:f.name.replace(/\.[^.]+$/,'')}));adIndex=0;updateAd();text('fileInfo',ads.length?ads.length+' videos cargados solo en este equipo.':'Se muestran carteles de ejemplo.')}
$('files').onchange=e=>loadAds(e.target.files);$('clearAd').onclick=()=>{$('files').value='';loadAds([])};
async function connect(){
if(trial.local){
 text('status','ENSAYO LOCAL');text('joinTitle','Prueba la feria');
 text('local','Agrega pases de prueba, juega y revisa el ranking. Todo queda en esta pestaña.');
 return
}
if(location.protocol==='file:')return;
try{
room=await api('room',{});window.dispatchEvent(new Event('roomready'));link=location.origin+'/phone.html?room='+room.code+trial.suffix;
drawQR($('qr'),link);$('link').href=link;$('qrBlock').hidden=false;$('local').hidden=true;
const local=['localhost','127.0.0.1','[::1]'].includes(location.hostname);
text('joinTitle',local?'Probar pasaporte':'Escanea para entrar');text('status',room.recovered?'SALA RECUPERADA':local?'SALA LOCAL':'SALA ABIERTA');text('room',room.code);text('info',local?'Abre el QR en otra pestaña de este computador.':'Trae tu personaje a la pantalla.');poll()
}catch{ text('status','SIN SALA · RECARGAR');text('local','No se pudo abrir la sala. Usa el editor para agregar visitantes.')}}
async function poll(){try{
let result=await api('poll?code='+room.code,null,room.secret);
for(const p of result.players){
 const restore=p.replay&&!known.has(p.id);
 enter({...p,remote:true},!restore,true);window.readPresence?.(p.id,true);
}
if(result.players.length)window.refreshRoster?.();
WTstory.sample();
if(result.players.length&&playing)text('advice','En juego · '+waiting.filter(p=>p!==active).length+' esperando');
if($('status').textContent==='RECONECTANDO')text('status','SALA ACTIVA')
}catch(e){if(e.message.includes('vencida')){text('status','SALA VENCIDA');text('info','Recarga la página para abrir otra sala.');return}text('status','RECONECTANDO')}
setTimeout(poll,1800)}
for(const h of hosts){enter(h,false);crowd[crowd.length-1].birth=-5000}
pick(hosts[1]);const prior=load('visitor',null);
served+=hosts.length;apply();updateAd();connect();requestAnimationFrame(tick);


