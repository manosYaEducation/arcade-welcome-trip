// Solo se importa Firebase al solicitar o revisar una entrega. El regreso nunca necesita la sala.
import {requireState,stamp} from './chain.js';
const CDN='https://www.gstatic.com/firebasejs/12.6.0/';
const sessions=new Map();
async function activeRoom({code,qr}){
  requireState(/^[A-Z2-9]{6}$/.test(code)&&typeof qr==='boolean','closed');
  if(!sessions.has(qr)){
    const [core,auth,db]=await Promise.all(['app','auth','database'].map(name=>import(CDN+'firebase-'+name+'.js')));
    const app=core.initializeApp(window.FIREBASE_CONFIG,qr?'welcome-trip-ensayo':'welcome-trip');
    const current=auth.getAuth(app);
    await current.authStateReady();
    sessions.set(qr,{current,db,store:db.getDatabase(app)});
  }
  const {current,db,store}=sessions.get(qr),uid=current.currentUser?.uid;
  requireState(!!uid,'closed');
  const at=suffix=>db.ref(store,'rooms/'+code+'/'+suffix);
  const value=async path=>(await db.get(at(path))).val();
  return {db,uid,at,value};
}
export function visit(){
  try{
    if(location.hash!=='#canje')return null;
    const v=JSON.parse(sessionStorage.getItem('wt:brisa:visit'));
    if(v&&/^[A-Z2-9]{6}$/.test(v.code)&&typeof v.qr==='boolean')return {code:v.code,qr:v.qr};
  }catch{}
  return null;
}
const won=(solo,pair)=>solo?.best>=10||pair?.beams>=2;
export async function eligible(room){
  const {uid,value}=await activeRoom(room);
  const [solo,pair,existing]=await Promise.all(['scores','duoPasses','brisa'].map(path=>value(path+'/'+uid)));
  requireState(won(solo,pair),'unearned');
  return {uid,existing:existing?.expires>stamp()?existing:null};
}
export async function requestGift(room,uid,order){
  const session=await activeRoom(room);
  requireState(session.uid===uid,'changed');
  await session.db.set(session.at('brisa/'+uid),order);
}
export async function pending(room){
  const {uid,value}=await activeRoom(room);
  const meta=await value('meta');
  requireState(meta&&meta.owner===uid&&meta.born+43200000>Date.now(),'closed');
  const [orders,solo,pair]=await Promise.all(['brisa','scores','duoPasses'].map(value));
  return Object.entries(orders||{}).filter(([id,o])=>id!==uid&&won(solo?.[id],pair?.[id])&&o?.expires>stamp())
    .map(([uid,order])=>({uid,order})).sort((x,y)=>x.order.expires-y.order.expires);
}
export async function recheck(room,uid,order){
  const {uid:owner,value}=await activeRoom(room);
  const [meta,solo,pair,latest]=await Promise.all(['meta','scores/'+uid,'duoPasses/'+uid,'brisa/'+uid].map(value));
  requireState(meta&&meta.owner===owner&&meta.born+43200000>Date.now()&&uid!==owner,'closed');
  requireState(won(solo,pair),'unearned');
  requireState(latest&&latest.holder===order.holder&&latest.signature===order.signature&&latest.expires===order.expires,'changed');
}
