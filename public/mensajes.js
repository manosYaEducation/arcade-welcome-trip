// El borrador y el permiso para mostrar Instagram solo viven en este formulario.
(() => {
  'use strict';
  const el = id => document.getElementById(id);
  const card = document.createElement('section');
  card.id = 'muralCard';
  card.hidden = true;
  card.setAttribute('aria-labelledby','postTitle');
  card.innerHTML = `
    <div>
      <small>MURAL DE LA FERIA</small>
      <h3 id="postTitle">Saluda a la feria</h3>
    </div>
    <p id="postState" role="status" aria-live="polite"></p>
    <div id="postPublished" hidden>
      <p id="postPreview"></p>
      <button type="button" id="postWithdraw">Retirar mi saludo</button>
    </div>
    <button type="button" id="postToggle" aria-controls="postForm" aria-expanded="false">Escribir un saludo</button>
    <form id="postForm" hidden autocomplete="off">
      <label for="postBody">Tu saludo <span id="postCount">0 / 120</span></label>
      <textarea rows="3" id="postBody" maxlength="120" required aria-describedby="postHint" placeholder="¡Nos vemos frente al escenario!"></textarea>
      <p id="postHint">Tu saludo y tu apodo podrán aparecer en la pantalla de la feria si el equipo los aprueba. Evita incluir datos personales.</p>
      <div id="postPlace" hidden>
        <label for="postStall">Puesto que visitaste (opcional)</label>
        <select id="postStall"></select>
      </div>
      <div>
        <label for="postIG">Tu Instagram (opcional)</label>
        <input id="postIG" type="text" placeholder="Tu usuario sin @" maxlength="31" autocapitalize="none" spellcheck="false" autocomplete="off">
      </div>
      <label id="postConsent" hidden>
        <input type="checkbox" id="postAllowIG"> Autorizo que se muestre mi usuario de Instagram junto a mi saludo en la pantalla de esta feria.
      </label>
      <div class="post-actions">
        <button type="button" id="postCancel">Cancelar</button>
        <button type="submit" id="postSend" class="secondary">Enviar a revisión</button>
      </div>
    </form>
    <p id="postError" role="alert" hidden></p>
    <p class="post-note">Los sellos se cuentan en conjunto. Solo se mostrará el puesto junto a tu apodo si lo eliges en tu saludo.</p>`;
  el('shops').before(card);

  let current;
  const form=el('postForm'), body=el('postBody'), ig=el('postIG');
  const allowed=el('postAllowIG'), stall=el('postStall'), toggle=el('postToggle');
  function error(message = '') {
    el('postError').textContent=message;
    el('postError').hidden=!message;
  }
  function resetForm() {
    form.reset();
    form.hidden=true;
    toggle.setAttribute('aria-expanded','false');
    allowed.checked=allowed.required=false;
    el('postConsent').hidden=true;
    el('postCount').textContent='0 / 120';
    error();
  }
  function render() {
    if (!current) return;
    const { post, decision, busy, stalls, notice } = current;
    const approved=post && decision?.approved===true && decision.sent===post.sent;
    let status=notice || 'Comparte un mensaje con quienes están en la feria.';
    if (post) status=approved
      ? '¡Saludo aprobado! Ya puede aparecer en la pantalla de la feria.'
      : 'Tu saludo está en revisión. Aún no se muestra en la pantalla.';
    if (busy) status=busy;
    if (el('postState').textContent!==status) el('postState').textContent=status;
    const hasPost=Boolean(post) && !busy;
    const shop=stalls.find(s=>s.id===post?.stall);
    el('postPreview').textContent=hasPost ? [post.body,shop?.name,
      post.allowIG && post.ig ? '@'+post.ig : ''].filter(Boolean).join(' · ') : '';
    el('postPublished').hidden=!hasPost;
    toggle.hidden=hasPost || !form.hidden || Boolean(busy);
    for(const field of form.elements) field.disabled=Boolean(busy);
  }
  toggle.onclick=()=>{
    form.hidden=false; toggle.setAttribute('aria-expanded','true');
    render(); body.focus();
  };
  el('postCancel').onclick=()=>{resetForm();render();toggle.focus()};
  body.oninput=()=>{el('postCount').textContent=body.value.length+' / 120';error()};
  ig.oninput=()=>{
    const requested=Boolean(ig.value.trim());
    el('postConsent').hidden=!requested;
    allowed.required=requested;
    allowed.checked=false;
    error();
  };
  function setStalls(stalls) {
    if (!current) return;
    current.stalls=stalls;
    const selected=stall.value;
    stall.replaceChildren(new Option('Sin indicar un puesto','',true),
      ...stalls.map(s=>new Option(s.name,s.id)));
    if (stalls.some(s=>s.id===selected)) stall.value=selected;
    el('postPlace').hidden=!stalls.length;
    render();
  }
  async function submit(payload) {
    const session=current;
    if (!session || session.busy) return;
    if (window.WTlive.connected?.()===false) {
      error('No hay conexión. Vuelve a intentarlo cuando recuperes la señal.');return;
    }
    error();session.busy=payload?'Enviando a revisión…':'Retirando tu saludo…';render();
    try {
      if (payload) await WTlive.sendPost(session.code,payload);
      else await WTlive.withdrawPost(session.code);
      if (session!==current) return;
      resetForm();
      session.notice=payload?'Saludo enviado a revisión.':'Retiraste tu saludo del mural.';
    } catch {
      if (session===current) error(payload
        ? 'No pudimos enviar tu saludo. Revisa el puesto y la conexión. Espera 10 segundos antes de volver a intentarlo.'
        : 'No pudimos confirmar el retiro. Revisa tu conexión y vuelve a intentarlo.');
    } finally {
      if (session===current) {session.busy='';render()}
    }
  }
  form.onsubmit=event=>{
    event.preventDefault();
    if (!current || current.post || form.hidden) return;
    const message=body.value.trim().replace(/\s+/g,' ');
    const handle=ig.value.trim().replace(/^@/,'');
    if (!message || message.length>120) {error('Escribe un saludo de hasta 120 caracteres.');body.focus();return}
    if (message.includes('@')) {error('Para compartir tu Instagram, usa el campo de abajo y autoriza su publicación.');body.focus();return}
    if (ig.value.trim() && !/^[a-zA-Z0-9._]{1,30}$/.test(handle)) {
      error('Usa hasta 30 letras, números, puntos o guiones bajos para tu Instagram.');ig.focus();return;
    }
    if (handle && !allowed.checked) {error('Autoriza la publicación o borra tu Instagram.');allowed.focus();return}
    submit({body:message,ig:handle,stall:stall.value,allowIG:Boolean(handle && allowed.checked)});
  };
  el('postWithdraw').onclick=()=>submit(null);

  function start(code) {
    current?.stop();
    const listeners=[];
    const session={code,stalls:[],post:null,decision:null,notice:'',busy:'',stop};
    current=session;
    function stop() {
      listeners.splice(0).forEach(off=>off());
      if (current!==session) return;
      current=null;card.hidden=true;resetForm();
      stall.replaceChildren();
      el('postPreview').textContent=el('postState').textContent='';
      session.post=session.decision=null;
    }
    resetForm();card.hidden=false;render();
    listeners.push(WTlive.watchMyPost(code,post=>{
      if (session!==current) return;
      if (!session.busy && post) resetForm();
      if (!post && session.post && !session.busy) session.notice='Tu saludo ya no está en el mural.';
      session.post=post;render();
    }));
    listeners.push(WTlive.watchDecision(code,decision=>{
      if (session===current) {session.decision=decision;render()}
    }));
    return stop;
  }
  window.WTMural={start,setStalls};
})();
