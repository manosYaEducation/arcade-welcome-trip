/* Cartelera de la plaza. Los archivos del comercio viven solo en esta pestaña. */
(() => {
  'use strict';
  const el = id => document.getElementById(id);
  const screen = document.querySelector('.screen');
  const promo = document.querySelector('.promo');
  if (!screen || !promo) return;
  if (typeof adTimer !== 'undefined') clearTimeout(adTimer);
  // El bucle de plaza.js usa la visibilidad del lienzo original como interruptor.
  el('ad').hidden = true;
  el('movie').pause();
  el('movie').onended = null;
  el('movie').onerror = null;
  const examples = [
    { id:'CER242', name:'Arcilla de mar', description:'Elige una conchita de mar y estampa su forma en un cuenco de greda.', offer:'10 % en el taller', item:'Caracola de cobre' },
    { id:'MIE345', name:'Colmena del bosque', description:'Descubre cómo cambia la miel según las flores del litoral.', offer:'15 % de descuento por dos frascos', item:'Abeja de ámbar' },
    { id:'MAR678', name:'Taller de mareas', description:'Aprende a tejer una pulsera con los colores del puerto.', offer:'Un colgante con tu pulsera', item:'Brújula de Brisa' }
  ].map(s => ({...s, demo:true, enabled:true}));
  const key = 'puestos-v1';
  const limits = {name:36,description:120,offer:50,item:50};
  let records = examples;
  try {
    const data = JSON.parse(trial.read(key));
    if (Array.isArray(data) && data.length <= 24 && data.every(s => s && /^[A-Z2-9]{6}$/.test(s.id) &&
      Object.entries(limits).every(([k,lim])=>typeof s[k]==='string' && s[k].length<=lim))) records=data;
  } catch {}
  const media = new Map();
  const active = () => records.filter(s => s.enabled);
  window.fairStalls = () => active().map(({id,name,description,offer,item})=>({id,name,description,offer,item}));
  const css = document.createElement('style');
  css.textContent = `
  .st-thumb{cursor:pointer;position:relative;background:#181328}.st-thumb:focus-visible{outline:3px solid #ffda55}
  .st-thumb .st-vista{position:absolute;inset:0}.st-vista>*{width:100%;height:100%;object-fit:contain;display:block}
  .st-thumb:after{content:'⤢';position:absolute;right:.4em;top:.4em;background:#140e28d9;border-radius:6px;font-size:1.1em;padding:.05em .38em;color:#fff}
  #stCodeBtn{font-weight:650;font-size:.87em;color:#8ff9e5;border:0;background:none;padding:.22em;white-space:nowrap}
  .st-mini{display:grid;align-content:center;padding:6%;background:linear-gradient(140deg,#403261,#211330);gap:.55em;overflow:hidden;overflow-wrap:anywhere}
  .st-mini b{font-size:1.2em;line-height:1.1}.st-mini span{color:#ffdc65;font-size:.92em}
  #stHero{position:absolute;inset:0;z-index:3;background:#151023;color:#fffaed;display:grid;grid-template-columns:66% 34%;container-type:inline-size}
  #stHero .st-vista{position:relative;min-width:0;min-height:0;background:#100d1e}
  #stHero .st-vista>*{position:absolute;inset:0;height:100%;width:100%;cursor:auto}
  #stHero .st-vista canvas{object-fit:cover}
  #stHero .st-detail{padding:3.1cqw 2.5cqw;display:flex;flex-direction:column;justify-content:center;gap:1.5cqw;overflow:auto;background:linear-gradient(160deg,#332350,#181429 80%);overflow-wrap:anywhere}
  #stHero h3{margin:0;font:800 3.1cqw/1.01 Bahnschrift,system-ui,sans-serif;letter-spacing:-.03em}
  #stHero .st-label{color:#ffaece;font:700 1.5cqw monospace;letter-spacing:.05em}
  #stHero p{font-size:1.72cqw;line-height:1.3;color:#e3dcf6}
  #stHero .st-offer{color:#ffdc65;font-weight:700;font-size:1.95cqw}
  .st-code{display:flex;gap:1.3cqw;align-items:center;border-top:1px solid #ffffff3d;padding-top:1.5cqw;min-width:0}
  .st-code a{width:12cqw;flex:none}.st-code canvas{width:100%;aspect-ratio:1;border-radius:.6cqw}
  .st-code span{color:#85f2df;font-size:1.6cqw;font-weight:bold;line-height:1.13;display:block}
  .st-code b{display:block;font:700 2.55cqw/1.2 monospace;color:#fff6dd;margin-top:.48cqw;letter-spacing:.05em}
  #stClose{position:absolute;top:1.7cqw;left:1.7cqw;font-size:max(11px,1.6cqw);background:#100d21e0;box-shadow:0 1px 6px #0e0a2244;padding:.55em .8em}
  #stBar{position:absolute;left:0;bottom:0;height:.5cqw;background:#71f5dd;width:100%;transform-origin:left}
  #stEditor{width:min(585px,95vw);gap:12px}#stEditor form{display:grid;gap:12px;min-width:0}#stEditor input,#stEditor select{padding:9px}
  #stEditor .st-row{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap}
  #stEditor .st-row select{flex:1;margin:0}#stEditor .fine{font-size:13px}
  #stEditor code{letter-spacing:.05em;color:#ffdc65}#stWarn{color:#ffbaac}
  @media(max-width:650px){#stHero .st-detail{justify-content:start}#stEditor .two{display:grid;gap:8px}.st-mini{font-size:.8em}}
  `;
  document.head.append(css);
  el('files')?.closest('label')?.remove();
  el('fileInfo')?.remove();
  el('clearAd')?.remove();
  el('apply').insertAdjacentHTML('beforebegin','<button id="stEdit">Editar puestos</button>');
  const advert=promo.querySelector('.advert');
  advert.classList.add('st-thumb');
  advert.setAttribute('role','button'); advert.tabIndex=0;
  advert.setAttribute('aria-label','Ver ficha del puesto en grande');
  advert.insertAdjacentHTML('beforeend','<div id="stVista" class="st-vista"></div><div class="st-mini" id="stMini" hidden><small>PARA TU PASAPORTE</small><b></b><span></span></div>');
  el('adNum').insertAdjacentHTML('beforebegin','<button id="stCodeBtn">Ver código</button>');
  const vista=el('stVista'), mini=el('stMini');
  screen.insertAdjacentHTML('beforeend',`<section id="stHero" aria-label="Puesto en pantalla" hidden>
    <div class="st-detail"><div class="st-label"></div><h3></h3><p></p><p class="st-offer"></p>
    <div class="st-code"><a target="_blank" rel="noopener" title="Abrir puesto en el pasaporte"><canvas id="stQR" aria-label="QR del puesto"></canvas></a><div><span></span><b></b></div></div></div>
    <button id="stClose">✕ Volver a la plaza</button><div id="stBar"></div></section>`);
  const stage=el('stHero'), detail=stage.querySelector('.st-detail');
  let current, next=0, idle=performance.now(), rotateAt=0, until=0, drawnAt=0, lastRoom='';
  function code() {
    if(!current)return;
    const link=stage.querySelector('a');
    lastRoom=el('room')?.textContent.trim() || '';
    link.hidden=true;
    if (/^[A-Z2-9]{6}$/.test(lastRoom) && /^https?:$/.test(location.protocol) && window.drawQR) {
      link.href=location.origin+'/phone.html?room='+lastRoom+'&stall='+current.id+trial.suffix;
      window.drawQR(el('stQR'),link.href);
      link.hidden=false;
    }
  }
  function hide() {
    if(stage.hidden)return;
    stage.hidden=true;
    advert.prepend(vista);mini.hidden=true;
    rotateAt=performance.now()+1500;
    idle=performance.now();
    if(vista.firstChild?.tagName==='VIDEO')vista.firstChild.play().catch(()=>{});
  }
  function available() {return el('game').hidden && !document.querySelector('dialog[open]') && !document.hidden}
  function enlarge(auto=false) {
    if(!current||!available())return;
    if(!stage.hidden){hide();return}
    stage.hidden=false;
    stage.prepend(vista);mini.hidden=false;
    mini.querySelector('b').textContent=current.item || current.name;
    mini.querySelector('span').textContent='Código · '+current.id;
    if(vista.firstChild?.tagName==='VIDEO')vista.firstChild.play().catch(()=>{});
    detail.querySelector('.st-label').textContent=current.demo?'PUESTO DE MUESTRA':'EN LA FERIA';
    detail.querySelector('h3').textContent=current.name;
    detail.querySelector('p').textContent=current.description;
    detail.querySelector('.st-offer').textContent=current.offer;
    detail.querySelector('.st-code span').textContent=current.item || 'Ver puesto';
    detail.querySelector('.st-code b').textContent=current.id;
    code();
    until=performance.now()+(auto?11000:45000);
    el('stBar').hidden=!auto;
    el('stBar').style.transform='scaleX(1)';
    if(!auto)el('stClose').focus({preventScroll:true});
  }
  function paint(now) {
    const canvas=vista.querySelector('canvas');
    if(!canvas || !current)return;
    const c=canvas.getContext('2d');
    const i=records.indexOf(current)%3;
    window.scenery(c,i,now/1000);
    const grad=c.createLinearGradient(0,120,0,540);grad.addColorStop(0,'#20103500');grad.addColorStop(1,'#0b0626df');
    c.fillStyle=grad;c.fillRect(0,0,960,540);
    window.drawHero(c,{kind:[1,4,5][i],outfit:0},stage.hidden?715:435,485,stage.hidden?3.2:3.9,now/1000);
    if(!stage.hidden)return;
    c.fillStyle='#160c27e8';c.fillRect(26,295,515,201);
    c.fillStyle='#78ffe6';c.font='bold 35px monospace';c.fillText(current.demo?'MUESTRA / '+current.id:'PUESTO / '+current.id,48,352);
    c.fillStyle='#fff6de';c.font='bold 52px Segoe UI,sans-serif';c.fillText(current.item||current.name,48,422,465);
    c.fillStyle='#ffd95c';c.font='bold 30px Segoe UI,sans-serif';c.fillText(current.offer||'Conoce el puesto',48,470,460);
  }
  function show(i) {
    hide();
    const all=active();
    const index=all.length?i%all.length:0;
    current=all[index];next=index+1;
    const old= vista.querySelector('video');
    if(old){old.onerror=null;old.pause();old.removeAttribute('src');old.load()}
    vista.replaceChildren();
    el('adNext').disabled=all.length<2;el('stCodeBtn').disabled=!current;
    el('adNum').textContent=all.length?(index+1)+' / '+all.length:'';
    el('adLabel').textContent=current?.name||'No hay puestos activos';
    el('adLabel').title=current?.name||'';
    rotateAt=performance.now()+11500;
    if(!current){vista.textContent='Activa una ficha en «Estación».';return}
    const attachment=media.get(current.id);
    function fallback() {
      const can=document.createElement('canvas');can.width=960;can.height=540;
      vista.replaceChildren(can);paint(performance.now());
    }
    if(!attachment){fallback();return}
    const file=document.createElement(attachment.video?'video':'img');
    if(attachment.video){
      file.muted=file.loop=file.playsInline=file.autoplay=true;
      file.onloadedmetadata=()=>{if(file.isConnected && Number.isFinite(file.duration))rotateAt=performance.now()+Math.max(11500,Math.min(45000,file.duration*1000))};
    }else file.alt=current.name;
    file.onerror=()=>{if(!file.isConnected)return;fallback();el('adLabel').textContent='Archivo incompatible · '+current.name};
    vista.append(file);file.src=attachment.url;
    if(attachment.video)file.play().catch(()=>{});
  }
  advert.onclick=el('stCodeBtn').onclick=()=>enlarge();
  advert.onkeydown=e=>{if(['Enter',' '].includes(e.key)){e.preventDefault();enlarge()}};
  el('stClose').onclick=hide;el('adNext').onclick=()=>show(next);
  for(const event of ['pointerdown','keydown','visibilitychange']){
    document.addEventListener(event,e=>{
      idle=performance.now();
      if(e.key==='Escape'||document.hidden||(!stage.hidden&&!stage.contains(e.target)&&!promo.contains(e.target)))hide();
    },true);
  }
  function tick(){
    const now=performance.now();
    if(!available()){hide();idle=now}
    if(document.hidden)return;
    if(stage.hidden){
      if(now>=rotateAt&&active().length>1)show(next);
      if(now-idle>35000&&available())enlarge(true);
    }else{
      if(now>=until)hide();
      if(lastRoom!==el('room')?.textContent.trim())code();
      el('stBar').style.transform='scaleX('+Math.max(0,(until-now)/11000)+')';
    }
    if(now-drawnAt>160){paint(now);drawnAt=now}
    el('stCodeBtn').disabled=!current||!el('game').hidden;
  }
  show(0);setInterval(tick,100);
  document.body.insertAdjacentHTML('beforeend',`<dialog id="stEditor"><div class="line"><h2>Puestos de la feria</h2><button id="stCancel" aria-label="Volver">✕</button></div>
    <div class="st-row"><select aria-label="Elige un puesto" id="stList"></select><button id="stNew">＋ Nuevo</button></div>
    <form id="stForm">
    <div class="st-row"><label><input type="checkbox" id="stActive"> Visible en la feria</label><code id="stId"></code></div>
    <label>Nombre del puesto<input id="stname" required maxlength="36"></label>
    <label>Descripción breve<input id="stdescription" maxlength="120"></label>
    <div class="two"><label>Descuento opcional<input id="stoffer" maxlength="50"></label><label>Objeto coleccionable<input id="stitem" maxlength="50"></label></div>
    <label>Imagen o video de la estación<input id="stFile" type="file" accept="image/jpeg,image/png,image/webp,video/webm,video/mp4"></label>
    <label id="stDrop"><input type="checkbox" id="stRemove"> Quitar archivo actual</label>
    <p class="fine">El archivo se reproduce en silencio y se vuelve a elegir al recargar. Solo el texto de las fichas visibles se comparte con los pases. Los descuentos son informativos.</p>
    <p class="fine" id="stWarn" role="status"></p>
    <div class="line"><button type="button" id="stDel">Eliminar</button><button class="primary">Guardar ficha</button></div>
    </form></dialog>`);
  const editor=el('stEditor'),list=el('stList');
  function fresh(){
    const chars='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let id;
    do{id=Array.from(crypto.getRandomValues(new Uint8Array(6)),b=>chars[b%32]).join('')}while(records.some(s=>s.id===id));
    return {id,name:'',description:'',offer:'',item:'',enabled:true}
  }
  let draft;
  function fill(s){
    draft=s||fresh();
    list.replaceChildren(...records.map(r=>new Option((r.enabled?'':'Pausado · ')+r.name,r.id)));
    if(!s)list.add(new Option('Nuevo puesto',draft.id));
    list.value=draft.id;
    el('stId').textContent=draft.id;
    el('stActive').checked=draft.enabled;
    el('stDel').disabled=!s;
    el('stNew').disabled=records.length>=24;
    for(const k of Object.keys(limits))el('st'+k).value=draft[k];
    el('stFile').value='';el('stDrop').hidden=!media.has(draft.id);el('stRemove').checked=false;
    el('stWarn').textContent=draft.demo?'Ejemplo editable. Cambia los textos antes de anunciar una oferta.':'';
  }
  el('stEdit').onclick=()=>{fill(current||records[0]);editor.showModal()};
  el('stCancel').onclick=()=>editor.close();
  list.onchange=()=>fill(records.find(s=>s.id===list.value));
  el('stNew').onclick=()=>{fill();el('stname').focus()};
  function drop(id){if(media.has(id))URL.revokeObjectURL(media.get(id).url);media.delete(id)}
  function commit(){
    try{trial.write(key,JSON.stringify(records))}catch{alert('La ficha se mantendrá solo durante esta sesión.')}
    editor.close();
    show(Math.max(0,active().findIndex(r=>r.id===draft.id)));
    window.dispatchEvent(new CustomEvent('stallschange'));
  }
  window.stallDesk={
    list:()=>records.map(s=>({...s,media:media.has(s.id)})),
    edit(id){fill(records.find(s=>s.id===id));editor.showModal()},
    present(id){const i=active().findIndex(s=>s.id===id);if(i>=0){show(i);enlarge()}}
  };
  el('stDel').onclick=()=>{
    if(!confirm('¿Eliminar la ficha de '+draft.name+'?'))return;
    drop(draft.id);records=records.filter(s=>s.id!==draft.id);commit()
  };
  el('stForm').onsubmit=e=>{
    e.preventDefault();
    const s={...draft,enabled:el('stActive').checked};
    for(const k of Object.keys(limits))s[k]=el('st'+k).value.trim().slice(0,limits[k]);
    if(!s.name){el('stWarn').textContent='Escribe el nombre del puesto.';return}
    const f=el('stFile').files[0];
    if(f&&!['image/jpeg','image/png','image/webp','video/webm','video/mp4'].includes(f.type)){
      el('stWarn').textContent='Usa JPG, PNG, WebP, WebM o MP4.';return
    }
    if(f||el('stRemove').checked)drop(s.id);
    if(f)media.set(s.id,{url:URL.createObjectURL(f),video:f.type.startsWith('video/')});
    if(s.name!==draft.name)s.demo=false;
    const index=records.findIndex(r=>r.id===s.id);
    if(index<0)records.push(s);else records[index]=s;
    commit()
  }
})();
