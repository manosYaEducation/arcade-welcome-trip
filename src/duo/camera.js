import {Hands} from './hands.js';

export function decode(str){
  return Uint8Array.fromBase64?Uint8Array.fromBase64(str):Uint8Array.from(atob(str),c=>c.charCodeAt(0));
}

async function asset(key,signal) {
  const packed=window.__WT_PACK__?.[key];
  let bytes;
  if(packed)bytes=decode(packed);
  else {
    const response=await fetch('vision/'+key+'.bin',{signal,mode:'same-origin',credentials:'omit'});
    if(!response.ok)throw Error('modelo');
    bytes=await response.arrayBuffer();
  }
  const stream=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
  return new Uint8Array(await new Response(stream).arrayBuffer());
}

// Reutiliza los archivos de Mano a Mano. Ningún frame se dibuja en la pantalla.
export async function loadDetector(signal){
  const urls=[];
  const local=(bytes,type='text/javascript')=>{
    const url=URL.createObjectURL(new Blob([bytes],{type}));
    urls.push(url);
    return url;
  };
  try{
    const [module,loader,wasm,hands]=await Promise.all(['vision','loader','wasm','hands'].map(k=>asset(k,signal)));
    signal.throwIfAborted();
    // Esta edición de Tasks Vision intenta enviar métricas de uso al cerrar.
    // La política es léxica, solo para el módulo importado. No altera el fetch de Firebase.
    // No se modifica el archivo original. El único recurso que necesita leer es el WASM local.
    const guard='const fetch=(target,init)=>{const u=new URL(target?.url??target,location.href);'+
      'if(u.protocol!=="blob:"||u.origin!==location.origin||init?.method&&init.method!=="GET")'+
      'return Promise.reject(new Error("Detector sin acceso a la red"));return globalThis.fetch(target,init)};\n';
    const {GestureRecognizer}=await import(local(new Blob([guard,module])));
    signal.throwIfAborted();
    return await GestureRecognizer.createFromOptions(
      {wasmLoaderPath:local(loader),wasmBinaryPath:local(wasm,'application/wasm')},
      {baseOptions:{delegate:'CPU',modelAssetBuffer:hands},runningMode:'VIDEO',numHands:2,
       minHandDetectionConfidence:.55,minHandPresenceConfidence:.55,minTrackingConfidence:.5});
  } finally {urls.forEach(url=>URL.revokeObjectURL(url))}
}

export class Camera {
  constructor(onFailure,makeDetector=loadDetector,single=false) {
    this.onFailure=onFailure;this.detectorFactory=makeDetector;
    this.hands=new Hands(single);this.controller=new AbortController();this.next=0;this.lastFrame=-1;
  }
  async open(){
    const signal=this.controller.signal;
    if(!navigator.mediaDevices?.getUserMedia||!window.DecompressionStream||!window.isSecureContext) {
      this.fail('La cámara necesita HTTPS y un navegador compatible.');return;
    }
    this.timer=setTimeout(()=>this.fail('Se acabó el tiempo para activar la cámara.'),30000);
    try{
      const stream=await navigator.mediaDevices.getUserMedia({
        audio:false,video:{width:{ideal:960},height:{ideal:540},facingMode:{ideal:'user'}}
      });
      if(signal.aborted){stream.getTracks().forEach(track=>track.stop());return}
      this.stream=stream;
      stream.getVideoTracks()[0].addEventListener('ended',()=>this.fail('La cámara se desconectó.'),{signal});
      const video=this.video=document.createElement('video');
      video.muted=video.playsInline=true;video.srcObject=stream;
      await video.play();
      if(signal.aborted)return;
      const detector=await this.detectorFactory(signal);
      if(signal.aborted){detector.close();return}
      this.detector=detector;clearTimeout(this.timer);
    }catch(err){
      this.fail(err.name==='NotAllowedError'?'No se dio permiso para usar la cámara.':'No pudimos iniciar la cámara o cargar el detector de manos.');
    }
  }
  sample(ms) {
    if(!this.detector||ms<this.next||this.video.readyState<2||this.video.currentTime===this.lastFrame)return false;
    this.next=ms+50;this.lastFrame=this.video.currentTime;
    try{
      const result=this.detector.recognizeForVideo(this.video,ms);
      this.hands.sample(result.landmarks,ms/1000);
      return true;
    }catch{
      this.fail('La lectura de manos se interrumpió.');return false;
    }
  }
  fail(reason){if(!this.controller.signal.aborted){this.stop();this.onFailure(reason)}}
  stop(){
    this.controller.abort();clearTimeout(this.timer);
    this.stream?.getTracks().forEach(t=>t.stop());
    if(this.video){this.video.pause();this.video.srcObject=null}
    try{this.detector?.close()}catch{}
    this.detector=this.stream=this.video=null;
    this.hands.reset();
  }
}
