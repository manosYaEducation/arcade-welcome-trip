/* Cazaluces · estación local de Welcome Trip */
(() => {
  'use strict';
  const W = 960, H = 540, GOAL = 20, ROUND = 40, FLOOR = 482;
  const ink = '#171128', gold = '#ffdc57', mint = '#58ffe0', cream = '#fff7dd', rose = '#ff82ab';
  const clamp = (n, lo, hi) => Math.max(lo, Math.min(n, hi));
  const shapes = {
    light: ['   oo   ','  oyyo  ',' oywwyo ','oywwyyyo','oyyyyayo',' oyyayo ','  oaao  ','   oo   '],
    star: ['     o     ','    oyo    ','    owo    ',' oooowyoooo',' oywwyyyyo ','  oyyyyyo  ','   oyyyo   ','  oyyayyo  ','  oyo oyo  ','  oo   oo  '],
    storm: ['    ooooo     ','   opppppo    ',' ooppddpppoo  ','oppppddpppppo ','opddddddddddo ','oddrrdddrrddo ',' oddddrddddo  ','  ooorroooo   ','    orrro     ','      ro      '],
    spark: ['  w  ','  w  ','wwwww','  w  ','  w  ']
  };
  const palette = {o:ink,y:'#ffdc40',a:'#ff9036',w:'#fffbd5',p:'#9975de',d:'#482e77',r:'#ff739c'};
  let current = null;
  function stop() {
    if (current) current();
    current = null;
  }
  function start(canvas, player, onEnd, useCamera = false) {
    stop();
    const c = canvas.getContext('2d');
    const keys = new Set(), listeners = [];
    const listen = (el, name, fn) => {
      el.addEventListener(name, fn);
      listeners.push(() => el.removeEventListener(name, fn));
    };
    let raf, dead = false, pointer = null, x = W/2, velocity = 0;
    let clock = 0, intro = 1.5, outro = 0, last, score = 0, cooldown = 0, idleTime = 0;
    let next = 0, serial = 0, lastX = x, dropList = [], particles = [], notes = [];
    let input = 'common', promptWait = useCamera ? 5 : 0, camStatus = useCamera ? 'request' : 'off';
    let stream = null, video = null, sample = null, previous = null;
    let camDir = 0, leftSignal = 0, rightSignal = 0, nextFrame = 0, hold = 0;
    const oldTouch = canvas.style.touchAction;
    canvas.style.touchAction = 'none';
    const haltCamera = () => {
      if (stream) stream.getTracks().forEach(t => t.stop());
      if (video) video.srcObject = null;
      video = stream = sample = previous = null;
      camDir = hold = 0;
    };
    current = () => {
      dead = true;
      cancelAnimationFrame(raf);
      listeners.forEach(unsubscribe => unsubscribe());
      canvas.style.touchAction = oldTouch;
      haltCamera();
    };
    function cameraFail() {
      haltCamera();
      camStatus = 'fallback';
      promptWait = 0;
    }
    async function openCamera() {
      try {
        const media = await navigator.mediaDevices.getUserMedia({
          video: {facingMode: 'user', width: {ideal:320}, height: {ideal:180}}, audio: false
        });
        if (dead || camStatus !== 'request') {
          media.getTracks().forEach(t => t.stop());
          return;
        }
        stream = media;
        video = document.createElement('video');
        video.playsInline = video.muted = true;
        video.srcObject = stream;
        const scratch = document.createElement('canvas');
        scratch.width = 32; scratch.height = 18;
        sample = scratch.getContext('2d',{willReadFrequently:true});
        await video.play();
        if (dead || camStatus !== 'request') return;
        camStatus = 'ready';
        input = 'camera'; promptWait = 0;
        listen(stream.getVideoTracks()[0], 'ended', cameraFail);
      } catch { if (!dead) cameraFail(); }
    }
    if (useCamera) openCamera();
    // Solo luminancia en 32 × 18, comparada localmente con la muestra anterior.
    function cameraMotion(dt) {
      if (camStatus !== 'ready' || !video) return;
      hold = Math.max(0, hold - dt);
      if (!hold) camDir = 0;
      nextFrame -= dt;
      if (nextFrame > 0 || video.readyState < 2) return;
      nextFrame = .067;
      try {
        sample.drawImage(video, 0, 0, 32, 18);
        const data = sample.getImageData(0, 0, 32, 18).data;
        const lum = new Uint8Array(576);
        let left = 0, right = 0;
        for (let i=0; i<576; ++i) {
          const j=i*4;
          lum[i]=(data[j]+2*data[j+1]+data[j+2])>>2;
          if (!previous || Math.abs(lum[i]-previous[i]) < 21) continue;
          if (i%32 >= 18) ++left;
          if (i%32 < 14) ++right;
        }
        previous = lum;
        leftSignal = clamp(left/48,0,1); rightSignal = clamp(right/48,0,1);
        if (Math.abs(left-right) >= 7 && Math.max(left,right) > 1.35*Math.min(left,right)) {
          camDir = left > right ? -1 : 1; hold = .19;
        }
      } catch { cameraFail(); }
    }
    const dirKey = k => ['ArrowLeft','ArrowRight','KeyA','KeyD'].includes(k);
    listen(window, 'keydown', e => {
      if (!dirKey(e.code) || e.altKey || e.metaKey || e.ctrlKey) return;
      e.preventDefault(); keys.add(e.code); pointer = null; input = 'keys';
    });
    listen(window, 'keyup', e => keys.delete(e.code));
    listen(window, 'blur', () => {keys.clear(); pointer = null; velocity = 0;});
    listen(document, 'visibilitychange', () => {last = undefined; previous = null;});
    function point(e) {
      idleTime = 0;
      const rect = canvas.getBoundingClientRect();
      if (rect.width) pointer = (e.clientX-rect.left)*W/rect.width;
      input = 'touch';
    }
    listen(canvas, 'pointerdown', point);
    listen(canvas, 'pointermove', e => { if (e.buttons || e.pointerType === 'touch') point(e); });
    listen(canvas, 'pointercancel', () => {pointer = null;});
    function getAxis() {
      const keyboard = Number(keys.has('ArrowRight') || keys.has('KeyD')) - Number(keys.has('ArrowLeft') || keys.has('KeyA'));
      if (keyboard) return keyboard;
      try {
        for (const pad of navigator.getGamepads?.() || []) {
          if (!pad || !pad.connected) continue;
          let axis = Number(!!pad.buttons[15]?.pressed)-Number(!!pad.buttons[14]?.pressed);
          if (!axis && Math.abs(pad.axes[0]) > .22) axis = pad.axes[0];
          if (axis) {pointer = null; input = 'pad'; return axis;}
        }
      } catch { /* El navegador puede restringir los mandos. */ }
      if (pointer !== null && Math.abs(pointer-x) > 4) return clamp((pointer-x)/42,-1,1);
      pointer = null;
      if (camDir) input='camera';
      return camDir;
    }
    function drop() {
      const star = serial%7 === 5;
      const center = serial===0 ? W/2 : clamp(lastX + Math.random()*380 - 190, 70, W-70);
      lastX = center;
      const speed = 146 + clock*1.7;
      const y = serial===0 ? 168 : 40;
      if (clock + (FLOOR-84-y)/speed >= ROUND) return;
      dropList.push({kind:star?'star':'light',center,y,speed,phase:serial});
      if (serial>=3 && serial%3 === 0) {
        const where = center > W/2 ? center - 158 : center + 158;
        dropList.push({kind:'storm',center:where,y,speed,phase:serial});
      }
      ++serial;
    }
    function burst(x,y,color,label) {
      for (let i=0; i<13; i++) {
        const a=i*2*Math.PI/13, sp=50+Math.random()*100;
        particles.push({x,y,u:sp*Math.cos(a),v:sp*Math.sin(a)-70,life:.45,color:i%2?color:cream});
      }
      notes.push({x,y:y-20,life:.58,color,label});
    }
    function update(dt) {
      clock = Math.min(ROUND,clock+dt);
      const axis = getAxis();
      idleTime=axis?0:idleTime+dt;
      if(idleTime>=20){idleTime=0;window.dispatchEvent(new Event('turnidle'));return}
      velocity += (axis * 565 - velocity)*(1-Math.exp(-dt*21));
      x = clamp(x+dt*velocity,46,W-46);
      cooldown = Math.max(0,cooldown-dt);
      if (next<=clock) {drop(); next+=.85-.24*(clock/ROUND);}
      dropList = dropList.filter(o => {
        o.y+=dt*o.speed;
        o.x=o.center+Math.sin(clock*2.5+o.phase)*17;
        const storm = o.kind==='storm';
        if (Math.abs(x-o.x)<(storm?43:63) && o.y>=FLOOR-97 && o.y<=FLOOR-4) {
          if (storm && cooldown>0) return false;
          const delta=storm?-Math.min(score,1):o.kind==='star'?3:1;
          const old=score;
          score+=delta;
          if (storm) cooldown=.55;
          burst(o.x,o.y,storm?rose:gold,storm?(delta?'−1':'¡UPS!'):'+'+delta);
          if (old<GOAL && score>=GOAL) burst(W/2,155,mint,'¡PIN CONSEGUIDO!');
          return false;
        }
        return o.y<FLOOR+10;
      });
      particles = particles.filter(p=>{p.x+=dt*p.u;p.y+=dt*p.v;p.v+=dt*235;return (p.life-=dt)>0;});
      notes = notes.filter(p=>{p.y-=dt*100;return (p.life-=dt)>0;});
      if (clock>=ROUND) {outro = 1.7; haltCamera();}
    }
    function box(x,y,w,h,color) {
      c.fillStyle=color; c.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h));
    }
    function panel(x,y,w,h,color=ink) {
      box(x+5,y,w-10,h,color); box(x,y+5,w,h-10,color);
    }
    function text(value,x,y,size,color=cream,align='center',width=900) {
      c.font='900 '+size+'px "Consolas", "Courier New", monospace';
      c.textBaseline='middle'; c.textAlign=align; c.fillStyle=color;
      c.fillText(value,x,y,width);
    }
    function sprite(kind,x,y,s) {
      const rows = shapes[kind];
      rows.forEach((row,j) => {
        for(let i=0; i<row.length; ++i) {
          const color = palette[row[i]];
          if (color) box(x+(i-rows[0].length/2)*s,y+(j-rows.length/2)*s,s,s,color);
        }
      });
    }
    function paint(t) {
      c.save();
      c.setTransform(canvas.width/W,0,0,canvas.height/H,0,0);
      c.imageSmoothingEnabled = false;
      c.save(); window.scenery(c,0,t); c.restore();
      box(0,FLOOR,W,58,'#302143');box(0,FLOOR,W,4,'#f99365');
      for(let i=0;i<20;i++) box(i*50,FLOOR+4,46,4,'#6e3b57');
      box(x-45,FLOOR-4,90,6,ink);
      box(x-37,FLOOR-2,74,3,cooldown?rose:mint);
      c.save();
      if(cooldown && Math.floor(t*14)%2) c.globalAlpha=.55;
      window.drawHero(c,player,Math.round(x),FLOOR,.96,t);
      c.restore();
      for (const o of dropList) {
        c.save();
        c.shadowBlur=12; c.shadowColor=o.kind==='storm'?rose:gold;
        box(o.x-10,o.y-9,20,18,c.shadowColor);
        c.restore();
        sprite(o.kind,o.x,o.y,4);
        if (o.kind!=='storm') sprite('spark',o.x+15,o.y-22+Math.sin(7*t)*4,2);
      }
      for(const p of particles) box(p.x,p.y,4,4,p.color);
      panel(14,12,260,58);text('CAZALUCES',32,31,20,mint,'left');
      text(player.name||'Viajero',32,54,17,cream,'left',220);
      panel(284,12,462,58); sprite('light',313,40,3);
      text(score+' / '+GOAL+' LUCES',340,33,18,gold,'left');
      text(score>=GOAL?'¡PIN LISTO!':'META DEL PIN',722,33,16,mint,'right');
      box(340,48,380,9,'#493a65');box(340,48,Math.min(score/GOAL,1)*380,9,score>=GOAL?mint:gold);
      panel(756,12,190,58);
      text('0:'+String(Math.ceil(ROUND-clock)).padStart(2,'0'),851,41,32,clock>33?rose:cream);
      for(const note of notes) {
        panel(note.x-note.label.length*7-7,note.y-16,note.label.length*14+14,32);
        text(note.label,note.x,note.y,21,note.color);
      }
      let guide='← →  /  A D   ·   Toca o arrastra   ·   Control con palanca o cruceta';
      if(camStatus==='fallback' && clock<6) guide='Cámara no disponible   ·   Usa las flechas, la pantalla o el control';
      else if(camStatus==='ready' && input!=='pad') {
        guide='Mueve la mano a la izquierda o a la derecha   ·   Detenla para frenar';
        box(85-60*leftSignal,510,60*leftSignal,10,mint);box(W-85,510,60*rightSignal,10,mint);
      } else if(input==='pad') guide='Control conectado   ·   Usa la palanca izquierda o la cruceta';
      if (idleTime>13) guide='¡Muévete! El turno se libera en '+Math.ceil(20-idleTime)+' s';
      text(guide,480,515,18,cream,'center',780);
      if(intro>0 || outro>0) {
        panel(153,157,654,174,ink);
        box(167,157,626,5,mint);
        if (outro>0) {
          text(score>=GOAL?'¡PIN CONSEGUIDO!':'¡BUEN VIAJE!',480,215,37,gold);
          text((player.name||'Viajero')+'   +'+score+' luces',480,274,26,cream,'center',610);
        } else if(promptWait>0) {
          text('Activando la cámara',480,215,32,mint);
          text('También puedes jugar sin activar la cámara',480,270,20);
        } else {
          text('¡Junta 20 luces!',480,210,36,gold);
          sprite('light',250,273,4);text('+1',306,273,25);
          sprite('star',431,273,4);text('+3',490,273,25);
          sprite('storm',616,273,4);text('−1',677,273,25,rose);
        }
      }
      c.restore();
    }
    function tick(now) {
      if (dead) return;
      const dt=last===undefined?0:clamp((now-last)/1000,0,.1);
      last=now;
      if (!document.hidden) {
        if (outro>0) {
          outro-=dt;
          if (outro<=0) {stop(); onEnd(score); return;}
        } else if (promptWait>0) {
          promptWait-=dt;
          if(promptWait<=0) cameraFail();
        } else {
          cameraMotion(dt);
          if (intro>0) intro-=dt;
          else update(dt);
        }
        paint(now/1000);
      }
      raf=requestAnimationFrame(tick);
    }
    raf=requestAnimationFrame(tick);
  }
  window.Caza={start,stop};
})();

