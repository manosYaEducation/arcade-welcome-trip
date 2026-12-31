(()=>{
let activeCode='',closed=[],stalls=[],claimed=[],touch=Date.now(),sent=0,hidden=0;
const pending=new URLSearchParams(location.search).get('stall');
function status(s){text('offer',s)}
function show(id){
 $('shopCode').value=id;const shop=stalls.find(o=>o.id===id);
 if(shop)status([shop.name,shop.offer,shop.item].filter(Boolean).join(' · '));
 if(activeCode)$('collectBox').scrollIntoView({behavior:'smooth',block:'nearest'})}
window.showStall=show;
function draw(){
 text('album','★ '+claimed.length+(claimed.length===1?' sello · ':' sellos · ')+(10*claimed.length)+' pts de colección');
 const box=$('shops');box.replaceChildren();
 for(const shop of stalls){
 const item=document.createElement('article');const yes=claimed.includes(shop.id);
 const title=document.createElement('b');title.textContent=(yes?'✓ ':'◇ ')+shop.name;
 const detail=document.createElement('p');detail.textContent=[shop.description,shop.offer?'Beneficio · '+shop.offer:'',shop.item?'Objeto · '+shop.item:''].filter(Boolean).join('  ');
 item.append(title,detail);if(yes)item.classList.add('won');box.append(item)
 }
 const all=load('souvenirs',{});for(const s of stalls)if(claimed.includes(s.id))all[activeCode+'-'+s.id]={name:s.name,item:s.item};save('souvenirs',all);
 const others=Object.keys(all).filter(k=>!k.startsWith(activeCode+'-'));
 if(others.length){let old=document.createElement('p');old.textContent='De otras salas · '+others.map(k=>all[k].item||all[k].name).join(', ');box.append(old)}
}
function away(user){
 if(!activeCode)return;
 const previous=activeCode;activeCode='';closed.forEach(f=>f());closed=[];window.pausedPass=true;stopScan();$('collectBox').hidden=true;
 text('send','Volver a la feria');text('message',user?'Saliste de la plaza. Conservás tus marcas.':'Pase en pausa por inactividad. Conservás tus marcas.');
 const pause=()=>{if(!activeCode&&window.pausedPass)WTlive.offline()};
 if(user)WTlive.leave(previous).catch(()=>{}).finally(pause);else pause();
}
window.openAlbum=code=>{
 if(activeCode===code)return;
 closed.forEach(f=>f());activeCode=code;window.pausedPass=false;touch=sent=Date.now();hidden=0;
 $('collectBox').hidden=false;stalls=[];claimed=[];draw();
 status('Leé el QR del puesto o ingresá su código. Los descuentos son informativos.');
 closed=[WTlive.watchStalls(code,s=>{stalls=s;draw();if(pending&&s.length)show(pending)}),WTlive.watchMine(code,a=>{claimed=a.items;draw()})]
}
$('leave').onclick=()=>away(true);
$('collect').onclick=async()=>{
 const id=$('shopCode').value.toUpperCase().trim(),s=stalls.find(o=>o.id===id);
 if(!s){status('Ingresá el código de un puesto de esta feria.');return}
 if(claimed.includes(id)){status('Ya tenés este sello.');return}
 $('collect').disabled=true;
 try{await WTlive.collect(activeCode,id);status('¡Sello conseguido! '+(s.item||s.name)+' · +10 puntos');$('shopCode').value=''}
 catch{status('No se confirmó el sello. Revisá el código y la conexión.')}finally{$('collect').disabled=false}
};
function action(){touch=Date.now();if(activeCode&&touch-sent>25000&&!document.hidden){sent=touch;WTlive.touch(activeCode).catch(()=>{})}}
window.refreshPlay=action;
for(const type of ['pointerdown','keydown','scroll'])window.addEventListener(type,action,{passive:true});
document.addEventListener('visibilitychange',()=>{if(document.hidden){hidden=Date.now();stopScan()}else{if(Date.now()-touch>=180000)away(false);hidden=0}});
setInterval(()=>{if(Date.now()-touch>=180000||hidden&&Date.now()-hidden>=60000)away(false)},5000);
})();

