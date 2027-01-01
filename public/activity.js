(()=>{
 const activity=new Map(),idle=180000;
 let queued=false;
 function read(id,batch=false){
 const p=known.get(id),s=activity.get(id);if(!p||!s)return;
 const returned=p.away;p.items=s.items;p.last=s.last||Date.now();p.away=s.left||Date.now()-p.last>idle;
 if(returned&&!p.away&&!crowd.some(a=>a.p===p)){if(crowd.length<18)crowd.push(spawn(p,crowd.length));else crowd[17]=spawn(p,17)}
 if(!batch&&!queued){
   queued=true;
   queueMicrotask(()=>{queued=false;refresh()});
 }}
 window.readPresence=read;
 const points=p=>(p.items?.length||0)*10+(p.best||0)+5*(p.duoLights||0);
 window.rosterPoints=points;
 function refresh(){
 const ranked=[];
 for(const p of known.values()){
 if(p!==active&&(p.away||(!window.wtPlayers?.includes(p)&&Date.now()-p.last>idle))){
 p.away=true;
 }else ranked.push(p)
 }
 const present=new Set(ranked);
 const queue=waiting.filter(p=>present.has(p));
 if(queue.length!==waiting.length){waiting.length=0;for(const p of queue)waiting.push(p)}
 crowd=crowd.filter(a=>a.p.bot?(settings.demo&&Date.now()-a.p.last<90000):a.p.host||present.has(a.p));
 if(selected.away||selected.bot&&!crowd.some(a=>a.p===selected))pick(waiting[0]||ranked[0]||hosts[1]);
 ranked.sort((a,b)=>points(b)-points(a)||b.last-a.last);
 const top=ranked.slice(0,3),visible=new Set(crowd.map(a=>a.p));
 // Al reabrir pueden llegar al final del lote decenas de pases que ya se retiraron.
 // Rellena espacios con participantes activos antes de mostrar anfitriones.
 for(const p of ranked){
   if(visible.has(p))continue;
   let slot=crowd.length;
   if(slot>=18){
     slot=crowd.findIndex(a=>a.p.host||a.p.bot);
     if(slot<0&&top.includes(p))slot=crowd.findIndex(a=>a.p!==selected&&!top.includes(a.p));
     if(slot<0)break;
     visible.delete(crowd[slot].p);
   }
   crowd[slot]=spawn(p,slot);visible.add(p);
 }
 if(crowd.length<6)for(const h of hosts)if(!crowd.some(a=>a.p===h)&&crowd.length<6)crowd.push(spawn(h,crowd.length));
 crowd.forEach((a,i)=>{if(a.slot!==i){const to=spawn(a.p,i);Object.assign(a,{slot:i,x:to.x,y:to.y,z:to.z})}});
 apply();
 const label=top.length?'🏆  '+top.map((p,i)=>(i+1)+'º '+p.name+' · '+points(p)).join('     '):'';
 text('leaders',label);$('leaders').title='Récord de Cazaluces + 5 por encendido de tu mejor dupla + 10 por puesto distinto';
 }
 window.refreshRoster=refresh;
 const publish=()=>{if(room&&window.fairStalls)WTlive.publishStalls(fairStalls()).catch(()=>notify('No se pudieron compartir los puestos'))};
 window.addEventListener('roomready',()=>{publish();WTlive.watchActivities((id,s)=>{activity.set(id,s);read(id)})});
 window.addEventListener('stallschange',publish);
 $('closeFair').onclick=async()=>{if(room&&confirm('¿Guardar el cierre en esta estación y eliminar la sala de Firebase? El QR dejará de funcionar. La nueva sala comenzará con cero luces. Descarga el JSON antes de cambiar de equipo.')){try{await WTlive.closeRoom();location.reload()}catch(e){alert(e.message.startsWith('Espera')?e.message:'No se pudo cerrar la sala. Revisa tu conexión.')}}};
 window.addEventListener('turnidle',()=>{
   if(!active)return;
   const lost=active;lost.away=true;
   const index=waiting.indexOf(lost);if(index>=0)waiting.splice(index,1);
   stop();if(lost.host)lost.away=false;
   refresh();notify('Turno liberado por inactividad');
 });
 setInterval(refresh,1400);
})();
