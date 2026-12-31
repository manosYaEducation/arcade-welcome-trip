// Autorización de UNA ronda en la interfaz. No es una transferencia ni una prueba de propiedad.
import {KEY,makeKey,publicLook,asPlayer} from './protocol.js';
import {sdk,deadline} from './room.js';

export const LINK_TTL=120000;
export function flightInvite(href,key){
  if(!KEY.test(key))throw Error('Invitación inválida');
  const url=new URL('arcade.html',href);
  url.hash='vuelo='+key;
  return url.href;
}
export function parseFlight(hash){
  return /^#vuelo=([0-9a-f]{32})$/.exec(hash)?.[1]||'';
}
export function flightPlayer(body){
  if(!body||body.edition!==1||body.balance!==1||typeof body.trail!=='boolean'||
    !Number.isSafeInteger(body.t)||!Number.isInteger(body.l)||!/^[0-4]{1,5}$/.test(String(body.l))||
    !Number.isInteger(body.k)||body.k<0||body.k>5||!Number.isInteger(body.o)||body.o<0||body.o>3||
    Object.keys(body).length!==7)return null;
  return {...asPlayer(body,0),name:'Visita',trail:body.trail};
}
export class FlightLink {
  constructor({key='',notify}){
    if(key&&!KEY.test(key))throw Error('Enlace incorrecto');
    this.host=!key;this.key=key||makeKey();this.notify=notify;
    this.closed=false;this.stops=[];this.created=Date.now();
  }
  get url(){return flightInvite(location.href,this.key)}
  ref(tail=''){return this.R.ref(this.base,'flights/'+this.key+(tail?'/'+tail:''))}
  emit(event,data){if(!this.closed)this.notify(event,data)}
  get seconds(){return Math.max(0,Math.ceil((this.created+LINK_TTL-Date.now())/1000))}
  async open(){
    try{await deadline(this.init(),23000)}
    catch{if(!this.closed)this.emit('failed');this.close()}
  }
  async init(){
    const [F,A,R]=await sdk();if(this.closed)return;
    this.R=R;this.F=F;this.A=A;
    this.app=F.initializeApp(window.FIREBASE_CONFIG,'vuelo-'+makeKey());
    const {user}=await A.signInAnonymously(A.initializeAuth(this.app,{persistence:A.inMemoryPersistence}));
    if(this.closed){A.deleteUser(user).catch(()=>{});return}
    this.user=user;this.base=R.getDatabase(this.app);
    const watch=(path,fn)=>this.stops.push(R.onValue(this.ref(path),s=>{
      if(!this.closed&&s.exists())fn(s.val());
    },()=>this.emit('failed')));
    if(this.host){
      await R.set(this.ref('meta'),{host:user.uid,born:R.serverTimestamp()});
      this.created=Date.now();
      this.createdRoom=true;
      if(this.closed){R.remove(this.ref()).catch(()=>{});return}
      await R.onDisconnect(this.ref()).remove();
      if(this.closed)return;
      this.emit('link',this.url);
      watch('guest/code',v=>{if(Number.isInteger(v)&&v>=1000&&v<=9999){this.code=v;this.emit('compare',v)}});
      watch('received',v=>{if(v===true)this.emit('sent')});
    }else{
      const code=1000+crypto.getRandomValues(new Uint32Array(1))[0]%9000;
      await R.set(this.ref('guest'),{uid:user.uid,code});
      if(this.closed)return;
      this.emit('waiting',code);
      watch('pass',v=>{
        if(this.receiving)return;
        const person=flightPlayer(v);
        if(!person){this.emit('failed');return}
        this.receiving=true;
        deadline(R.set(this.ref('received'),true),6000).then(
          ()=>this.emit('admitted',person),()=>this.emit('failed'));
      });
    }
    this.timer=setInterval(()=>{
      if(this.seconds===0){this.emit('failed');this.close();return}
      if(this.host)this.emit('tick',this.seconds);
    },500);
  }
  async send(person){
    if(!this.host||!this.code||this.closed||!this.seconds||this.sending)throw Error('Enlace vencido');
    this.sending=true;
    await deadline(this.R.set(this.ref('pass'),{...publicLook(person),trail:person.trail===true,
      edition:1,balance:1,t:this.R.serverTimestamp()}),8500);
  }
  async close(){
    if(this.closed)return;
    this.closed=true;clearInterval(this.timer);this.stops.forEach(stop=>stop());
    if(this.createdRoom)try{await deadline(this.R.remove(this.ref()),2400)}catch{}
    if(this.base)this.R.goOffline(this.base);
    if(this.user)try{await deadline(this.A.deleteUser(this.user),4000)}catch{}
    if(this.app)this.F.deleteApp(this.app).catch(()=>{});
  }
}
