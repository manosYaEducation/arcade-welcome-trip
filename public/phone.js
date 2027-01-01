'use strict';
if(trial.qr){
  document.querySelector('.pass small').textContent='ENSAYO CON QR · DATOS DE PRUEBA';
  $('code').readOnly=true;
  text('tip','Usa un apodo de prueba. Este ensayo tiene su propio álbum y no modifica tu pasaporte habitual.');
}
const getRoom=()=> $('code').value.trim().toUpperCase(),setRoom=v=>$('code').value=(v||'').toUpperCase();
const saved=load('me',hero()),editor=creator(saved),video=$('reader');
let best=load('best',0),total=load('total',0),live='',jobs=null;
const duoRecord=load('duoRecord',{best:0,beams:0,plays:0});
const duoLine=document.createElement('p');duoLine.id='pairMark';duoLine.setAttribute('role','status');
$('tip').before(duoLine);
function duoStats(){
  duoLine.hidden=!duoRecord.plays;
  duoLine.textContent='Pásame la luz · '+rounds(duoRecord.plays)+' · Récord '+duoRecord.best+
    (duoRecord.beams>=2?' · ¡Brisa disponible en tu pasaporte!':' · Enciendan dos veces el faro para ganar a Brisa.');
  window.dispatchEvent(new Event('wt:duo'));
}
duoStats();
function stats(){text('mark',total?'Récord '+best+' · '+rounds(total):'Sin partidas');if(best>=20)text('tip','★ Pin de estrella desbloqueado. Se equipa automáticamente. Tu pase queda guardado en este navegador.')}
setRoom(new URLSearchParams(location.search).get('room'));stats();
function stopScan(){if(video.srcObject)video.srcObject.getTracks().forEach(t=>t.stop());video.srcObject=null;video.hidden=true;text('scan','Escanear QR')}
window.addEventListener('pagehide',stopScan);
$('scan').onclick=async()=>{
if(video.srcObject){stopScan();return}
try{
if(!window.BarcodeDetector||!navigator.mediaDevices)throw Error();
const detector=new BarcodeDetector({formats:['qr_code']});
video.srcObject=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'}},audio:false});
video.hidden=false;await video.play();text('scan','Detener');text('message','Apunta la cámara al QR de la pantalla.');
while(video.srcObject){
const [hit]=await detector.detect(video);
if(hit){let code,stall;try{const url=new URL(hit.rawValue);if(url.origin===location.origin){
  if((url.searchParams.get('prueba')==='qr')!==trial.qr||(trial.qr&&url.searchParams.get('room')!==trial.code)){
    stopScan();text('message','Este QR es de otra sesión. Ábrelo con la cámara del celular.');return
  }
  code=url.searchParams.get('room');stall=url.searchParams.get('stall')}}catch{}
if(code&&/^[A-Z2-9]{6}$/i.test(code)){setRoom(code);stopScan();if(stall){window.showStall(stall);if(code===live)return}text('message','Sala lista. Toca «Enviar a la pantalla».');return}
text('message','Busca el QR de esta estación.')}
await new Promise(r=>setTimeout(r,300))}
}catch{stopScan();text('message','Abre el enlace con la cámara de tu celular o ingresa el código de seis caracteres.')}}
async function update(){
const code=live;if(!code||document.hidden||window.pausedPass)return;
try{
let score=await api('score?code='+encodeURIComponent(code));
if(code!==live)return;if(!window.pausedPass)openAlbum(code);
if(score.duo){
  const stamp='duo-'+code,seen=load(stamp,0),d=score.duo;
  if(d.plays>seen){
    window.refreshPlay?.();duoRecord.plays+=d.plays-seen;
    duoRecord.best=Math.max(duoRecord.best,d.best);duoRecord.beams=Math.max(duoRecord.beams,d.beams);
    save('duoRecord',duoRecord);save(stamp,d.plays);duoStats();
    text('message',d.beams>=2?'¡Lo lograron! Abre «Brisa y mis juegos» para ver tu pasaporte.':'¡Partida en dupla registrada!');
    text('send','Pedir otro turno');
  }
}
const key='visits-'+code,prev=load(key,0);
if(score.plays>prev){
window.refreshPlay?.();total+=score.plays-prev;best=Math.max(best,score.best);save(key,score.plays);save('total',total);save('best',best);
stats();text('message','¡Partida registrada! Tu mejor puntaje en esta sala es '+score.best+'.');text('send','Pedir otro turno');
if(best>=20){const p=load('me',saved);p.hat=true;save('me',p);const cur=editor();if(cur)avatar($('model'),{...cur,hat:true})}}
}catch(e){
  if(code!==live)return;
  if(e.message.includes('vencida')){
    clearInterval(jobs);live='';save('lastRoom','');window.closeAlbum?.(code);
    text('message','Sala cerrada. Tu pasaporte sigue aquí. Escanea el nuevo QR para volver a jugar.');
    text('send','Enviar a la pantalla');
  }else text('message','Reconectando con la plaza…');
}}
$('send').onclick=async()=>{
const player=editor();if(!player)return;stopScan();
player.hat=best>=20;save('me',player);
let code=getRoom();if(!/^[A-Z2-9]{6}$/.test(code)){text('message','Ingresa el código de seis caracteres que aparece en la pantalla.');return}
$('send').disabled=true;
try{await api('join',{player,code});live=code;openAlbum(code);text('message','¡Listo, '+player.name+'! Busca tu personaje en la plaza.');text('send','Actualizar mi pase');clearInterval(jobs);jobs=setInterval(update,2600);save('lastRoom',code);await update()}
catch(e){text('message',e.message.includes('Sala')?e.message:'Sin conexión con la estación. Vuelve a intentarlo.')}
finally{$('send').disabled=false}}
if(getRoom()&&load('lastRoom','')===getRoom()){live=getRoom();jobs=setInterval(update,2600);setTimeout(update,80)}
