import {decode} from '../duo/camera.js';
import {IDS} from '../app/pass.js';

// El Worker no tiene proveedor ni claves. El pase de demostración solo vive en este navegador.
export class LedgerClient {
  constructor(){this.next=0;this.pending=new Map()}
  start(passes){
    if(this.ready)return this.ready;
    const packed=window.__WT_PACK__?.evm;
    if(packed)this.uri=URL.createObjectURL(new Blob([decode(packed)],{type:'text/javascript'}));
    const worker=this.worker=new Worker(this.uri||'evm.js',{name:'Brisa local'});
    worker.onmessage=e=>{
      const {n,value,error}=e.data,call=this.pending.get(n);
      if(call){this.pending.delete(n);clearTimeout(call.timer);if(error)call.reject(Error(error));else call.resolve(value)}
    };
    worker.onerror=e=>{e.preventDefault();this.stop()};
    const saved=IDS.filter(id=>passes[id]?.issued===true);
    this.ready=this.send({action:'init',saved});
    return this.ready;
  }
  send(args){
    return new Promise((resolve,reject)=>{
      if(!this.worker){reject(Error('Sin simulador'));return}
      const n=++this.next,timer=setTimeout(()=>this.stop(),18000);
      this.pending.set(n,{resolve,reject,timer});
      this.worker.postMessage({...args,n});
    });
  }
  stop(){
    this.worker?.terminate();this.worker=null;this.ready=null;
    if(this.uri)URL.revokeObjectURL(this.uri);
    this.uri=null;
    for(const call of this.pending.values()){clearTimeout(call.timer);call.reject(Error('Sesión cerrada'))}
    this.pending.clear();
  }
  async read(passes,id){
    await this.start(passes);return this.send({action:'read',id});
  }
  async claim(passes,id){
    await this.start(passes);return this.send({action:'claim',id});
  }
}
