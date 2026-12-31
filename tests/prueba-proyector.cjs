'use strict';
// Ejecutar con node tests/prueba-proyector.cjs. Solo sirve el sitio de práctica local.
const assert = require('node:assert/strict');
const http = require('node:http');
const fs = require('node:fs/promises');
const path = require('node:path');
const {chromium}=require(require.resolve('playwright',{paths:[__dirname,path.join(path.dirname(process.execPath),'..')]}));
const root = path.join(__dirname, '..', 'public');
const types = { '.js': 'text/javascript', '.html': 'text/html', '.css': 'text/css', '.png': 'image/png', '.svg':'image/svg+xml','.woff2':'font/woff2' };
const server = http.createServer(async (req, res) => {
  const route = new URL(req.url, 'http://127.0.0.1').pathname;
  if (route === '/favicon.ico') return res.writeHead(204).end();
  if (route === '/inicio-seguro') return res.writeHead(200, { 'Content-Type': 'text/html' }).end('<!doctype html><title>Preparar prueba</title>');
  const file = route === '/' ? 'index.html' : route.slice(1);
  const type = types[path.extname(file)];
  if (req.method !== 'GET' || !type || !/^(?:(?:fonts|js)\/)?[\w.-]+$/.test(file)) return res.writeHead(404).end();
  try {
    const data = await fs.readFile(path.join(root, file));
    res.writeHead(200, { 'Content-Type': type+'; charset=utf-8', 'Cache-Control': 'no-store' }).end(data);
  } catch { res.writeHead(404).end(); }
});

