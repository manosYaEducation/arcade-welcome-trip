import {replayDuo,TICKS} from '../src/duo/replay.js';

// Comparación opcional. Sin base de datos, autenticación, secretos, derechos ni emisión.
// Este servicio no acredita una identidad, una presencia ni la originalidad de una ronda.
const reply=(status,body)=>Response.json(body,{status,headers:{
  'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff',
  'Cross-Origin-Resource-Policy':'same-origin'
}});
export async function POST(request){
  if(request.method!=='POST')return reply(405,{error:'method'});
  const site=request.headers.get('sec-fetch-site');
  if(site&&site!=='same-origin'&&site!=='none')return reply(403,{error:'origin'});
  if(new URL(request.url).search)return reply(400,{error:'query'});
  if(request.headers.get('content-type')?.split(';')[0].trim().toLowerCase()!=='application/json')return reply(415,{error:'type'});
  if(!request.body)return reply(400,{error:'missing'});
  const limit=TICKS+80;
  if(Number(request.headers.get('content-length'))>limit)return reply(413,{error:'size'});
  try{
    const reader=request.body.getReader(),bytes=new Uint8Array(limit);
    let size=0;
    for(;;){
      const {value,done}=await reader.read();
      if(done)break;
      if(size+value.length>limit){await reader.cancel();return reply(413,{error:'size'})}
      bytes.set(value,size);size+=value.length;
    }
    const text=new TextDecoder('utf-8',{fatal:true}).decode(bytes.subarray(0,size));
    const body=JSON.parse(text);
    if(body?.version!==1||typeof body.buttons!=='string'||Object.keys(body).length!==2)return reply(400,{error:'format'});
    // Formato único sin campos ignorados, claves duplicadas ni metadatos.
    if(text!==JSON.stringify({version:1,buttons:body.buttons}))return reply(400,{error:'format'});
    const result=replayDuo(body.buttons);
    return result?reply(200,result):reply(422,{error:'round'});
  }catch{return reply(400,{error:'format'})}
}
