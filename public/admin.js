(() => {
  'use strict';
  document.body.insertAdjacentHTML('beforeend', `
<dialog id="admin" aria-labelledby="adminTitle">
  <div class="ad-head">
    <div><small id="opsMode">ALPHA ARCADE</small><h2 id="adminTitle">Administrar feria</h2></div>
    <button id="adminClose" aria-label="Volver a la plaza">Volver a la plaza ✕</button>
  </div>
  <nav id="adminTabs" aria-label="Administración">
    <button id="tabHome">Resumen</button><button id="tabPeople">Visitantes</button><button id="tabShops">Puestos</button><button id="tabBoard">Mural <b id="postBadge">0</b></button><button id="tabTest">Pruebas</button>
  </nav>
  <div id="adStats"></div>
  <section id="opsHome">
    <div class="ad-card">
      <div class="line"><h3 id="opsName"></h3><button id="editFair">Configurar feria</button></div>
      <div id="opsGoal"></div><progress id="opsMeter" aria-label="Meta de luces"></progress>
      <p id="opsRoom"></p>
    </div>
    <div class="ad-two">
      <div class="ad-card"><h3>Próximo turno</h3><div id="leadPlayer"></div><button id="manageLine">Ver visitantes</button></div>
      <div class="ad-card"><h3>Actividad de la sala</h3><div id="opsLog"></div></div>
    </div>
    <div class="ad-actions"><button id="opsExport" class="secondary">Descargar resumen CSV</button><button id="storySave" class="secondary">Historial JSON</button><button id="opsPin">Bloquear panel</button><button id="opsClose" class="ad-warn">Cerrar sala</button></div>
    <h3>Bitácora de la feria</h3>
      <label>Historial y últimos 10 cierres<select id="storyArchive"><option value="">Jornada actual</option></select></label>
      <p id="storyStatus" role="status"></p><p id="storyPilot"></p><p id="storyLines" style="white-space:pre-line"></p>
      <p>Ingresos móviles y actividad observada por minuto. El historial se guarda en este navegador. El ensayo local se borra al recargar. El JSON es un informe sin datos personales.</p><p>El resumen incluye totales y sellos por puesto. Los apodos, mensajes y cuentas de Instagram quedan fuera.</p>
  </section>
  <section id="opsPeople" hidden>
    <div class="ad-actions"><input type="search" id="visitorSearch" placeholder="Buscar por apodo" aria-label="Buscar por apodo" maxlength="18"><select id="visitorGroup" aria-label="Filtrar visitantes"><option value="all">Todos los pases</option><option value="here">Activos</option><option value="waiting">En fila</option><option value="away">Inactivos</option></select></div>
    <p>El ranking suma tu récord de Cazaluces, 5 puntos por encendido de tu mejor dupla y 10 por puesto distinto. Al pausar un pase, se conserva su historial.</p>
    <div id="visitorList" class="rows"></div><button id="morePeople">Mostrar más</button>
  </section>
  <section id="opsShops" hidden>
    <div class="line"><h3>Puestos de la feria</h3><button id="addStall" class="secondary">＋ Nuevo puesto</button></div>
    <p>Agrega descuentos, objetos y una imagen o video por puesto. Solo se comparten las fichas que están visibles. El material audiovisual se elige en este computador cada vez que se carga la página.</p>
    <div id="opsStalls" class="rows"></div>
  </section>
  <section id="opsBoard" hidden>
    <div class="line"><h3>Mensajes de la feria</h3><button id="hideWall">Pausar mural</button></div>
    <p id="boardAdvice">Antes de publicar, revisa el texto, el apodo y la cuenta de Instagram. Si hay datos sensibles o mensajes ofensivos, descártalos. El visitante puede retirar su saludo.</p>
    <div id="boardQueue" class="rows"></div>
  </section>
  <section id="opsTest" hidden>
    <div class="ad-two" id="practiceLinks">
      <div class="ad-card" id="practiceLocal"><h3>Ensayo local</h3><p>Simula pases, puntajes y saludos en una pestaña aparte, sin escribir en Firebase.</p><a href="?prueba=1#pruebas" target="_blank" rel="noopener">Abrir ensayo local ↗</a></div>
      <div class="ad-card" id="practiceQR"><h3>Ensayo con celular</h3><p>Usa datos móviles y un QR nuevo. Esta sala de prueba usa Firebase y se cierra por separado.</p><a href="?prueba=qr" target="_blank" rel="noopener">Abrir ensayo con QR ↗</a></div>
    </div>
    <div id="localControls" class="ad-card" hidden>
      <div class="line"><h3>Simulador de visitantes</h3><button id="testReset" class="ad-warn">Reiniciar ensayo</button></div>
      <div class="ad-actions"><button id="testSeed" class="secondary">Cargar 6 pases</button><button id="testAdd">＋ Un pase</button><button id="testMass">Completar 500</button></div>
      <div class="ad-two"><label>Personaje de prueba<select id="simVisitor"></select></label><label>Puesto visitado<select id="simStall"></select></label></div>
      <div class="ad-actions"><button id="testStamp">Sumar sello</button><button id="testScore">Partida de 20 luces</button><button id="testLeave">Simular inactividad</button><button id="testReturn">Volver a la plaza</button><button id="testPost">Enviar saludo a revisión</button></div>
      <p id="simResult" role="status">Elige un personaje para probar las acciones. Los 500 pases miden la interfaz, sin abrir 500 conexiones.</p>
    </div>
    <div class="ad-card"><h3>Comprobaciones de esta sesión</h3><div id="opsChecks"></div><p id="opsTestInfo"></p></div>
  </section>
  <div id="opsNote" role="status"></div>
</dialog>
<dialog id="pinDialog" aria-labelledby="pinTitle"><h2 id="pinTitle"></h2><p class="fine">El PIN evita cambios accidentales en esta pestaña. El bloqueo del panel se pierde al recargar.</p><form id="pinForm"><label>PIN de cuatro a ocho dígitos<input id="opsSecret" type="password" pattern="[0-9]{4,8}" maxlength="8" required inputmode="numeric" autocomplete="off"></label><p id="pinStatus" role="status"></p><div class="line"><button type="button" id="pinCancel">Cancelar</button><button id="pinSubmit" class="primary">Confirmar</button></div></form></dialog>
  `);
  $('advice').insertAdjacentHTML('afterend','<div id="wall" hidden><canvas id="wallAvatar" width="92" height="92"></canvas><strong></strong><span></span></div>');
  const admin=$('admin'),wall=$('wall'),mode=trial.local?'ENSAYO LOCAL':trial.qr?'ENSAYO CON QR':'ESTACIÓN';
  const members=()=>[...known.values()],points=window.rosterPoints;
  const news=[], posts=new Map(), approval=new Map(), writing=new Set(), seen=new Map();
  let currentTab='Home',limit=20,paused=false,spot=-1,nextTime=0,lastWall='',logNumber=0,pin='',simIndex=0;
  const element=(kind,s='',cls='')=>{const e=document.createElement(kind);e.className=cls;e.textContent=s;return e};
  const act=(label,run,cls='')=>{const b=element('button',label,cls);b.onclick=run;return b};
  const portrait=p=>{const c=element('canvas');c.width=c.height=90;avatar(c,p);return c};
  const metric=(n,label)=>{const box=element('div');box.append(element('b',n),element('span',label));return box};
  function stats(){
    const all=members(),here=all.filter(p=>!p.away);
    return {all,here,n:all.length,turns:waiting.filter(p=>!p.away&&p!==active).length,
        first:all.filter(p=>p.items?.length).length,route:all.filter(p=>new Set(p.items||[]).size>=2).length,
        pairs:window.wtPairs||0,
      stamps:all.reduce((n,p)=>n+(p.items?.length||0),0),games:all.reduce((n,p)=>n+(p.plays||0),0)+(window.wtPairs||0)};
  }
  function note(s){text('opsNote',s)}
  function addNews(msg,p=null){
    news.unshift({key:'e'+(++logNumber),msg,p});
    if(news.length>8)news.pop();
    nextTime=0
  }
  function watchMilestones(){
    const shops=fairStalls(),arrivals=[],byShop=new Map();
    for(const p of known.values()){
      const old=seen.get(p.id);
      if(!old&&!p.replay)arrivals.push(p);
      if((old||!p.replay)&&(p.plays||0)>(old?.plays||0)){
        if(p.best>=20&&!(old?.best>=20))addNews(p.name+' ganó el pin de estrella en Cazaluces.',p);
        else addNews(p.name+' jugó Cazaluces. Mejor puntaje: '+(p.best||0)+'.',p);
      }
      if((old||!p.replay)&&(p.duoPlays||0)>(old?.duoPlays||0)){
        addNews(p.name+(p.duoLights>=2&&!(old?.duoLights>=2)?' desbloqueó a Brisa en Pásame la luz.':' terminó una partida en dupla.'),p);
      }
      if((old||!p.replay)&&(!p.replay||old?.activityReady))for(const id of p.items||[])if(!old?.items.includes(id))byShop.set(id,(byShop.get(id)||0)+1);
      seen.set(p.id,{plays:p.plays||0,duoPlays:p.duoPlays||0,best:p.best||0,duoLights:p.duoLights||0,items:[...(p.items||[])],activityReady:Array.isArray(p.items)});
    }
    for(const [id,n] of byShop){
      const s=shops.find(s=>s.id===id);
      if(s)addNews(s.name+' · '+(n===1?'¡Se sumó un sello!':n+' sellos nuevos.'));
    }
    if(arrivals.length===1)addNews('¡'+arrivals[0].name+' llegó a la plaza!',arrivals[0]);
    if(arrivals.length>1)addNews('¡Llegaron '+arrivals.length+' personajes a la feria!');
  }
  const canPublish=()=>trial.local||window.WTlive?.connected?.()===true;
  const approved=(id,post)=>approval.get(id)===post.sent;
  function message(id,post){
    const p=known.get(id),s=fairStalls().find(s=>s.id===post.stall);
    return (p?.name||'Visitante')+(s?' en '+s.name:'')+' · '+post.body+(post.ig&&post.allowIG===true?' · @'+post.ig:'')
  }
  function renderWall(force=false){
    if(paused||playing){wall.hidden=true;wall.querySelector('span').textContent='';lastWall='';return}
    const greetings=[];
    if(canPublish())for(const [id,post] of posts){
      const player=known.get(id);
      if(approved(id,post)&&player&&!player.away)greetings.push({key:id+':'+post.sent,msg:message(id,post),p:player,post:true})
    }
    const entries=greetings.concat(news.slice(0,3));
    if(!entries.length){wall.hidden=true;wall.querySelector('span').textContent='';lastWall='';return}
    let entry=entries.find(e=>e.key===lastWall);
    if(force||!entry||Date.now()>=nextTime){
      spot=force?0:(spot+1)%entries.length;entry=entries[spot];nextTime=Date.now()+(entry.post?9500:6000);
    }
    lastWall=entry.key;wall.hidden=false;wall.classList.toggle('post',!!entry.post);
    wall.querySelector('strong').textContent=entry.post?'SALUDOS':'EN LA FERIA';
    wall.querySelector('span').textContent=entry.msg;
    $('wallAvatar').hidden=!entry.p;if(entry.p)avatar($('wallAvatar'),entry.p);
  }
  function boardCount(){
    const n=[...posts].filter(([id,p])=>!approved(id,p)).length;
    text('postBadge',n);$('config').toggleAttribute('data-alert',!!n);
    text('config',(pin?'Bloqueado':'Administrar')+(n?' · '+n:''));
  }
  function updatePost(id,p){
    if(p)posts.set(id,p);else posts.delete(id);
    approval.delete(id);boardCount();renderWall(true);
    if(admin.open&&currentTab==='Board')renderBoard()
  }
  window.addEventListener('roomready',()=>{WTlive.watchPosts(updatePost)});
  async function moderate(id,p,ok){
    if(writing.has(id)||posts.get(id)!==p)return;
    if(!canPublish()){note('Revisa la conexión de la estación e inténtalo de nuevo.');return}
    writing.add(id);renderBoard();
    try{
      if(!trial.local){
        const done=ok?await WTlive.approvePost(id,p.sent):await WTlive.clearPost(id,p.sent);
        if(!done)throw Error('Sin confirmación');
      }
      if(posts.get(id)===p){
        if(ok)approval.set(id,p.sent);else updatePost(id,null)
      }
      note(ok?'Saludo aprobado. Se muestra mientras el pase esté activo y el mural esté encendido.':'Se retiró el saludo.');
    }catch{note('No se pudo confirmar el cambio. Revisa la conexión y si el mensaje sigue vigente.')}
    finally{writing.delete(id);boardCount();renderWall(true);renderBoard()}
  }
  function renderBoard(){
    const list=$('boardQueue');list.replaceChildren();
    if(!posts.size)list.append(element('p','Sin mensajes. Envía un saludo desde el pasaporte o usa el simulador.'));
    for(const [id,p] of [...posts].sort(([i,x],[j,y])=>Number(approved(i,x))-Number(approved(j,y))||y.sent-x.sent)){
      const player=known.get(id),ok=approved(id,p);
      const row=element('div','','ad-row'),body=element('div','','grow');
      const status=ok?(player?.away?'Aprobado · pase inactivo':(paused?'Aprobado · mural en pausa':'Aprobado')):'Pendiente de revisión';
      body.append(element('b',status,'tag'),element('div',message(id,p),'wall-text'));
      if(player)row.append(portrait(player));row.append(body);
      if(!ok){
        const approve=act('Publicar',()=>moderate(id,p,true),'secondary');
        approve.disabled=!player||writing.has(id);row.append(approve)
      }
      const remove=act(ok?'Retirar':'Descartar',()=>moderate(id,p,false),'ad-warn');
      remove.disabled=writing.has(id);row.append(remove);list.append(row);
    }
  }
  $('hideWall').onclick=()=>{paused=!paused;text('hideWall',paused?'Reanudar mural':'Pausar mural');renderWall(true);renderBoard()};
  const settingsButton=$('config').onclick;
  const openSettings=()=>{if(pin)return;settingsButton();$('closeFair').disabled=!room};
  $('editFair').onclick=openSettings;
  $('opsClose').onclick=()=>$('closeFair').click();
  if(!trial.local){
    const grants=document.createElement('button');
    grants.id='opsBrisa';grants.textContent='Entregas de Brisa';
    $('opsClose').before(grants);
    grants.onclick=()=>{
      const r=load('stationPointer',null);
      if(!room||!r||r.code!==room.code)return;
      window.open('entregas.html#'+r.code+(trial.qr?'/qr':''),'_blank','noopener,noreferrer');
    };
  }
  $('adminClose').onclick=()=>admin.close();
  $('manageLine').onclick=()=>switchTab('People');
  $('addStall').onclick=()=>stallDesk.edit();
  $('demoGuests').closest('label').hidden=!trial.local;
  $('opsClose').hidden=trial.local;
  $('closeFair').hidden=trial.local;
  $('opsPin').onclick=()=>requestPin(true);
  function requestPin(create){
    text('pinTitle',create?'Bloquear la administración':'Desbloquear el panel');
    text('pinStatus','');$('opsSecret').value='';$('pinDialog').showModal();$('opsSecret').focus();
    $('pinForm').onsubmit=e=>{
      e.preventDefault();const value=$('opsSecret').value;$('opsSecret').value='';
      if(!create&&value!==pin){text('pinStatus','PIN incorrecto. Inténtalo de nuevo.');return}
      $('pinDialog').close();pin=create?value:'';boardCount();
      if(create)admin.close();else openAdmin()
    }
  }
  $('pinCancel').onclick=()=>$('pinDialog').close();
  function openAdmin(){
    if(playing)return;if(pin){requestPin(false);return}
    if(!$('stHero').hidden)$('stClose').click();
    if(!admin.open)admin.showModal();switchTab('Home')
  }
  $('config').onclick=openAdmin;
  $('quick').onclick=()=>{if(pin){requestPin(false);return}openAdmin();switchTab('Test')};
  text('quick','Probar feria');boardCount();
  if(trial.local||trial.qr){
    text('sceneName',mode);
    document.querySelector('.brand small').textContent=mode;
    document.title=mode+' · Welcome Trip'
  }
  $('practiceLocal').hidden=trial.local;
  $('practiceQR').hidden=trial.qr||location.protocol==='file:';
  $('localControls').hidden=!trial.local;
  if(trial.qr)$('closeFair').onclick=async()=>{
    if(!room||!confirm('¿Cerrar este ensayo y borrar sus datos temporales de Firebase?'))return;
    try{await WTlive.closeRoom();location.replace('?prueba=1#pruebas')}
    catch{note('No se pudo cerrar el ensayo. Revisa tu conexión.')}
  };
  function showSummary(){
    const s=stats();text('opsMode',mode+(room?' · '+room.code:''));
    $('adStats').replaceChildren(metric(s.n,'Pases'),metric(s.here.length,'Activos'),metric(s.games,'Partidas'),metric(s.stamps,'Sellos'));
    text('opsName',settings.name);text('opsGoal',lights+' de '+settings.goal+' luces · '+s.turns+' en fila · '+fairStalls().length+' puestos visibles');
    if(!$('opsRoute')){const node=element('p','');node.id='opsRoute';$('opsGoal').after(node)}
    text('opsRoute','Ruta de la costa · '+s.first+' con sello · '+s.route+' con dos puestos distintos ('+(s.n?Math.round(100*s.route/s.n)+' % del total':'sin pases')+') · '+s.pairs+' partidas entre dos visitantes aquí');
    WTstory.render();
    $('opsMeter').max=settings.goal;$('opsMeter').value=lights;$('opsClose').disabled=!room;
    text('opsRoom',trial.local?'Ensayo sin conexión a Firebase. Se borra al recargar.':(room?'Sala '+room.code+' · '+$('status').textContent+' · Guarda el informe antes del cierre definitivo.':$('status').textContent));
    const p=waiting.find(t=>!t.away)||selected;
    $('leadPlayer').replaceChildren(portrait(p),element('b',p.name),element('span',waiting.includes(p)?'En fila':'Seleccionado','row-sub'));
    $('opsLog').replaceChildren(...(news.length?news.slice(0,3).map(x=>element('p',x.msg)):[element('p','Aquí verás las llegadas, los sellos y los logros de la jornada.')]));
    const checks=[['Pase recibido',s.n>0],['Partida registrada',s.games>0],['Sello obtenido',s.stamps>0],['Pin desbloqueado',s.all.some(p=>p.best>=20)],['Saludo aprobado',approval.size>0],['Meta cumplida',lights>=settings.goal]];
    $('opsChecks').replaceChildren(...checks.map(([title,ok])=>element('div',(ok?'✓ ':'○ ')+title,ok?'pass-ok':'')));
    text('opsTestInfo',trial.qr?'Escanea el QR con datos móviles. Envía tu personaje, juega y revisa el récord en el pasaporte. Al terminar, cierra la sala desde Resumen.':trial.local?'Cada sello suma 10 puntos una sola vez. Al simular inactividad el pase sale del ranking y conserva su récord.':'Elige un ensayo para probar la experiencia sin cambiar los resultados de esta sala.');
  }
  function setAway(p,away){
    if(away)p.away=true;
    else {p.away=false;p.last=Date.now();if(!crowd.some(a=>a.p===p)){if(crowd.length<18)crowd.push(spawn(p,crowd.length));else crowd[17]=spawn(p,17)}}
    refreshRoster();renderWall(true)
  }
  function renderPeople(){
    const q=$('visitorSearch').value.toLocaleLowerCase('es-CL'),filter=$('visitorGroup').value;
    const list=$('visitorList'),all=members().filter(p=>p.name.toLocaleLowerCase('es-CL').includes(q)&&
      (filter==='all'||filter==='here'&&!p.away||filter==='away'&&p.away||filter==='waiting'&&waiting.includes(p)));
    all.sort((a,b)=>Number(a.away)-Number(b.away)||points(b)-points(a)||b.last-a.last);
    list.replaceChildren();$('morePeople').hidden=limit>=all.length;
    if(!all.length)list.append(element('p','No hay pases que coincidan con este filtro.'));
    for(const p of all.slice(0,limit)){
      const row=element('div','','ad-row'),body=element('div','','grow'),pos=waiting.indexOf(p);
      body.append(element('b',p.name+' · '+points(p)+' pts'),
        element('span',(p.away?'Inactivo':pos<0?'Activo':'Turno '+(pos+1))+' · '+(p.remote?'Celular':'Local')+' · '+rounds((p.plays||0)+(p.duoPlays||0))+' · Sellos '+(p.items?.length||0),'row-sub'));
      row.append(portrait(p),body);
      if(!p.away){
        row.append(act('Dar turno',()=>{
          if(p.away)return;
          if(!crowd.some(a=>a.p===p))crowd[0]=spawn(p,0);
          pick(p);admin.close();$('play').click()
        },'secondary'));
        row.append(act('Pausar',()=>{setAway(p,true);renderPeople();showSummary()}))
      }else if(!p.remote)row.append(act('Reactivar',()=>{setAway(p,false);renderPeople();showSummary()}));
      list.append(row)
    }
  }
  $('morePeople').onclick=()=>{limit+=20;renderPeople()};
  $('visitorSearch').oninput=$('visitorGroup').onchange=()=>{limit=20;renderPeople()};
  function renderStalls(){
    const list=$('opsStalls'),items=stallDesk.list();
    $('addStall').disabled=items.length>=24;list.replaceChildren();
    if(!items.length)list.append(element('p','Crea un puesto para empezar a recibir visitas.'));
    for(const s of items){
      const row=element('div','','ad-row'),body=element('div','','grow');
      const n=members().filter(p=>p.items?.includes(s.id)).length;
      body.append(element('b',s.name+' · '+n+(n===1?' sello':' sellos')),
        element('span',(s.enabled?'Visible':'En pausa')+' · '+s.id+(s.media?' · Con archivo':'')+(s.item?' · '+s.item:''),'row-sub'));
      row.append(body,act('Editar',()=>stallDesk.edit(s.id)));
      if(s.enabled)row.append(act('Ver en pantalla',()=>{admin.close();stallDesk.present(s.id)},'secondary'));
      list.append(row)
    }
  }
  $('storyArchive').onchange=()=>WTstory.render();
  $('storySave').onclick=()=>WTstory.download();
  const reviewPilot=document.createElement('button');
  reviewPilot.id='opsPilot';reviewPilot.className='secondary';reviewPilot.textContent='Medir el piloto';
  $('storySave').after(reviewPilot);
  reviewPilot.onclick=()=>window.open('piloto.html','_blank','noopener,noreferrer');
  $('opsExport').onclick=()=>{
    const s=stats(),rows=[['Indicador','Cantidad'],['Pases',s.n],['Activos',s.here.length],['En fila',s.turns],['Partidas de visitantes',s.games],['Sellos',s.stamps],['Luces de la feria',lights],['Meta de luces',settings.goal],['Pases que jugaron',s.all.filter(p=>p.plays||p.duoPlays).length]];
    rows.push(['Pases de dupla confirmados',s.all.filter(p=>p.duoPlays).length],['Pases con Brisa habilitada en la demo',s.all.filter(p=>p.best>=10||p.duoLights>=2).length],['Ensayo fuera del piloto',trial.local||trial.qr?1:0]);
    rows.push(['Pases con al menos un sello',s.first],['Pases con dos o más puestos distintos',s.route],['Porcentaje del total con dos puestos distintos',s.n?Math.round(100*s.route/s.n):''],['Partidas completas en esta estación entre dos visitantes',s.pairs]);
    for(const b of stallDesk.list())rows.push(['Sellos puesto '+b.id,s.all.filter(p=>p.items?.includes(b.id)).length]);
    const csv='\ufeff'+rows.map(r=>r.join(';')).join('\r\n'),file=new Blob([csv],{type:'text/csv;charset=utf-8;'});
    const link=element('a');link.href=URL.createObjectURL(file);
    link.download='welcome-trip-'+(trial.local||trial.qr?'ensayo':'feria')+'-'+(room?.code||'local')+'.csv';
    link.click();setTimeout(()=>URL.revokeObjectURL(link.href),3000)
  };
  function updateSelectors(){
    const sel=$('simVisitor'),before=sel.value,st=$('simStall'),past=st.value;
    sel.replaceChildren(...members().map(p=>new Option(p.name,p.id)));
    if(known.has(before))sel.value=before;
    const stalls=fairStalls();st.replaceChildren(...stalls.map(s=>new Option(s.name,s.id)));
    if(stalls.some(s=>s.id===past))st.value=past;
    if(!stalls.length)st.add(new Option('Sin puestos activos',''));
    controls()
  }
  function controls(){
    const p=known.get($('simVisitor').value);
    for(const key of ['testStamp','testLeave','testScore','testPost'])$(key).disabled=!p||p.away;
    if(!$('simStall').value)$('testStamp').disabled=true;
    $('testReturn').disabled=!p?.away;
    $('testMass').disabled=known.size>=500
  }
  $('simVisitor').onchange=$('simStall').onchange=controls;
  function simulate(fn){
    return ()=>{
      if(!trial.local||room||playing)return;
      let p=known.get($('simVisitor').value);
      const result=fn(p,$('simStall').value);
      if(result)text('simResult',result);
      refreshRoster();watchMilestones();showSummary();controls();renderWall(true)
    }
  }
  function addPeople(n,withScores){
    const labels=['Rayén','Faro','Luna','Cóndor','Paz','Lautaro','Kiwi','Copo','Pipo'];
    let p;
    for(let i=0;i<n;i++){
      const k=simIndex++;p=hero(k%6);p.name=labels[k%labels.length]+' '+(k+1);
      p.outfit=k%4;p.lookCode=(k%3)*11111;
      if(withScores){p.best=2+(k*7)%18;p.plays=1;lights+=p.best}
      enter(p,false)
    }
    updateSelectors();if(p){$('simVisitor').value=p.id;pick(p)}
    return n===1?'Se agregó un pase. Prueba un sello o una partida.':'Se agregaron '+n+' pases locales. No se abrió ninguna conexión adicional.'
  }
  $('testSeed').onclick=simulate(()=>addPeople(6,true));
  $('testAdd').onclick=simulate(()=>addPeople(1,false));
  $('testMass').onclick=simulate(()=>addPeople(Math.max(0,500-known.size),false));
  $('testScore').onclick=simulate(p=>{if(!p||p.away)return;recordRound(p,20);pick(p);return p.name+' ganó el pin de estrella y aportó 20 luces.'});
  $('testStamp').onclick=simulate((p,id)=>{
    if(!p||!id||p.away)return;
    if(p.items?.includes(id)){return 'Ese puesto ya entregó su sello. El puntaje no cambia.'}
    p.items=[...(p.items||[]),id];p.last=Date.now();return 'Sello registrado. '+p.name+' suma 10 puntos al ranking.'
  });
  $('testLeave').onclick=simulate(p=>{if(!p)return;setAway(p,true);return p.name+' quedó inactivo. El total de pases se mantiene.'});
  $('testReturn').onclick=simulate(p=>{if(!p)return;setAway(p,false);return p.name+' volvió con el mismo pase.'});
  $('testPost').onclick=simulate((p,id)=>{
    if(!p||p.away)return;
    updatePost(p.id,{body:'¡Hola! ¿Quién se suma a encender el faro?',ig:'',allowIG:false,stall:p.items?.includes(id)?id:'',sent:Date.now()});
    return 'Saludo pendiente. Abre Mural para revisarlo antes de mostrarlo.'
  });
  $('testReset').onclick=simulate(()=>{
    if(!confirm('¿Borrar los pases, mensajes y puntajes de este ensayo local? Las fichas de puestos se conservan.'))return;
    known.clear();waiting.length=0;recent.length=0;seen.clear();news.length=0;posts.clear();approval.clear();simIndex=0;
    WTstory.resetTrial();
    crowd=hosts.map((h,i)=>{h.best=0;h.plays=0;h.hat=false;return spawn(h,i)});
    lights=0;served=hosts.length;arrival=0;pick(hosts[1]);updateSelectors();boardCount();return 'Ensayo reiniciado. Los datos de la feria siguen intactos.'
  });
  const views=['Home','People','Shops','Board','Test'];
  function switchTab(name){
    currentTab=name;note('');showSummary();
    for(const view of views){
      $('ops'+view).hidden=view!==name;$('tab'+view).setAttribute('aria-pressed',String(view===name));
    }
    if(name==='People')renderPeople();
    if(name==='Test'&&trial.local)updateSelectors();
    if(name==='Shops')renderStalls();
    if(name==='Board')renderBoard();
    admin.scrollTop=0
  }
  for(const name of views)$('tab'+name).onclick=()=>switchTab(name);
  window.addEventListener('stallschange',()=>{showSummary();renderStalls();updateSelectors();renderWall(true)});
  $('settings').addEventListener('close',showSummary);
  let snapshot='';
  setInterval(()=>{
    watchMilestones();renderWall();
    if(!admin.open)return;
    showSummary();
      const fingerprint=members().map(p=>[p.id,p.away,p.name,p.lookCode,p.plays,p.duoPlays,p.items?.length,waiting.includes(p)].join('/')).join('|');
    if(snapshot!==fingerprint){
      snapshot=fingerprint;
      if(currentTab==='People')renderPeople();if(currentTab==='Shops')renderStalls();if(currentTab==='Board')renderBoard();
    }
  },1100);
  if(trial.local&&location.hash==='#pruebas'){openAdmin();switchTab('Test')}
})();
