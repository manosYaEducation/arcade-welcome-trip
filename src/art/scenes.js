import {coast} from './coast.js';
import {rect,pill,label,halo,sprite,companion,hero,ink,white,mint,pink,gold} from './sprites.js';
import {targets,GOAL} from '../duo/game.js';
import {PRIZES} from '../flight/game.js';
const sin=Math.sin,cos=Math.cos, colors=[mint,pink];
function stroke(c,x1,y1,x2,y2,col,width){
  c.strokeStyle=col;c.lineWidth=width;c.beginPath();c.moveTo(x1,y1);c.lineTo(x2,y2);c.stroke();
}
function burst(c,x,y,time,color) {
  const r=105*(1-time);
  c.save();c.globalAlpha=time;
  for(let i=0;i<18;i++){
    const dx=sin(i*3.49)*r,dy=cos(i*3.49)*r;
    rect(c,x+dx,y+dy,7,7,i%2?white:color);
  }c.restore();
}
function tag(c,name,x,y,color) {
  c.font='800 22px "Trebuchet MS", sans-serif';
  const w=Math.max(86,Math.min(214,c.measureText(name).width+42));
  pill(c,x-w/2,y-20,w,40,ink,9);
  label(c,name,x,y+1,22,color,w-16);
}
function tip(c,text,color=white){
  pill(c,212,472,536,48,ink+'e6',12);label(c,text,480,497,24,color,510);
}
function hud(c,title,remaining,score){
  pill(c,18,17,290,54,ink+'eb');label(c,title,163,45,25,mint,275);
  pill(c,411,17,138,54,ink+'eb');label(c,'0:'+String(Math.ceil(remaining)).padStart(2,'0'),480,45,32,remaining<=7?pink:white);
  pill(c,696,17,246,54,ink+'eb');sprite(c,'star',727,43,3);
  label(c,score+' pts',829,45,26,gold,177);
}
function catcher(c,x,y,side,strength,dir,live){
  const color=colors[side];
  rect(c,x-5,170,10,202,ink);rect(c,x-2,178,4,187,'#806793');
  for(let i=0;i<5;i++)rect(c,x-7,180+i*45,14,3,'#ad9cc8');
  if(live){
    const top=dir?163:360;
    pill(c,x-27,top-19,54,39,ink,11);label(c,dir?'↑':'↓',x,top,34,color);
    if((dir?strength>.68:strength<.35))halo(c,x,y,55,color,.56);
  }
  pill(c,x-30,y-11,60,23,ink,6);pill(c,x-25,y-7,50,11,color,4);
  rect(c,x-16,y-6,26,3,white);
}
export function duoScene(c,s,players,t,{demo=false,visible=null,calibrate=false,paused=false,practice=false,banner='',onlineSide=-1}={}){
  c.save();
  coast(c,t,{power:s.phase==='fly'?1:s.beams?0.44:0});
  const want=targets(s),x=[211,749],a=s.heights;
  const y=a.map(h=>349-h*157);
  const line=u=>y[0]+(y[1]-y[0])*u+sin(u*Math.PI)*(46-16*(a[0]+a[1]));
  const cordX=u=>x[0]+(x[1]-x[0])*u;
  for (const [weight,color] of [[13,ink],[6,'#ffffcc']]){
    c.lineWidth=weight;c.lineJoin='round';c.strokeStyle=color;c.beginPath();
    for(let i=0;i<=50;i++)c.lineTo(cordX(i/50),line(i/50));
    c.stroke();
  }
  for(let i=1;i<=15;i++){
    const u=i/16;
    rect(c,cordX(u)-3,line(u)-3,6,6,i%2?'#ffa249':gold);
  }
  for(const side of [0,1]){
    const xx=side?837:123;
    stroke(c,xx+(side?-33:33),379,x[side],y[side],ink,12);
    stroke(c,xx+(side?-33:33),379,x[side],y[side],colors[side],5);
    hero(c,players[side],xx,438-6*a[side],demo?1.57:1.31,t+side);
    const name=onlineSide===side?'Tú · '+players[side].name:players[side].name;
    tag(c,practice&&side?'Guía':name,xx,493,colors[side]);
    catcher(c,x[side],y[side],side,a[side],want[side],!demo&&!calibrate&&s.phase!=='fly');
    if(visible&&(onlineSide===-1||onlineSide===side)){
      const ok=visible[side];
      tag(c,ok?'✓ Mano':'¿Mano?',xx,110,ok?colors[side]:white);
    }
  }
  const u=s.x, fly=s.phase==='fly';
  const bx=cordX(u), by=fly?line(.5)+(182-line(.5))*Math.min(1,s.launch*2):line(u)-24;
  for(let i=1;i<=6;i++){
    const xx=bx-40*s.speed*i/4+sin(i+t*4)*8;
    rect(c,xx,by+cos(i+t*5)*14,5,5,gold);
  }
  halo(c,bx,by,66,'#ffe57b',.9);sprite(c,'lamp',bx,by,4);
  if(s.burst>0)burst(c,fly?480:bx,fly?182:by,Math.min(1,s.burst/(fly?1.23:.45)),gold);
  if(s.phase==='lift'){
    pill(c,384,235,192,24,ink);rect(c,391,241,Math.round(178*s.charge),11,mint);
  }
  if(!demo){
    hud(c,'Faros  '+s.beams+' / '+GOAL,s.remaining,s.score);
    if(banner){
      pill(c,178,232,604,66,ink+'f5');
      label(c,banner,480,267,26,gold,580);
    }else if(calibrate||paused){
      pill(c,244,225,472,93,ink+'f7');
      label(c,calibrate?'Una mano por lado':'Pausa · Buscando una mano',480,252,27,gold,450);
      label(c,'Muestren las palmas a la altura del pecho',480,288,21,white,440);
    }else{
      const txt=fly?'¡Faro encendido!':s.phase==='lift'?'¡Las dos manos arriba!':s.from?'←   Pásala a la izquierda':'Pásala a la derecha   →';
      tip(c,txt,fly||s.phase==='lift'?gold:colors[s.from]);
    }
  }else{
    for(let i=0;i<5;i++)sprite(c,'spark',bx+sin(i*36+t)*(50+i*5),by+cos(i*17+t)*47,i%2?2:3);
  }
  c.restore();
}

