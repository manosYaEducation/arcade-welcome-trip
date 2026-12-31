/* Adaptador de los pases de la feria. No almacena el identificador de Firebase en el juego. */
(()=>{
  const arcade=window.WelcomeArcade;
  if(!arcade)return;
  const launch=document.createElement('button');
  launch.id='wtLaunch';launch.className='wt-launch';
  if($('world')){
    launch.textContent='Jugar en pareja';
    $('next').before(launch);
    function candidates(){
      return [...new Set([selected,...waiting,...recent,...known.values(),...hosts])].filter(p=>p&&!p.away&&!p.bot);
    }
    launch.onclick=()=>{
      if(playing)return;
      const choices=candidates();
      const first=choices.find(p=>!p.host&&p.remote)||choices.find(p=>!p.host)||choices[0]||hosts[1];
      const second=choices.find(p=>p!==first&&!p.host)||hosts[first===hosts[2]?1:2];
      const players=[first,second];
      arcade.open({
        players,station:true,candidates,
        inGame(on,seats){
          window.wtPlayers=on?seats.map(k=>players[k==='A'?0:1]):[];
          if(on)for(const p of window.wtPlayers)p.last=Date.now();
        },
        completed(game,result,seats){
          if(game==='caza'){
            const p=players[seats[0]==='A'?0:1];recordRound(p,result.score);pick(p);
          }else if(game==='duo'){
            lights+=result.beams*5;save('lights',lights);
            if(seats.length===2&&seats.every(k=>!players[k==='A'?0:1].host)){
              window.wtPairs=(window.wtPairs||0)+1;window.WTstory?.sample();
            }
            for(const k of seats){
              const p=players[k==='A'?0:1];p.last=Date.now();
              const index=waiting.indexOf(p);if(index>=0)waiting.splice(index,1);
            }
            apply();
          }
        },
        closed(){window.wtPlayers=[];if(waiting.length)pick(waiting[0]);refreshRoster()}
      });
    };
    const sync=()=>{launch.disabled=playing};
    new MutationObserver(sync).observe($('play'),{attributes:true,attributeFilter:['disabled']});
    const prize=document.createElement('button');prize.id='wtPrize';prize.className='wt-launch';
    prize.textContent='Abrir pasaporte de Brisa';prize.hidden=true;$('reward').after(prize);
    window.addEventListener('wt:caza',({detail:{player,score}})=>{
      prize.hidden=!player||score<10;
      if(!prize.hidden)prize.onclick=()=>{
        clearTimeout(window.backTimer);$('summary').close();pick(player);
        launch.click();$('wt-pass').click();
      };
    });
  }else{
    const refresh=()=>{launch.textContent=best>=10?'Brisa y mis juegos':'Abrir Arcade · Jugar y ganar a Brisa'};
    $('tip').before(launch);refresh();
    new MutationObserver(refresh).observe($('mark'),{childList:true});
    launch.onclick=()=>{
      const player=editor();if(!player)return;
      stopScan();
      arcade.open({phone:true,players:[{...player,trail:load('coast-trail',false)===true},hero(2)],best,tab:best>=10?'pase':'duo'});
    };
  }
})();
