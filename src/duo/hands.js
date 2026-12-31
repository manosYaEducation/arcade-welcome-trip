import {clamp} from './game.js';

// Se reflejan coordenadas, nunca se usa el nombre de la mano ni una identidad biométrica.
export function center(hand,single=false) {
  if (!Array.isArray(hand)||hand.length<18) return null;
  const p=[0,5,9,13,17].map(i=>hand[i]);
  if(p.some(v=>!v||!Number.isFinite(v.x)||!Number.isFinite(v.y)))return null;
  const palm=Math.hypot(p[1].x-p[4].x,p[1].y-p[4].y);
  const x=1-p.reduce((a,v)=>a+v.x,0)/5, y=p.reduce((a,v)=>a+v.y,0)/5;
  if(x<0||x>1||y<0||y>1||palm<.032||(!single&&Math.abs(x-.5)<.022))return null;
  return {x,y,side:x<.5?0:1,palm};
}
export class Hands {
  constructor(single=false){this.single=single;this.reset()}
  reset(){
    this.points=[null,null];this.base=[null,null];this.values=[0,0];
    this.stable=0;this.ready=false;this.last=null;this.motion=false;
  }
  sample(hands,time) {
    const dt=this.last===null?0:clamp(time-this.last,0,.13);
    this.last=time;this.motion=false;
    const candidates=(hands||[]).map(h=>center(h,this.single)).filter(Boolean);
    for (const k of [0,1]) {
      const before=this.points[k],track=before&&time-before.time<.36;
      const weight=p=>track?-Math.hypot(p.x-before.x,p.y-before.y):p.palm;
      const point=candidates.filter(p=>this.single||p.side===k).sort((a,b)=>weight(b)-weight(a))[0];
      if(!point)continue;
      const y=track?.56*point.y+.44*before.y:point.y;
      this.points[k]={...point,y,time};
      if (!this.ready) {
        this.base[k]=track?.77*this.base[k]+.23*y:y;
      } else {
        const value=clamp((this.base[k]-y-.025)/.205);
        if(Math.abs(value-this.values[k])>.08)this.motion=true;
        this.values[k]=value;
      }
    }
    const valid=this.points.every(p=>p&&p.time===time&&p.y>.29&&p.y<.91);
    if(!this.ready){
      this.stable=valid?this.stable+dt:0;
      if(this.stable>=.8)this.ready=true;
    }
    return this;
  }
  visible(time){return this.points.map(p=>!!p&&time-p.time<.46)}
}