export function flightScene(c,s,player,kind,t,demo=false){
  c.save();coast(c,t,{day:true,move:true,piers:false});
  const x=demo?337:185,y=demo?268+sin(t*2)*28:s.y,z=demo?2:1;
  if(player.trail){
    for(let i=20;i>=0;i--){
      const a=i/20,px=x-(34+i*7)*z,py=y+z*(17+sin(a*5+t*5)*(5+10*a));
      rect(c,px,py,9*z,(11-7*a)*z,'#194b84');
      rect(c,px,py-3*z,9*z,(10-7*a)*z,i%4?mint:white);
      if(i%6===2)sprite(c,'spark',px,py-12*z+sin(i+t*4)*5,1.4*z);
    }
  }else for(let i=0;i<7;i++){
    const px=x-(60+((i*22+t*65)%140))*z;
    rect(c,px,y+z*(10+sin(i*20+t*3)*18),16*z,4*z,i%3?white:gold);
  }
  const prize=(type,x,y,scale=4)=>{
    if(type==='shell')halo(c,x,y,48,mint);
    if(type==='star')halo(c,x,y,47,'#ffdb67');
    sprite(c,type,x,y,scale);
  };
  if(demo) {
    for(let i=0;i<4;i++)prize(i===3?'shell':'star',540+101*i,240+sin(t+i*.71)*77,5);
    prize('cloud',746,400+sin(t)*12,7);
  } else for(const o of s.objects)prize(o.type,o.x,o.y,o.type==='cloud'?5:4);
    if(!demo&&s.route?.gate){
      // Faro móvil con un aro abierto de píxeles a la altura de la entrega.
      const {x:cx,y:cy}=s.route.gate;
      halo(c,cx,cy,93,gold);
      for(let i=0;i<32;i++){
        const angle=i*Math.PI/16;
        const px=cx+Math.cos(angle)*47,py=cy+sin(angle)*68;
        rect(c,px-7,py-7,15,15,ink);
        rect(c,px-4,py-4,9,9,(i+Math.floor(t*7))%4?gold:white);
      }
      sprite(c,'spark',cx,cy,4);
    }
    hero(c,player,x-10*z,y-7*z,.72*z,t);
  companion(c,kind,x,y+20*z,5*z,t);
  if(!demo){
    hud(c,(kind===5?'Brisa':'Rotor')+' · '+player.name,s.remaining,s.score);
    if(s.flash>0){
      const v=PRIZES[s.hit],col=v>0?gold:pink;
      burst(c,x,y,s.flash/.45,col);tag(c,(v>0?'+':'')+v,x+115,y-45,col);
    }
    if(s.route){
      const en=player.locale==='en',r=s.route;
      const routeText=r.lights===3?(en?'All three beacons lit!':'¡Encendiste los tres faros!'):
        r.flash>0?(en?'Beacon lit!':'¡Faro encendido!'):r.cargo?(en?'Fly through the gold ring':'Cruza el aro dorado'):
        (en?'Pick up a shell':'Atrapa una conchita');
      if(r.cargo)sprite(c,'shell',x-82,y,3);
      if(r.flash>0&&r.lights<3)burst(c,x,y,r.flash/.9,gold);
      tip(c,r.lights+'/3   ·   '+routeText,r.cargo||r.lights===3?gold:mint);
    }else tip(c,player.locale==='en'?'★  +1      Shell  +3      Cloud  −2':'★  +1      Conchita  +3      Nube  −2');
  }
  c.restore();
}
export function cazaCover(c,p,t){
  c.save();window.scenery(c,1,t);
  const x=478+sin(t*1.1)*200;
  for(let i=0;i<10;i++){
    let y=(330+143*i+75*t)%410;
    const dx=74+89*i;
    if(i%4)halo(c,dx,y,70,'#ffee72',.76);
    sprite(c,['cloud','lamp','star','lamp'][i%4],dx,y,i%2?5:6);
  }
  window.drawHero(c,p,x,471,1.93,t);tag(c,p.name,x,502,mint);c.restore();
}
export function passportCover(c,p,kind,t){
  c.save();coast(c,t,{piers:false,power:kind===5?.65:0});
  rect(c,0,0,960,540,'#0e0b2d55');
  halo(c,486,263,279,kind===5?'#ffda8a':'#9efade',.7);
  pill(c,273,393,406,41,ink,20);pill(c,283,390,386,28,kind===5?gold:mint);
  hero(c,p,408,403,2.26,t);companion(c,kind,599,286+15*sin(t*2),9,t);
  for(let i=0;i<16;i++)sprite(c,'spark',480+sin(i*11.2+t*.26)*246,275+cos(11.2*i+t*.26)*165,i%3+2);
  tag(c,p.name+' + '+(kind===5?'Brisa':'Rotor'),480,475,gold);
  c.restore();
}
