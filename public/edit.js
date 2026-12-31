const $=id=>document.getElementById(id), text=(id,s)=>$(id).textContent=s;
const names=['Atri Kid','Pü','Byte','Nori','Mochi','Marea'],pets=['Chispa · Nube','Brote · Hongo','Rotor · Dron','Eco · Murciélago','Luma · Estrella','Brisa · Gaviota'];
const rnd=n=>Math.floor(Math.random()*n),uid=()=>[...crypto.getRandomValues(new Uint8Array(12))].map(x=>x.toString(16).padStart(2,'0')).join('');
// El ensayo local vive en memoria. El ensayo con QR usa su propia sala
// y separa el álbum y las preferencias del navegador por pestaña y código.
const trial = (() => {
  const query=new URLSearchParams(location.search), mode=query.get('prueba');
  const local=mode==='1', qr=mode==='qr', code=qr ? query.get('room')||'' : '';
  const prefix=qr?'awt-ensayo:'+code+':':'awt2:', memory=new Map();
  function read(k){if(local)return memory.get(k);return (qr?sessionStorage:localStorage).getItem(prefix+k)}
  function write(k,v){if(local)memory.set(k,v);else (qr?sessionStorage:localStorage).setItem(prefix+k,v)}
  return Object.freeze({local,qr,code,read,write,suffix:qr?'&prueba=qr':''});
})();
function save(key,val){try{trial.write(key,JSON.stringify(val))}catch{}}
function load(key,fallback){try{return JSON.parse(trial.read(key))??fallback}catch{return fallback}}
function hero(kind=rnd(6)){return {id:uid(),name:names[kind],kind,pet:kind,outfit:0,lookCode:0,hat:false}}
function rounds(n){return (n||0)+(n===1?' partida':' partidas')}
function glow(n){return n+(n===1?' luz':' luces')}
function avatar(c,p){const x=c.getContext('2d');x.clearRect(0,0,c.width,c.height);x.imageSmoothingEnabled=false;drawHero(x,p,c.width*.44,c.height*.94,c.height/117,0.5)}
async function api(path,body,secret){
const r=await fetch('/api/'+path,{method:body?'POST':'GET',headers:{...(body?{'Content-Type':'application/json'}:{}),...(secret?{'x-secret':secret}:{})},body:body?JSON.stringify(body):null,signal:AbortSignal.timeout(8000)});
const result=await r.json();if(!r.ok)throw Error(result.error||'Sin respuesta de la sala');return result}
// Cada categoría ocupa un dígito de lookCode, de derecha a izquierda.
// El pin ganado en Cazaluces se guarda aparte, en hat.
const wardrobe=[
 ['Gorro','Original','Jockey','Lana','Flores','Música'],
 ['Pelo','Original','Flequillo','Rulos','Puntas','Mechón'],
 ['Cara','Original','Pecas','Rubor','Rayo','Curita'],
 ['Ojos','Original','Brillo','Felices','Lentes','Guiño'],
 ['Ropa','Original','Rayas','Camiseta','Chaqueta','Marino']
];
function creator(first){
 const p={...first},root=$('creator');
 const savedCode=Number.isInteger(p.lookCode)&&p.lookCode>=0&&p.lookCode<=99999?p.lookCode:0;
 const parts=wardrobe.map((part,i)=>Math.floor(savedCode/10**i)%10<part.length-1?Math.floor(savedCode/10**i)%10:0);
 let category=0;
 root.className='editor';
 root.innerHTML=`
 <div class="preview">
   <button type="button" id="prev" aria-label="Personaje anterior">‹</button>
   <canvas width="220" height="200" id="model" role="img"></canvas>
   <button type="button" id="forward" aria-label="Personaje siguiente">›</button>
 </div>
 <div class="line ed-name"><div><b id="species" aria-live="polite"></b> <span id="ed-count"></span></div>
   <button type="button" id="dice" aria-label="Crear un personaje al azar">⚄ Al azar</button>
 </div>
 <div class="ed-tabs" role="group" aria-label="Partes del personaje">
   ${wardrobe.map(([label])=>'<button type="button">'+label+'</button>').join('')}
 </div>
 <div class="ed-parts" role="group">
   ${Array.from({length:5},()=>'<button type="button"><canvas aria-hidden="true" width="96" height="76"></canvas><span></span></button>').join('')}
 </div>
 <div class="two">
   <label>Estilo<select id="look"><option>Original</option><option>Coral</option><option>Violeta</option><option>Turquesa</option></select></label>
   <label>Mascota<select id="pet">${pets.map((n,i)=>'<option value="'+i+'">'+n+'</option>').join('')}<option value="-1">Sin mascota</option></select></label>
 </div>
 <label>Apodo público · hasta 18 caracteres<input id="nickname" autocomplete="off" maxlength="18" placeholder="Elige un apodo"></label>`;
 const tabs=[...root.querySelectorAll('.ed-tabs button')],choices=[...root.querySelectorAll('.ed-parts button')];
 const number=()=>parts.reduce((code,value,i)=>code+value*10**i,0);
 const body=['Atri Kid','Pudú','Robot','Nori','Mochi','Marea'];
 function show(){
  p.lookCode=number();
  avatar($('model'),p);
  const label=parts.map((v,i)=>wardrobe[i][0]+' '+wardrobe[i][v+1].toLowerCase()).join(', ');
  $('model').setAttribute('aria-label',body[p.kind]+'. '+label+'. '+(pets[p.pet]||'Sin mascota'));
  text('species',names[p.kind]+(p.kind===1?' · Pudú':p.kind===2?' · Robot':''));
  text('ed-count',(p.kind+1)+' / '+names.length);
  $('nickname').value=p.name;$('pet').value=p.pet;$('look').selectedIndex=p.outfit;
  tabs.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===category)));
  root.querySelector('.ed-parts').setAttribute('aria-label',wardrobe[category][0]);
  choices.forEach((button,i)=>{
   button.setAttribute('aria-pressed',String(i===parts[category]));
   button.querySelector('span').textContent=wardrobe[category][i+1];
   // Las miniaturas muestran la combinación actual con una sola pieza distinta.
   const lookCode=p.lookCode+(i-parts[category])*10**category;
   const c=button.querySelector('canvas'),ctx=c.getContext('2d');
   ctx.clearRect(0,0,c.width,c.height);
   drawHero(ctx,{...p,pet:-1,lookCode},48,category===4?88:108,1.02,0.5);
  });
 }
 function change(i){
  if(p.name===names[p.kind])p.name=names[i];
  p.kind=i;show();
 }
 $('prev').onclick=()=>change((p.kind+names.length-1)%names.length);
 $('forward').onclick=()=>change((p.kind+1)%names.length);
 $('dice').onclick=()=>{
  parts.forEach((_,i)=>parts[i]=rnd(wardrobe[i].length-1));
  p.outfit=rnd(4);p.pet=rnd(pets.length);change((p.kind+1+rnd(names.length-1))%names.length);
 };
 tabs.forEach((button,i)=>button.onclick=()=>{category=i;show()});
 choices.forEach((button,i)=>button.onclick=()=>{parts[category]=i;show()});
 $('nickname').oninput=e=>{p.name=e.target.value;e.target.setCustomValidity('')};
 $('look').onchange=e=>{p.outfit=e.target.selectedIndex;show()};
 $('pet').onchange=e=>{p.pet=+e.target.value;show()};
 show();
 return ()=>{p.name=p.name.normalize('NFC').trim().replace(/ +/g,' ')||names[p.kind];if(!/^[\p{L}\p{N}][\p{L}\p{N} -]{0,17}$/u.test(p.name)){$('nickname').setCustomValidity('Usa letras, números, espacios o guiones.');$('nickname').reportValidity();return null}return {...p}}
}
