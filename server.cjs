// Arcade Welcome Trip · demo local · Node.js 18+
// Ejecutar con "node server.cjs". Las salas y marcas viven solo en memoria.
// Para una red externa se necesita un despliegue con HTTPS y un único proceso.
'use strict';
const http = require('node:http');
const path = require('node:path');
const fs = require('node:fs/promises');
const { randomBytes, randomInt } = require('node:crypto');

const rooms = new Map();
const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const TTL = 12 * 60 * 60 * 1000;
const limits = { rooms: 128, players: 5000, pending: 250, body: 2048 };
const idPattern = /^[a-zA-Z0-9_-]{8,80}$/;
const types = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.png': 'image/png'
};

function clearExpired() {
  const now = Date.now();
  for (const [key, room] of rooms) if (now >= room.expires) rooms.delete(key);
}
setInterval(clearExpired, 60000).unref();

function json(res, status, data) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(data));
}

async function readBody(req) {
  const parts = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > limits.body) throw new Error('body');
    parts.push(chunk);
  }
  const value = JSON.parse(Buffer.concat(parts).toString('utf8') || '{}');
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error('body');
  return value;
}

function parsePlayer(source) {
  if (!source || typeof source.name !== 'string' || typeof source.id !== 'string') return;
  const { id, kind, outfit = 0, pet = kind, hat = false } = source;
  const name = source.name.normalize('NFC').trim().replace(/ +/g, ' ');
  if (!idPattern.test(id) || !/^[\p{L}\p{N}][\p{L}\p{N} -]{0,17}$/u.test(name)) return;
  if (![kind, outfit, pet].every(Number.isInteger) || typeof hat !== 'boolean') return;
  if (kind < 0 || kind > 5 || outfit < 0 || outfit > 3 || pet < -1 || pet > 5) return;
  return { id, name, kind, outfit, pet, hat };
}

async function api(req, res, url) {
  const reply = data => json(res, 200, data);
  const fail = (status, error) => json(res, status, { error });
  const { pathname, searchParams } = url;
  if (req.headers['sec-fetch-site'] === 'cross-site') return fail(403, 'Origen no permitido');
  const post = req.method === 'POST';
  const expected = post ? ['/api/room', '/api/join', '/api/result'] : ['/api/poll', '/api/score'];
  if (!expected.includes(pathname)) return fail(404, 'Ruta desconocida');
  const length = Number(req.headers['content-length'] || 0);
  if (length > limits.body) return fail(413, 'Solicitud demasiado grande');
  let data;
  try { data = post ? await readBody(req) : Object.fromEntries(searchParams); }
  catch { return fail(400, 'Solicitud inválida'); }

  if (pathname === '/api/room') {
    clearExpired();
    if (rooms.size >= limits.rooms) return fail(503, 'Sin salas disponibles');
    let code;
    do { code = Array.from({ length: 6 }, () => alphabet[randomInt(alphabet.length)]).join(''); }
    while (rooms.has(code));
    const secret = randomBytes(24).toString('hex');
    rooms.set(code, {
      secret, expires: Date.now() + TTL,
      scores: new Map(), pending: new Map()
    });
    return reply({ code, secret });
  }
  const code = String(data.code || '').trim().toUpperCase();
  const room = rooms.get(code);
  if (!room || room.expires <= Date.now()) {
    rooms.delete(code);
    return fail(404, 'Sala inexistente o vencida');
  }
  if (pathname === '/api/join') {
    const player = parsePlayer(data.player);
    if (!player) return fail(400, 'Revisá el alias y los datos del personaje');
    if (room.pending.size >= limits.pending && !room.pending.has(player.id)) {
      return fail(429, 'Cola completa. Intentá de nuevo en unos segundos.');
    }
    if (!room.scores.has(player.id)) {
      if (room.scores.size >= limits.players) return fail(429, 'Sala completa');
      room.scores.set(player.id, { best: 0, plays: 0 });
    }
    // Reintentos antes del siguiente sondeo reemplazan la entrada, sin duplicarla.
    room.pending.set(player.id, player);
    return reply({ ok: true });
  }
  if (pathname === '/api/poll') {
    if (req.headers['x-secret'] !== room.secret) return fail(403, 'Requiere la clave de pantalla');
    const players = [...room.pending.values()];
    room.pending.clear();
    return reply({ players });
  }
  if (pathname === '/api/result' && data.secret !== room.secret) {
    return fail(403, 'Requiere la clave de pantalla');
  }
  const record = room.scores.get(data.id);
  if (!record) return fail(404, 'Pase desconocido en esta sala');
  if (pathname === '/api/result') {
    if (!Number.isSafeInteger(data.score) || data.score < 0 || data.score > 10000000) {
      return fail(400, 'Puntaje inválido');
    }
    record.best = Math.max(record.best, data.score);
    record.plays++;
    return reply({ ok: true, ...record });
  }
  return reply(record);
}

const server = http.createServer(async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'no-referrer');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Permissions-Policy', 'camera=(self), microphone=(), geolocation=()');
  try {
    if (!['GET','POST'].includes(req.method)) return json(res, 405, { error: 'Método no disponible' });
    const url = new URL(req.url, 'http://localhost');
    if (url.pathname.startsWith('/api/')) return await api(req, res, url);
    const name = url.pathname === '/' ? 'index.html' : url.pathname.slice(1);
    if (req.method !== 'GET' || !/^(?:(?:index|phone)\.html|[a-zA-Z0-9_-][a-zA-Z0-9._-]*\.(?:js|css|png))$/.test(name)) {
      return json(res, 404, { error: 'Archivo no disponible' });
    }
    const file = await fs.readFile(path.join(__dirname, name));
    res.writeHead(200, { 'Content-Type': types[path.extname(name)] });
    res.end(file);
  } catch {
    if (!res.headersSent) json(res, 404, { error: 'No disponible' });
    else res.end();
  }
});
server.requestTimeout = 12000;
server.headersTimeout = 10000;
server.maxConnections = 512;

if (require.main === module) {
  const host = process.env.HOST || '127.0.0.1';
  const port = Number(process.env.PORT || 8787);
  server.listen(port, host, () => {
    console.log('Welcome Trip · http://' + host + ':' + server.address().port);
    console.log('Salas temporales de 12 h. Ctrl+C cierra la demo y borra las marcas de sesión.');
  });
}
module.exports = server;
