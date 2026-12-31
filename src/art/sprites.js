export const ink='#120f2a',white='#fff9e6',gold='#ffdd61',mint='#59f6d4',pink='#ff92be';
export function rect(c,x,y,w,h,color){c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),w,h)}
export function pill(c,x,y,w,h,color,r=12){
  c.fillStyle=color;c.beginPath();c.roundRect(x,y,w,h,r);c.fill();
}
export function label(c,str,x,y,size,color=white,maxWidth=900,align='center',weight=800) {
  c.textAlign=align;c.textBaseline='middle';c.fillStyle=color;
  c.font=weight+' '+size+'px "Trebuchet MS", "Segoe UI",sans-serif';
  c.fillText(str,x,y,maxWidth);
}
export function halo(c,x,y,r,col,alpha=.6){
  c.save();c.globalAlpha*=alpha;
  const g=c.createRadialGradient(x,y,0,x,y,r);
  g.addColorStop(0,col);g.addColorStop(1,col+'00');c.fillStyle=g;
  c.fillRect(x-r,y-r,r*2,r*2);c.restore();
}
const palette={x:ink,w:white,v:'#d3d1e0',n:'#8784a3',s:'#4e4b82',y:gold,o:'#ff8f36',t:mint,b:'#1db4bd',r:pink,p:'#a989e8',a:'#6055aa',m:'#e24960'};
const shapes={
  gull:[
    '        xxxxxxx      ',
    '       xwwwwwwwx     ',
    '      xwwwwwwwwwx    ',
    '      xwwwwwwxwwx    ',
    '      xwwwwwwxwwxxxx ',
    '       xwwwwwwwxyyyyx',
    '   xxxxxtttttttxooox ',
    ' xxbbttttxbbbbx xxx  ',
    'xxxttxwwwwwwwwx      ',
    '  xxwwwwwwwwwwx      ',
    'xxnnvwwwwwwwwvx      ',
    ' xvvwwwwwwwvvx       ',
    '  xxxvvvvooox        ',
    '     xxxxxxx         '
  ],
  wing:[
    'xxxxxxx      ',
    ' xnnvvvvxxx  ',
    ' xxnnvwwwwwx ',
    '  xnnvvwwwwwx',
    '   xvvvwwwwww',
    '    xxxvvwwww',
    '       xxxxxx'
  ],
  drone:[
    ' xxxxxxx     xxxxxxx ',
    'xxvvvvvxx   xxvvvvvxx',
    '    xyx       xyx    ',
    '   xxxxxxxxxxxxxxx   ',
    '  xoyyyyyyyyyyyyyoox ',
    ' xoooxxxxxxxxxxxooox ',
    ' xooxxsssssssssxxoox ',
    ' xooxstttssstttsxoomx',
    ' xooxstttssstttsxoomx',
    '  xomxsssssssssxmmmx ',
    '   xmmxxxxxxxxxmmmx  ',
    '    xxxxxxxxxxxxxx   ',
    '      xtx    xtx     '
  ],
  star:['     x     ','    xyx    ','    xwx    ',' xxxwwwxxx ','xywwwwyyyyx',' xyyyyyyox ','  xyyyyox  ','  xyyoyox  ',' xyyxxxoxx ',' xxx   xxx '],
  lamp:['    xxx    ','  xxwwwxx  ',' xywwwwyyx ',' xywwyyyyx ',' xywyyyyox ',' xyyyyyyox ','  xooo oxx ','   xxyxx   ','   xyyyx   ','    xxx    '],
  spark:['  w  ','  y  ','wywyw','  y  ','  w  '],
  cloud:['    xxxx    ','   xppppx   ',' xxxaappxxx ','xppaasaappax','xaawassawaax',' xasssssaax ','  xxxxxxxx  ','  r  rr  r  ',' r   r  r   '],
  shell:['   xxxxx   ',' xxxwtwxxx ','xwtwtwtwtwx','xtbtbtbtbtx','xtbtbtbtbtx',' xtbtbtbtx ','  xbtbtbx  ','   xwttx   ','  xbbbbbx  ','   xxxxx   '],
  heart:[' xx   xx ','xrrx xrrx','xwrrxrrrx','xrrrrrrrx',' xrrrrrx ','  xrrrx  ','   xrx   ','    x    ']
};
export function sprite(c,key,x,y,z=3) {
  const pattern=shapes[key];
  const l=Math.round(x-pattern[0].length*z/2),top=Math.round(y-pattern.length*z/2);
  for(let j=0;j<pattern.length;j++){
    const row=pattern[j];
    for(let i=0;i<row.length;i++){
      if(!palette[row[i]])continue;
      let width=1;while(row[i+width]===row[i])width++;
      rect(c,l+i*z,top+j*z,width*z,z,palette[row[i]]);
      i+=width-1;
    }
  }
}
export function companion(c,kind,x,y,z,t){
  if(kind===5){
    sprite(c,'gull',x,y,z);
    const flap=Math.sin(t*8);
    c.save();c.translate(Math.round(x-5*z),Math.round(y+2*z));
    if(flap<-.25)c.scale(1,-1);
    else if(flap<.32)c.scale(1,.52);
    sprite(c,'wing',-1*z,-3*z,z);c.restore();
  }else{
    halo(c,x,y+6*z,7*z,mint,.45);sprite(c,'drone',x,y,z);
    const spin=Math.round(6*Math.cos(t*34))*z;
    for(const delta of [-6,6])rect(c,x+delta*z-spin,y-z*6,spin*2,z,mint);
  }
}
export function hero(c,p,x,y,z,t){window.drawHero(c,{...p,pet:-1},x,y,z,t)}
