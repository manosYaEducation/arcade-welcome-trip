// Reemplazo de las dependencias remotas solo en el navegador de pruebas.
// La UI de correo, el servidor de verificación y el contrato son los de la aplicación.
import React,{useState,useContext,createContext} from 'react';
const State=createContext();
export function PrivyProvider({children}){
  const [account,set]=useState(null);
  const [sent,setSent]=useState(false);
  return <State.Provider value={{account,set,sent,setSent}}>{children}</State.Provider>;
}
export function usePrivy(){
  const {account,set}=useContext(State);
  return {authenticated:!!account,ready:true,user:account?{id:account.id,linkedAccounts:account.wallet?[{
    type:'wallet',walletClientType:'privy',chainType:'ethereum',address:account.holder}]:[]}:null,
    getAccessToken:async()=>account.access,logout:async()=>set(null)};
}
export function useLoginWithEmail(){
  const {set,sent,setSent}=useContext(State);
  return {sendCode:async({email})=>{if(email!=='visitor@example.invalid')throw Error('test');setSent(true)},
    loginWithCode:async({code})=>{if(!sent||code!=='123456')throw Error('test');set(await window.testSession(false))}};
}
export function useIdentityToken(){return {identityToken:useContext(State).account?.identity||null}}
export function useUser(){return {refreshUser:async()=>{}}}
export function useWallets(){
  const {account}=useContext(State);
  return {ready:true,wallets:account?.wallet?[{walletClientType:'privy',address:account.holder,
    switchChain:async n=>{if(n!==43113)throw Error('chain')},getEthereumProvider:async()=>window.ethereum}]:[]};
}
export function useCreateWallet(){
  const {set}=useContext(State);
  return {createWallet:async()=>set(await window.testSession(true))};
}
