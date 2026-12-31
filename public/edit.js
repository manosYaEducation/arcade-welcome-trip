const $=id=>document.getElementById(id), text=(id,s)=>$(id).textContent=s;
const names=['Atri Kid','Pü','Byte','Nori','Mochi','Marea'],pets=['Chispa · Nube','Brote · Hongo','Rotor · Dron','Eco · Murciélago','Luma · Estrella','Brisa · Gaviota'];
const rnd=n=>Math.floor(Math.random()*n),uid=()=>[...crypto.getRandomValues(new Uint8Array(12))].map(x=>x.toString(16).padStart(2,'0')).join('');
function save(key,val){try{localStorage.setItem('awt2:'+key,JSON.stringify(val))}catch{}}
function load(key,fallback){try{return JSON.parse(localStorage.getItem('awt2:'+key))??fallback}catch{return fallback}}
function hero(kind=rnd(6)){return {id:uid(),name:names[kind],kind,pet:kind,outfit:0,hat:false}}
function rounds(n){return (n||0)+(n===1?' partida':' partidas')}
function glow(n){return n+(n===1?' luz':' luces')}
function avatar(c,p){const x=c.getContext('2d');x.clearRect(0,0,c.width,c.height);x.imageSmoothingEnabled=false;drawHero(x,p,c.width*.44,c.height*.94,c.height/117,0.5)}
async function api(path,body,secret){
const r=await fetch('/api/'+path,{method:body?'POST':'GET',headers:{...(body?{'Content-Type':'application/json'}:{}),...(secret?{'x-secret':secret}:{})},body:body?JSON.stringify(body):null,signal:AbortSignal.timeout(8000)});
const result=await r.json();if(!r.ok)throw Error(result.error||'Sin respuesta de la sala');return result}
function creator(first){
let p={...first};
$('creator').className='editor';
$('creator').innerHTML='<div class="preview"><button id="prev" aria-label="Anterior">‹</button><canvas width="220" height="200" id="model"></canvas><button id="forward" aria-label="Siguiente">›</button></div><div class="line"><b id="species"></b><button id="dice">⚄ Al azar</button></div><label>Apodo público · hasta 18 caracteres<input id="nickname" autocomplete="off" maxlength="18" placeholder="Usá un apodo"></label><div class="two"><label>Estilo<select id="look"><option>Original</option><option>Coral</option><option>Violeta</option><option>Turquesa</option></select></label><label>Mascota<select id="pet">'+pets.map((n,i)=>'<option value="'+i+'">'+n+'</option>').join('')+'<option value="-1">Sin mascota</option></select></label></div>';
function show(){avatar($('model'),p);text('species',names[p.kind]);$('nickname').value=p.name;$('pet').value=p.pet;$('look').selectedIndex=p.outfit}
function change(i){if(p.name===names[p.kind])p.name=names[i];if(p.pet===p.kind)p.pet=i;p.kind=i;show()}
$('prev').onclick=()=>change((p.kind+5)%6);$('forward').onclick=()=>change((p.kind+1)%6);
$('dice').onclick=()=>{change((p.kind+1+rnd(5))%6);p.outfit=rnd(4);p.pet=rnd(6);show()};
$('nickname').oninput=e=>{p.name=e.target.value;e.target.setCustomValidity('')};
$('look').onchange=e=>{p.outfit=e.target.selectedIndex;show()};
$('pet').onchange=e=>{p.pet=+e.target.value;show()};
show();
return ()=>{p.name=p.name.normalize('NFC').trim().replace(/ +/g,' ')||names[p.kind];if(!/^[\p{L}\p{N}][\p{L}\p{N} -]{0,17}$/u.test(p.name)){$('nickname').setCustomValidity('Usá letras, números, espacios o guiones.');$('nickname').reportValidity();return null}return {...p}}
}
