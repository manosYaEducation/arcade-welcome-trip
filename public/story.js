// Bitácora del operador. Guarda totales por minuto y nunca la nómina.
(() => {
  const fields=['pases','jugadoresCaza','partidasCaza','duplas','sellos','rutas','recuperaciones'];
  const labels=['ingresos','pases que jugaron Cazaluces','partidas de Cazaluces','partidas en dupla','sellos','rutas de dos puestos','recuperaciones'];
  const count=n=>Number.isSafeInteger(n)&&n>=0?n:0;
  const clean=row=>Object.fromEntries(fields.map(k=>[k,count(row?.[k])]));
  let data, sealed=false, pending=0, failed=false, warning=false;
  const queue=[];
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
    data=resume?prev:{version:1,modo:trial.qr||trial.local?'ensayo':'feria',inicio,fin:null,totales:clean(),minutos:[]};
    if(resume)window.wtPairs=count(data.totales.duplas);
    else if(prev?.inicio&&Array.isArray(prev.minutos)&&prev.inicio+43200000<=Date.now()){
      write('storyClosed',[{...prev,fin:prev.inicio+43200000,vencida:true},...archives()].slice(0,10));
    }
    sample(!!room?.recovered);
    write('storyNow',data);
  }
  function sample(recovered=false){
    if(!data||sealed)return;
    const people=[...known.values()].filter(p=>trial.local||p.remote);
    const values=[people.length,people.filter(p=>p.plays).length,
      people.reduce((n,p)=>n+count(p.plays),0),count(window.wtPairs),
      people.reduce((n,p)=>n+(p.items?.length||0),0),people.filter(p=>p.items?.length>=2).length,
      count(data.totales.recuperaciones)+(recovered===true?1:0)];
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
  function pump(){
    while(pending<6&&queue.length){
      const id=queue.shift();pending++;
      WTlive.previousScore(id).then(s=>{
        const p=known.get(id);if(!p||!s)return;
        p.best=Math.max(count(p.best),count(s.best));p.plays=Math.max(count(p.plays),count(s.plays));
        p.hat=p.hat||p.best>=20;
        if(selected===p)pick(p);
      }).catch(()=>{failed=true}).finally(()=>{pending--;pump()});
    }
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
    if(!x){text('storyStatus','Esperando la apertura de la sala.');return}
    const t=clean(x.totales);
    text('storyStatus',(warning?'Sin espacio local. Exporta ahora. ':'')+
      (pending?'Recuperando puntajes… ':failed?'Algunos puntajes no se recuperaron. ':'')+
      (x.modo==='ensayo'?'Ensayo · ':'')+'Inicio '+time(x.inicio)+(x.fin?' · Fin '+time(x.fin):'')+
      ' · '+t.pases+' pases · '+t.jugadoresCaza+' jugaron Cazaluces · '+t.duplas+' duplas completas · '+t.sellos+' sellos');
    text('storyLines',x.minutos.slice(-6).reverse().map(row=>time(x.inicio+row.minuto*60000)+' · '+
      fields.map((k,i)=>count(row[k])?row[k]+' '+labels[i]:'').filter(Boolean).join(' · ')).join('\n')||'Todavía no hay actividad.');
  }
  function download(){
    sample();
    const value=$('storyArchive').value,x=value===''?data:archives()[Number(value)];
    if(!x)return;
    const report={version:1,modo:x.modo==='ensayo'?'ensayo':'feria',inicio:new Date(x.inicio).toISOString(),fin:x.fin?new Date(x.fin).toISOString():null,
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
  window.WTstory={sample,seal,download,render,prepare,restore(id){queue.push(id);pump()}};
  window.addEventListener('roomready',begin);
  if(trial.local)window.addEventListener('DOMContentLoaded',begin);
  window.addEventListener('pagehide',()=>sample());
  setInterval(()=>{sample();if($('admin')?.open)render()},1800);
})();
