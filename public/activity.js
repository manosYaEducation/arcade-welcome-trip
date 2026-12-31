(()=>{
 const activity=new Map(),idle=180000;
 function read(id){
 const p=known.get(id),s=activity.get(id);if(!p||!s)return;
 const returned=p.away;p.items=s.items;p.last=s.last||Date.now();p.away=s.left||Date.now()-p.last>idle;
 if(returned&&!p.away&&!crowd.some(a=>a.p===p)){if(crowd.length<18)crowd.push(spawn(p,crowd.length));else crowd[17]=spawn(p,17)}
 refresh()}
 window.readPresence=read;
 function refresh(){
 const ranked=[];
 for(const p of known.values()){
 if(p!==active&&(p.away||(!window.wtPlayers?.includes(p)&&Date.now()-p.last>idle))){
 p.away=true;
 const slot=crowd.findIndex(a=>a.p===p);
 if(slot!==-1)crowd.splice(slot,1);
 const i=waiting.indexOf(p);if(i>=0)waiting.splice(i,1);
 }else ranked.push(p)
 }
 crowd=crowd.filter(a=>!a.p.bot||(settings.demo&&Date.now()-a.p.last<90000));
 if(selected.away||selected.bot&&!crowd.some(a=>a.p===selected))pick(waiting[0]||ranked[0]||hosts[1]);
 if(crowd.length<6)for(const h of hosts)if(!crowd.some(a=>a.p===h)&&crowd.length<6)crowd.push(spawn(h,crowd.length));
 crowd.forEach((a,i)=>{if(a.slot!==i){const to=spawn(a.p,i);Object.assign(a,{slot:i,x:to.x,y:to.y,z:to.z})}});
 apply();
 const points=p=>(p.items?.length||0)*10+(p.best||0);
 ranked.sort((a,b)=>points(b)-points(a)||b.last-a.last);
 const top=ranked.slice(0,3);const label=top.length?'🏆  '+top.map((p,i)=>(i+1)+'º '+p.name+' · '+points(p)).join('     '):'';
 text('leaders',label);$('leaders').title='Mejor puntaje + 10 puntos por cada puesto distinto';
 if(top[0]&&!crowd.some(a=>a.p===top[0])&&crowd.length)crowd[0]=spawn(top[0],0)
 }
 window.refreshRoster=refresh;
 const publish=()=>{if(room&&window.fairStalls)WTlive.publishStalls(fairStalls()).catch(()=>notify('No se pudieron compartir los puestos'))};
 window.addEventListener('roomready',()=>{publish();WTlive.watchActivities((id,s)=>{activity.set(id,s);read(id)})});
 window.addEventListener('stallschange',publish);
 $('closeFair').onclick=async()=>{if(room&&confirm('¿Guardar el cierre en esta estación y eliminar la sala de Firebase? El QR dejará de funcionar. La nueva sala comenzará con cero luces. Descarga el JSON antes de cambiar de equipo.')){try{await WTlive.closeRoom();location.reload()}catch{alert('No se pudo cerrar la sala. Revisa tu conexión.')}}};
 window.addEventListener('turnidle',()=>{
   if(!active)return;
   const lost=active;lost.away=true;
   const index=waiting.indexOf(lost);if(index>=0)waiting.splice(index,1);
   stop();if(lost.host)lost.away=false;
   refresh();notify('Turno liberado por inactividad');
 });
 setInterval(refresh,1400);
})();
