/* Arcade Welcome Trip · dibujos de píxeles en memoria, sin red */
(() => {
'use strict';
const W=480,H=270, B='#21132e',ink='#190e24',w='#fff7df',gold='#ffcc30',teal='#36f1d6',sin=Math.sin,round=Math.round;
const cache=new Map();
function asset(key,width,height,paint) {
 if(!cache.has(key)){
  // Un solo lote de retratos en memoria. Reutiliza el lienzo más antiguo.
  let c;
  if(cache.size>=240&&key.startsWith('g-')){
   for(const [entry,old] of cache)if(entry.startsWith('g-')){
    cache.delete(entry);c=old;break
   }
  }
  c??=document.createElement('canvas');
  if(c.width!==width)c.width=width;if(c.height!==height)c.height=height;
  const g=c.getContext('2d',{willReadFrequently:true});
  g.clearRect(0,0,width,height);g.imageSmoothingEnabled=false;
  const r=(x,y,a,b,color)=>{g.fillStyle=color;g.fillRect(round(x),round(y),round(a),round(b));};
  const l=(x,y,a,b,c,z=1)=>{let n=Math.max(1,Math.ceil(Math.max(Math.abs(a-x),Math.abs(b-y))));for(let i=0;i<=n;i++)r(x+(a-x)*i/n,y+(b-y)*i/n,z,z,c)};
  const e=(x,y,a,b,c)=>{for(let j=-b;j<=b;j++){let f=round(a*Math.sqrt(1-j*j/(b*b)));r(x-f,y+j,1+2*f,1,c)}};
  const box=(x,y,a,b,c,d=1)=>{r(x+d,y,a-2*d,b,c);r(x,y+d,a,b-2*d,c)};
  const matrix=(x,y,rows,p)=>rows.forEach((row,j)=>[...row].forEach((mark,i)=>p[mark]&&r(x+i,y+j,1,1,p[mark])));
  const outline=()=>{const o=g.getImageData(0,0,width,height),v=o.data;
   for(let j=1;j<height-1;j++)for(let i=1;i<width-1;i++){
    let p=(j*width+i)*4;if(!v[p+3]&&(v[p+7]||v[p-1]||v[p+3+4*width]||v[p+3-4*width]))r(i,j,1,1,ink);
   }
  };
  paint({r,l,e,box,matrix,outline,g});
  cache.set(key,c);
 }
 return cache.get(key);
}
function scene(s){
 return asset('scene'+s,W,H,({r,l,e,box,g})=>{
 let seed=7597+912*s;const rand=(k=1)=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)*k, pick=p=>p[Math.floor(rand(p.length))];
 const forest=s===1,night=s===2;
 function grad(y,a,color){
  const z=g.createLinearGradient(0,y,0,y+a);color.forEach((c,i)=>z.addColorStop(i/(color.length-1),c));r(0,y,W,a,z)
 }
 grad(0,126,[['#593f96','#d662a5','#ff967c','#ffe082'],['#0d5872','#09a7aa','#66deba','#fff8c3'],['#0a103c','#28216f','#6a3395','#ed6698']][s]);
 for(let i=0;i<115;i++){let x=~~rand(W),y=~~rand(night?100:43);r(x,y,1,1,'#fff9d893');if(i%13===0){r(x-1,y,3,1,w);r(x,y-1,1,3,w)}}
 const sx=[208,304,340][s],sy=[85,57,58][s];
 function glow(x,y,size,color){
  let a=g.createRadialGradient(x,y,1,x,y,size);a.addColorStop(0,color);a.addColorStop(1,'#ffb55d00');r(x-size,y-size,size*2,size*2,a)
 }
 glow(sx,sy,night?55:108,night?'#dfbafa8c':'#ffdc56b3');
 e(sx,sy,night?15:24,night?15:24,night?'#ffe9fb':'#fff8be');
 if(!s)for(let i=0;i<4;i++)r(sx-28,sy+5+i*5,56,i%2+1,'#ffbb75');
 if(night){e(sx-5,sy+3,4,3,'#edd9ee');e(sx+2,sy-7,2,2,'#edd9ee')}
 for(let i=0;i<21;i++){
  const x=rand(W),y=rand(62)+26,d=~~rand(33)+12;
  const c=night?'#8d60be68':forest?'#d2fff395':'#ffb897bd';
  r(x-d/2,y,d,2,c);r(x-d/4,y-2,d*.58,2,c);r(x-3,y-4,9,2,c);
  r(x-d/2-6,y+2,d+12,1,night?'#f889b555':'#ffefb891')
 }
 const pine=(x,y,h,a,b)=>{r(x-1,y-h,2,h,b);for(let n=0;n<3;n++)for(let j=0;j<=h*.47;j++){
  const f=round(j*(.38+n*.09));r(x-f,y-h+j+n*h*.22,2*f+1,1,b);r(x-f,y-h+j+n*h*.22,f,1,a);
 }};
 function ridge(points,base,light,cap){
   for(let j=1;j<points.length;j++){
    const [x0,y0]=points[j-1],[x1,y1]=points[j];for(let x=x0;x<x1;x++){
     let h=round(y0+(y1-y0)*(x-x0)/(x1-x0)+sin(x*.32)*1.3+rand(1.5));
     r(x,h,1,133-h,y1>y0?base:light);
     if(cap&&h<72+sin(x*.26)*4+sin(x*.11)*4)r(x,h,1,Math.max(2,75-h+sin(x*.32)*5+rand(3)),y1>y0?'#9fd0de':'#fffedc')
    }
   }
 }
 if(forest){
  grad(121,41,['#155c60','#0c4a4a','#12303e']);
  ridge([[0,62],[68,87],[137,48],[187,85],[239,39],[313,97],[383,56],[435,97],[480,83]],'#38749b','#50a1ac',1);
  ridge([[0,85],[74,71],[141,110],[221,85],[257,102],[338,76],[393,96],[480,70]],'#206477','#237987');
  for(let i=0;i<110;i++){let x=rand(W);pine(x,123,rand(21)+15+Math.abs(x-240)*.14,'#17716c','#13516a')}
  for(let i=0;i<68;i++){let x=rand(W);pine(x,140,rand(31)+20+Math.abs(x-240)*.10,'#125650','#113a52')}
  for(let x=0;x<W;x+=4)e(x,140,6,~~rand(9)+2,'#2a8271');
  for(let j=0;j<68;j++){let x=rand(W),y=rand(8)+138;r(x,y,1,4,'#619671');r(x-1,y,3,1,pick(['#ff958b','#edda75','#70d7c1']))}
 }else{
  ridge([[0,95],[67,81],[133,101],[158,99],[216,125],[309,113],[392,89],[438,90],[480,71]],night?'#46267c':'#a05686',night?'#643494':'#ca6c8f');
  ridge([[0,83],[91,103],[111,101],[195,128],[298,121],[344,111],[388,104],[480,77]],night?'#241c52':'#654472',night?'#331e66':'#914a7b');
  for(let i=0;i<(night?75:38);i++){
   let x=~~rand(160)+(i%2?319:0),height=~~rand(night?42:13)+8,width=~~rand(13)+6;
   r(x,123-height,width,height,night?'#20153f':'#5b3965');r(x,123-height,width,2,night?pick(['#57e7ff','#f861cf','#8762dd']):'#fa9c83');
   for(let u=2;u<width-1;u+=4)for(let v=4;v<height-1;v+=5)if(rand()>.46)r(x+u,123-height+v,2,2,pick([w,'#ffb357','#ff8181',night?teal:'#ffd47b']))
  }
  grad(121,44,night?['#131950','#3c2474','#0c1b45']:['#ffc280','#de727c','#554486','#264576']);
  for(let i=0;i<560;i++){
   const x=rand(W),y=rand(42);let c=(Math.abs(x-sx)<rand(y+16))?pick([w,'#ffbe71',night?'#ff83ca':'#ffe797']):night?pick(['#5435a4','#fa4baa','#1973aa','#53d5f7']):pick(['#d1879b','#a45084','#ffbd9d','#725189']);
   r(x,121+y,2+rand(13),1,c);
  }
  if(!s){
   const a=372;
   for(let i=0;i<12;i++)e(a-34+i*7,125,8+~~rand(10),~~rand(9)+4,'#3a3052');
   for(let j=0;j<46;j++){let d=5+~~(j/10),q=~~(j/12)%2;r(a-d,70+j,d*2,1,q?'#aa3356':'#be8b96');r(a-d,70+j,d+3,1,q?'#ec4b46':'#ffecc7')}
   r(a-7,58,14,12,'#51324a');r(a-5,60,10,7,'#fffabd');r(a,60,1,7,'#ffb43f');
   for(let k=0;k<8;k++)r(a-k,50+k,2*k+1,1,k<6?'#f24d45':B);
   r(a,46,1,5,B);r(a-9,68,18,3,B);r(a-4,94,3,5,B);r(a,107,4,9,B);
   glow(a,63,25,'#ffdf8799');r(a-2,61,5,5,'#fffee8');
  }else{
   for(let i=0;i<5;i++){const x=i*54+105,y=128+~~rand(11);r(x,y,18,2,'#140f2c');r(x+3,y+2,12,2,'#140f2c');r(x+8,y-16,1,16,B);for(let j=0;j<14;j++)r(x+9,y-16+j,j*.6,1,i%2?'#fc85b7':'#45e1ec')}
  }
 }
 // Paseo, muelles y tarimas.
 const floor=[['#936082','#673e62','#402e52'],['#437a6b','#235456','#14354d'],['#443271','#292254','#141431']][s];
 grad(158,112,floor);
 for(let y=165;y<270;y+=13){r(0,y,480,1,'#1209263d');r(0,y+1,480,1,'#fde7ac14');
  for(let x=~~rand(55);x<480;x+=73){r(x,y+1,1,12,'#25152e5a');r(x+3,y+4,1,1,'#21133177');r(x-3,y+9,1,1,'#21133177')}
 }
 for(let i=0;i<334;i++)r(rand(480),166+rand(104),2+rand(23),1,i%2?'#fff2ac0d':'#270d421c');
 for(let i=0;i<=480;i+=32){r(i,148,4,16,'#352247');r(i,148,4,2,'#e5a77c');r(i,150,1,13,'#ad6a6e')}
 r(0,151,480,3,'#633b59');r(0,151,480,1,'#ffbd88');
 function booth(x,y,col,shade){
  r(x,y+11,71,50,B);r(x+5,y+12,61,47,'#592645');
  for(let i=0;i<9;i++){r(x+5+i*7,y+20,5,25,'#993f45');r(x+6+i*7,y+22,3,20,'#db6a43')}
  r(x+6,y+21,59,3,'#44233d');r(x+6,y+34,59,2,'#44233d');
  for(let k=0;k<11;k++){
   const q=pick([teal,'#f7bb37','#ffebc7','#f16ba3']);
   r(x+8+5*k,y+27,3,6,q);r(x+9+5*k,y+26,1,2,w)
  }
  for(let i=0;i<8;i++){let b=x+6+7*i;r(b,y+40,5,4,pick(['#7cda96','#f78a35','#ffc14e','#e6ec9a']));r(b+1,y+39,3,1,w)}
  for(let j=0;j<13;j++){
   let a=8+j*.65;for(let i=0;i<7;i++)r(x+35+(i-3.5)*a,y+j,a+1,1,i%2?'#ffdfac':col)
  }
  for(let i=0;i<7;i++)box(x-3+i*11,y+12,11,7,i%2?'#da917e':shade,2);
  for(let v of [0,67]){r(x+v,y+19,4,40,'#5b2b47');r(x+v,y+19,1,40,'#ffa761')}
  r(x-2,y+44,75,5,'#713a4e');r(x-2,y+44,75,2,'#ffdb73');r(x+3,y+49,65,10,shade);
  for(let v of [5,61]){r(x+v,y+18,1,4,B);box(x+v-2,y+20,6,8,'#ffdc69');glow(x+v,22+y,12,'#ffca4a88')}
 }
 booth(-9,102,night?'#ff4f9d':'#f64f53','#992e5c');booth(419,102,forest?'#76d179':'#38d7da','#25587b');
 for(let side of [0,1]){
  for(let x=0;x<=240;x++){
   let xx=side?480-x:x,y=14+round(21*sin(Math.PI*x/240));
   r(xx,y,1,1,B);
   if(x%16===0){
    if(x%32===0){r(xx,y,1,4,B);e(xx,y+5,2,2,'#fff7bc');glow(xx,y+5,10,'#ffdd7f75')}
    else {let c=pick(['#ff5480','#ffca44','#6deac6','#fff2c7']);for(let j=0;j<9;j++){let d=4-~~(j/2);r(xx-d,y+j+1,d*2+1,1,c)}}
   }
  }
 }
 });
}
window.scenery=function(ctx,index=0,t=0){
 let s=(index%3+3)%3;
 ctx.save();ctx.imageSmoothingEnabled=false;ctx.scale(2,2);ctx.drawImage(scene(s),0,0);
 const r=(x,y,w,h,c)=>{ctx.fillStyle=c;ctx.fillRect(round(x),round(y),w,h)};
 for(let i=0;i<38;i++){
  let x=(i*119+sin(t*1.4+i)*4+500)%343+69,y=(i*53)%25+123;
  if(s===1){y-=i%5*17;x+=sin(t+i)*10;y+=8*sin(t*1.25+i)}
  if(sin(t*2+i*3.32)>.1)r(x,y,s===1?2:4+i%6,1,s===1?'#faef78':s===0?'#fff4c8':'#32eaff')
 }
 if(s!==1)for(let i=0;i<4;i++){let x=510-((t*15+i*13+192)%560),y=68+sin(t*.6+i)*6+i*4;
  for(let d=-3;d<=3;d++)r(x+d,y+Math.abs(d)*sin(t*4+i)*.7,1,1,s===0?'#563052':'#b791cc')
 }
 ctx.restore();
};
function person(k,o,pin,bob,lookCode){
return asset(['g',k,o,pin,bob,lookCode].join('-'),36,44,({r,l,e,box,matrix,outline,g})=>{
 const [cap,cut,cheek,eyes,shirt]=[1,10,100,1000,10000].map(div=>{
  const digit=Math.floor(lookCode/div)%10;return digit<=4?digit:0
 });
 const face=['#ffcc9d','#df8343','#ffe8c7','#ffe2c9','#ffabc1','#ffc691'][k],
 blush=['#dc8266','#a54833','#bf7964','#e9979d','#f46184','#fc815e'][k],
 [a,b,c]=[['#eee0c4','#bc8990',w],['#50772e','#19352c','#8ca742'],['#ffead0','#305677','#fec083'],['#332944','#19142b','#6c5973'],['#bd80eb','#7c45af','#f6c6ff'],['#ffbe1c','#cd511e','#ffed86'],['#f85061','#ac2e54','#ffae6b'],['#9951e5','#542896','#e1acff'],['#14c3b4','#106478','#73fff0']][o?o+5:k];
 const leg=k===4?a:k===5?'#394676':'#372c41',hair=k===5?'#281e3c':'#1d182e';
 const dark=k===3?'#36263d':'#65404c';
 if(k===5){e(8,23,6,5,hair);e(28,21,4,6,hair);l(4,21,1,23,hair,2)}
 for(let j=0;j<2;j++){
  let x=9+11*j;
  box(x,31,7,8,leg);r(x+2,32,4,4,k===4?'#caa1ff':'#453b5e');
  r(x,35,7,1,ink);
  let q=x-2+j;
  box(q,37,10,5,B);r(q+1,37,7,2,k===3?'#574356':c);r(q+1,39,8,1,k===3?'#45344d':a);
  r(q+2,38,4,1,w);r(q,41,10,1,k===1?'#b37444':w);r(q+1,42,8,1,k===1?'#834035':'#bc8eaf')
 }
 g.save();g.translate(0,bob);
 box(10,23,16,11,b);r(11,25,14,7,a);r(12,26,1,4,c);r(18,26,1,7,b);r(13,23,9,4,B);r(15,24,5,2,face);r(20,29,4,2,b);r(21,29,3,1,c);
 for(let j=0;j<2;j++){
  let x=5+j*21;box(x,24,5,7,b);r(x,25,5,4,a);r(x+1,25,3,1,c);r(x+2,26,2,1,c);
  const h=x-1+j,y=k===0?24:29;
  box(h,y-1,6,6,B);box(h,y,5,4,k===2?'#20517b':face);r(h+1,y+3,3,1,k===2?'#137ba5':blush);r(h+1,y,2,1,k===2?teal:w)
 }
 if(k===0){
  e(18,14,10,9,face);e(10,17,7,6,face);e(26,16,7,6,face);e(18,19,10,5,face);
  r(6,13,4,1,w);r(13,7,5,1,w);
  if(!eyes){
   l(11,12,15,13,ink);l(22,11,26,10,ink);
   for(let j=0;j<2;j++){let x=14+j*10,y=16-j*2;e(x,y,5,3,gold);e(x,y,4,3,ink);r(x-2,y-2,1,2,j?teal:'#ff57bd')}
   l(18,15,19,15,gold);l(5,17,9,16,gold)
  }
  matrix(17,18,['.......xx','...xxxxwx','xxxwwwwx.','.xwwwxx..','..xxx....'],{x:ink,w});
  if(!cap)matrix(6,1,['.Y.....Y...Y','YYY...YY..YY','.yY..YyY.Yy.','.yYYYYyYYyY.','..YyyRyyyY..','..YyYYYyyY..','...yyyyYY...','...YYY......'],{Y:gold,y:'#df790a',R:'#db1751'});
  e(22,27,2,2,gold);r(22,27,1,1,ink)
 }
 if(k===1){
  for(let j=0;j<2;j++){
   let x=7+22*j;
   e(x,9,5,6,'#8c402a');e(x,8,4,5,face);e(x,9,3,4,'#ffad8a');r(x-1,9,3,3,'#d45d5e');
   let v=14+j*8;box(v,3,3,7,'#81462e');r(v+1,3,1,5,'#ffd999')
  }
  e(18,15,10,9,face);e(18,18,12,6,face);r(10,21,17,2,'#c76437');e(18,21,5,3,'#ffe5af');
  for(let j=0;j<2;j++){
   let x=13+10*j;if(!eyes){e(x,16,2,3,ink);r(x-1,14,2,2,w);r(x,18,1,1,'#99456a')}r(8+19*j,18,2,1,w);r(10+15*j,20,1,1,w)
  }
  matrix(15,18,['..xxx..','...x...','x..x..x','.xx.xx.'],{x:ink});
  l(15,9,17,11,'#a4542c');r(18,11,2,1,'#a4542c');l(19,8,21,10,'#a4542c')
 }
 if(k===2){
  box(5,8,26,17,'#c8876c',3);box(5,7,26,16,face,3);r(8,7,20,2,w);box(7,10,22,12,'#183954',2);box(8,11,20,10,'#08192d',2);
  for(let x of [3,30]){box(x,13,3,7,'#276b8c');r(x+1,14,1,3,teal)}
  if(!eyes)for(let x of [10,21])matrix(x,14,['..cc.','.cccc','cc..c'],{c:teal});
  matrix(16,17,['cccc','.cc.'],{c:teal});r(17,4,2,4,'#306282');e(18,4,2,2,'#ff7134');r(17,3,2,1,w)
 }
 if(k===3||k===5){
  e(18,15,12,10,hair);box(7,11,22,13,face,4);
  e(7,17,2,2,face);e(29,17,2,2,face);
  if(k===3){
   if(!eyes){
    for(let x of [8,20]){box(x,14,9,5,ink);r(x+1,15,7,2,w);r(x+3,17,4,1,w)}
    r(16,15,5,1,ink)
   }
   matrix(10,19,['xxxxxxxxxxxxxxxx','.xwwwxwwxwwxwwx.','..xwxxwxxwxxwx..','...xxxxxxxxxx...','....xxxxxxxx....'],{x:ink,w});
   for(let i=0;i<5;i++){let x=9+4*i;let y=[6,4,5,4,7][i];e(x,y+3,5,4,hair);l(x-3,y+2,x+2,y+7,hair,2);l(x-2,y,x+1,y+3,'#4b4057');l(x,y-2,x+4,y-3,hair)}
  }else{
   for(let x of [11,22]){if(!eyes){r(x,15,3,5,ink);r(x,15,1,1,w)}r(x-2,20,3,1,blush)}
   r(17,21,3,1,ink);l(16,20,16,20,ink);r(20,20,1,1,ink);
   e(18,10,12,5,hair);l(11,12,9,17,hair,2);l(17,11,15,15,hair,2);l(27,12,30,17,hair,2);
   if(!cap){
    e(18,10,12,7,'#bb2748');box(5,9,26,4,'#e43643');r(6,9,24,1,'#ffe7bd');
    for(let j=0;j<5;j++){let x=10+j*4;r(x,6,1,3,w);r(x-1,7,3,1,w)}
    e(18,3,3,2,'#e43643');r(17,2,3,1,'#ff9863');
    for(let x of [6,30]){r(x,12,1,10,'#c82742');e(x,22,2,2,'#e33945');r(x,21,1,1,'#ff7958')}
   }
  }
 }
 if(k===4){
  e(18,15,11,9,face);
  for(let j=0;j<2;j++){
   let x=5+j*26;e(x,17,4,9,'#ed699d');e(x,16,3,9,face);l(x,j?9:10,13+j*10,7,face,4);l(8+j*19,12,9+j*17,21,'#d5558c');r(x-2,12,1,6,'#ffcddd')
   let z=11+j*9;if(!eyes)matrix(z,15,['.xxx.','xx.xx','x...x'],{x:ink});r(z-1,19,3,1,blush)
  }
  box(16,18,5,5,ink);r(17,20,3,2,'#f85286');
  if(!cap){e(22,6,3,3,'#b37aea');e(28,7,3,3,'#b37aea');e(25,7,2,2,'#e5b0ff');r(20,5,3,1,w)}
 }
 const star=['..y..','yyyyy','.yyy.','.y.y.'];
 if(!shirt){
  l(24,24,11,34,ink,3);l(24,24,11,34,teal,2);
  box(8,30,9,7,ink);box(9,31,7,5,'#068d9e');r(9,31,7,2,'#05cdbf');
  matrix(10,31,star,{y:gold})
 }
 // Ropa. La paleta conserva el estilo elegido, incluso al cambiar de cuerpo.
 if(shirt){
  const navy='#173762',sky='#66e7fe';
  r(10,25,16,9,b);r(11,25,14,8,a);
  if(shirt===1){
   for(let y of [25,29,33])r(10,y,16,2,navy);
   r(11,27,14,2,w);r(11,31,14,2,w);
   box(11,24,14,3,'#ed4b62');r(12,24,12,1,'#ff9589');r(20,26,3,6,'#ed4b62');r(20,30,3,1,gold)
  }else if(shirt===2){
   r(11,25,2,8,c);r(23,25,2,8,c);
   for(let j=0;j<3;j++){r(14+j,24+j,2,1,b);r(20-j,24+j,2,1,b)}
   matrix(16,28,['xxxx','..xx','..x.','.xx.','.x..'],{x:k===0||k===2?navy:w});
   if(k!==0)for(let x of [5,26])r(x,25,5,2,w)
  }else if(shirt===3){
   box(9,24,18,11,ink);r(15,25,6,9,w);r(10,25,5,8,'#494361');r(21,25,5,8,'#494361');
   l(12,24,16,28,a,2);l(23,24,19,28,a,2);r(11,30,3,1,teal);r(22,30,3,1,teal);
   r(17,29,2,4,b);r(14,33,1,2,gold)
  }else{
   box(9,25,18,10,navy);r(10,25,16,2,sky);r(11,26,14,2,w);
   l(11,25,17,29,'#265ca7',2);l(24,25,18,29,'#265ca7',2);
   l(13,25,17,28,w);l(22,25,18,28,w);
   matrix(15,28,['xx..xx','xxxxxx','..xx..','.xxxx.','.x..x.'],{x:'#ff4859'});
   r(11,33,3,1,gold);r(22,33,3,1,gold)
  }
 }
 // El flequillo deja libre la zona de los ojos y el hocico del pudú.
 if(cut){
  const [d,m,h]=[null,['#172655','#235da3','#6ee6ff'],['#853539','#ed7734','#ffd991'],['#79255c','#e82c77','#ff98bc'],['#433074','#9769d9','#d3baff']][cut];
  const base=k===5&&!cap?11:8;
  if(cut===1){
   box(8,base-1,20,5,d,2);r(10,base-1,15,3,m);
   for(let i=0;i<4;i++){let x=10+i*4;
    l(x+1,base+1,x-1,base+4-i%2,d,2);l(x,base+1,x-1,base+3,m);r(x+1,base,2,1,h)}
  }else if(cut===2){
   for(let i=0;i<5;i++){
    const x=9+4*i,y=base+(i%2?1:0);
    e(x,y+1,3,3,d);e(x,y,3,3,m);r(x-1,y-1,2,1,h);r(x,y+1,2,1,d)
   }
  }else if(cut===3){
   for(let i=0;i<5;i++){
    const x=9+4*i,y=base+(i%2?1:0);
    for(let j=0;j<6;j++)r(x-Math.floor(j/2),y-4+j,j+1,d);
    l(x,y-2,x+1,y+1,m,2);r(x,y-2,1,2,h);l(x,y+2,x-1,y+4,m)
   }
  }else{
   for(let i=0;i<5;i++){
    l(20+i,base-3,10+i,base+3,d,2);l(20+i,base-3,10+i,base+2,m)
   }
   l(22,base-2,15,base+1,h);l(21,base-2,27,base+3,d,2);l(23,base-1,27,base+2,m);
   l(11,base+1,8,base+6,d,2);l(11,base+1,8,base+5,h)
  }
 }
 if(eyes){
  const glow=k===2?teal:ink;
  for(let j=0;j<2;j++){
   const x=13+10*j,y=k===0?15:16;
   if(eyes===1||eyes===4&&j===0){
    box(x-2,y-3,5,6,glow);r(x-1,y-2,2,2,w);r(x+1,y+1,1,1,k===2?'#2879b1':'#ec69ad')
   }else if(eyes===2||eyes===4){
    matrix(x-3,y-2,['..xxx..','.xx.xx.','xx...xx'],{x:glow})
   }else{
    box(x-5,y-3,10,6,k===2?teal:'#593972');box(x-4,y-2,8,4,'#100f26');
    l(x-3,y+1,x,y-2,'#8154de');r(x+1,y-2,2,1,w);r(17,y-1,2,1,ink)
   }
  }
 }
 if(cheek){
  const pos=k===3?7:k===2?8:8,red=k===2?'#ff91e3':'#db436e';
  if(cheek===1)for(let x of [pos,33-pos])matrix(x-1,18,['x.x.','...x','.x..'],{x:k===2?gold:'#994128'});
  if(cheek===2)for(let x of [pos+1,35-pos]){box(x-2,19,5,3,red);r(x-1,19,2,1,'#ffb199')}
  if(cheek===3)matrix(pos-1,17,['..dd.','.dyy.','dyyyd','.dyd.','.yd..','dd...'],{d:'#ac304d',y:gold});
  if(cheek===4)matrix(pos-1,18,['...rrr.','.rrwrrr','rrwwwr.','.rrwr..','..rr...'],{r:'#e85167',w});
 }
 // Los accesorios ocupan la misma zona en los seis cuerpos. El pudú conserva sus orejas.
 if(cap===1){
  e(17,7,10,5,'#17305d');box(7,5,21,5,'#295caf',2);r(12,3,10,3,'#377bd3');
  r(13,3,6,1,'#8edfff');r(16,1,4,2,'#ff4658');box(8,8,24,3,ink);
  box(9,8,23,2,'#ff5362');r(20,8,10,1,'#ffad90');matrix(16,4,star,{y:w})
 }else if(cap===2){
  e(18,7,10,5,'#107c80');r(9,5,18,4,'#1fc8b0');
  for(let x=11;x<27;x+=3)r(x,5,1,3,'#8bf9ca');
  box(6,7,24,4,'#17526d');r(7,7,22,2,'#3ef7c0');r(10,8,4,2,w);
  e(18,3,3,2,'#fc9060');r(16,2,3,1,'#ffed9f')
 }else if(cap===3){
  e(18,8,12,3,'#30795f');r(9,8,17,1,'#6add98');
  for(let i=0;i<5;i++){
   const x=8+5*i,y=[9,6,5,6,9][i],petal=i%2?'#ff6d97':w;
   matrix(x-2,y-3,['.ppp.','.php.','ppgpp','.ggg.','ppgpp','.ppp.'],{p:petal,h:w,g:'#ffac31'})
  }
 }else if(cap===4){
  const gap=k===0?14:k===4?13:12;
  box(18-gap,4,2*gap+1,3,'#402952');r(11,4,15,1,'#ae7efe');
  for(let j of [-1,1]){
   const x=18+j*gap;l(x,5,x+j,14,ink,2);box(x-2,12,5,10,ink);
   box(x-2,13,5,7,'#8851db');r(x,14,2,4,teal);r(x,14,1,1,w)
  }
 }
 if(pin){e(27,10,4,4,'#bd3a64');matrix(25,8,star,{y:'#fff348'})}
 g.restore();outline()
 });
}
function companion(k){
 return asset('pet'+k,19,20,({e,r,box,matrix,outline,l})=>{
 if(k===0){e(9,9,5,5,w);e(5,10,3,3,w);e(13,10,3,3,w);matrix(6,14,['..yyy.','.yyy..','yyyyy.','..yy..','.yy...'],{y:gold})}
 if(k===1){e(9,11,7,5,'#fd414c');box(4,11,11,6,'#ffe2a6');r(6,17,2,2,'#d3743d');r(11,17,2,2,'#d3743d');r(5,8,2,2,w);r(11,7,2,2,w);l(9,6,6,3,'#74bc28',2);l(10,5,14,2,'#c8eb33',2)}
 if(k===2){r(2,6,15,2,'#e26224');for(let x of [2,14])r(x-1,5,5,1,w);e(9,10,6,5,'#ff7722');e(9,10,4,4,B);e(9,10,2,2,teal);r(9,9,1,1,w);r(8,17,3,1,teal)}
 if(k===3){e(9,11,5,5,'#723689');for(let j of [0,1]){r(5+j*8,5,1,4,'#ab4cb8');let x=2+11*j;box(x,5,4,8,'#ae47a6');r(x,7,3,4,'#723689')}}
 if(k===4){matrix(2,4,['.......y.......','......yyy......','.....yyyyy.....','...yyyyyyyyy...','yyyyyyyyyyyyyyy','.yyyyyyyyyyyyy.','..yyyyyyyyyyy..','...yyyyyyyyy...','...yyyyyyyyy...','...yyyyyyyyy...','..yyyyyyyyyyy..','..yyyy...yyyy..','..yy.......yy..'],{y:gold})}
 if(k===5){
  r(7,13,1,5,'#ff7335');r(10,13,1,5,'#ff7335');e(10,11,5,4,w);e(7,6,4,4,w);r(1,7,5,2,gold);r(6,6,1,2,B);r(5,9,7,2,teal);r(11,12,5,2,'#8699ab')
 }
 if(k!==2&&k!==5){let y=k===1?12:9;for(let x of [6,11])r(x,y,1,2,k===3?w:ink);r(8,y+2,2,1,ink)}
 outline()
 })
}
window.drawHero=function(ctx,player,x,y,scale=1,t=0){
 const k=Math.max(0,Math.min(5,player.kind|0)),pet=player.pet===undefined?k:player.pet|0;
 const tick=t*4+k*1.87,bob=sin(tick)>.34?1:0;
 ctx.save();ctx.translate(round(x),round(y));ctx.scale(scale,scale);ctx.imageSmoothingEnabled=false;
 ctx.fillStyle='#140c3180';ctx.fillRect(-27,-5,54,6);ctx.fillRect(-20,1,40,2);
 const lookCode=Number.isInteger(player.lookCode)&&player.lookCode>=0&&player.lookCode<=99999?player.lookCode:0;
 ctx.drawImage(person(k,Math.max(0,Math.min(3,player.outfit|0)),!!player.hat,bob,lookCode),-41,-100,82,100);
 if(pet>=0&&pet<=5){ctx.fillRect(34,-4,28,4);ctx.drawImage(companion(pet),30,-41+round(sin(tick+1)*3),37,39)}
 ctx.restore();
};
})();
