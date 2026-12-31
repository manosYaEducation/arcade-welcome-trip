/* Ventana de público. Se copia solo la plaza, nunca el panel, los formularios
   ni los mensajes pendientes. El juego sigue recibiendo controles en la estación. */
(() => {
 const button=document.createElement('button');
 button.id='openProjector';button.textContent='Abrir pantalla pública ↗';
 $('opsExport').before(button);
 const help=document.createElement('p');
 help.textContent='Para moderar, usa el escritorio extendido y proyecta solo la ventana pública. Mantén la estación en el computador.';
 button.parentElement.after(help);
 let child,frame;
 function close(){if(child&&!child.closed)child.close();if(frame)cancelAnimationFrame(frame)}
 window.addEventListener('pagehide',close);
 button.onclick=()=>{
   if(child&&!child.closed){child.focus();return}
   child=window.open('','_blank','popup,width=1280,height=740');
   if(!child){text('opsNote','Permite las ventanas emergentes para abrir la pantalla de la feria.');return}
   const win=child,doc=win.document;
   doc.title='Pantalla pública · Welcome Trip';doc.documentElement.lang='es-CL';
   for(const s of document.head.querySelectorAll('style,link[rel="stylesheet"]')){
     if(s.href&&new URL(s.href).origin!==location.origin)continue;
     if(!s.sheet)continue;
     const css=doc.createElement('style');
     css.textContent=Array.from(s.sheet.cssRules,r=>r.cssText).join('\n');
     doc.head.append(css)
   }
   const style=doc.createElement('style');
   style.textContent='[hidden],.station .tools,.station #quick,.station #join,.station #exit,.station #stClose,.station #stCodeBtn,.station #adNext,.station #play{display:none!important}.station{pointer-events:none}.station .gameLabel{text-align:right}header{padding-right:.5em}';
   doc.head.append(style);
   const origin=document.querySelector('.station'),view=origin.cloneNode(true);
   doc.body.append(view);
   const board=doc.createElement('canvas');
   board.width=960;board.height=540;board.hidden=true;
   board.style.cssText='position:fixed;inset:0;z-index:10;width:100%;height:100%;object-fit:contain;background:#110e21;image-rendering:pixelated';
   doc.body.append(board);
   const launchStyle=doc.createElement('style');
   launchStyle.textContent='#wtLaunch{display:none!important}';doc.head.append(launchStyle);
   const pairs=[];
   function map(a,b){
     pairs.push([a,b]);
     for(let i=0;i<a.children.length;i++)if(a.children[i].id!=='stVista')map(a.children[i],b.children[i])
   }
   map(origin,view);
   let last=0,item,slot,media;
   const get=id=>doc.getElementById(id);
   function paint(a,b){
     if(!a.width||!a.height||a.hidden||!b)return;
     if(b.width!==a.width)b.width=a.width;if(b.height!==a.height)b.height=a.height;
     const ctx=b.getContext('2d');ctx.clearRect(0,0,b.width,b.height);ctx.drawImage(a,0,0)
   }
   function sync(now){
     if(win.closed||child!==win||win.document!==doc)return;
     frame=requestAnimationFrame(sync);
     if(now-last<32)return;last=now;
     const live=window.WelcomeArcade?.publicBoard();
     board.hidden=!live;
     if(live){paint(live,board);return}
     for(const [a,b] of pairs){
       if(a.tagName==='CANVAS')paint(a,b);
       else if(!a.children.length&&b.textContent!==a.textContent)b.textContent=a.textContent;
       if(b.hidden!==a.hidden)b.hidden=a.hidden;
       if(a.className!==b.className)b.className=a.className;
       if(a.style.cssText!==b.style.cssText)b.style.cssText=a.style.cssText;
     }
     const a=$('stVista'),b=get('stVista'),current=a.firstElementChild;
     if(slot!==a.parentElement){
       slot=a.parentElement;(slot.id==='stHero'?get('stHero'):doc.querySelector('.advert')).prepend(b)
     }
     if(current!==item||!media){
       item=current;media=current?.cloneNode(true);
       if(media){b.replaceChildren(media);if(media.tagName==='VIDEO'){media.muted=true;media.play().catch(()=>{})}}
       else b.textContent=a.textContent
     }
     if(item?.tagName==='CANVAS')paint(item,media)
   }
   doc.addEventListener('dblclick',()=>doc.documentElement.requestFullscreen().catch(()=>{}));
   sync(performance.now());text('opsNote','Pantalla pública abierta. Haz doble clic en su fondo para verla a pantalla completa.');
 };
})();
