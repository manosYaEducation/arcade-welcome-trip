// Este módulo se descarga solo si la persona elige entrar con correo.
import React,{useState,useEffect,useRef} from 'react';
import {createRoot} from 'react-dom/client';
import {PrivyProvider,usePrivy,useIdentityToken,useWallets,useLoginWithEmail,useCreateWallet,useUser} from '@privy-io/react-auth';
import {CHAIN,EXPLORER,RPC,account} from './chain.js';

const fuji={id:CHAIN,name:'Avalanche Fuji',nativeCurrency:{name:'Test AVAX',symbol:'AVAX',decimals:18},
  rpcUrls:{default:{http:[RPC]}},blockExplorers:{default:{name:'Avalanche Explorer',url:EXPLORER}},testnet:true};
const config={loginMethods:['email'],defaultChain:fuji,supportedChains:[fuji],
  embeddedWallets:{ethereum:{createOnLogin:'off'}},appearance:{theme:'dark',accentColor:'#59f6d4',showWalletLoginFirst:false}};
const problem={
  identity:'Falta la credencial de identidad de Privy. Pide al organizador que active Identity tokens.',
  session:'No pudimos validar tu sesión. Actualiza la cuenta o cierra sesión y vuelve a entrar.',
  email:'Esta cuenta necesita un correo verificado por Privy.',
  waiting:'Tu billetera aún no aparece en la sesión. Actualiza la cuenta en unos segundos.',
  wallet:'No pudimos leer la dirección de tu billetera de juego.',
  multiple:'Hay más de una billetera de juego en la cuenta. No elegimos una automáticamente.',
  network:'No se pudo contactar a Privy. Revisa la conexión e inténtalo nuevamente.'
};
class Guard extends React.Component{
  state={error:false};
  static getDerivedStateFromError(){return {error:true}}
  componentDidCatch(){this.props.clear()}
  render(){return this.state.error?<p role="alert">No se pudo iniciar Privy. Recarga esta página o juega como invitado.</p>:this.props.children}
}
function SignIn({onSession,onClear}){
  const {ready,authenticated,user,logout,getAccessToken}=usePrivy();
  const {identityToken}=useIdentityToken();
  const {refreshUser}=useUser();
  const {wallets,ready:walletsReady}=useWallets();
  const {sendCode,loginWithCode}=useLoginWithEmail();
  const {createWallet}=useCreateWallet();
  const [email,setEmail]=useState(''),[otp,setOtp]=useState(''),[sent,setSent]=useState(false);
  const [notice,setNotice]=useState(''),[busy,setBusy]=useState(false),[slow,setSlow]=useState(false);
  const [connected,setConnected]=useState(false),[revision,retry]=useState(0),[delay,setDelay]=useState(0);
  const submitting=useRef(false),ref=useRef({});
  ref.current={wallets,authenticated,identityToken,getAccessToken,accountId:user?.id};
  const hasWallet=!!user?.linkedAccounts?.some(w=>w.type==='wallet'&&w.chainType==='ethereum'&&w.walletClientType==='privy');
  useEffect(()=>{const t=setTimeout(()=>setSlow(true),14000);return()=>clearTimeout(t)},[]);
  useEffect(()=>{if(!delay)return;const t=setTimeout(()=>setDelay(delay-1),1000);return()=>clearTimeout(t)},[delay]);
  useEffect(()=>{
    if(!authenticated){setConnected(false);onClear();return}
    setOtp('');setEmail('');setSent(false);setConnected(false);onClear();
    if(!ready||!hasWallet)return;
    if(!identityToken){
      setNotice('Esperando la confirmación de Privy…');
      const t=setTimeout(()=>setNotice(problem.identity),7500);return()=>clearTimeout(t);
    }
    const ctrl=new AbortController();
    const id=user.id;
    async function verify(){
      setNotice('Confirmando tu billetera…');
      const token=await getAccessToken();
      if(ctrl.signal.aborted||ref.current.accountId!==id)return;
      if(!token)throw Error('session');
      const res=await fetch('/api/brisa',{method:'POST',credentials:'omit',cache:'no-store',redirect:'error',
        headers:{Authorization:'Bearer '+token,'privy-id-token':identityToken},
        signal:AbortSignal.any([ctrl.signal,AbortSignal.timeout(12000)])});
      const data=await res.json();
      if(ctrl.signal.aborted||ref.current.accountId!==id)return;
      if(!res.ok)throw Error(data.error);
      const holder=account(data.holder);
      const linked=user.linkedAccounts.some(w=>w.type==='wallet'&&w.chainType==='ethereum'&&w.walletClientType==='privy'&&w.address?.toLowerCase()===holder.toLowerCase());
      if(!linked)throw Error('session');
      setNotice('Correo confirmado por Privy.');setConnected(true);
      onSession({holder,method:'privy',
        provider:async()=>{
          if(!ref.current.authenticated||ref.current.accountId!==id)throw Error('session');
          const wallet=ref.current.wallets.find(w=>w.walletClientType==='privy'&&w.address.toLowerCase()===holder.toLowerCase());
          if(!wallet)throw Error('wallet');
          await wallet.switchChain(CHAIN);
          return await wallet.getEthereumProvider();
        }
      });
    }
    verify().catch(error=>{if(!ctrl.signal.aborted)setNotice(problem[error.message]||problem.network)});
    return ()=>ctrl.abort();
  },[authenticated,user?.id,hasWallet,ready,identityToken,revision]);
  async function run(task,message){
    if(submitting.current)return;
    submitting.current=true;setBusy(true);setNotice('');
    try{await task()}catch(error){
      setNotice(/rate_limit|too_many|429/i.test(String(error?.code))?'Hubo varios intentos. Espera un momento antes de volver a probar.':message);
    }finally{setBusy(false);submitting.current=false}
  }
  function send(e){
    e.preventDefault();
    if(delay)return;
    run(async()=>{
      await sendCode({email:email.trim()});
      setSent(true);setDelay(45);setNotice('Revisa tu bandeja de entrada y el correo no deseado. Usa solo el último código.');
    },'No se envió el código. Revisa tu correo. Si se repite, comprueba el acceso por correo y el dominio en Privy.');
  }
  function verifyCode(e){
    e.preventDefault();
    run(async()=>{await loginWithCode({code:otp.trim()});setOtp('')},
      'Privy no aceptó el código. Revisa si venció o si recibiste otro más reciente.');
  }
  if(!ready)return <p role="status">{slow?'Privy está demorando. Revisa tu conexión, el App ID y los dominios permitidos del proyecto.':'Conectando con Privy…'}</p>;
  return <>
    {!authenticated&&<form onSubmit={sent?verifyCode:send}>
      {sent?<label>Código que llegó a tu correo
        <input type="text" maxLength={6} pattern="[0-9]{6}" required inputMode="numeric" autoComplete="one-time-code" value={otp}
          onChange={e=>setOtp(e.target.value.replace(/\D/g,''))}/></label>:
        <label>Tu correo<input type="email" autoComplete="email" autoCapitalize="none" required maxLength={254}
          placeholder="nombre@correo.cl" value={email} onChange={e=>setEmail(e.target.value)}/></label>}
      <div className="bar">
        <button className="primary" disabled={busy||(!sent&&delay>0)}>{busy?'Un momento…':sent?'Confirmar código':delay?'Espera '+delay+' s':'Recibir código'}</button>
        {sent&&<><button disabled={busy||delay>0} onClick={send} type="button">{delay?'Reenviar en '+delay+' s':'Reenviar'}</button>
        <button disabled={busy} type="button" onClick={()=>{setSent(false);setOtp('');setNotice('')}}>Cambiar correo</button></>}
      </div></form>}
    {authenticated&&<div className="account">
      {!hasWallet&&<><p>Este correo aún no tiene una billetera de juego. Si ya tenías a Brisa, revisa que hayas usado el mismo correo antes de crear otra.</p>
        <button className="primary" disabled={busy||!walletsReady} onClick={()=>run(async()=>{await createWallet();await refreshUser();retry(v=>v+1)},
        'Privy no pudo crear tu billetera. Revisa que las billeteras de Ethereum estén habilitadas.')}>{busy?'Creando…':'Crear mi billetera de juego'}</button></>}
      {hasWallet&&!connected&&<button disabled={busy} onClick={()=>run(async()=>{await refreshUser();retry(v=>v+1)},problem.session)}>Actualizar cuenta</button>}
      <button className="exit" disabled={busy} onClick={()=>run(async()=>{onClear();await logout();setNotice('Sesión cerrada.')},
        'No se confirmó la salida. Vuelve a intentar antes de dejar el dispositivo.')}>Cerrar sesión</button>
    </div>}
    {notice&&<p className="hint" role="status">{notice}</p>}
  </>;
}
export function mount(element,{appId,clientId,onSession,onClear}){
  const root=createRoot(element);
  root.render(<Guard clear={onClear}><PrivyProvider appId={appId} clientId={clientId||undefined} config={config}>
    <SignIn onSession={onSession} onClear={onClear}/>
  </PrivyProvider></Guard>);
  return ()=>root.unmount();
}
