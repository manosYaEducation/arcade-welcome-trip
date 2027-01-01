const icons={
  play:'<path fill="currentColor" d="M6 4v16l14-8z"/>',
  chain:'<path d="m9 15 6-6m-4.5-3L13 3.5a5.3 5.3 0 0 1 7.5 7.5L18 13.5m-4.5 4.4-2.5 2.6A5.3 5.3 0 0 1 3.5 13L6 10.5"/>',
  ticket:'<rect x="4" y="3" width="16" height="18" rx="3"/><circle cx="12" cy="10" r="4"/><path d="M8 10h8m-7 7h6"/>',
  cam:'<rect x="2" y="5" width="14" height="14" rx="3"/><path d="m16 10 6-4v12l-6-4z"/>',
  mute:'<path d="M3 9h4l5-5v16l-5-5H3z M16 9l6 6m0-6-6 6"/>',
  sound:'<path d="M3 9h4l5-5v16l-5-5H3z M16 8q4 4 0 8m3-11q7 7 0 14"/>',
  plus:'<path d="M12 4v16M4 12h16"/>',
  close:'<path d="M5 5l14 14M5 19 19 5"/>',
  pencil:'<path d="m3 21 5-1L21 7l-4-4L4 16zM14 6l4 4"/>',
  copy:'<rect x="8" y="8" width="13" height="13" rx="2"/><path d="M5 16H3V3h13v2"/>',
  pad:'<path d="M5 6q-2 0-3 9t6 2l1-2h6l1 2q7 7 6-2T19 6zM6 11h4m-2-2v4m7-2h.1m2.9-2h.1"/>',
  back:'<path d="M21 12H3m8-8-8 8 8 8"/>',
  expand:'<path d="M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6"/>'
};
export const icon=name=>'<svg aria-hidden="true" viewBox="0 0 24 24" stroke="currentColor" fill="none" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">'+(icons[name]||'')+'</svg>';
export const deck=[
 {game:'duo',title:'Pásame la luz',tag:'2 personas · 45 s',description:'Enciendan el faro dos veces para ganar a Brisa. Una persona sube la mano y la otra la baja. Para lanzar, ¡las dos arriba!'},
 {game:'caza',title:'Cazaluces',tag:'1 persona · 40 s',description:'Junta 10 luces para ganar a Brisa y 20 para llevarte el pin. Arrastra tu personaje o muévete con ← y →. Esquiva los nubarrones.'},
 {game:'vuelo',title:'Vuelo de Brisa',tag:'1 persona · 30 s',description:'Atraviesa la bahía con tu compañero. Sube o baja con las flechas o arrastra el dedo. Cada conchita vale tres estrellas.'}
];
export function button(id,txt,img='',kind=''){
  return '<button type="button" id="wt-'+id+'" class="'+kind+'">'+(img?icon(img):'')+'<span>'+txt+'</span></button>';
}
export function layout(embedded) {
  return [
  '<div class="wt-wrap">',
  '<div class="wt-head"><div class="wt-identity"><canvas width="78" height="64" id="wt-bird"></canvas><div><small>ALPHA ARCADE</small><b>Welcome Trip</b></div></div>',
  '<div class="wt-actions"><span class="wt-tag">DEMO 1.3</span>',
  '<button id="wt-sound" class="wt-icon" aria-label="Activar sonido" aria-pressed="false">'+icon('mute')+'</button>',
  '<button id="wt-pass">'+icon('ticket')+'<span>Mi pasaporte</span><i hidden></i></button>',
  embedded?'<button class="wt-icon" id="wt-close" aria-label="Volver">'+icon('close')+'</button>':'',
  '</div></div>',
  '<div class="wt-content"><div class="wt-stage">',
  '<div class="wt-glass"><canvas id="wt-board" width="960" height="540" tabindex="0" aria-label="Pásame la luz. Dos muelles unidos por una cuerda luminosa."></canvas>',
  '<div id="wt-cover" hidden></div>',
  '<button id="wt-fullscreen" aria-label="Ampliar juego" class="wt-icon">'+icon('expand')+'</button></div>',
  '<div id="wt-pads" hidden><button id="wt-left"></button><button id="wt-right"></button></div>',
  '<div id="wt-alert" hidden role="status"></div></div>',
  '<section class="wt-aside" id="wt-panel" aria-live="polite"></section></div>',
  '<nav id="wt-deck" aria-label="Juegos">'+deck.map((d,i)=>'<button id="wt-game-'+d.game+'"><canvas aria-hidden="true" width="144" height="102"></canvas><span><b>'+d.title+'</b><small>'+d.tag+'</small></span><i>0'+(i+1)+'</i></button>').join('')+'</nav>',
  '<div class="wt-foot"><span>Simulación local · Sin billetera ni AVAX</span><span id="wt-location"></span></div>',
  '</div>'].join('');
}