async function run() {
  await new Promise((resolve, reject) => server.once('error', reject).listen(0, '127.0.0.1', resolve));
  const base = 'http://127.0.0.1:' + server.address().port;
  let browser;
  try {
    const options = { headless: true, args: ['--disable-background-networking', '--disable-sync'] };
    browser = await chromium.launch({ ...options, channel: 'chrome' }).catch(() => chromium.launch(options));
    const context = await browser.newContext({ locale:'es-CL', viewport:{width:1366, height:768}, serviceWorkers:'block' });
    const errors = [];
    await context.route('**/*', route => {
      const url = new URL(route.request().url());
      if (url.origin === base) return route.continue();
      errors.push('Solicitud externa bloqueada: ' + url.origin);
      return route.abort();
    });
    if (context.routeWebSocket) await context.routeWebSocket('**/*', ws => {
      errors.push('Conexión WebSocket bloqueada');
      return ws.close();
    });
    const page = await context.newPage();
    page.setDefaultTimeout(20000);
    page.on('pageerror', e => errors.push(e.message));
    page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
    let reset = false, confirmed = false;
    page.on('dialog', async d => {
      if (reset && d.type() === 'confirm') { confirmed = true; await d.accept(); }
      else { errors.push('Diálogo inesperado: ' + d.message()); await d.dismiss(); }
    });
    const click = id => page.locator('#'+id).click();
    const shot = name => page.screenshot({path:path.join(__dirname, '../artifacts/'+name+'.png'),animations:'disabled'});
    const players = () => page.evaluate(() => Array.from(known.values(), p => ({
      id: p.id, stamps: (p.items || []).length, best: p.best || 0, plays: p.plays || 0, away: !!p.away
    })));
    const stats = async (passes, activeCount) => {
      await page.waitForFunction(([n, a]) => {
        const all = [...known.values()];
        const present = all.filter(p=>!p.away);
        if (all.length !== n || present.length !== a) return false;
        const visits = document.getElementById('visits').textContent.match(/\d+/g)?.map(Number);
        if (visits?.[0] !== n || visits?.[1] !== a) return false;
        const score = p => (p.best||0)+(p.items?.length||0)*10;
        const winners = present.sort((x,y)=>score(y)-score(x)||y.last-x.last).slice(0,3);
        const label = document.getElementById('leaders').textContent.replace(/\s+/g,' ').trim();
        return winners.length ? winners.every((p,i) => label.includes((i+1)+'º '+p.name+' · '+score(p))) : !label;
      }, [passes,activeCount]);
    };
    const production = {
      'awt2:fair': JSON.stringify({name:'Feria real de control',goal:913,rotation:0,demo:false}),
      'awt2:lights':'783', 'awt2:puestos-v1':'[]'
    };
    const isolated = async () => {
      const stored = await page.evaluate(() => Object.fromEntries(Object.entries(localStorage).filter(([k])=>k.startsWith('awt2:') && !/prueba|test|sandbox/i.test(k))));
      assert.deepEqual(stored, production, 'El ensayo alteró los datos de la feria');
      assert.deepEqual(errors, [], 'Se detectaron errores o solicitudes de red');
    };
    await page.goto(base+'/inicio-seguro');
    await page.evaluate(store => Object.entries(store).forEach(([k,v])=>localStorage.setItem(k,v)),production);
    await page.goto(base+'/?prueba=1');
    assert.equal(await page.locator('html').getAttribute('lang'),'es-CL');
    assert.notEqual(await page.locator('#titlePlace').textContent(),'Feria real de control');
    assert.equal(await page.evaluate(()=>lights),0);
    await stats(0,0);
    await isolated();
    if (!await page.locator('#admin').isVisible()) await click('config');
    await page.locator('#admin').waitFor({state:'visible'});
    await click('tabTest');
    await click('testSeed');
    await stats(6,6);
    const seed = await players();
    assert.ok(seed.some(p=>p.best>0),'La muestra debe incluir puntajes');
    await click('testAdd');
    await stats(7,7);
    const before = await players();
    await click('testStamp');
    const stamped = await players();
    const changed = stamped.filter(p=>p.stamps === before.find(b=>b.id===p.id).stamps+1);
    assert.equal(changed.length,1,'Se esperaba un sello nuevo para un solo pase');
    if (await page.locator('#testStamp').isEnabled()) await click('testStamp');
    assert.deepEqual(await players(),stamped,'El sello repetido cambió el ranking');
    const prev = await page.evaluate(()=>lights);
    await click('testScore');
    const scored = (await players()).find(p=>p.id===changed[0].id);
    assert.equal(scored.plays,changed[0].plays+1);
    assert.equal(scored.best,Math.max(20,changed[0].best));
    assert.equal(await page.evaluate(()=>lights),prev+20);
    await stats(7,7);
    await shot('panel-pruebas');
    await click('testLeave');
    await stats(7,6);
    assert.ok((await players()).find(p=>p.id===scored.id).away);
    await click('testReturn');
    await stats(7,7);
    assert.deepEqual((await players()).find(p=>p.id===scored.id),scored,'El regreso alteró el pase');
    await isolated();
    await click('tabPeople');
    await shot('panel-participantes');
    await click('tabHome');
    await shot('panel-resumen');
    await click('adminClose');
    await page.locator('#admin').waitFor({ state:'hidden' });
    await page.waitForTimeout(2800);
    await shot('plaza-pruebas');
    await click('play');
    await click('standard');
    await page.locator('#game').waitFor({state:'visible'});
    await page.keyboard.press('Escape');
    await page.locator('#world').waitFor({state:'visible'});
    await click('config');
    await click('tabTest');
    await click('tabHome');
    const projected = page.waitForEvent('popup');await click('openProjector');const view=await projected;
    view.setDefaultTimeout(20000);
    await view.locator('#world').waitFor();
    assert.equal(await view.locator('dialog').count(),0);
    await click('tabTest');await click('testPost'); await click('tabBoard');
    assert.ok(!await view.getByText('¿Quién se suma',{exact:false}).count());
    await shot('mural-operador');
    await page.getByRole('button',{name:'Publicar',exact:true}).click();
    assert.ok(await page.locator('#wall').evaluate(e=>e.textContent.includes('¿Quién se suma')));
    await view.waitForFunction(()=>document.querySelector('#wall span').textContent.includes('¿Quién se suma'));
    await view.waitForTimeout(1300);
    assert.equal(await view.locator('#stHero').isVisible(), false);
    assert.ok(await view.evaluate(()=>document.querySelector('#wall').getBoundingClientRect().bottom<=innerHeight+3));
    console.log(await view.evaluate(()=>[document.body.innerText.slice(0,140),[...document.querySelectorAll('link')].map(e=>!!e.sheet),['.station','#world','#wall','#access','#headsup','#stHero'].map(key=>{const el=document.querySelector(key);const r=el.getBoundingClientRect();return [key,r.x,r.y,r.width,r.height,getComputedStyle(el).display]})]));
    await view.screenshot({path:path.join(__dirname,'../artifacts/pantalla-publica.png')});
    await click('hideWall');assert.ok(await page.locator('#wall').isHidden());await click('hideWall');
    await page.getByRole('button',{name:'Retirar',exact:true}).click();
    assert.ok(!await page.locator('#wall').evaluate(e=>e.textContent.includes('¿Quién se suma')));
    await view.waitForFunction(()=>!document.querySelector('#wall span').textContent.includes('¿Quién se suma'));
    await click('adminClose');await click('wtLaunch');
    assert.equal(await page.locator('#wt-invite').count(),0);
    await click('wt-keys');await page.keyboard.down('w');
    await view.waitForFunction(()=>document.querySelector('body>canvas')?.hidden===false);
    assert.equal(await view.locator('#wt-panel,#wt-url,dialog').count(),0);
    await page.keyboard.up('w');await click('wt-exit');
    await view.waitForFunction(()=>document.querySelector('body>canvas')?.hidden===true);
    await click('wt-close');await click('config');await click('tabBoard');
    console.log('OK · Dupla en pantalla pública sin controles, invitación ni pasaporte');
    await view.close();console.log('OK · Ventana de público separada del panel, aprobación y retiro');
    await click('tabShops');await click('addStall');
    await page.fill('#stname','Puesto del ensayo');await page.fill('#stitem','Gorro costero');await page.fill('#stoffer','Beneficio de prueba');
    await page.locator('#stForm .primary').click();
    await page.locator('#opsStalls').getByText('Puesto del ensayo',{exact:false}).first().waitFor();
    await click('tabHome');await click('opsPin');await page.locator('#opsSecret').fill('2749');await click('pinSubmit');
    assert.ok(!await page.locator('#admin').isVisible());await click('config');
    await page.locator('#opsSecret').fill('1111');await click('pinSubmit');assert.ok(await page.locator('#pinDialog').isVisible());
    await page.locator('#opsSecret').fill('2749');await click('pinSubmit');
    await click('tabTest');await click('testMass');await stats(500,500);await isolated();
    await click('tabPeople');await page.fill('#visitorSearch','Lautaro');await page.locator('#visitorList .ad-row').first().waitFor();
    await click('tabTest');
    console.log('OK · Moderación, retiro, pausa, creación de puesto, PIN incorrecto y correcto, 500 pases y filtro de visitantes');
    reset = true;
    await click('testReset');
    reset = false;
    assert.ok(confirmed,'Reiniciar requiere confirmación');
    await stats(0,0);
    assert.equal(await page.evaluate(()=>lights),0);
    await isolated();
    await click('adminClose');await click('join');await page.selectOption('#pet','5');
    await page.fill('#nickname','Nube');
    for(let i=0;i<5;i++){await page.locator('.ed-tabs button').nth(i).click();await page.locator('.ed-parts button').nth(i%4+1).click()}
    await shot('editor-escritorio');await click('add');
    await page.waitForFunction(()=>known.size===1);
    await page.waitForTimeout(1750);
    await shot('plaza-nueva');
    await page.setViewportSize({width:390,height:844});
    await page.goto(base+'/phone.html?room=ABC234&prueba=qr');
    await page.fill('#nickname','Kiwi');await page.selectOption('#pet','5');
    for(let i=0;i<5;i++){await page.locator('.ed-tabs button').nth(i).click();await page.locator('.ed-parts button').nth((i+1)%4+1).click()}
    await page.evaluate(()=>window.scrollTo(0,0));
    await shot('editor-celular');
    assert.ok(await page.evaluate(()=>document.body.scrollWidth<=window.innerWidth));await isolated();
    console.log('OK · 6 pases + 1, sello único, partida de 20 luces, ranking, salida y regreso, inicio y salida de Cazaluces, reinicio confirmado y aislamiento de datos y red.');
  } finally {
    if (browser) await browser.close();
    server.closeAllConnections();
    server.close();
  }
}
run().catch(e => { console.error(e); process.exitCode = 1; });
