import {invitation,makeKey,publicLook,safePacket,pack,SIDES,TTL,SESSION,KEY} from './protocol.js';

const SDK='https://www.gstatic.com/firebasejs/12.6.0/';
export const sdk=()=>Promise.all(['app','auth','database'].map(m=>import(SDK+'firebase-'+m+'.js')));
const failed=()=>Error('Se cerró la sala. Crea otra invitación para jugar.');
const codeError=()=>Error('El enlace venció, ya tiene dos personas o la sala se cerró.');
export const deadline=(p,ms)=>new Promise((resolve,reject)=>{
  const timer=setTimeout(()=>reject(Error('No se pudo abrir la sala. Revisa tu conexión a internet.')),ms);
  p.then(v=>{clearTimeout(timer);resolve(v)},e=>{clearTimeout(timer);reject(e)});
});

export class Room {
  constructor({invite='',player,notify}){
    if(invite&&!KEY.test(invite))throw codeError();
    this.key=invite||makeKey();this.host=!invite;this.side=Number(!this.host);
    this.role=SIDES[this.side];this.peerKey=SIDES[1-this.side];
    this.appearance=publicLook(player);this.notify=notify;this.roster={};
    this.round=1;this.offset=0;this.stops=[];this.closed=false;
    this.values={ready:0,up:false,seen:true};this.sent=0;
    this.created=Date.now();this.connected=false;this.everConnected=false;
  }
  get url(){return invitation(location,this.key)}
  get peer(){return this.roster[this.peerKey]}
  get time(){return Date.now()+this.offset}
  get fresh(){return !!this.peer&&this.time-this.peer.t<5700}
  path(key=''){return this.db.ref(this.base,'duos/'+this.key+(key?'/'+key:''))}
  async open(){
    try{await deadline(this.init(),23000)}
    catch(error){this.close();throw error?.code==='PERMISSION_DENIED'?codeError():error}
  }
  async init(){
    const [F,A,R]=await sdk();
    if(this.closed)throw failed();
    this.F=F;this.A=A;this.db=R;
    this.app=F.initializeApp(window.FIREBASE_CONFIG,'dupla-'+makeKey());
    const auth=A.initializeAuth(this.app,{persistence:A.inMemoryPersistence});
    const {user}=await A.signInAnonymously(auth);
    if(this.closed){A.deleteUser(user).catch(()=>{});throw failed()}
    this.user=user;this.base=R.getDatabase(this.app);
    const stop=fn=>this.stops.push(fn);
    stop(R.onValue(R.ref(this.base,'.info/serverTimeOffset'),s=>{this.offset=s.val()||0}));
    stop(R.onValue(R.ref(this.base,'.info/connected'),s=>{
      this.connected=s.val()===true;
      if(this.connected)this.everConnected=true;
      if(this.initialized)this.notify('connection');
    }));
    const self=this.path('players/'+this.role);
    this.target=this.host?this.path():self;
    if(this.host)await R.set(this.path('meta'),{host:user.uid,born:R.serverTimestamp()});
    else await R.set(this.path('guest'),user.uid);
    this.accepted=true;
    if(this.closed){R.remove(this.target).catch(()=>{});throw failed()}
    this.disconnect=R.onDisconnect(this.target);
    await this.disconnect.remove();
    if(this.closed)throw failed();
    await R.set(self,this.payload());
    if(this.closed)throw failed();
    this.initialized=true;
    const fail=()=>this.error(failed());
    stop(R.onValue(this.path('players'),s=>{
      if(this.closed)return;
      const before=this.peer;
      this.roster=s.val()||{};
      if(this.peer)this.met=true;
      if(!!before!==!!this.peer||before?.ready!==this.peer?.ready||before?.seen!==this.peer?.seen)this.notify('roster');
    },fail));
    if(!this.host)stop(R.onValue(this.path('state'),s=>{
      if(this.closed||!s.exists())return;
      const p=safePacket(s.val());
      if(!p){this.error(Error('Los datos de la ronda no son válidos.'));return}
      this.packet=p;this.notify('packet');
    },fail));
    this.timer=setInterval(()=>{
      if(this.closed)return;
      const age=Date.now()-this.created;
      if(age>SESSION-2000||(!this.met&&this.host&&age>=TTL)){
        this.error(Error('La invitación venció. Crea un enlace nuevo.'));return;
      }
      if(this.connected&&Date.now()-this.sent>1550)this.flush();
      this.notify('tick');
    },500);
    this.notify('open');
  }
  error(e){if(!this.closed)this.notify('error',e)}
  payload(){return {...this.appearance,...this.values,t:this.db.serverTimestamp()}}
  input(up,seen,ready=this.round){
    if(this.closed||!this.initialized)return;
    if(up===this.values.up&&seen===this.values.seen&&ready===this.values.ready)return;
    this.values={ready,up,seen};
    clearTimeout(this.delay);
    const wait=this.sent+85-Date.now();
    if(wait>0)this.delay=setTimeout(()=>this.flush(),wait);
    else this.flush();
  }
  flush(){
    if(this.closed||!this.initialized||!this.connected)return;
    clearTimeout(this.delay);this.sent=Date.now();
    this.db.set(this.path('players/'+this.role),this.payload()).catch(()=>this.error(failed()));
  }
  publish(p,state){
    if(this.closed||!this.host||!this.connected)return;
    const body={r:this.round,p,d:pack(state),at:this.db.serverTimestamp()};
    return this.db.set(this.path('state'),body).catch(()=>this.error(failed()));
  }
  close(){
    if(this.closed)return;
    this.closed=true;clearInterval(this.timer);clearTimeout(this.delay);
    for(const fn of this.stops)fn();
    this.stops=[];
    const finish=async()=>{
      if(this.accepted&&this.connected){
        try{await deadline(this.db.remove(this.target),2100)}catch{}
      }
      if(this.base)this.db.goOffline(this.base);
      if(this.user)try{await deadline(this.A.deleteUser(this.user),4200)}catch{}
      if(this.app)this.F.deleteApp(this.app).catch(()=>{});
    };
    return finish();
  }
}
