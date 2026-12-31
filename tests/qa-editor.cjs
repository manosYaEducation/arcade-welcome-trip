// Ejecutar con Node.js, Playwright y Chrome instalados. No requiere internet.
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { createHash } = require('node:crypto');
const { chromium } = require(require.resolve('playwright', {
  paths: [__dirname, path.join(path.dirname(process.execPath), '..')]
}));
const files = ['art.js', 'edit.js'].map(name => ({
  name, content: fs.readFileSync(path.join(__dirname, '..', 'public', name), 'utf8')
}));
const out = path.join(__dirname,'../artifacts/qa-editor.json');
async function run() {
  const options={headless:true,args:['--disable-gpu','--disable-background-timer-throttling']};
  const b=await chromium.launch({...options,channel:'chrome'}).catch(()=>chromium.launch(options));
  try {
    const page=await b.newPage({offline:true});
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    await page.setContent('<!doctype html><html lang="es-CL"><body><div id="creator"></div></body></html>');
    for(const {content} of files) await page.addScriptTag({content});
    const result=await page.evaluate(async()=>{
      const ms=performance.now();
      const counts=wardrobe.map(row=>row.length-1),perBody=counts.reduce((a,b)=>a*b,1);
      const base={id:'local',name:'Costa Azul',pet:5,hat:false,kind:0,outfit:0,lookCode:0};
      const read=creator(base),tabs=[...document.querySelectorAll('.ed-tabs button')],buttons=[...document.querySelectorAll('.ed-parts button')];
      const c=document.createElement('canvas');
      c.width=112;c.height=116;
      const ctx=c.getContext('2d',{willReadFrequently:true});
      const summary={configuraciones:0,erroresEstado:0,dibujosVacios:0,dibujosEnBorde:0,
        pixelesOpacosMin:Infinity,pixelesOpacosMax:0,cambiosCuerpo:0,cambiosConError:0,
        muestrasPin:0,pinSinCambio:0,recargasEditor:0,recargasConError:0};
      const bodies=[],ids=new Set(),seen=new Set(),examples=[];
      function valid(p,kind,code,hat=false) {
        return !!p&&p.name===base.name&&p.id===base.id&&p.pet===base.pet&&p.kind===kind&&
          p.hat===hat&&p.lookCode===code&&p.outfit===base.outfit;
      }
      function fingerprint(player,measure) {
        ctx.clearRect(0,0,c.width,c.height);
        // Se omite la mascota en esta captura para aislar la silueta del personaje.
        drawHero(ctx,{...player,pet:-1},56,106,1,0.5);
        const rgba=ctx.getImageData(0,0,c.width,c.height).data;
        const pixels=new Uint32Array(rgba.buffer);
        let a=2166136261,b=5381,n=0,edge=false;
        for(let i=0;i<pixels.length;i++){
          const v=pixels[i];
          if((v>>>24)===255){
            n++;
            if(i<112||i>=pixels.length-112||i%112===0||i%112===111)edge=true;
          }
          a=Math.imul(a^v,16777619);
          b=(Math.imul(b,33)^(v>>>8))|0;
        }
        if(measure){
          if(!n)summary.dibujosVacios++;
          if(edge)summary.dibujosEnBorde++;
          summary.pixelesOpacosMin=Math.min(summary.pixelesOpacosMin,n);
          summary.pixelesOpacosMax=Math.max(summary.pixelesOpacosMax,n);
        }
        return a+','+b;
      }
      let activeTab=0,previousCode=0;
      for(let k=0;k<names.length;k++){
        const roll=new Set(),codes=new Set();
        const digits=Array(counts.length).fill(k%2===0?0:4);
        for(let t=0;t<perBody;t++){
          if(t%125===0)await new Promise(resolve=>setTimeout(resolve,8));
          let rem=k%2===0?t:perBody-1-t,code=0;
          for(let i=0;i<counts.length;i++){
            const next=rem%counts[i];rem=Math.floor(rem/counts[i]);code+=next*10**i;
            if(next!==digits[i]){
              if(i!==activeTab){tabs[i].click();activeTab=i}
              buttons[next].click();digits[i]=next;
            }
          }
          previousCode=code;
          const p=read();summary.configuraciones++;
          if(!valid(p,k,code)){summary.erroresEstado++;if(examples.length<3)examples.push({k,code,error:'estado'})}
          const fp=fingerprint(p,true);
          if(seen.has(fp)&&examples.length<3)examples.push({k,code,error:'huella repetida'});
          seen.add(fp);roll.add(fp);codes.add(p.lookCode);ids.add(k+'-'+p.lookCode);
          if(t%125===0){
            summary.muestrasPin++;
            if(fp===fingerprint({...p,hat:true},false))summary.pinSinCambio++;
          }
        }
        bodies.push({cuerpo:names[k],codigos:codes.size,huellas:roll.size});
        document.getElementById('forward').click();summary.cambiosCuerpo++;
        if(!valid(read(),(k+1)%names.length,previousCode))summary.cambiosConError++;
      }
      for(let k=0;k<names.length;k++){
        for(const code of [0,1,10,100,1000,10000,1234,43210,44444]){
          const sample=creator({...base,kind:k,lookCode:code,hat:true});
          summary.recargasEditor++;
          if(!valid(sample(),k,code,true))summary.recargasConError++;
          document.getElementById('prev').click();summary.cambiosCuerpo++;
          if(!valid(sample(),(k+names.length-1)%names.length,code,true))summary.cambiosConError++;
        }
      }
      return {categorias:wardrobe.map(([nombre,...opciones])=>({nombre,opciones:opciones.length})),
        porCuerpo:perBody,cuerpos:bodies,...summary,paresCuerpoCodigo:ids.size,
        huellasDeDibujo:seen.size,ejemplos:examples,duracionMs:Math.round(performance.now()-ms)};
    });
    const report={metodo:'DOM y Canvas 2D locales con Playwright y Chrome sin conexión. Se seleccionan piezas mediante los botones reales del editor.',
      chrome:b.version(),fuentes:files.map(({name,content})=>({archivo:name,sha256:createHash('sha256').update(content).digest('hex')})),
      limites:['Un solo estilo (Original), un instante de animación y un apodo de prueba. Se verifica la conservación de Brisa en los datos. El dibujo de prueba se renderiza sin mascota.',
        'La huella compara los píxeles RGBA en un lienzo de 112 × 116. No mide calidad artística ni legibilidad y podría tener colisiones.',
        'Los conteos de pin, cambios de cuerpo y reapertura del editor corresponden a muestras. No evalúa Firebase, conexiones simultáneas ni equipos físicos.'],
      ...result,erroresPagina:errors};
    report.aprobado=result.configuraciones===18750&&result.paresCuerpoCodigo===18750&&result.huellasDeDibujo===18750&&
      !result.erroresEstado&&!result.dibujosVacios&&!result.dibujosEnBorde&&!result.cambiosConError&&!result.pinSinCambio&&!result.recargasConError&&!errors.length;
    fs.writeFileSync(out,JSON.stringify(report,null,2)+'\n');
    console.log('Editor',report.configuraciones,'huellas',report.huellasDeDibujo,'duración',report.duracionMs,'ms, aprobado',report.aprobado);
    if(!report.aprobado)process.exitCode=1;
  }finally{await b.close()}
}
run().catch(err=>{console.error(err);process.exitCode=1});
