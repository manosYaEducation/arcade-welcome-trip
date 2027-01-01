// Bitácora del operador. Guarda totales por minuto y nunca la nómina.
(() => {
  const fields=['pases','jugadoresCaza','partidasCaza','duplas','sellos','rutas','recuperaciones',
    'jugadoresDupla','duplasMoviles','primerPase15s','completos','habilitadosBrisa'];
  const labels=['ingresos','pases que jugaron Cazaluces','partidas de Cazaluces','partidas en dupla','sellos','rutas de dos puestos','recuperaciones',
    'pases que jugaron en dupla','rondas con dos pases móviles','primer pase en 15 s','pases que terminaron un juego','pases que habilitaron a Brisa'];
  const count=n=>Number.isSafeInteger(n)&&n>=0?n:0;
  const clean=row=>Object.fromEntries(fields.map(k=>[k,count(row?.[k])]));
  let data,sealed=false,warning=false;
  function write(key,value){
    try{trial.write(key,JSON.stringify(value));return true}
    catch{warning=true;return false}
  }
  function archives(){
    const a=load('storyClosed',[]);
    return Array.isArray(a)?a.filter(x=>x?.fin&&Array.isArray(x.minutos)).slice(0,10):[];
  }
  const time=ms=>new Date(ms).toLocaleString('es-CL',{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'});
  function begin(){
    const inicio=room?.until?room.until-43200000:Date.now();
    const prev=load('storyNow',null);
    const resume=room?.recovered&&prev?.inicio===inicio&&Array.isArray(prev.minutos);
    data=resume?prev:{version:2,modo:trial.qr||trial.local?'ensayo':'feria',inicio,fin:null,totales:clean(),minutos:[]};
    if(resume)window.wtPairs=count(data.totales.duplas);
    else if(prev?.inicio&&Array.isArray(prev.minutos)&&prev.inicio+43200000<=Date.now()){
      write('storyClosed',[{...prev,fin:prev.inicio+43200000,vencida:true},...archives()].slice(0,10));
    }
    if(data.version!==2){data.version=2;data.parcial=true}
    sample(!!room?.recovered);
    write('storyNow',data);
  }
  function sample(recovered=false){
    if(!data||sealed)return;
    const people=[...known.values()].filter(p=>trial.local||p.remote);
    const pairs=Math.floor(people.reduce((n,p)=>n+count(p.duoPlays),0)/2);
    const quick=Math.floor(people.reduce((n,p)=>n+count(p.duoQuick),0)/2);
    window.wtPairs=Math.max(count(window.wtPairs),pairs);
    const values=[people.length,people.filter(p=>p.plays).length,
      people.reduce((n,p)=>n+count(p.plays),0),window.wtPairs,
      people.reduce((n,p)=>n+(p.items?.length||0),0),people.filter(p=>p.items?.length>=2).length,
      count(data.totales.recuperaciones)+(recovered===true?1:0),
      people.filter(p=>p.duoPlays).length,pairs,quick,people.filter(p=>p.plays||p.duoPlays).length,
      people.filter(p=>p.best>=10||p.duoLights>=2).length];
    const minute=Math.max(0,Math.min(720,Math.floor((Date.now()-data.inicio)/60000)));
    let changed=false;
    fields.forEach((k,i)=>{
      const delta=values[i]-count(data.totales[k]);
      if(delta<=0)return;
      let row=data.minutos.at(-1);
      if(!row||minute>row.minuto){row={minuto:minute};data.minutos.push(row)}
      row[k]=count(row[k])+delta;data.totales[k]=values[i];changed=true;
    });
    if(changed)write('storyNow',data);
  }
  function seal(){
    if(!data||sealed)return;
    sample();data.fin=Date.now();sealed=true;
    if(write('storyClosed',[data,...archives()].slice(0,10)))write('storyNow',null);
    else download();
    save('lights',0);
  }
  function render(){
    if(!$('storyStatus'))return;
    const a=archives(),list=$('storyArchive');
    if(list.options.length!==a.length+1){
      list.replaceChildren(new Option('Jornada actual',''));
      a.forEach((x,i)=>list.add(new Option((x.vencida?'Vencida ':'Cierre ')+time(x.fin)+' · '+count(x.totales?.pases)+' pases',String(i))));
    }
    const x=list.value===''?data:a[Number(list.value)];
    $('storySave').disabled=!x;
    if(!x){text('storyStatus','Esperando la apertura de la sala.');text('storyPilot','');return}
    const t=clean(x.totales);
    text('storyStatus',(warning?'Sin espacio local. Exporta ahora. ':'')+
      (x.modo==='ensayo'?'Ensayo · ':'')+'Inicio '+time(x.inicio)+(x.fin?' · Fin '+time(x.fin):'')+
      ' · '+t.pases+' pases · '+t.jugadoresCaza+' jugaron Cazaluces · '+t.duplas+' duplas completas · '+t.sellos+' sellos');
    text('storyPilot',x.version!==2?'Este cierre es anterior a las métricas del piloto.':
      (x.parcial?'Historial parcial · ':'')+(x.modo==='ensayo'?'Ensayo fuera del piloto · ':'Meta del piloto · ')+
      t.completos+(x.modo==='ensayo'?'':' de 50')+' pases terminaron al menos un juego · '+
      t.habilitadosBrisa+' habilitaron a Brisa en la demo · '+t.primerPase15s+' de '+t.duplasMoviles+
      ' duplas móviles pasaron la luz en los primeros 15 s. Esta bitácora no verifica canjes en Fuji ni retornos.');
    text('storyLines',x.minutos.slice(-6).reverse().map(row=>time(x.inicio+row.minuto*60000)+' · '+
      fields.map((k,i)=>count(row[k])?row[k]+' '+labels[i]:'').filter(Boolean).join(' · ')).join('\n')||'Todavía no hay actividad.');
  }
  function download(){
    sample();
    const value=$('storyArchive').value,x=value===''?data:archives()[Number(value)];
    if(!x)return;
    const report={version:x.version===2?2:1,parcial:!!x.parcial||x.version!==2,modo:x.modo==='ensayo'?'ensayo':'feria',inicio:new Date(x.inicio).toISOString(),fin:x.fin?new Date(x.fin).toISOString():null,
      vencida:!!x.vencida,corte:new Date().toISOString(),totales:clean(x.totales),minutos:x.minutos.map(r=>({minuto:count(r.minuto),...clean(r)}))};
    const a=document.createElement('a');
    a.download='welcome-trip-'+report.modo+'-'+(x.fin?'cierre':'avance')+'-'+x.inicio+'.json';
    a.href=URL.createObjectURL(new Blob([JSON.stringify(report,null,2)],{type:'application/json'}));a.click();
    setTimeout(()=>URL.revokeObjectURL(a.href),3000);
  }
  function prepare(){
    sample();
    if(!data)return true;
    if(write('storyNow',data))return true;
    return confirm('El navegador no puede guardar la bitácora. ¿Cerrar de todas maneras? Se intentará descargar el JSON.');
  }
  function resetTrial(){
    if(!trial.local)return;
    sealed=false;warning=false;window.wtPairs=0;
    write('storyNow',null);write('storyClosed',[]);begin();render();
  }
  window.WTstory={sample,seal,download,render,prepare,resetTrial};
  window.addEventListener('roomready',begin);
  if(trial.local)window.addEventListener('DOMContentLoaded',begin);
  window.addEventListener('pagehide',()=>sample());
  setInterval(()=>{sample();if($('admin')?.open)render()},1800);
})();
