/*
 * Firebase Hosting + Realtime Database · sala de prueba.
 * Activar el acceso anónimo, crear la base en modo bloqueado y publicar las
 * reglas de este directorio. En las dos páginas cargar este archivo después
 * de edit.js y antes de plaza.js o phone.js. Configuración web pública por
 * /__/firebase/init.json o window.FIREBASE_CONFIG. Nunca usar claves privadas.
 */
(() => {
  'use strict';
  if (location.protocol === 'file:' || trial.local) return;
  const SDK = 'https://www.gstatic.com/firebasejs/12.6.0/';
  const TTL = 12 * 60 * 60 * 1000;
  const expired = () => new Error('Sala inexistente o vencida');
  const registry = trial.qr ? 'awt:ensayo:rooms' : 'awt:preview:rooms';
  let connection, station, passport, current;
  const checked = code => {
    if (!/^[A-Z2-9]{6}$/.test(code || '')) throw expired();
    return code;
  };
  function codeForRoom() {
    const letters = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    return Array.from(crypto.getRandomValues(new Uint8Array(6)), b => letters[b % letters.length]).join('');
  }
  async function setup() {
    const config = window.FIREBASE_CONFIG || await fetch('/__/firebase/init.json', {cache:'no-store'}).then(r => {
      if (!r.ok) throw Error('Falta la configuración web de Firebase');
      return r.json();
    });
    if (!config.apiKey || !config.databaseURL) throw Error('Configura una aplicación web y Realtime Database en Firebase');
    const [appSDK,authSDK,R] = await Promise.all(['app','auth','database'].map(part => import(SDK+'firebase-'+part+'.js')));
    const app = appSDK.initializeApp(config,trial.qr?'welcome-trip-ensayo':'welcome-trip');
    const auth = authSDK.getAuth(app);
    await auth.authStateReady();
    const user = auth.currentUser || (await authSDK.signInAnonymously(auth)).user;
    const db = R.getDatabase(app);
    const client = {db,R, user:user.uid, at:path=>R.ref(db,path), online:null};
    R.onValue(client.at('.info/connected'), snap=>{client.online=snap.val()===true});
    current=client;
    return client;
  }
  function forget(client,code) {
    client.R.remove(client.at('rooms/'+code)).then(()=>{
      try {
        const rooms=JSON.parse(localStorage.getItem(registry)||'{}');
        delete rooms[code];
        localStorage.setItem(registry,JSON.stringify(rooms));
      } catch {}
    }).catch(()=>{});
  }
  function retain(client,code,until) {
    // La caducidad de permisos se controla en las reglas con el reloj del
    // servidor. La limpieza física desde la estación es de mejor esfuerzo.
    try {
      const rooms=JSON.parse(localStorage.getItem(registry)||'{}');
      rooms[code]=until;
      localStorage.setItem(registry,JSON.stringify(rooms));
      for (const [id,time] of Object.entries(rooms)) {
        if (/^[A-Z2-9]{6}$/.test(id) && time<=Date.now()) forget(client,id);
      }
    } catch {}
    setTimeout(()=>forget(client,code),Math.max(0,until-Date.now()));
  }
  async function createRoom(client) {
    const {R,user,at}=client;
    let code,until=Date.now()+TTL,recovered=false;
    const last=load('stationPointer',null);
    if(last&&/^[A-Z2-9]{6}$/.test(last.code)){
      try {
        const meta=(await R.get(at('rooms/'+last.code+'/meta'))).val();
        if(meta?.owner===user && meta.born===last.born && meta.born+TTL>Date.now()){
          code=last.code;until=meta.born+TTL;recovered=true;
        }
      }catch(e){
        if(!/permission.denied/i.test(e.code||e.message))throw e;
      }
    }
    for (let attempt=0;!recovered&&attempt<3;attempt++) {
      code=codeForRoom();
      try {
        await R.set(at('rooms/'+code+'/meta'),{owner:user,born:R.serverTimestamp()});
        until=(await R.get(at('rooms/'+code+'/meta/born'))).val()+TTL;
        break;
      } catch (error) {
        if (attempt===2 || error.code!=='PERMISSION_DENIED') throw error;
      }
    }
    save('stationPointer',{code,born:until-TTL});
    const opened=Date.now();
    const state={code,pending:new Map(),seen:new Map(),until,error:null,writing:new Set()};
    // Al reabrir, dos lecturas privadas de la estación reemplazan una consulta por pase.
    // Si falla una lectura, conservamos el puntero para poder reintentar en la misma sala.
    const [scores,duos]=recovered?await Promise.all(['scores','duoPasses'].map(async group=>
      (await R.get(at('rooms/'+code+'/'+group))).val()||{})):[{},{}];
    station=state;
    retain(client,code,state.until);
    const receive=snapshot=>{
      const id=snapshot.key;
      const {name,kind,outfit,pet,hat,lookCode=0,sent}=snapshot.val();
      if (state.seen.get(id)===sent) return;
      const first=!state.seen.has(id),previous=state.pending.get(id);
      state.seen.set(id,sent);
      const score=first?scores[id]:null,duo=first?duos[id]:null;
      state.pending.set(id,{...previous,id,name,kind,outfit,pet,hat:hat||score?.best>=20||!!previous?.hat,
        lookCode,replay:recovered&&sent<=opened,
        ...(score?{best:score.best,plays:score.plays}:{}),
        ...(duo?{duoPlays:duo.plays,duoBest:duo.best,duoLights:duo.beams,duoQuick:duo.quick}:{})});
      if(first){delete scores[id];delete duos[id]}
    };
    const fail=()=>{state.error=expired()};
    const queue=at('rooms/'+code+'/joins');
    const unsub=[R.onChildAdded(queue,receive,fail),R.onChildChanged(queue,receive,fail)];
    state.stop=()=>unsub.splice(0).forEach(stop=>stop());
    setTimeout(state.stop,Math.max(0,until-Date.now()));
    // El permiso reside en auth.uid. El QR solo incluye el código de sala.
    return {code,recovered,until};
  }
  function listenScore(client,code) {
    if (passport && passport.code===code && !passport.error) return passport;
    if (passport) passport.stop();
    const state={code,data:{best:0,plays:0},duo:null,until:Date.now()+TTL};
    const stop=['scores','duoPasses'].map(group=>client.R.onValue(client.at('rooms/'+code+'/'+group+'/'+client.user),
      snapshot=>{
        if(group==='scores')state.data=snapshot.val()||{best:0,plays:0};
        else state.duo=snapshot.val();
      },()=>{state.error=expired()}));
    state.stop=()=>stop.splice(0).forEach(detach=>detach());
    passport=state;
    return state;
  }
  async function bridge(path,body) {
    const [operation,query]=path.split('?');
    const client=await (connection ||= setup().catch(e=>{connection=null;throw e}));
    const {at,R,user}=client;
    if (operation==='room') return createRoom(client);
    const code=checked(body?.code||new URLSearchParams(query).get('code'));
    if (trial.qr && trial.code && code!==trial.code) throw expired();
    if (operation==='join') {
      const {name,kind,outfit,pet,hat,lookCode=0}=body.player;
      if (!Number.isInteger(lookCode) || lookCode<0 || lookCode>99999) throw Error('Apariencia no válida');
      try {
        if (client.paused) window.WTlive.online();
        await R.update(at('rooms/'+code),{
          ['joins/'+user]:{name,kind,outfit,pet,hat,...(lookCode?{lookCode}:{}),sent:R.serverTimestamp()},
          ['activity/'+user+'/last']:R.serverTimestamp(),
          ['activity/'+user+'/left']:false
        });
      } catch (error) {
        if (error.code==='PERMISSION_DENIED') throw expired();
        throw error;
      }
      listenScore(client,code);
      return {ok:true};
    }
    if (operation==='score') {
      // Una sala eliminada cancela las escuchas. No reconstruirlas en cada sondeo.
      if(passport?.code===code&&passport.error)throw passport.error;
      const state=listenScore(client,code);
      if (state.error || Date.now()>=state.until) throw expired();
      return {...state.data,duo:state.duo};
    }
    if (!station || station.code!==code || station.error || Date.now()>=station.until) throw expired();
    if (operation==='poll') {
      if (client.online===false) throw Error('Reconectando con la plaza');
      // La vista consulta este búfer local. Solo los cambios viajan por RTDB.
      const players=[...station.pending.values()];
      station.pending.clear();
      return {players};
    }
    if (operation==='result' && station.seen.has(body.id)) {
      const task=R.runTransaction(at('rooms/'+code+'/scores/'+body.id),previous=>({
        best:Math.max(previous?.best||0,body.score),plays:(previous?.plays||0)+1
      }),{applyLocally:false});
      station.writing.add(task);
      try{const result=await task;return {ok:result.committed,...result.snapshot.val()}}
      finally{station.writing.delete(task)}
    }
    throw Error('Acción no disponible');
  }
  function session() {
    if (!current) throw Error('Abre la sala o envía tu pase antes de continuar');
    return current;
  }
  function owner() {
    if (!station || station.error || Date.now()>=station.until) throw expired();
    return station.code;
  }
  function activity(snap) {
    const value=snap.val()||{};
    return {last:value.last||0,items:Object.keys(value.items||{}),left:value.left===true};
  }
  function observe(location,callback,children=false,removed) {
    const {R,at}=session();
    const events=children?[R.onChildAdded,R.onChildChanged]:[R.onValue];
    const fail=error=>{
      console.warn('Se interrumpió la conexión con la sala',error.code);
    };
    const cancel=events.map(listen=>listen(at(location),callback,fail));
    if (removed) cancel.push(R.onChildRemoved(at(location),removed,fail));
    const stop=()=>{clearTimeout(timer);cancel.splice(0).forEach(unsub=>unsub())};
    const timer=setTimeout(stop,TTL);
    return stop;
  }
  async function presence(code,left,sid) {
    const {R,at,user}=session();
    if (current.paused) window.WTlive.online();
    const patch={last:R.serverTimestamp(),left};
    if (sid!==undefined) patch['items/'+checked(sid)]=true;
    await R.update(at('rooms/'+checked(code)+'/activity/'+user),patch);
    return true;
  }
  function postRoom(code) {
    if (trial.qr && trial.code && code!==trial.code) throw expired();
    return 'rooms/'+checked(code);
  }
  function moderationRoom(id,sent) {
    if (!/^[A-Za-z0-9_-]{1,128}$/.test(id) || !Number.isSafeInteger(sent) || sent<1)
      throw Error('Mensaje no válido');
    return 'rooms/'+owner();
  }
  window.WTlive={
    connected:()=>current?.online===true && !current.paused,
    stopPassport(code){
      if(passport?.code===code){passport.stop();passport=null}
    },
    async sendPost(code,{body,ig='',stall='',allowIG=false}) {
      const {R,at,user}=session();
      if (typeof body!=='string' || !body.trim() || body.length>120 || /[@\u0000-\u001F\u007F]/.test(body))
        throw Error('Escribe un mensaje de hasta 120 caracteres, sin arrobas ni saltos de línea.');
      if (typeof ig!=='string' || !/^[A-Za-z0-9._]{0,30}$/.test(ig) || allowIG!==(ig!==''))
        throw Error('Revisa el nombre de Instagram y la autorización para mostrarlo.');
      if (typeof stall!=='string' || (stall && !/^[A-Z2-9]{6}$/.test(stall)))
        throw Error('Selecciona un puesto de la feria.');
      if (current.online!==true) throw Error('Espera a que vuelva la conexión para enviar el mensaje.');
      // El límite por pase sobrevive al retiro de un mensaje y no contiene texto ni Instagram.
      await R.update(at(postRoom(code)),{
        ['posts/'+user]:{body:body.trim(),ig,stall,allowIG,sent:R.serverTimestamp()},
        ['postTimes/'+user]:R.serverTimestamp()
      });
      return true;
    },
    watchPosts(callback) {
      return observe('rooms/'+owner()+'/posts',snap=>callback(snap.key,snap.val()),true,
        snap=>callback(snap.key,null));
    },
    watchMyPost(code,callback) {
      return observe(postRoom(code)+'/posts/'+session().user,snap=>callback(snap.val()));
    },
    watchDecision(code,callback) {
      return observe(postRoom(code)+'/decisions/'+session().user,snap=>callback(snap.val()));
    },
    async withdrawPost(code) {
      const {R,at,user}=session();
      if (current.paused) window.WTlive.online();
      await R.remove(at(postRoom(code)+'/posts/'+user));
      return true;
    },
    async approvePost(id,sent) {
      const {R,at}=session();
      const base=moderationRoom(id,sent);
      // El servidor valida que siga siendo exactamente la versión revisada.
      await R.set(at(base+'/decisions/'+id),{sent,approved:true});
      return true;
    },
    async clearPost(id,sent) {
      const {R,at}=session();
      const ref=at(moderationRoom(id,sent)+'/posts/'+id);
      // Una versión que llegó durante la revisión nunca se elimina por accidente.
      const result=await R.runTransaction(ref,post=>{
        if (post?.sent!==sent) return;
        return null;
      },{applyLocally:false});
      if(!result.committed) throw Error('El mensaje ya cambió o fue retirado.');
      return true;
    },
    async publishStalls(stalls) {
      const {R,at}=session();
      if (!Array.isArray(stalls)||stalls.length>24) throw Error('Máximo 24 puestos');
      const entries={};
      stalls.forEach((s,position)=>{
        const {id,name,description='',offer='',item=''}=s;
        if (!/^[A-Z2-9]{6}$/.test(id)||entries[id]||!name||
          [name,description,offer,item].some((v,i)=>typeof v!=='string'||v.length>[36,120,50,50][i]))
          throw Error('Revisa los datos, los códigos y la extensión de los textos de cada puesto');
        entries[id]={id,name,description,offer,item,position};
      });
      await R.set(at('rooms/'+owner()+'/stalls'),stalls.length?entries:null);
      return true;
    },
    watchStalls(code,callback) {
      return observe('rooms/'+checked(code)+'/stalls',snap=>{
        callback(Object.values(snap.val()||{}).sort((a,b)=>a.position-b.position)
          .map(({id,name,description,offer,item})=>({id,name,description,offer,item})));
      });
    },
    watchActivities(callback) {
      return observe('rooms/'+owner()+'/activity',snap=>callback(snap.key,activity(snap)),true);
    },
    watchMine(code,callback) {
      return observe('rooms/'+checked(code)+'/activity/'+session().user,snap=>callback(activity(snap)));
    },
    touch:code=>presence(code,false),
    leave:code=>presence(code,true),
    collect:(code,sid)=>presence(code,false,checked(sid)),
    async savePair(pair,result){
      const {R,at,user}=session(),code=owner();
      if(pair.length!==2||pair[0].id===pair[1].id||result.practice||result.online||!result.finished||
        !pair.every(p=>p.remote&&!p.host&&p.id!==user&&station.seen.has(p.id)))throw Error('Se necesitan dos pases móviles.');
      const early=Number(Number.isFinite(result.firstPassSeconds)&&result.firstPassSeconds>0&&result.firstPassSeconds<=15);
      const patch={};
      for(const p of pair)patch['duoPasses/'+p.id]={
        plays:(p.duoPlays||0)+1,best:Math.max(p.duoBest||0,result.score),
        beams:Math.max(p.duoLights||0,result.beams),quick:(p.duoQuick||0)+early
      };
      // Una sola escritura atómica. Si una versión quedó desactualizada, fallan ambos pases.
      const task=R.update(at('rooms/'+code),patch);
      station.writing.add(task);
      try{
        await task;
        for(const p of pair){
          const d=patch['duoPasses/'+p.id];
          Object.assign(p,{duoPlays:d.plays,duoBest:d.best,duoLights:d.beams,duoQuick:d.quick});
        }
      }finally{station.writing.delete(task)}
    },
    async closeRoom() {
      const {R,at}=session(),code=owner(),closing=station;
      if(closing.writing.size)throw Error('Espera a que se confirmen los puntajes antes de cerrar.');
      if(window.WTstory&&!WTstory.prepare())throw Error('Exporta el historial antes de cerrar.');
      await R.remove(at('rooms/'+code));
      if(load('stationPointer',null)?.code===code)save('stationPointer',null);
      window.WTstory?.seal();
      closing.stop();
      closing.error=expired();
      try {
        const rooms=JSON.parse(localStorage.getItem(registry)||'{}');
        delete rooms[code];localStorage.setItem(registry,JSON.stringify(rooms));
      } catch {}
    },
    offline() {
      if (!current||station||current.paused) return;
      current.paused=true;
      current.R.goOffline(current.db);
    },
    online() {
      if (!current||!current.paused) return;
      current.paused=false;
      current.R.goOnline(current.db);
    }
  };
  window.api=async function firebaseAPI(path,body) {
    let timer;
    try {
      const timeout=new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('Sin conexión con Firebase')),20000)});
      return await Promise.race([bridge(path,body),timeout]);
    } catch(error) {
      if (path==='room') console.warn('No se pudo abrir la sala',error.code||error.message);
      throw error;
    } finally {
      clearTimeout(timer);
    }
  };
})();
