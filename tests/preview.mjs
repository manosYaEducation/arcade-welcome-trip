// Compara activos públicos de una Preview propia contra el resultado de la compilación local.
import {strict as assert} from 'node:assert';
import fs from 'node:fs';
import {createHash} from 'node:crypto';
const origin=process.env.WT_DEMO_URL;
if(!/^https:\/\/arcade-welcome-trip-[a-z0-9]+-alphadocere-gmailcoms-projects\.vercel\.app$/.test(origin))throw Error('Solo Preview de laboratorio');
const sources=['index.html','phone.html','arcade.html','fuji.html','fuji.css','js/fuji.js','js/ensayo.json','js/contratos.txt',
  'brisa.html','entregas.html','brisa.css','js/brisa.js','js/entregas.js','js/privy/privy.js','js/BrisaFuji.json','js/BrisaFuji.sol.txt',
  'piloto.html','piloto.css','js/piloto.js','qr.js',
  'demo.html','demo.css','js/demo.js',
  'js/arcade.js','bridge.js','activity.js','admin.js','story.js','launcher.js','plaza.js','phone.js','passport.js','evm.js'];
const hash=bytes=>createHash('sha256').update(bytes).digest('hex');
// Git normaliza a LF algunos recursos existentes de la carpeta de publicación en Windows.
// Aceptar esa diferencia solo para los bytes ya registrados de la misma Preview.
const record=new URL('../evidence/1.5/preview-assets.json',import.meta.url);
const evidence=fs.existsSync(record)?JSON.parse(fs.readFileSync(record,'utf8')):{};
const files=[];
async function download(path){
  for(let attempt=1;attempt<=3;attempt++){
    try{
      const response=await fetch(origin+'/'+(path==='index.html'?'':path),{redirect:'error',credentials:'omit',signal:AbortSignal.timeout(16000)});
      const remote=Buffer.from(await response.arrayBuffer());
      return {response,remote};
    }catch(e){
      if(attempt===3)throw e;
      console.log('Reintento de conexión · '+path+' · '+attempt);
    }
  }
}
for(const path of sources){
  const {response,remote}=await download(path);
  assert.equal(response.status,200,path);
  const local=fs.readFileSync('public/'+path);
  const exact=hash(remote)===hash(local);
  let toolbar=false;
  if(!exact&&path.endsWith('.html')&&remote.subarray(0,local.length).equals(local)){
    // Las Preview pueden recibir un único script de comentarios al final del documento.
    // El contenido de la aplicación debe coincidir byte por byte. No se acepta otro añadido.
    const suffix=remote.subarray(local.length).toString('utf8');
    toolbar=/^<script async data-explicit-opt-in="true" data-deployment-id="dpl_[a-zA-Z0-9]{20,40}" src="https:\/\/vercel\.live\/_next-live\/feedback\/feedback\.js"><\/script>$/.test(suffix);
  }
  const original=evidence.origin===origin&&evidence.files.find(file=>file.path===path);
  const gitLF=Boolean(!exact&&original?.exact&&original.sha256===hash(remote)&&
    Buffer.from(remote.toString('utf8').replaceAll('\r\n','\n')).equals(local));
  assert.ok(exact||toolbar||gitLF,path+' distinto a la compilación local');
  if(path==='evm.js')assert.match(response.headers.get('content-security-policy'),/connect-src 'none'/);
  files.push({path,bytes:local.length,sha256:hash(local),exact,gitLF,vercelToolbar:toolbar,receivedBytes:remote.length,receivedSHA256:hash(remote)});
}
fs.mkdirSync('artifacts',{recursive:true});
fs.writeFileSync('artifacts/preview-assets.json',JSON.stringify({origin,checkedUTC:new Date().toISOString(),matched:files.length,files},null,2)+'\n');
console.log('Archivos de aplicación comprobados',files.length,'· Idénticos',files.filter(f=>f.exact).length,
  '· HTML con barra de Vercel',files.filter(f=>f.vercelToolbar).length,'· LF de Git',files.filter(f=>f.gitLF).length);
