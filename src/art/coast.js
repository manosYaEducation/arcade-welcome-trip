import {rect,halo,white,ink,mint,gold} from './sprites.js';
const sin=Math.sin,cos=Math.cos,round=Math.round;
const noise=n=>Math.abs(Math.sin(n*177.131+89)*547.8)%1;
const boxes=(c,x,y,tiles)=>{for(const [dx,dy,w,h,v] of tiles)rect(c,x+dx,y+dy,w,h,v)};
const gradient=(c,h,stops)=>{
  const g=c.createLinearGradient(0,0,0,h);
  stops.forEach(([at,color])=>g.addColorStop(at,color));return g;
};

function sky(c,t,day,move) {
  const g=gradient(c,132,day?[[0,'#26519d'],[.34,'#3f9edd'],[.76,'#86e2e1'],[1,'#fff4af']]:
    [[0,'#1c1d53'],[.32,'#564099'],[.64,'#c05a9d'],[.85,'#ff9572'],[1,'#ffcf7e']]);
  rect(c,0,0,320,134,g);
  if(!day){
    for(let i=0;i<102;i++){
      const x=noise(i)*320,y=noise(i+312)*88;
      const glow=.45+.38*sin(t*1.4+i*2);
      c.globalAlpha=glow;rect(c,x,y,1,1,white);
      if(i%11===0){rect(c,x-1,y,3,1,white);rect(c,x,y-1,1,3,white)}
    }
    c.globalAlpha=1;
  }
  const sunX=day?246:98,sunY=day?51:86;
  halo(c,sunX,sunY,60,'#ffcc85',.64);
  for(let i=-16;i<=16;i++){
    const w=Math.round(Math.sqrt(16*16-i*i));
    if(day||i<5||i%3!==1)rect(c,sunX-w,sunY+i,2*w,1,day?'#fffbd5':i<3?'#ffefaa':'#ffbf68');
  }
  for(let i=0;i<15;i++) {
    const x=((i*83+460-(move?7:1.25)*t*(1+i%3))%448+448)%448-64;
    const y=26+(i*31)%66;
    const top=day?'#fff7cf':'#fca8a2',bot=day?'#c1e7ee':'#b76cab';
    c.globalAlpha=i%3===0?.82:.46;
    boxes(c,x,y,[[0,0,44,2,bot],[8,-2,29,2,top],[16,-4,16,3,top],[20,-6,7,3,top],[30,-3,8,2,top],[43,0,9,1,top],[18,3,27,1,top]]);
  }
  c.globalAlpha=1;
  for(let i=0;i<5;i++){
    const x=((125+i*18+t*4)%360)-20,y=51+i%3*6+2*sin(t+i);
    const wing=sin(t*3+i)>.1?-1:1;
    rect(c,x,y,1,1,ink);rect(c,x-2,y+wing,2,1,ink);rect(c,x+1,y+wing,2,1,ink);
  }
}
function land(c,t,day,move){
  for(let i=0;i<2;i++){
    const color=day?['#72b7ce','#3988aa'][i]:['#9a639b','#554b88'][i];
    for(let x=0;x<320;x+=2){
      const n=x+(move?t*(i+1)*6:0)+i*40;
      const h=round((1+sin(n*.045)+Math.abs(.65*cos(n*.14))+cos(n*.019))*(i?4:6)+3);
      rect(c,x,123-h,2,h+12,color);
    }
  }
  for(let i=0;i<42;i++){
    const x=round(noise(800+i)*320),h=2+round(noise(i+7)*9);
    const land=day?'#33658b':'#343266';
    rect(c,x,126-h,10,h+6,land);
    for(let j=0;j<3;j++)rect(c,x+j,126-h-j,10-j*2,1,land);
    rect(c,x+2,126-h+1,1,2,i%2?gold:'#ffaf7a');
    if(i%3===2)rect(c,x+5,126-h+1,2,2,'#ffe5aa');
  }
}
function ocean(c,t,day) {
  const water=c.createLinearGradient(0,129,0,180);
  water.addColorStop(0,day?'#27bbcc':'#8e80c1');water.addColorStop(.22,day?'#1498c3':'#4c4f93');
  water.addColorStop(1,day?'#254c94':'#171c53');
  rect(c,0,129,320,51,water);
  for(let i=0;i<195;i++){
    const y=round(noise(902+i)*50);
    const x=noise(480+i)*320+sin(t*1.2+i)*3;
    c.globalAlpha=(.6+sin(i+t)*.25)*.65;
    rect(c,x,129+y,2+round(noise(i)*9),1,i%2?'#9fd2ee':'#282f74');
  }
  c.globalAlpha=1;
  for(let i=0;i<27;i++){
    const x=(day?246:98)+sin(t*2+i)*(i%4+5)-i%5-2;
    rect(c,x,129+(i*17)%46,3+round(noise(i)*11),1,i%3===0?'#ffeb9c':'#faabad');
  }
}
function lighthouse(c,t,power) {
  const x=160,light=power>0;
  const beam=light?gold:'#ffd59d',shade='#6d5889',red='#ff685d',dark='#9c3a61';
  if(light) {
    c.save();c.globalAlpha=.18+power*.12;
    for(const k of [-1,1]){
      c.fillStyle='#ffefa5';c.beginPath();c.moveTo(160,61);
      c.lineTo(160+170*k,25+k*23*sin(2*t));c.lineTo(160+170*k,71+k*23*sin(2*t));
      c.closePath();c.fill();
    }
    c.restore();
  }
  boxes(c,x,132,[[-46,6,92,3,'#414076'],[-42,3,84,5,'#312d61'],[-35,0,70,6,'#2a2956'],[-28,-4,56,6,'#2c2955'],[-25,-7,49,5,'#568779'],[-16,-9,29,5,'#85af7e'],[-34,0,15,2,'#665593'],[21,3,12,2,'#665593']]);
  for(let i=0;i<54;i++) {
    const w=9+Math.floor(i/9), stripe= i>8&&i<19||i>31&&i<43;
    rect(c,x-w-2,72+i,w*2+4,1,ink);
    rect(c,x-w,72+i,w*2,1,stripe?red:'#ffe8d0');
    rect(c,x+w-6,72+i,6,1,stripe?dark:shade);
    rect(c,x+w-9,72+i,3,1,stripe?'#d74c60':'#d59fb0');
    rect(c,x-w+1,72+i,2,1,stripe?'#ff9980':'#fffad9');
  }
  for(const y of [78,96,110])boxes(c,x,y,[[-5,0,5,7,ink],[-4,1,3,4,gold]]);
  boxes(c,x,0,[[-4,116,8,10,ink],[-3,117,5,9,shade],[-14,68,28,5,ink],[-12,68,24,2,red],
   [-10,54,20,14,ink],[-8,55,16,11,beam],[-7,56,3,9,white],[3,56,2,9,dark],[-12,50,24,5,ink],
   [-9,48,18,4,red],[-7,46,14,4,red],[-4,44,8,4,red],[-1,37,2,8,ink],[-2,36,4,3,gold],[2,39,10,4,mint]]);
  for(let i=-14;i<=14;i+=4)rect(c,x+i,63,1,6,ink);
  rect(c,x-14,63,29,1,ink);
  halo(c,x,60,light?45:20,'#ffdd78',light?.76:.36);
  rect(c,x-2,57,4,6,white);
}
function pier(c,x,t,accent){
  for(const i of [-24,-9,11,22]){
    boxes(c,x+i,0,[[-4,147,8,31,ink],[-2,149,4,26,'#654465'],[-3,169,7,1,'#7988b4']]);
    const yy=round(sin(t+i));
    rect(c,x+i-6,175+yy,11,1,'#617db5');rect(c,x+i-3,177+yy,9,1,'#34346f');
  }
  boxes(c,x,0,[[-34,146,68,10,ink],[-33,147,66,5,'#b66562'],[-33,147,66,1,'#ffbc73'],[-32,152,64,2,'#553257'],[-28,155,56,2,accent]]);
  for(let j=-29;j<30;j+=11){rect(c,x+j,149,1,3,'#7d4652');rect(c,x+j+3,149,1,1,'#ffad79')}
  for(const dx of [-30,27])boxes(c,x+dx,0,[[0,-0+137,5,10,ink],[1,139,3,6,'#c67969'],[0,138,5,1,accent]]);
}
const buffers=new Map();
export function coast(c,t,{day=false,move=false,power=0,piers=true}={}){
  const id=Number(day)+2*Number(move)+4*Number(piers);
  let state=buffers.get(id);
  const frame=Math.floor(t*18);
  if(!state){
    const canvas=document.createElement('canvas');canvas.width=320;canvas.height=180;
    state={canvas,g:canvas.getContext('2d'),frame:-1};buffers.set(id,state);
  }
  if(state.frame!==frame||state.power!==power) {
    const g=state.g;
    sky(g,t,day,move);land(g,t,day,move);ocean(g,t,day);
    if(!move)lighthouse(g,t,power);
    if(piers){pier(g,41,t,mint);pier(g,279,t,'#ff92be')}
    state.frame=frame;state.power=power;
  }
  c.save();c.imageSmoothingEnabled=false;c.drawImage(state.canvas,0,0,960,540);c.restore();
}
